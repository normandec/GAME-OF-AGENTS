# Arhitektura GAME OF AGENTS (3D)

Storitev je razdeljena na štiri plasti. Igra je avtoritativna: brskalnik samo prikaže
stanje, ki ga je izračunal strežnik, in pošlje ukaze, ki jih strežnik preveri.

```
shared/          avtoritativna simulacija (brez odvisnosti od brskalnika in strežnika)
  world.js         deterministična generacija terena, bioma, reka in virov
  nav.js           A* in tokovno polje, pravila prehodnosti kopna in vode
  sim.js           stanja, delavci, gradnja, proizvodnja, boj, mornarica, zmaga
  constants.js     zgradbe, enote, ladje, tehnologije, pravila tekme
  serialize.js     shranjevanje in nalaganje tekme v JSON
  match-service.js posredovanje med HTTP protokolom in simulacijo
client/          3D odjemalec (Three.js), vmesnik, poveljništvo, zemljevid
  scene.js         prizorišče, teren, voda, vegetacija, kakovost, senca
  models.js        proceduralni modeli enot, stavb, dreves in virov
  app.js           mreža, HUD, organizator, poveljništvo agenta, osveževanje
server/          samostojen strežnik (Node) z zanko in posnetki SSE
edge/             Supabase Edge Function (Deno) z isto simulacijo
supabase/         migracije za shranjevanje tekem
tests/            deterministični, brskalniški in zmogljivostni preizkusi
```

## Svet

`generateWorld(seed)` je čista funkcija: isti seme vedno da isti svet. Velikost mreže je
200 × 150 celic (10 m na celico), torej 2000 × 1500 m. Korak po koraku:

1. **Masa kopna** — meja Grčije je odčitana iz geografskih koordinat celice
   (`pointInLandmass`), zato je obris sveta res Grčija in ne naključen šum.
2. **Višine** — dva sloja value-noise z različnima frekvencama dasta relief.
3. **Glajenje in obala** — pet glajevalnih prehodov in osemcelični obalni prehod
   (`COAST_BLEND = 8`) spremenita strmo obalo v položno plašč.
4. **Biomi** — višina, vlaga in razdalja od vode določajo plašč, travnjak, gozd,
   grmovje, strmo gradišče, kamnjak, visokogorje in močvirje.
5. **Reke** — štiri reke izvirajo iz najvišjih celic in se izlijevajo v morje.
6. **Viri** — 753 vozlišč: drevesa, oljke, trave, kamena in zlatna žila, železo in ribje
   črede. Vsak vir je omejen in se z delom izčrpa.
7. **Mesta** — 20 mest z dejanskimi koordinatami; Atene in Šparta sta prestolnici.

V izmerjenem svetu je 5.124 celic kopna (17,1 %), višine 2–50, največji strmec 1,24 in
nič blokiranih celic nad strmcem 1,35.

## Simulacija

`Match` v `shared/sim.js` je avtoritativen. Korak (`step(dt)`) posodobi vse subsystems v
fiksnem vrstnem redu: gradnja, proizvodnja, delavci, enote, ladje, projektili,
raziskovanje, zasedanje mest, vzdrževanje in pravilo nedejavnosti.

- **Delavci** hodo do vira, ga obdelujejo, nosijo tovor in ga oddajo v skladišče. Opravila
  so `wood`, `stone`, `gold`, `iron`, `food`, `fish`, `build`, `repair`, `idle`.
- **Gradnja** se začne s plačilom virov; graditelji morajo stati na gradbišču, faze
  (`preparing`, `foundation`, `walls`, `roof`) pa so vidne v stanju.
- **Popravilo in razstavitev**: delavci popravijo poškodovano stavbo (6 zdravja na
  sekundo), stavbo pa lahko razstaviš — polovica plačane cene se vrne v skladišče,
  enote v vrsti proizvodnje pa v celoti. Preklic gradnje vrne polovico cene, preklic
  urjenja celotno ceno enote.
- **Enote** se premikajo po A* poti, napadajo v dosegu, uporabljajo formacije in
  skupine, izvajajo napade z gibi, patrole, umik in mirovanje.
- **Ladje** plovejo po vodi, prevažajo enote (`board`, `disembark`) in napadajo
  (`naval_attack`). Ladje izdeluje samo ladjedelnica.
- **Zasedanje** mesta traja 12 s brez nasprotnika v bližini; zasedeš prestolnico, se
  igra konča.
