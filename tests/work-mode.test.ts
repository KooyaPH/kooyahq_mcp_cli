import assert from 'node:assert/strict';
import test from 'node:test';

// Each test file runs in its own process. Set both modes before the first dynamic import.
process.env.KOOYAHQ_TIME_MODE = 'integrated';
process.env.KOOYAHQ_WORK_MODE = 'integrated';

const retiredWork = [
  'boards delete', 'boards automation list', 'boards automation add',
  'boards automation update', 'boards automation remove', 'tickets delete',
  'tickets improve', 'tickets improve-draft', 'tickets development get',
  'tickets development set', 'tickets development clear', 'tickets import preview', 'tickets import apply',
];
const retiredTime = [
  'time workday end', 'time entries update', 'time entries delete',
  'projects keyword-migration preview', 'projects keyword-migration apply',
];

test('Work and Time select independent commands without changing the default catalog', async () => {
  const { commandsForModes, commandNames } = await import('../src/commands/catalog.js');
  const baseline = commandNames(commandsForModes(undefined, undefined));
  assert.deepEqual(commandNames(commandsForModes('legacy', 'legacy')), baseline);
  const costs = baseline.filter(name => name.startsWith('analytics costs'));
  assert.equal(costs.length, 11);
  for (const name of [...retiredWork, ...retiredTime]) assert.ok(baseline.includes(name), name);
  for (const time of ['legacy', 'integrated']) {
    for (const work of ['legacy', 'integrated']) {
      const names = commandNames(commandsForModes(time, work));
      const hidden = new Set([
        ...(time === 'integrated' || work === 'integrated' ? costs : []),
        ...(time === 'integrated' ? retiredTime : []),
        ...(work === 'integrated' ? retiredWork : []),
      ]);
      assert.deepEqual(names, baseline.filter(name => !hidden.has(name)));
      for (const name of ['tickets comments delete', 'tickets list', 'time timers stop', 'analytics time', 'projects list']) {
        assert.ok(names.includes(name), name);
      }
    }
  }
  assert.throws(() => commandsForModes(undefined, 'typo'), /KOOYAHQ_WORK_MODE/);
  assert.throws(() => commandsForModes('', 'legacy'), /KOOYAHQ_TIME_MODE/);
});

test('integrated CLI and MCP both reject retired Work and project commands before I/O', async () => {
  const { commandCatalog } = await import('../src/commands/catalog.js');
  const { callMcpTool } = await import('../src/mcp/bridge.js');
  const noIO = new Proxy({} as Parameters<typeof callMcpTool>[2], {
    get() { throw new Error('unexpected external request'); },
  });
  for (const dryRun of [false, true]) {
    await assert.rejects(callMcpTool('kooyahq_call', {
      command: 'users create',
      confirm: true,
      project: 'Example',
      args: { name: 'Example', email: 'person@example.test', 'monthly-salary': 0 },
      dryRun,
    }, noIO), /Unknown MCP argument monthly-salary/);
  }
  const discovery = await callMcpTool('kooyahq_discover', {}, noIO);
  const names = (discovery as { commands: { name: string }[] }).commands.map(command => command.name);
  assert.ok(names.includes('tickets comments delete'));
  const { commandsForModes, commandNames } = await import('../src/commands/catalog.js');
  const costs = commandNames(commandsForModes()).filter(name => name.startsWith('analytics costs'));
  for (const command of [...retiredWork, ...retiredTime, ...costs]) {
    assert.ok(!commandCatalog.some(spec => spec.name === command), command);
    assert.ok(!names.includes(command), command);
    await assert.rejects(callMcpTool('kooyahq_call', { command, confirm: true }, noIO), /Unknown command/);
  }
});

test('any integration mode withholds cost and salary access while ordinary user fields survive', async () => {
  const { commandsForModes } = await import('../src/commands/catalog.js');
  const { buildRequest } = await import('../src/commands/request.js');
  const legacy = commandsForModes();
  const create = ['users', 'create', '--name', 'Example', '--email', 'person@example.test'];
  const change = [...create, '--monthly-salary', '0'];
  const modes = [
    commandsForModes('integrated'),
    commandsForModes(undefined, 'integrated'),
    commandsForModes(undefined, undefined, 'integrated'),
  ];
  for (const catalog of modes) {
    assert.ok(!catalog.some(spec => spec.name.startsWith('analytics costs')));
    assert.ok(catalog.every(spec => !spec.body?.['monthly-salary']));
    assert.deepEqual(buildRequest(catalog, create).body, { name: 'Example', email: 'person@example.test' });
    assert.throws(() => buildRequest(catalog, change), /monthly-salary/);
    assert.throws(() => buildRequest(catalog, ['analytics', 'costs', 'live']), /unknown|unrecognized|unsupported/i);
  }
  assert.deepEqual(buildRequest(legacy, change).body, { name: 'Example', email: 'person@example.test', monthlySalary: 0 });
  assert.throws(() => commandsForModes(undefined, undefined, 'bad'), /KOOYAHQ_BROWSER_MODE/);
});
