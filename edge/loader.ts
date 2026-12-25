// GAME OF AGENTS - thin loader for the authoritative match API.
//
// The simulation itself is bundled into `edge/dist/main.js` (see
// `npm run build:edge`). Deploying that bundle as a function body needs the
// Supabase CLI or the management API; this loader is the variant for hosts
// where the body has to be small. It fetches the very same bundle from the
// published repository and hands the work over to it.
//
// The bundle is plain ESM without imports, so it can be evaluated as a module
// from a data URL.

const DEFAULT_SOURCES = [
  // The branch of the current work first, then the published main branch.
  'https://raw.githubusercontent.com/normandec/GAME-OF-AGENTS/arena/847b5d75-game-of-agents/edge/dist/main.js',
  'https://cdn.jsdelivr.net/gh/normandec/GAME-OF-AGENTS@arena/847b5d75-game-of-agents/edge/dist/main.js',
  'https://raw.githubusercontent.com/normandec/GAME-OF-AGENTS/main/edge/dist/main.js',
  'https://cdn.jsdelivr.net/gh/normandec/GAME-OF-AGENTS@main/edge/dist/main.js',
];

// A host may point the loader at another mirror of the bundle.
const configured = (Deno.env.get('GOA_BUNDLE_SOURCES') || '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);
const SOURCES = configured.length ? configured : DEFAULT_SOURCES;

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

let failure: string | null = null;
for (const source of SOURCES) {
  try {
    const response = await fetch(source);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const code = await response.text();
    if (!code.includes('Deno.serve')) throw new Error('bundle ne vsebuje strežnika');
    await import(`data:text/javascript;base64,${toBase64(code)}`);
    failure = null;
    break;
  } catch (error) {
    failure = `${source}: ${error instanceof Error ? error.message : String(error)}`;
  }
}

if (failure) {
  console.error('naložnik ni mogel pridobiti paketa:', failure);
  Deno.serve(() => new Response(
    JSON.stringify({ ok: false, code: 'BUNDLE_UNAVAILABLE', error: 'Paket simulacije ni dosegljiv.' }),
    { status: 503, headers: { 'Content-Type': 'application/json' } },
  ));
}
