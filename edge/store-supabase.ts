// Supabase backed persistence for the authoritative match store.
// Uses PostgREST RPC functions created by the migrations in supabase/migrations.

const url = Deno.env.get('SUPABASE_URL')!;
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

async function rpc(name: string, body: unknown) {
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`database error ${response.status}`);
  const text = await response.text();
  if (!text) return null;
  return JSON.parse(text);
}

export class SupabaseStore {
  async read(id: string) {
    const row = await rpc('goa_live_read', { p_id: id });
    return row ? row.data : null;
  }

  async write(id: string, data: unknown) {
    // The live_games row is write-once per version, so we always read-then-write
    // through the compare-and-swap helper when the row already exists.
    const existing = await rpc('goa_live_read', { p_id: id });
    if (!existing) {
      await rpc('goa_live_create', { p_id: id, p_data: data });
      return true;
    }
    for (let attempt = 0; attempt < 6; attempt++) {
      const row = await rpc('goa_live_read', { p_id: id });
      if (!row) break;
      const ok = await rpc('goa_live_cas', { p_id: id, p_version: row.version, p_data: data });
      if (ok) return true;
    }
    return false;
  }

  async currentId() {
    return await rpc('goa_live_current', {});
  }

  async list(limit = 20) {
    const rows = await rpc('goa_live_list', { p_limit: limit });
    return Array.isArray(rows) ? rows : [];
  }
}
