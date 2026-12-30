import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { YouTubeOfficialAdapter } from '../src/adapters/youtube-official.js';
import { getConfig } from '../src/config.js';

function tempDir(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'shorts-settings-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

const settings = {
  made_for_kids: true, category_id: '27', notify_subscribers: false,
  publish_at: '2099-03-01T12:00:00+05:30', license: 'creativeCommon',
  default_language: 'en', default_audio_language: 'hi',
  embeddable: false, public_stats_viewable: false,
  recording_date: '2025-01-01T00:00:00Z', paid_product_placement: false,
  playlist_id: 'PL_example'
};

test('MCP and CLI preview the same settings without reading video files', async t => {
  const cwd = tempDir(t);
  const env = { YOUTUBE_DRY_RUN: 'true', YOUTUBE_NOTIFY_SUBSCRIBERS: 'true' };
  const client = new Client({ name: 'preview', version: '1' });
  t.after(() => client.close());
  await client.connect(new StdioClientTransport({
    command: process.execPath, cwd, env,
    args: [fileURLToPath(new URL('../src/index.js', import.meta.url))]
  }));
  const upload = (await client.listTools()).tools.find(tool => tool.name === 'youtube_upload_short');
  for (const key of Object.keys(settings)) assert.ok(upload.inputSchema.properties[key]);
  const response = await client.callTool({
    name: 'youtube_upload_short',
    arguments: { video_path: 'short.mp4', title: 'Test', privacy_status: 'private', ...settings }
  });
  assert.ok(!response.isError, response.content[0].text);
  const preview = response.structuredContent.result.preview;
  const args = Object.entries(settings).flatMap(([key, value]) => ['--' + key.replaceAll('_', '-'), String(value)]);
  const out = execFileSync(process.execPath, [
    fileURLToPath(new URL('../src/cli.js', import.meta.url)),
    'upload-short', '--video', 'short.mp4', '--title', 'Test', '--privacy', 'private', ...args
  ], { cwd, env });
  assert.deepEqual(JSON.parse(out).result.preview, preview);
  assert.equal(preview.notifySubscribers, false);
  assert.equal(preview.playlistId, settings.playlist_id);
  assert.deepEqual(preview.metadata.status, {
    privacyStatus: 'private', selfDeclaredMadeForKids: true, containsSyntheticMedia: true,
    publishAt: settings.publish_at, license: 'creativeCommon', embeddable: false, publicStatsViewable: false
  });
  assert.deepEqual(preview.metadata.snippet, {
    title: 'Test', description: 'Test', categoryId: '27', defaultLanguage: 'en', defaultAudioLanguage: 'hi'
  });
  assert.equal(preview.metadata.recordingDetails.recordingDate, settings.recording_date);
  assert.equal(preview.metadata.paidProductPlacementDetails.hasPaidProductPlacement, false);
});

test('reject unsafe schedules and invalid settings before any upload', async () => {
  for (const dryRun of [true, false]) {
    const adapter = new YouTubeOfficialAdapter({ dryRun, privacyStatus: 'private' });
    for (const visibility of ['public', 'unlisted']) {
      await assert.rejects(adapter.publishDraft({ metadata: {
        youtube_publish_at: settings.publish_at, youtube_privacy_status: visibility
      } }), /requires private/);
    }
    await assert.rejects(adapter.publishDraft({ metadata: { youtube_publish_at: '2020-01-01T00:00:00Z' } }), /future/);
    for (const [key, value] of Object.entries({
      publish_at: '2099-01-01T00:00:00', recording_date: 'bad', category_id: '-1',
      made_for_kids: 'false', license: 'bad', default_language: 'bad_tag', playlist_id: ' '
    })) {
      await assert.rejects(adapter.publishDraft({ metadata: { ['youtube_' + key]: value } }), { name: 'ZodError' });
    }
  }
});

for (const added of [true, false]) {
  test('preserves upload result when playlist assignment ' + (added ? 'succeeds' : 'fails'), async t => {
    const cwd = tempDir(t);
    const video = join(cwd, 'test.mp4');
    writeFileSync(video, 'fake video');
    const cfg = getConfig({ cwd, env: {
      YOUTUBE_DRY_RUN: 'false', YOUTUBE_CLIENT_ID: 'client', YOUTUBE_CLIENT_SECRET: 'secret',
      YOUTUBE_ACCESS_TOKEN: 'test-token'
    }}).youtube;
    const calls = [];
    const adapter = new YouTubeOfficialAdapter(cfg, { fetchImpl: async (url, options) => {
      calls.push({ url: new URL(url), options });
      if (calls.length === 1) return new Response(null, { headers: { location: 'https://example.org/upload' } });
      if (calls.length === 2) return Response.json({ id: 'video-id' });
      return new Response(null, { status: added ? 200 : 403 });
    } });
    const result = await adapter.publishDraft({ caption: 'Test', mediaPaths: [video], metadata: {
      youtube_privacy_status: 'private', youtube_publish_at: settings.publish_at,
      youtube_playlist_id: 'PL_test', youtube_recording_date: settings.recording_date,
      youtube_paid_product_placement: true, youtube_notify_subscribers: true
    }});
    assert.equal(calls.length, 3);
    const body = JSON.parse(calls[0].options.body);
    assert.deepEqual(calls[0].url.searchParams.get('part').split(','), Object.keys(body));
    assert.equal(calls[0].url.searchParams.get('notifySubscribers'), 'true');
    assert.equal(body.status.publishAt, settings.publish_at);
    assert.equal(body.paidProductPlacementDetails.hasPaidProductPlacement, true);
    assert.equal(body.recordingDetails.recordingDate, settings.recording_date);
    assert.equal(calls[2].url.pathname, '/youtube/v3/playlistItems');
    assert.equal(calls[2].options.method, 'POST');
    assert.deepEqual(JSON.parse(calls[2].options.body).snippet, {
      playlistId: 'PL_test', resourceId: { kind: 'youtube#video', videoId: 'video-id' }
    });
    assert.equal(result.platformPostId, 'video-id');
    assert.equal(result.playlist.added, added);
    if (!added) assert.match(result.playlist.warning, /Do not re-upload/);
  });
}

test('the adapter requires a boolean false before any provider I/O', async () => {
  let calls = 0;
  for (const dryRun of [undefined, null, 'false', '', 0, true]) {
    const adapter = new YouTubeOfficialAdapter({ dryRun }, {
      fetchImpl() { calls++; throw new Error('unexpected request'); }
    });
    const draft = await adapter.publishDraft({ caption: 'Test' });
    assert.equal(draft.raw.privacyStatus, 'private');
    assert.equal(draft.raw.dryRun, true);
    assert.deepEqual(await adapter.listRecentVideos(), { items: [] });
  }
  for (const privacyStatus of ['unknown', ' ', true, ['public']]) {
    const adapter = new YouTubeOfficialAdapter({ dryRun: false, privacyStatus }, {
      fetchImpl() { calls++; throw new Error('unexpected request'); }
    });
    await assert.rejects(adapter.publishDraft({ caption: 'Test' }), /visibility/);
  }
  assert.equal(calls, 0);
});

test('CLI requires explicit flags for publication side effects and honors the synthetic declaration', t => {
  const cwd = tempDir(t);
  const call = (...args) => execFileSync(process.execPath, [
    fileURLToPath(new URL('../src/cli.js', import.meta.url)),
    'upload-short', '--video', 'short.mp4', '--title', 'Test', ...args
  ], { cwd, env: { YOUTUBE_DRY_RUN: 'true' }, stdio: 'pipe' });
  for (const key of ['publish_at', 'playlist_id', 'notify_subscribers']) {
    const payload = JSON.stringify({ ['youtube_' + key]: settings[key] });
    assert.throws(() => call('--metadata', payload), /explicit --/);
  }
  assert.equal(JSON.parse(call('--contains-synthetic-media', 'false')).result.preview.metadata.status.containsSyntheticMedia, false);
  assert.throws(() => call('--contains-synthetic-media', 'flase'), /Expected true or false/);
});

test('invalid explicit visibility cannot fall back to a public environment', t => {
  const cwd = tempDir(t);
  const run = (...options) => execFileSync(process.execPath, [
    fileURLToPath(new URL('../src/cli.js', import.meta.url)),
    'upload-short', '--video', 'fixture.mp4', '--title', 'Sample', ...options
  ], { cwd, env: { YOUTUBE_DRY_RUN: 'true', YOUTUBE_PRIVACY_STATUS: 'public' }, stdio: 'pipe' });
  for (const options of [
    ['--privacy', ' '], ['--privacy-status', ''], ['--privacy='], ['--privacy'],
    ['--privacy', 'private', '--privacy-status', 'public'], ['--privacy=private', '--privacy=public']
  ]) assert.throws(() => run(...options), /visibility/);
  assert.equal(JSON.parse(run('--privacy=private')).result.raw.privacyStatus, 'private');
  assert.equal(JSON.parse(run('--privacy-status', ' Unlisted ')).result.raw.privacyStatus, 'unlisted');
  assert.equal(JSON.parse(run()).result.raw.privacyStatus, 'public');
});
