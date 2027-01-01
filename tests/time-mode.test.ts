import assert from 'node:assert/strict';
import test from 'node:test';

test('integrated Time excludes unsupported writes from CLI and MCP before I/O', async () => {
  process.env.KOOYAHQ_TIME_MODE = 'integrated';
  const { commandCatalog } = await import('../src/commands/catalog.js');
  const { commandsForTimeMode } = await import('../src/commands/time/specs.js');
  const { callMcpTool } = await import('../src/mcp/bridge.js');
  const legacy = commandsForTimeMode(undefined);
  const has = (name: string) => commandCatalog.some(command => command.name === name);
  assert.ok(legacy.some(command => command.name === 'time workday end'));
  assert.deepEqual(commandsForTimeMode('legacy'), legacy);
  assert.throws(() => commandsForTimeMode('typo'), /KOOYAHQ_TIME_MODE/);
  const removed = ['time entries update', 'time entries delete', 'time workday end'];
  assert.deepEqual(legacy.filter(command => !has(command.name)).map(command => command.name), removed);
  for (const command of ['time timers stop', 'time timers stop-all', 'time workday summary', 'time workday status']) {
    assert.ok(has(command));
  }
  const noIO = new Proxy({} as Parameters<typeof callMcpTool>[2], {
    get() { throw new Error('unexpected external request'); },
  });
  const discovery = await callMcpTool('kooyahq_discover', { scope: 'time' }, noIO);
  for (const command of removed) {
    assert.ok(!JSON.stringify(discovery).includes(command));
    await assert.rejects(callMcpTool('kooyahq_call', { command, confirm: true }, noIO), /unknown|unsupported|not found/i);
  }
});

test('integrated manual time accepts one project and 1 to 1440 minutes without changing legacy input', async () => {
  const { commandsForTimeMode } = await import('../src/commands/time/specs.js');
  const { buildRequest } = await import('../src/commands/request.js');
  const integrated = commandsForTimeMode('integrated');
  const legacy = commandsForTimeMode('legacy');
  const create = (minutes: number, projects = 'Example') => [
    'time', 'entries', 'create', '--projects', projects, '--task', 'Work', '--duration', String(minutes),
  ];
  for (const minutes of [1, 30, 1440]) {
    assert.deepEqual(buildRequest(integrated, create(minutes)).body, {
      projects: ['Example'], task: 'Work', duration: minutes,
    });
  }
  for (const minutes of [0, 0.5, 1441]) {
    assert.throws(() => buildRequest(integrated, create(minutes)), /duration/);
  }
  assert.throws(() => buildRequest(integrated, create(1, 'Example,Second')), /at most 1/);
  for (const option of ['--start-time', '--end-time']) {
    assert.throws(() => buildRequest(integrated, [...create(1), option, '2026-01-01T00:00:00Z']), /Unknown option/);
  }
  assert.deepEqual(buildRequest(legacy, create(1441, 'Example,Second')).body, {
    projects: ['Example', 'Second'], task: 'Work', duration: 1441,
  });
});
