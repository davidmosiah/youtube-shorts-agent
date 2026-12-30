# Changelog

## 0.2.0 - 2026-12-30

- The package command starts MCP over stdio when invoked with no arguments. Use `youtube-shorts-agent help` to print the CLI commands. The explicit `youtube-shorts-mcp` entry point remains available.
- Only an explicit `YOUTUBE_DRY_RUN=false` enables live requests. Uploads default to private. Check saved visibility overrides when upgrading.
- Preview Studio settings, schedule a future public release from private visibility and optionally add the uploaded video to a playlist. Existing OAuth scopes stay unchanged.
- Honor explicit synthetic-media declarations, validate visibility and keep playlist failures separate from completed uploads.
- Update runtime dependencies, MCP error responses and server version reporting.

## 0.1.9 - 2026-08-29

Skill layer ships in-package (`skill/SKILL.md`). MCP tools or `call <tool>`.

## 0.1.8

- Security: fleet pin hygiene — `hono@4.13.1`, `@hono/node-server@2.1.0`, `fast-uri@3.1.5`, `ip-address@10.4.0` (stale security overrides were still vulnerable).


## 0.1.6 - 2026-05-29
- Docs: add an end-to-end "First Upload (dry-run walkthrough)" to the README with output captured verbatim from a real run (`doctor` → `upload-short` → `list-recent`), showing how an agent validates metadata before going live. No code or behavior changes.

## 0.1.4 - 2026-05-22
- Add `validateShortsMetadata({title, description, tags, duration_seconds})` returning `{ok, errors}`. Defaults enforce Shorts-specific rules: title required and <=100 chars, description <=5000, tags <=500 entries (each <=100 chars), `duration_seconds` required and <=60. Also rejects `<` / `>` in title/description (YouTube API rejection).
- 18 new tests covering required fields, boundary lengths, duration rules, forbidden characters, custom limits and multi-error accumulation.

## 0.1.3
- Previous release.
