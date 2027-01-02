import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiClient } from '../src/http/client.js';

for (const mode of ['TIME', 'WORK', 'BROWSER', 'COLLABORATION']) process.env['KOOYAHQ_' + mode + '_MODE'] = 'integrated';

test('combined collaboration commands are consistent in MCP and CLI and leave the default catalog intact', async () => {
  const { commandCatalog, commandsForModes } = await import('../src/commands/catalog.js');
  const { callMcpTool } = await import('../src/mcp/bridge.js');
  const lookup = (name: string) => commandCatalog.find(item => item.name === name)!;
  const baseline = commandsForModes();
  assert.ok(baseline.find(c => c.name === 'posts create')?.body?.tags);
  assert.ok(!baseline.find(c => c.name === 'chat conversations read')?.body?.through);
  assert.deepEqual(Object.keys(lookup('posts create').body!), ['content', 'poll']);
  assert.deepEqual(Object.keys(lookup('posts list').query!), ['page', 'limit', 'search']);
  assert.deepEqual(lookup('chat conversations read').requiredOptions, ['conversation-id', 'through']);
  const noIO = new Proxy({} as Parameters<typeof callMcpTool>[2], { get() { throw new Error('unexpected I/O'); } });
  const discovered = await callMcpTool('kooyahq_discover', {}, noIO) as {commands: {name: string}[]};
  assert.ok(discovered.commands.some(c => c.name === 'chat conversations transfer-ownership'));
  await assert.rejects(callMcpTool('kooyahq_call', { command: 'posts create', confirm: true, project: 'Example', args: { draft: true }, dryRun: true }, noIO), /Unknown MCP argument draft/);
  assert.throws(() => commandsForModes('legacy', 'integrated', 'integrated', 'integrated'), /requires integrated/);
  assert.throws(() => commandsForModes(undefined, undefined, undefined, 'typo'), /KOOYAHQ_COLLABORATION_MODE/);
});

test('each new write gets a distinct opaque key and ambiguous writes are never automatically repeated', async () => {
  const keys: Array<string | null> = [];
  const client = new ApiClient({
    baseUrl: 'http://127.0.0.1:9181',
    accessKeyId: 'example', secretAccessKey: 'example', version: '1',
    fetch: async (_url, init) => {
      keys.push(new Headers(init?.headers).get('Idempotency-Key'));
      return new Response('{}', { status: init?.method === 'GET' ? 200 : 503, headers: { 'Content-Type': 'application/json' } });
    },
  });
  for (const path of ['/posts', '/chat/conversations/group']) await assert.rejects(client.request('POST', path));
  await client.request('GET', '/posts');
  assert.equal(keys.length, 3);
  for (const key of keys.slice(0, 2)) assert.match(key!, /^[a-f0-9-]{36}$/);
  assert.notEqual(keys[0], keys[1]);
  assert.equal(keys[2], null);
});
