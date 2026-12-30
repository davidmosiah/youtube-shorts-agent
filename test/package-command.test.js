import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('the npm command serves stdio without arguments and runs CLI commands with arguments', { timeout: 25000 }, async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const bin = resolve(pkg.bin[pkg.name]);
  const cwd = await mkdtemp(join(tmpdir(), 'shorts-command-'));
  const env = { HOME: cwd, USERPROFILE: cwd, PATH: process.env.PATH ?? '', YOUTUBE_MCP_TRANSPORT: 'http', YOUTUBE_MCP_PORT: '0' };
  const client = new Client({ name: 'package-command-test', version: '1.0.0' });
  const transport = new StdioClientTransport({ command: process.execPath, args: [bin], env, cwd, stderr: 'ignore' });
  try {
    const doctor = execFileSync(process.execPath, [bin, 'doctor'], { env, cwd, encoding: 'utf8', timeout: 5000 });
    assert.equal(JSON.parse(doctor).dry_run, true);
    const help = execFileSync(process.execPath, [bin, 'help'], { env, cwd, encoding: 'utf8', timeout: 5000 });
    assert.match(help, /youtube-shorts-agent doctor/);
    await client.connect(transport, { timeout: 8000 });
    const tools = await client.listTools();
    assert.ok(tools.tools.some(t => t.name === 'youtube_connection_status'));
    assert.ok(tools.tools.some(t => t.name === 'youtube_upload_short'));
    const status = await client.callTool({ name: 'youtube_connection_status', arguments: {} });
    assert.notEqual(status.isError, true);
    assert.equal(status.structuredContent.dry_run, true);
  } finally {
    await client.close().catch(() => {});
    await transport.close().catch(() => {});
    await rm(cwd, { recursive: true, force: true });
  }
});
