---
name: youtube-shorts
description: >
  YouTube Shorts Agent. Prefer MCP tools if connected; otherwise the package CLI.
---

# YouTube Shorts Agent — skill or MCP

For 0.2.0, use the [release archive](https://github.com/davidmosiah/youtube-shorts-agent/releases/tag/v0.2.0) if npm has an earlier version. For the local installation from the README, check dry-run mode before any upload.

```bash
node ./node_modules/youtube-shorts-agent/src/cli.js call youtube_connection_status --json '{}'
```

If MCP tools are already connected, use them. Do not invent mutation flags.

