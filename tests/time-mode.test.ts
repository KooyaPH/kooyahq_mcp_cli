import assert from 'node:assert/strict';
import test from 'node:test';

test('integrated Time retires only End day in CLI and MCP before doing any I/O', async () => {
  process.env.KOOYAHQ_TIME_MODE = 'integrated';
  const { commandCatalog } = await import('../src/commands/catalog.js');
  const { commandsForTimeMode } = await import('../src/commands/time/specs.js');
  const { callMcpTool } = await import('../src/mcp/bridge.js');
  const legacy = commandsForTimeMode(undefined);
  const has = (name: string) => commandCatalog.some(command => command.name === name);
  assert.ok(legacy.some(command => command.name === 'time workday end'));
  assert.deepEqual(commandsForTimeMode('legacy'), legacy);
  assert.throws(() => commandsForTimeMode('typo'), /KOOYAHQ_TIME_MODE/);
  assert.deepEqual(legacy.filter(command => !has(command.name)).map(command => command.name), ['time workday end']);
  for (const command of ['time timers stop', 'time timers stop-all', 'time workday summary', 'time workday status']) {
    assert.ok(has(command));
  }
  const noIO = new Proxy({} as Parameters<typeof callMcpTool>[2], {
    get() { throw new Error('unexpected external request'); },
  });
  const discovery = await callMcpTool('kooyahq_discover', { scope: 'time' }, noIO);
  assert.doesNotMatch(JSON.stringify(discovery), /time workday end/);
  await assert.rejects(callMcpTool('kooyahq_call', { command: 'time workday end', confirm: true }, noIO), /unknown|unsupported|not found/i);
});
