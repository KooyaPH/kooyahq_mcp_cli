import { randomUUID } from 'node:crypto';
import { timeView } from './time-view.js';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import type { RequestOptions as HttpsRequestOptions } from 'node:https';

import { ApiError, NetworkError, ValidationError } from '../core/errors.js';
import type { Credentials } from '../config/types.js';
import { validateBaseUrl } from '../config/url.js';

export const API_ROOT = '/api/cli/v1';
const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_RESPONSE_BYTES = 10 * 1024 * 1024;
const DEFAULT_GET_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 250;

type QueryValue = string | number | boolean | string[] | undefined;

export interface MultipartFilePart {
  fieldName: string;
  filename: string;
  bytes: Uint8Array;
  contentType?: string;
}

export interface RequestOptions {
  query?: Record<string, QueryValue>;
  body?: unknown;
  /** When set, body fields and files are sent as multipart/form-data. */
  multipartFiles?: MultipartFilePart[];
}

export interface ApiClientOptions extends Credentials {
  version: string;
  clientName?: 'kooyahq-cli' | 'kooyahq-mcp';
  platform?: NodeJS.Platform;
  nodeVersion?: string;
  fetch?: typeof globalThis.fetch;
  timeoutMs?: number;
  maxResponseBytes?: number;
  retryDelayMs?: number;
}

export class ApiClient {
  private readonly fetchImplementation: typeof globalThis.fetch;
  private readonly baseUrl: string;
  private readonly platform: NodeJS.Platform;
  private readonly nodeVersion: string;
  private readonly timeoutMs: number;
  private readonly maxResponseBytes: number;

  constructor(private readonly options: ApiClientOptions) {
    if (!options.accessKeyId.trim() || !options.secretAccessKey.trim()) {
      throw new ValidationError('Complete, non-blank credentials are required before a network request.');
    }
    this.baseUrl = validateBaseUrl(options.baseUrl);
    this.fetchImplementation = options.fetch ?? globalThis.fetch;
    this.platform = options.platform ?? process.platform;
    this.nodeVersion = options.nodeVersion ?? process.versions.node;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxResponseBytes = options.maxResponseBytes ?? DEFAULT_MAX_RESPONSE_BYTES;
  }

  async request<T = unknown>(
    method: string,
    path: string,
    requestOptions: RequestOptions = {},
  ): Promise<T> {
    const url = new URL(`${API_ROOT}${path}`, this.baseUrl);
    for (const [key, value] of Object.entries(requestOptions.query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }

    const headers = new Headers({
      accept: 'application/json',
      authorization: `KooyaKey ${this.options.accessKeyId}:${this.options.secretAccessKey}`,
      'user-agent': `${this.options.clientName ?? 'kooyahq-cli'}/${this.options.version} (${this.platform}; node/${this.nodeVersion})`,
    });
    if (['PUT', 'POST', 'PATCH'].includes(method.toUpperCase()) && /^\/(?:chat|posts)(?:\/|$)/.test(path)) {
      headers.set('Idempotency-Key', randomUUID());
    }
    const init: RequestInit = { method, headers, redirect: 'error' };
    if (requestOptions.multipartFiles?.length) {
      const form = new FormData();
      if (requestOptions.body && typeof requestOptions.body === 'object' && !Array.isArray(requestOptions.body)) {
        for (const [key, value] of Object.entries(requestOptions.body as Record<string, unknown>)) {
          if (value === undefined) continue;
          form.append(key, typeof value === 'string' ? value : JSON.stringify(value));
        }
      }
      for (const file of requestOptions.multipartFiles) {
        form.append(
          file.fieldName,
          new Blob([Buffer.from(file.bytes)], { type: file.contentType ?? 'application/octet-stream' }),
          file.filename,
        );
      }
      init.body = form;
    } else if (requestOptions.body !== undefined) {
      headers.set('content-type', 'application/json');
      init.body = JSON.stringify(requestOptions.body);
    }

    const attempts = method.toUpperCase() === 'GET' ? DEFAULT_GET_RETRIES + 1 : 1;
    let response: Response | undefined;
    try {
      for (let attempt = 1; attempt <= attempts; attempt += 1) {
        try {
          response = await this.sendWithTimeout(url, method, headers, init);
          break;
        } catch (error) {
          if (attempt === attempts) throw error;
          await delay(this.options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS);
        }
      }
    } catch {
      throw new NetworkError();
    }
    if (!response) throw new NetworkError();
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      throw new ApiError(errorMessage(response.status), response.status);
    }
    const csv = method === 'GET' && path === '/users/export' && requestOptions.query?.format === 'csv';
    const payload = await parseResponse(response, this.maxResponseBytes, csv);
    if (method === 'GET' && (path === '/time/workday/status' || path === '/time/workday/summary')) {
      return timeView(path, payload) as T;
    }
    return payload as T;
  }

