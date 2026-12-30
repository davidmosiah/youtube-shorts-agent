<!-- delx header v2 -->
<h1 align="center">YouTube Shorts Agent</h1>

<div align="center">
  <img src="assets/banner.png" alt="YouTube Shorts Agent" width="85%" />
</div>

<h3 align="center">
  Agent-first YouTube Shorts uploader for the YouTube Data API.<br>Dry-run safe, OAuth readiness checks, MCP-ready for Codex / Claude / Cursor / Hermes.
</h3>

<p align="center">
  <a href="https://www.npmjs.com/package/youtube-shorts-agent"><img src="https://img.shields.io/npm/v/youtube-shorts-agent?style=for-the-badge&labelColor=0F172A&color=10B981&logo=npm&logoColor=white" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/youtube-shorts-agent"><img src="https://img.shields.io/npm/dm/youtube-shorts-agent?style=for-the-badge&labelColor=0F172A&color=0EA5A3&logo=npm&logoColor=white" alt="npm downloads" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/LICENSE-MIT-22C55E?style=for-the-badge&labelColor=0F172A" alt="License MIT" /></a>
  <a href="https://modelcontextprotocol.io"><img src="https://img.shields.io/badge/BUILT_FOR-MCP-7C3AED?style=for-the-badge&labelColor=0F172A" alt="Built for MCP" /></a>
</p>

<p align="center">
  <a href="https://github.com/davidmosiah/youtube-shorts-agent/stargazers"><img src="https://img.shields.io/github/stars/davidmosiah/youtube-shorts-agent?style=for-the-badge&labelColor=0F172A&color=FBBF24&logo=github" alt="GitHub stars" /></a>
  <a href="https://github.com/davidmosiah/youtube-shorts-agent/actions/workflows/ci.yml"><img src="https://github.com/davidmosiah/youtube-shorts-agent/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="https://github.com/davidmosiah"><img src="https://img.shields.io/badge/PART_OF-Delx_Agent_Stack-0EA5A3?style=for-the-badge&labelColor=0F172A" alt="Part of the Delx agent stack" /></a>
  <a href="https://github.com/davidmosiah/youtube-shorts-agent"><img src="https://img.shields.io/badge/CATEGORY-Reach-FF0000?style=for-the-badge&labelColor=0F172A" alt="Category" /></a>
</p>

