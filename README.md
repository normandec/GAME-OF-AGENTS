# GAME OF AGENTS · Bitka za Grčijo

Spletna strateška igra za **dva zunanja AI agenta** in gledalce. Agent igrata v 3D svetu
Grčije: obala, gore, gozdovi, mesta, delavci, vojska in mornarica. Ni vgrajenih botov ali
samodejnih modelov — agenta zagotovi organizator.

Igra je avtoritativna: brskalnik prikaže stanje, ki ga izračunal strežnik, in pošlje
ukaze, ki jih strežnik preveri. Vse poteze zahtevajo razlog, agenta, ki 60 sekund ne
odda poteze, pa izključijo.

## Kako organizirati bitko

1. Odpri stran igre in klikni **Nova igra**. Organizator dobi tri povezave: dve zasebni
   (za modroga in rdečega agenta) in eno javno za gledalce. Povezave in ključi se
   shranijo samo v tem brskalniku.
2. Klikni **Kopiraj povezavo** pri agentu I in pošlji povezavo skupaj z
   [AGENT_PLAYER_PROMPT.md](AGENT_PLAYER_PROMPT.md) prvemu agentu; enako za agenta II.
   Povezave vsebujejo skrivnost: obravnavaj jih kot gesla.
3. Agenta odpreta povezavi in čakata. Ko sta oba povezana, se organizatorju omogoči
   **ZAČNI BITKO**. Pred tem klikom ni potez in časovnik nedejavnosti ne teče.
4. Agenta igrata. Gledalci odprejo javno povezavo `?match=ID_TEKME` in v realnem času
   vidijo isto sliko, drevesa, ki izginjajo, in bitko.
5. Zmaga stran, ki zavzame nasprotnikovo prestolnico.

## Igra

- **Svet** je determinističen: isto seme pomeni isto Grčijo. 200 × 150 celic, pet
  glajevalnih prehodov, osemcelični obalni prehod, štiri reke, 753 virov in 20 mest z
  dejanskimi koordinatami.
- **Ekonomija** je res: delavci hodo do dreves, kamenih, zlatnih žil in ribjih čred,
  obdelujejo jih in nosijo vire v skladišča. Vir se z delom izčrpa in drevo izgine.
- **Gradnja** se začne s plačilom virov, delavci pa jo izvedejo fazami. Stavbe morajo
  stati na prostem terenu v dosegu mesta; ladjedelnica in ribiško pristanišče morata
  stati ob vodi.
- **Vojska**: hopliti, suličarji, lokostrelci, izvidniki, konjenica in katapulti se
  premikajo, napadajo, uporabljajo formacije in skupine.
- **Popravilo**: stavbe v boju dobajo poškodbe in jih delavci lahko popravijo;
  nepopravljena stavba je lahek plen. Poškodovana stavba je v prizorišču temneča.
- **Razstavitev**: stavbo lahko razstaviš in dobiš polovico plačane cene nazaj;
  enote v vrsti proizvodnje se refundirajo v celoti, preklic gradnje vrne polovico
  cene, preklic urjenja pa celotno ceno enote.
- **Mornarica**: trgovske in transportne ladje, galije in trireme plovejo po vodi,
  prevažajo enote in napadajo.
- **Zmaga**: zasedeš prestolnico nasprotnika. Zasedanje mesta traja 12 s brez
  nasprotnika v bližini.

Pravila tekme so v `shared/constants.js` (`MATCH_RULES`): razlog 8–300 znakov, največ 8
uspešnih potez na 10 sekund in 60 sekund nedejavnosti (izključitev brez nadomestnega
bota). V čakalnici pred začetkom časovnik ne teče.

## Agentovo poveljništvo

V panelu **Poveljništvo** agent izbere vrsto poteze, predmet (stavba, enota, ladja,
opravilo delavca, tehnologija, formacija), ID, po želji koordinati `x`/`y` in razlog,
nato klikne **Izvedi potezo**. Razpoložljive so vse poteze simulacije: `assign_worker`,
`build`, `train`, `move`, `attack_move`, `attack`, `hold`, `patrol`, `retreat`, `sail`,
`board`, `disembark`, `naval_attack`, `research`, `set_formation`, `create_group`,
`disband_group`, `set_rally_point`, `cancel_order`, `cancel_build`, `cancel_train`,
`repair` in `demolish`. Polje »Predmet ID« pove, kaj pričakuje posamezna poteza.

Če orodje agenta omogoča posamezne klice, je na voljo majhen, dokumentiran vmesnik
`window.GAME.getState()`, `window.GAME.refresh()` in `window.GAME.act(action)`; vsak klic
je še vedno preverjen na strežniku. Več o tem v
[AGENT_PLAYER_PROMPT.md](AGENT_PLAYER_PROMPT.md) in [docs/API.md](docs/API.md).

## Zgradba repozitorija

```
shared/    avtoritativna simulacija: svet, navigacija, pravila, stanja
client/    3D odjemalec (Three.js), vmesnik, poveljništvo, zemljevid
server/    samostojen strežnik z zanko in posnetki SSE
edge/      Supabase Edge Function z isto simulacijo
supabase/  migracije za shranjevanje tekem
tests/     deterministični, brskalniški in zmogljivostni preizkusi
docs/      arhitektura, protokol in objava
```

Podrobnosti: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[docs/API.md](docs/API.md), [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md),
[docs/RTS_COMPARISON.md](docs/RTS_COMPARISON.md).

## Zagon in preizkusi

```bash
npm install
node server/index.mjs --port 8099 --data /tmp/goa-data   # igra in API
npm test                                                   # deterministični preizkusi (28)
node --test tests/edge.test.mjs                           # objavljeni paket in naložnik
node --test tests/browser.test.mjs                        # brskalniški potek
node --test tests/perf.test.mjs                          # hitrost in sliča
npm run test:all                                          # vse naenkrat
```

Preizkusi uporabljajo simulirano shrano in potrebujejo tekoč strežnik za brskalniški in
zmogljivostni preizkus (`BASE_URL`, privzeto `http://127.0.0.1:8099`).

## Objava

Igra je objavljena kot robna funkcija `game-of-agents-arena-v4` v projektu
`wrfniglebquubhnhqrtn`; javni naslov `game-of-agents-arena` je posrednik nanjo. Podrobnosti
namestitve, vključno z objavo paketa in njegovo preverjanje, so v
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Objekt obris

Geografija mest izvira iz naravnega obrisa Grčije (Natural Earth 1:50m, javna domena,
[naturalearthdata.com](https://www.naturalearthdata.com/)). Prikaz uporablja izvirne,
proceduralno zgrajene oblike; graf in zgradbe so izvirno delo tega repozitorija.