  async streamSse(
    path: string,
    requestOptions: RequestOptions,
    onEvent: (eventName: string, data: unknown) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    const url = new URL(`${API_ROOT}${path}`, this.baseUrl);
    for (const [key, value] of Object.entries(requestOptions.query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }

    const headers = new Headers({
      accept: 'text/event-stream',
      authorization: `KooyaKey ${this.options.accessKeyId}:${this.options.secretAccessKey}`,
      'user-agent': `${this.options.clientName ?? 'kooyahq-cli'}/${this.options.version} (${this.platform}; node/${this.nodeVersion})`,
    });

    let response: Response;
    try {
      const init: RequestInit = {
        method: 'GET',
        headers,
        redirect: 'error',
      };
      if (signal) init.signal = signal;
      response = await this.fetchImplementation(url, init);
    } catch {
      throw new NetworkError();
    }

    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      throw new ApiError(errorMessage(response.status), response.status);
    }
    if (!response.body) throw new NetworkError('KooyaHQ event stream returned no body.');
    if (response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'text/event-stream') {
      await response.body.cancel().catch(() => undefined);
      throw new NetworkError('Unexpected KooyaHQ event stream type.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        if (Buffer.byteLength(buffer) > this.maxResponseBytes) {
          await reader.cancel().catch(() => undefined);
          throw new NetworkError('KooyaHQ event stream response was too large.');
        }
        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';
        for (const part of parts) {
          const parsed = parseSseBlock(part);
          if (parsed) onEvent(parsed.event, parsed.data);
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  private async sendWithTimeout(
    url: URL,
    method: string,
    headers: Headers,
    init: RequestInit,
  ): Promise<Response> {
    const controller = new AbortController();
    init.signal = controller.signal;
    let timeout: NodeJS.Timeout | undefined;
    try {
      return await new Promise<Response>((resolve, reject) => {
        timeout = setTimeout(() => {
          controller.abort();
          reject(new NetworkError('Unable to reach KooyaHQ before the request timeout.'));
        }, this.timeoutMs);
        const request = this.options.fetch || init.body instanceof FormData
          ? this.fetchImplementation(url, init)
          : nodeNativeRequest(
            url,
            method,
            headers,
            init.body,
            this.maxResponseBytes,
            controller.signal,
          );
        void request.then(resolve, reject);
      });
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }
}

async function delay(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export function buildHttpsRequestOptions(
  url: URL,
  method: string,
  headers: Headers,
): HttpsRequestOptions {
  return {
    method,
    protocol: url.protocol,
    hostname: url.hostname,
    port: url.port || undefined,
    path: `${url.pathname}${url.search}`,
    headers: Object.fromEntries(headers.entries()),
    family: 4,
    servername: url.hostname,
  };
}

function nodeNativeRequest(
  url: URL,
  method: string,
  headers: Headers,
  body: BodyInit | null | undefined,
  maxResponseBytes: number,
  signal: AbortSignal,
): Promise<Response> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const cleanup = () => signal.removeEventListener('abort', onAbort);
    const rejectOnce = (error: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };
    const resolveOnce = (response: Response) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(response);
    };
    const requestImplementation = url.protocol === 'http:' ? httpRequest : httpsRequest;
    if (typeof body === 'string' && !headers.has('content-length')) {
      headers.set('content-length', String(Buffer.byteLength(body)));
    }
    const request = requestImplementation(buildHttpsRequestOptions(url, method, headers), (response) => {
      const chunks: Buffer[] = [];
      let totalBytes = 0;
      const contentLength = Number(response.headers['content-length']);
      if (Number.isFinite(contentLength) && contentLength > maxResponseBytes) {
        response.resume();
        rejectOnce(new NetworkError('KooyaHQ API response was too large.'));
        return;
      }
      response.on('data', (chunk: Buffer | string) => {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        totalBytes += buffer.byteLength;
        if (totalBytes > maxResponseBytes) {
          response.destroy();
          rejectOnce(new NetworkError('KooyaHQ API response was too large.'));
          return;
        }
        chunks.push(buffer);
      });
      response.on('end', () => {
        resolveOnce(new Response(Buffer.concat(chunks), {
          status: response.statusCode ?? 0,
          statusText: response.statusMessage ?? '',
          headers: response.headers as HeadersInit,
        }));
      });
      response.on('error', rejectOnce);
    });
    function onAbort(): void {
      request.destroy(new NetworkError('Unable to reach KooyaHQ before the request timeout.'));
    }
    signal.addEventListener('abort', onAbort, { once: true });
    request.on('error', rejectOnce);
    if (signal.aborted) onAbort();
    if (body !== undefined && body !== null) request.write(body);
    request.end();
  });
}

// Older backend versions can still return fields intended only for internal tools.
const privateFields = new Set([
  'opsMetadata', 'passwordHash', 'secretDigest', 'secretAccessKey', 'refreshToken',
  'credentialDigest', 'monthlySalary', 'storageKey', 'objectKey',
]);

function publicField(name: string, value: unknown): unknown {
  return privateFields.has(name) ? undefined : value;
}

async function parseResponse(response: Response, maxResponseBytes: number, csv: boolean): Promise<unknown> {
  const contentLength = response.headers.get('content-length');
  if (contentLength && Number(contentLength) > maxResponseBytes) {
    throw new NetworkError('KooyaHQ API response was too large.');
  }
  const text = await readBoundedResponseText(response, maxResponseBytes);
  if (!text) return undefined;
  const type = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (csv && type === 'text/csv') return text;
  if (type !== 'application/json') throw new NetworkError('Unexpected KooyaHQ response type.');
  try {
    return JSON.parse(text, publicField) as unknown;
  } catch {
    throw new NetworkError('KooyaHQ API returned invalid JSON.');
  }
}

async function readBoundedResponseText(
  response: Response,
  maxResponseBytes: number,
): Promise<string> {
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxResponseBytes) {
        await reader.cancel();
        throw new NetworkError('KooyaHQ API response was too large.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

// Upstream messages can carry internal identifiers, request contents and service errors.
function errorMessage(status: number): string {
  if (status === 401) return 'Authentication required (status 401). Details [REDACTED].';
  if (status === 403) return 'Permission denied (status 403).';
  return `KooyaHQ API request failed with status ${status}.`;
}

function parseSseBlock(block: string): { event: string; data: unknown } | null {
  let eventName = 'message';
  const dataLines: string[] = [];
  for (const line of block.split('\n')) {
    if (!line || line.startsWith(':')) continue;
    if (line.startsWith('event:')) {
      eventName = line.slice('event:'.length).trim() || 'message';
      continue;
    }
    if (line.startsWith('data:')) {
      dataLines.push(line.slice('data:'.length).trimStart());
    }
  }
  if (dataLines.length === 0) return null;
  const raw = dataLines.join('\n');
  try {
    return { event: eventName, data: JSON.parse(raw, publicField) as unknown };
  } catch {
    throw new NetworkError('KooyaHQ returned an invalid event.');
  }
}