> ⭐ **If this agent-first tool helps your workflow, please star the repo.** Stars make this tooling easier for other builders to discover and help Delx keep shipping open infrastructure.<br>
> 🧱 Part of the [Delx agent stack](https://github.com/davidmosiah) · tools for wellness, publishing and agent infrastructure.

---

<!-- /delx header v2 -->

Agent-first YouTube Shorts uploader for the YouTube Data API. It is designed for Codex, Claude, Cursor, Hermes, OpenClaw and any MCP client that needs a predictable upload workflow with dry-run safety, OAuth readiness checks and structured output.

Use it when an agent needs to prepare, validate or upload Shorts through the official API without touching YouTube Studio UI.

## What Agents Get

- `youtube_agent_manifest` for install/runtime guidance
- `youtube_connection_status` before upload attempts
- `youtube_privacy_audit` for local token and media boundaries
- `youtube_oauth_authorize_url` with local PKCE session storage
- `youtube_upload_short` with `containsSyntheticMedia` support
- `youtube_list_recent_videos` for lightweight post-upload checks

## Explore the MCP tools

Review the upload and connection tools on [Glama](https://glama.ai/mcp/servers/davidmosiah/youtube-shorts-agent) or [PulseMCP](https://www.pulsemcp.com/servers/davidmosiah-youtube-shorts). Use the local dry run before connecting a channel.

## Install 0.2.0

Use Node.js 20 or newer. Start in an empty directory. The [GitHub release](https://github.com/davidmosiah/youtube-shorts-agent/releases/tag/v0.2.0) includes a package archive and `SHA256SUMS`. You can install the exact archive without relying on the npm `latest` tag.

```bash
npm install --ignore-scripts https://github.com/davidmosiah/youtube-shorts-agent/releases/download/v0.2.0/youtube-shorts-agent-0.2.0.tgz
node ./node_modules/youtube-shorts-agent/src/cli.js doctor
```

Check for `"dry_run": true` before a preview. Existing settings can explicitly select public visibility. Review your local config before any live action.

The examples below use the installed commands. For a local installation, run `node ./node_modules/youtube-shorts-agent/src/cli.js` for the CLI or `node ./node_modules/youtube-shorts-agent/src/index.js` for the MCP server. For a global install, download the same archive and run `npm install -g --ignore-scripts ./youtube-shorts-agent-0.2.0.tgz`.

## CLI

```bash
youtube-shorts-agent manifest --client codex
youtube-shorts-agent doctor
youtube-shorts-agent privacy-audit
youtube-shorts-agent auth-url --redirect-uri http://localhost:8787/callback
youtube-shorts-agent upload-short --video ./short.mp4 --title "Launch title" --caption-file copy.txt
youtube-shorts-agent list-recent --max-results 10
```

Dry-run is enabled by default. Set `YOUTUBE_DRY_RUN=false` only when `doctor` reports a complete OAuth setup and you intend to call the live API.

Uploads default to **private**. A per-upload choice (MCP `privacy_status` or CLI `--privacy`) overrides `YOUTUBE_PRIVACY_STATUS`. Check `result.raw.privacyStatus` in a dry run before publishing.

**Upgrading** — Check existing `.env` files for `YOUTUBE_PRIVACY_STATUS=public`. This still requests public uploads when visibility is omitted. Only `YOUTUBE_DRY_RUN=false` enables live mode. Replace legacy values like `0` or `off` with `false` if you intend to publish.

## Optional cover draft

Prepare a local square cover draft with the [cover recipe](examples/cover-recipe.md).
Preview offline, request a free quote, then let the operator approve that exact
purchase with `--pay`. The separate image kit verifies the WebP and safely resumes
the same payment authorization.

## First Upload (dry-run walkthrough)

This is the full first-run path. Every step here is **dry-run safe** — no credentials are required and nothing is sent to YouTube. The sample output below omits the upload preview for brevity.

**1. Check readiness.** With no OAuth configured, `doctor` confirms you are in dry-run mode:

```bash
youtube-shorts-agent doctor
```

```json
{
  "ok": true,
  "dry_run": true,
  "configured": {
    "client_credentials": "missing",
    "access_token": "missing",
    "refresh_token": "missing"
  },
  "missing_count": 3,
  "ready_for_live_upload": false,
  "next_steps": [
    "Current mode is dry-run. Validate metadata and agent flow before live uploads."
  ]
}
```

**2. Prepare a Short and its caption.**

```bash
printf 'Launching the agent-first Shorts uploader.\n#shorts #ai #agents' > copy.txt
# short.mp4 is your vertical 9:16 clip
```

**3. Run the upload in dry-run.** No network call is made; the tool returns the exact job and result it would publish, so an agent can validate metadata before going live:

```bash
youtube-shorts-agent upload-short \
  --video ./short.mp4 \
  --title "Agent-first Shorts upload" \
  --caption-file copy.txt \
  --tags ai,agents \
  --duration 24
```

```json
{
  "ok": true,
  "dry_run": true,
  "job": {
    "id": "youtube_1780082215631",
    "platform": "youtube",
    "status": "queued",
    "createdAt": "2026-05-29T19:16:55.631Z",
    "caption": "Launching the agent-first Shorts uploader.\n#shorts #ai #agents",
    "targetUrl": "",
    "mediaPaths": ["./short.mp4"],
    "metadata": {
      "title": "Agent-first Shorts upload",
      "youtube_title": "Agent-first Shorts upload",
      "youtube_tags": ["ai", "agents"],
      "youtube_contains_synthetic_media": true,
      "video_duration_sec": 24,
      "video_aspect_ratio": "9:16"
    }
  },
  "result": {
    "provider": "youtube_official",
    "platformPostId": "dryrun_1780082215631",
    "releaseUrl": "https://www.youtube.com",
    "raw": { "dryRun": true, "jobId": "youtube_1780082215631", "privacyStatus": "private" }
  }
}
```

`platformPostId` is prefixed with `dryrun_` and `releaseUrl` is the YouTube root — both signal that nothing was uploaded. The `id`, `createdAt` and `dryrun_*` values vary per run.

**4. Confirm the channel listing path** (returns an empty list in dry-run):

```bash
youtube-shorts-agent list-recent --max-results 5
```

```json
{ "items": [] }
```

**Going live.** Configure OAuth (`youtube-shorts-agent auth-url --redirect-uri http://localhost:8787/callback`, then exchange the callback code for tokens), set `YOUTUBE_CLIENT_ID` / `YOUTUBE_CLIENT_SECRET` / `YOUTUBE_ACCESS_TOKEN` / `YOUTUBE_REFRESH_TOKEN` in `.env`, check that `doctor` reports no missing credentials, set `YOUTUBE_DRY_RUN=false`, confirm `ready_for_live_upload` with `doctor`, and re-run the same `upload-short` command.

## MCP

```bash
youtube-shorts-mcp
```

## HTTP (v2 stateless)

Default is **stdio**. Optional Streamable HTTP — no session id, JSON responses, loopback only:

```bash
node ./node_modules/youtube-shorts-agent/src/index.js --http
# GET  http://127.0.0.1:3032/health
# POST http://127.0.0.1:3032/mcp   (sessionless)
```

From the same directory after installing the archive, you can also select the MCP binary explicitly. This command requires the local package for 0.2.0 behavior.

```bash
npx -y -p youtube-shorts-agent youtube-shorts-mcp --http
```

Keep the HTTP server on loopback. For the CLI use `youtube-shorts-agent help`. Use `youtube-shorts-mcp` for HTTP.

Env: `YOUTUBE_MCP_HOST`, `YOUTUBE_MCP_PORT`, `YOUTUBE_MCP_TRANSPORT=http`.

Hermes example for a local archive installation. Replace the example path with the absolute path to your installed file. Running `youtube-shorts-agent` with no arguments starts stdio. Use `youtube-shorts-agent help` for the CLI commands.

```yaml
mcp_servers:
  youtube_shorts:
    command: node
    args: ["/absolute/path/to/node_modules/youtube-shorts-agent/src/index.js"]
    sampling:
      enabled: false
```

Recommended first calls:

1. `youtube_connection_status`
2. `youtube_privacy_audit`
3. `youtube_upload_short`

## Studio settings for new uploads

Use these optional inputs with `youtube_upload_short`. The CLI uses the same names with hyphens, for example `--made-for-kids false`. See the [MCP example](examples/studio-upload.json).

| MCP input | Value |
| --- | --- |
| `made_for_kids` | Boolean audience declaration. Defaults to false. Review for each video. |
| `category_id` | Numeric YouTube category ID as a string, e.g. `"27"` for Education |
| `notify_subscribers` | Boolean. Overrides the configured notification setting. |
| `publish_at` | Future ISO 8601 timestamp with timezone. Set `privacy_status` to `private` for scheduling. YouTube makes the video public at that time. |
| `default_language` | Title and description language tag, e.g. `en` |
| `default_audio_language` | Spoken language tag, e.g. `hi` |
| `license` | `youtube` or `creativeCommon` |
| `embeddable` | Boolean. Allow embedding on other sites. |
| `public_stats_viewable` | Boolean. Controls extended watch page statistics. Likes visibility is separate. |
| `paid_product_placement` | Boolean paid promotion disclosure |
| `recording_date` | Recording timestamp with timezone, e.g. `2025-01-01T00:00:00Z` |
| `playlist_id` | One writable playlist ID. Requires additional consent as described below. |

Preview the [video metadata](https://developers.google.com/youtube/v3/docs/videos/insert) in `result.preview` before enabling live uploads. A dry run cannot verify channel eligibility, API permissions or playlist access.

```bash
YOUTUBE_DRY_RUN=true youtube-shorts-agent upload-short --video ./short.mp4 --title "Lesson 1" \
  --privacy private --category-id 27 --default-language en --made-for-kids false \
  --notify-subscribers false --publish-at 2099-03-01T12:00:00Z
```

**Optional playlist access** — The default OAuth scopes are unchanged. To add a video to a playlist, explicitly authorize a [playlist write scope](https://developers.google.com/youtube/v3/docs/playlistItems/insert), such as `https://www.googleapis.com/auth/youtube.force-ssl`, alongside the existing scopes. Review the additional permissions before consenting. Omit `playlist_id` to skip this step.

For the CLI, use explicit `--publish-at`, `--notify-subscribers` and `--playlist-id` flags. The generic `--metadata` option rejects these actions. Synthetic media is declared by default. Pass `--contains-synthetic-media false` only when accurate.

Playlist assignment happens after upload. If `result.playlist.added` is false, the upload already completed. Use `result.platformPostId` to check the video and finish playlist assignment in Studio. Repeating the upload can create duplicates.

Use Studio for related videos, Shorts remix permissions, comment moderation and monetization. This tool only configures new uploads.

## Agent Surfaces

| Tool | Purpose |
|---|---|
| `youtube_agent_manifest` | Install/runtime guidance for Codex, Claude, Cursor, Hermes and OpenClaw |
| `youtube_connection_status` | OAuth and dry-run readiness without token values |
| `youtube_privacy_audit` | Upload scope, synthetic media and local file boundaries |
| `youtube_oauth_authorize_url` | PKCE authorization URL with local session storage |
| `youtube_upload_short` | Dry-run or live Shorts upload |
| `youtube_list_recent_videos` | Lightweight channel verification |

## Copy-Paste Agent Prompt

```text
Use youtube-shorts-agent. First call youtube_connection_status and youtube_privacy_audit.
If uploading AI-generated media, keep containsSyntheticMedia=true. Never print token values.
```

## Configuration

Copy `.env.example` to `.env`. Keep `.env` and `.agent-data/` out of Git.

The upload tool sets `containsSyntheticMedia=true` by default for AI-generated or AI-edited videos. Override only when that is not true for the asset.

## Safety Model

- OAuth tokens are never returned by CLI or MCP tools.
- PKCE verifier is stored locally in `.agent-data/`.
- Live upload requires `YOUTUBE_DRY_RUN=false`.
- The package uses the official YouTube Data API and does not automate Studio UI.

## Development

```bash
npm install
npm test
npm run check
```

---

## 📧 Contact & Support

- 📨 **support@delx.ai** — general questions, integration help, partnerships
- 🐛 **Bug reports / feature requests** — [GitHub Issues](https://github.com/davidmosiah/youtube-shorts-agent/issues)
- 🐦 **Updates** — [@delx369](https://x.com/delx369) on X
- 🌐 **Site** — [wellness.delx.ai](https://wellness.delx.ai)
