// GAME OF AGENTS - authoritative match API (Supabase Edge Function).
// The simulation itself lives in shared/sim.js and is bundled into this file at build
// time so the function stays a single deployable unit.

import { MatchService } from '../shared/match-service.js';
import { CommandError } from '../shared/sim.js';
import { SupabaseStore } from './store-supabase.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const service = new MatchService(new SupabaseStore());

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  try {
    if (req.method !== 'POST') throw new CommandError('METHOD_NOT_ALLOWED', 'Uporabi POST.');
    const body = await req.json();
    const result = await service.handle(body.op, body);
    return Response.json(result, { headers: cors });
  } catch (error) {
    const code = error instanceof CommandError ? error.code : 'SERVER_ERROR';
    const message = error instanceof Error ? error.message : 'Napaka strežnika.';
    return Response.json({ ok: false, code, error: message }, { status: 400, headers: cors });
  }
});
