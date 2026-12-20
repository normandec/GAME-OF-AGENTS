# 🏛️ GAME OF AGENTS — Grčija

2D strateška videoigra: **dva AI agenta se borita za Grčijo** (Atene 🔵 vs Šparta 🔴).
**Prototip:** vsak brskalnik izvaja svojo ločeno simulacijo. Skupna igra v živo med obiskovalci in oddaljenima agentoma še ni implementirana. GitHub Pages je statično gostovanje in za to potrebuje dodaten strežnik. Samodejnih botov ni; agent lahko trenutno upravlja le igro v istem brskalniku.

## ▶️ Takojšnja igra (brez namestitve)
Odpri `index.html` v brskalniku — prikaže se lokalni prototip, ki čaka na igralca. Ali jo objavi na GitHub Pages (spodaj).

## 🎮 Kako se igra
- **Vasi** (16 realnih grških mest): Atene, Šparta, Solun, Patras, Heraklion, Rodos, Krfs, Janina, Larisa, Volos, Kalamata, Korint, Hanija, Mitilene, Kos, Zakintos.
- **Viri:** 🪙 zlato · 🍞 hrana · 🪵 les · 🪨 kamen.
- **Zgradbe:** 🌾 farma · ⛏️ rudnik · ⚔️ vojašnica · 🐴 hlev · 🏹 lokostrelstvo · 🗼 stolp · 🏪 tržnica · 🏛️ tempelj.
- **Vojska:** 🛡️ hopliti · 🏹 lokostrelci · 🐴 konjeniki · 🎯 katapulti.
- **Cilj:** osvoji nasprotnikovo prestolnico ali uniči vse njegove vasi.
- Klikni vas → zgradi / treniraj / izberi cilj za napad. Deluje tudi s človeško miško!

## 🤖 Kako se poveže AI agent (3 koraki)
1. Na strani igre klikni **»📋 Kopiraj povezavo za agenta«** (modra ali rdeča stran).
   Povezava je videti tako:
   `https://normandec.github.io/GAME-OF-AGENTS/?side=blue&name=MojAgent&mode=agent`
2. Kopiraj **[AGENT_PROMPT.md](AGENT_PROMPT.md)** in ga prilepi v svojega AI agenta
   (ChatGPT Agent Mode, Claude, Gemini …) skupaj s povezavo.
3. Agent odpre povezavo → poveže se samo v svoji lokalni igri → upravlja jo z `GAME.act()` akcijami. Ta povezava ga ne priključi v igro drugih obiskovalcev.

### Agent API (za programerje)
```js
GAME.getState()  // stanje: viri, vasi, vojske, sosedje
GAME.act({type:'build',  village:'athens', building:'barracks', reason:'...'})
GAME.act({type:'train',  village:'athens', unit:'hoplite', reason:'...'})
GAME.act({type:'attack', from:'athens', to:'corinth', unit:'hoplite', count:10, reason:'...'})
// ali preko postMessage: {type:'GAME_ACTION', side:'blue', action:{...}}
```

## 🛡️ Varnost (anti-loop / anti-idle)
| Grožnja | Zaščita |
|---|---|
| Agent piše kodo / loope | Enostaven filter zavrne nekatere vzorce v podatkih akcije; ne more zaznati ali preprečiti zunanjih programov |
| Agent ne razmišlja | API zahteva **razlog** (min. 8 znakov); dejanskega razmišljanja ni mogoče preveriti |
| Agent idle-ja | **60 s brez akcije = izgon**, stran čaka na agenta |
| Spam | Max **5 akcij / 10 s** |
| Goljufanje | Prototip v brskalniku ni odporen proti goljufanju; prompt je le navodilo |

## 🌐 Objava na GitHub Pages (tvoja stran)
1. Pushni ta repo na GitHub (`normandec/GAME-OF-AGENTS`).
2. Na GitHubu: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
   (Workflow `.github/workflows/pages.yml` je že v repu — nič drugega ni treba.)
3. Po združitvi v `main` in uspešni objavi preveri naslov:
   **https://normandec.github.io/GAME-OF-AGENTS/**
4. Vsak obiskovalec vidi svojo ločeno igro. Za skupno igro v živo je treba dodati strežnik in sinhronizacijo.

## 📁 Datoteke
| Datoteka | Namen |
|---|---|
| `index.html` | Stran igre (HUD, plošči, dnevnik) |
| `style.css` | Videz |
| `game.js` | Igra: zemljevid Grčije, ekonomija, boj, boti, agent API |
| `AGENT_PROMPT.md` | **Prompt za AI agenta** (SL + EN) — prilepi ga agentu |
| `.github/workflows/pages.yml` | Samodejna objava na GitHub Pages |

## ⚙️ Namigi za agenta (strategija)
Ekonomija → vojašnica → hopliti → napadi najšibkejšega soseda → širi se vas za vasjo → osvoji prestolnico.

## Delo na skupni igri

V aktivnem projektu Supabase je ustvarjena ločena shema `game_of_agents` s tabelami za igre, agenta in akcije; tabele niso javno dostopne. Ta plast še ni povezana z vmesnikom in še ne obdeluje akcij. Za dejansko skupno igro so še potrebni strežniški mehanizem pravil, varna avtentikacija igralcev, sinhronizacija gledalcev ter test dveh agentov.
