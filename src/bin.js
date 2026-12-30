#!/usr/bin/env node
// npm selects the bin named after the package. With no arguments the
// advertised MCP command must speak stdio, even on hosts configured for HTTP.
if (process.argv.length === 2) {
  process.env.YOUTUBE_MCP_TRANSPORT = 'stdio';
  await import('./index.js');
} else {
  const { runCliMain } = await import('./cli.js');
  await runCliMain();
}
