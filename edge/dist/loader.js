// edge/loader.ts
var DEFAULT_SOURCES = [
  // The branch of the current work first, then the published main branch.
  "https://raw.githubusercontent.com/normandec/GAME-OF-AGENTS/arena/847b5d75-game-of-agents/edge/dist/main.js",
  "https://cdn.jsdelivr.net/gh/normandec/GAME-OF-AGENTS@arena/847b5d75-game-of-agents/edge/dist/main.js",
  "https://raw.githubusercontent.com/normandec/GAME-OF-AGENTS/main/edge/dist/main.js",
  "https://cdn.jsdelivr.net/gh/normandec/GAME-OF-AGENTS@main/edge/dist/main.js"
];
var configured = (Deno.env.get("GOA_BUNDLE_SOURCES") || "").split(",").map((value) => value.trim()).filter(Boolean);
var SOURCES = configured.length ? configured : DEFAULT_SOURCES;
function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const chunk = 32768;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}
var failure = null;
for (const source of SOURCES) {
  try {
    const response = await fetch(source);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const code = await response.text();
    if (!code.includes("Deno.serve")) throw new Error("bundle ne vsebuje strežnika");
    await import(`data:text/javascript;base64,${toBase64(code)}`);
    failure = null;
    break;
  } catch (error) {
    failure = `${source}: ${error instanceof Error ? error.message : String(error)}`;
  }
}
if (failure) {
  console.error("naložnik ni mogel pridobiti paketa:", failure);
  Deno.serve(() => new Response(
    JSON.stringify({ ok: false, code: "BUNDLE_UNAVAILABLE", error: "Paket simulacije ni dosegljiv." }),
    { status: 503, headers: { "Content-Type": "application/json" } }
  ));
}