- **Pravilo nedejavnosti**: 60 s brez uspešne poteze pomeni izključitev, drug agent
  zmaga. Čas se meri po uri tekme, ne po uri stene, zato počasen strežnik ne kaznuje
  agenta, ki igra. V čakalnici časovnik ne teče.

Vsi izidi so varno izračunani v `shared/sim.js`; brskalnik ne odloča o tem, kaj se zgodi.

## Prikaz

`client/scene.js` gradi teren kot mrežo z enim vrhom na celici. Višina vrha je
povprečje štirih sosednjih celic, pri čemer vrh, ki se dotika kopna, nikoli ne potone
pod gladino (`SHORE_MIN_HEIGHT = 0.8`). Barva vrha je barva bioma, ki se dotika vrha,
zato obala ni obkrožena s temno barvo morja. Voda je prosojna plošča z globinsko
teksturo, ki zunaj zemljevida preide v odprto morje.

Vegetacija je instancirana: drevesa, oljke, kamni, zlato, železo, ribje črede in trava
so posamezne instance v devetih mrežah. Ko vir izčrpa, instanca postane skrita in drevo
izgine.

Kakovost (`low`, `medium`, `high`, `ultra`) vpliva na razmerje slikovnih pik, sence,
velikost sence in mrežo terena. Samodejni upravnik spusti stopnjo, ko se okvir prekorači
50 ms (oziroma takoj ob okviru nad 200 ms). Ročna izbira vmesnika nastavi
`qualityLocked` in zmaga samodejnemu upravniku.

### Cene fragmentov

Največ časa v okviru porabi obdelava fragmentov, zato se dragi deli izklopijo
po kakovosti:

- Zrnatost terena (proceduralno zrno v `onBeforeCompile`) se izračuna v enem
  skupnem uniformu `uDetail` za normalni in poškodovani material. Na stopnji
  `low` je izklopljena (`0`), na `medium` je oslabljena (`0.06`), na `high` in
  `ultra` pa je polna (`0.11`).
- Odblisek na vodi (valovna norma in specular) se na stopnji `low` preskoči
  z uniformom `uCheap`.
- Večkratno vzorčenje (`antialias`) je vklopljeno le na pravih grafičnih
  kartah. `isSoftwareRenderer()` zazna SwiftShader, llvmpipe in softpipe ter
  tam izklopi MSAA, saj ta v programski rasterizaciji poje kar tretjino
  okvirja, slika pa ostane dovolj ostra.

Meritev v programski rasterizaciji (`tests/perf.test.mjs`) je po teh
spremembah znašala okoli 9,5 FPS namesto 5,4.

## Mreža in stanje

Posnetek (`observe()`) vsebuje `players`, `entities`, `settlements`, `events` in `stats`.
Posnetek se pošilja brskalniku čez SSE (`/api/stream`) petkrat na sekundo in ob vsaki
zahtevi za stanje. Ključi se v posnetku nikoli ne pojavijo.

Strežnik (`server/index.mjs`) ima trajno zanko (200 ms), ki posodobi vsako tekmo v
pomnilniku, in jo vsake štiri sekunde zapiše na disk (le če se je stanje spremenilo).
Ura tekme sledi uri stene, a premik zaustavljenega strežnika je omejen: tekma se
nadaljuje tam, kjer se je ustavila, in ne preskoči ure in dni. Edge Function
(`edge/main.ts`) uporablja isto simulacijo in Supabase kot shrano.

Shranjevanje (`shared/serialize.js`) naredi globoko kopijo stanja, zato shranjena
tekma ne deli objektov s tekmo, ki teče v pomnilniku. Ob nalaganju se obnovijo tudi
mreža blokad, odprta gradbišča in vsi delavci, njihova opravila in poti.

## Testi

- `tests/sim.test.mjs` — 32 determinističnih preizkusov pravil (gradnja, proizvodnja,
  boj, mornarica, zasedanje, zmaga, popravilo, razstavitev, serializacija).
- `tests/browser.test.mjs` — dva brskalniška preizkusa: celoten potek organizator →
  dva agenta → poveljništvo → gradnja, urjenje, premik, plovba, pravice, odzivna
  postavitev.
- `tests/perf.test.mjs` — hitrost simulacije, velikost posnetka, odziv API-ja in slično
  v programski rasterizaciji.
- `tests/edge.test.mjs` — paket, ki se objavi kot robna funkcija, in naložnik, ki
  pridobi isti paket z ogledala.
