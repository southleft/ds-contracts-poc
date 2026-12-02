import { serve } from '../src/mcp/server.mjs';
import { createAdapter } from '../src/mcp/adapter.mjs';
await serve(createAdapter(JSON.parse(process.argv[2])));
