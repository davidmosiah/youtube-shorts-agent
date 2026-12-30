import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { getConfig } from '../src/config.js';
import { buildConnectionStatus } from '../src/services/agent-surfaces.js';

function tempDir(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'shorts-defaults-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

test('config and readiness only enable live mode for explicit false', (t) => {
  const cwd = tempDir(t);
  for (const value of [undefined, '', 'true', 'flase', '0', 'off', 'false', ' FALSE ']) {
    const env = { YOUTUBE_DRY_RUN: value };
    const expected = !['false', ' FALSE '].includes(value);
    assert.equal(getConfig({ cwd, env }).youtube.dryRun, expected);
    assert.equal(buildConnectionStatus({ env }).dry_run, expected);
  }
});

for (const visibility of ['private', 'unlisted']) {
  test(`MCP inherits ${visibility} visibility and honors explicit overrides`, async (t) => {
    const cwd = tempDir(t);
    if (visibility === 'unlisted') writeFileSync(join(cwd, '.env'), 'YOUTUBE_PRIVACY_STATUS=unlisted\n');
    const client = new Client({ name: 'upload-test', version: '1' });
    t.after(() => client.close());
    await client.connect(new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL('../src/index.js', import.meta.url))],
      cwd,
      env: { YOUTUBE_DRY_RUN: 'true' }
    }));
    for (const options of [{}, { privacy_status: 'public' }]) {
      const response = await client.callTool({
        name: 'youtube_upload_short',
        arguments: { video_path: 'example.mp4', title: 'Example', ...options }
      });
      assert.equal(response.structuredContent.dry_run, true);
      assert.equal(response.structuredContent.result.raw.privacyStatus, options.privacy_status ?? visibility);
    }
  });
}
