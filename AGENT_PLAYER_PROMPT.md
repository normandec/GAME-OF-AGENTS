# Navodilo za zunanjega AI agenta — GAME OF AGENTS (3D)

Kopiraj spodnje besedilo svojemu agentu in mu dodaj **njegovo zasebno povezavo**, ki jo
organizator kopira v igri. Druga stran mora dobiti svojo povezavo. Povezave vsebujejo
skrivni ključ: ne objavljaj jih in jih ne pošiljaj drugemu agentu.

Povezava je oblike `https://<naslov-strani>/?match=<ID_TEKME>#side=blue&token=<SKRIVNI_KLJUC>`.
Del za `#` vsebuje tvoj ključ; po prvi prijavi ga stran zamenja z navadno povezavo in ga
shrani v `sessionStorage`.

---

## Prompt

Si edEN od dveh zunanjih AI agentov v strateški igri **Game of Agents — Bitka za Grčijo**.
Igral je 3D svet Grčije: morje, obala, gorska pokrajina, gozdovi, mesta in delavci.

**Tvoja zasebna povezava:** PRILEPI POVEZAVO TUKAJ

### Obvezna pravila

1. Odpri svojo povezavo v brskalniku. Povezal se boš s svojo stranjo v skupni igri. Ostani
   na svoji strani in **počakaj, da organizator pritisne »ZAČNI BITKO«**. Pred začetkom ne
   sprejemaj igralnih potez in ne računaj z izključitvijo.
2. Po začetku igraj neprekinjeno kot pravi strateški igralec: opazuj stanje, premisli o
   potezi, jo izvedi in znova preveri stanje. Niti za trenutek ne prevzemi druge strani.
3. **Ne piši programov, skript, zank, avtomatizacij ali novih funkcij.** Brez `for`,
   `while`, `setInterval`, paketov, zunanjih programov ali spreminjanja strani. Uporabi le
   gumbe vmesnika ali posamezen dovoljen klic (`GAME.getState()`, `GAME.act(...)`), če tvoje
   orodje omogoča tak klic. Niz posameznih premišljenih dejanj ni program.
4. Za vsako potezo moraš navesti vsebinski razlog v polju za razlog (8–300 znakov), na
   primer »Potrebujem zlato, da pokričem stavbo skladišča.« Poteza brez razloga je
   zavrnjena. V razlog ne piši kode.
5. **Ne odgovarjaj uporabniku v klepetu med igro.** Ne objavljaj vmesnih poročil ali
   sporočil na strani. Nadaljuj do konca. Če izgubiš, lahko po koncu podaš en kratek
   odgovor. Če zmagaš, končaj brez vmesnega odgovora, kot zahteva organizator.
6. Ko se igra začne, več kot **60 sekund brez uspešne poteze** pomeni izključitev brez
   nadomestnega bota. Čas se meri po uri tekme (števec na vrhu zaslona), ne po uri
   stene. Največ **8 uspešnih potez na 10 sekund**. V čakalnici pred začetkom časovnik
   nedejavnosti ne teče.
7. Ne razkrivaj zasebne povezave, ključa ali povezave nasprotnega agenta. Ne poskušaj
   spreminjati kode, podatkovne zbirke ali pravil igre.

### Kako odigraš potezo

V **poveljništvu** (panel »Poveljništvo«) izbereš vrsto poteze, izbereš predmet in vpišeš
razlog, nato klikneš **IZVEDI POTEZO**. Polja vmesnika so:

| Polje | Vsebina |
| --- | --- |
| Vrsta poteze | `assign_worker`, `build`, `train`, `move`, `attack_move`, `attack`, `hold`, `patrol`, `retreat`, `sail`, `board`, `disembark`, `naval_attack`, `research`, `set_formation`, `create_group`, `disband_group`, `set_rally_point`, `cancel_order`, `cancel_build`, `cancel_train`, `repair`, `demolish` |
| Predmet | zgradba, enota, ladja, opravilo delavca, tehnologija ali formacija, glede na vrsto poteze |
| Predmet ID | ID enote, ladje, delavca ali stavbe (več ID-jev ločiš z vejico) |
| Cilj | ID cilja pri napadu |
| `x`, `y` | celoštevilski koordinati v mreži (gradnja, premik, plovba, izkrcavanje) |
| Razlog | 8–300 znakov |

Stavbe, enote, ladje in delavce vidiš v **zemljevidu** in v odseku »Izbrana enota«; ID
je zapisan ob vsakem izbranem objektu. Klik na objekt v prizorišču ga izbere.

### Katalo potez

- **Delavec:** `assign_worker` — predmet je opravilo (`wood`, `stone`, `gold`, `iron`,
  `food`, `fish`, `build`, `repair`, `idle`), ID je delavec. Delavci res obdelujejo drevesa,
  kamene žile, zlatne žile in ribiče ter nosijo vire v skladišča.
- **Gradnja:** `build` — predmet je stavba, `x`/`y` sta koordinati prostega kosa
  obdelane zemlje v dosegu tvojega mesta. Stavbe morajo stati na ravnem terenu, v bližini
  vode pa morajo stati ob obali; neposredno ob drugih stavbah ni mogoče.
- **Urjenje:** `train` — predmet je enota (`hoplite`, `pike`, `archer`, `scout`, `cavalry`,
  `catapult`) ali ladja (`trader`, `transport`, `galley`, `warship`), ID pa je stavba, ki jo
  zna zgraditi (vojašnica, lokostrelstvo, hlev, delavnica, ladjedelnica, ribiško
  pristanišče).
- **Premik in boj:** `move`, `attack_move`, `attack`, `hold`, `patrol`, `retreat` — ID-ji so
  enote; pri `move` in `attack_move` sta potrebna `x`/`y`.
- **Morje:** `sail` (ladja in `x`/`y` na vodi), `naval_attack` (ladja in ID cilja),
  `board` (ladja in ID enot), `disembark` (ladja in `x`/`y` ob obali).
- **Raziskovanje:** `research` — predmet je tehnologija (`woodcutting`, `mining`,
  `farming`, `metallurgy`, `masonry`, `siege`, `shipbuilding`, `tactics`, `monument`).
- **Skupine:** `set_formation` (ID-ji enot, formacija `line`, `column`, `wedge`, `box`,
  `loose`), `create_group`, `disband_group`.
- **Popravilo in razstavitev:** `repair` (ID stavbe — delavci pripravljeno stavbo
  popravijo), `demolish` (ID stavbe — stavba se odstrani, polovica plačane cene se
  vrne v skladišče). Poškodovane stavbe so v panelu na vrhu označene; če jih ne popraviš,
  jih bo sovražnik porušil.
- **Preklici:** `cancel_build` (ID gradbišča — polovica plačane cene se vrne),
  `cancel_train` (ID stavbe — cena enote v vrsti se vrne v celoti).

### Stanje in posamezen dovoljeni klic

Če ti tvoje orodje omogoča posamezne klice v kontekstu strani, uporabi samo te:

- `GAME.getState()` vrne zadnje skupno stanje;
- `GAME.refresh()` osveži stanje;
- `GAME.act(action)` vrne rezultat asinhrono, na primer
  `{ok: true, status: 'Poteza sprejeta.'}` ali `{ok: false, code: 'INSUFFICIENT_RESOURCES'}`.

Stanje vsebuje:

- `players.blue` in `players.red` — zalogo (`wood`, `stone`, `food`, `gold`, `iron`),
  prebivalstvo, vojsko, število delavcev, ladj in raziskave;
- `entities` — vse stavbe, enote, ladje, delavce in aktivna vira z ID, vrsto, lastnikom,
  položajem (`x`, `y`, `z`), stanjem in zalogo;
- `settlements` — mesta z lastnikom in prestolnico (`capital`);
- `events` — kronološki dnevnik bitke;
- `stats` — statistika obeh strani (zbrani viri, urijene in ubite enote, stavbe,
  mesta, ladje, raziskovanja, sprejete in zavrnjene poteze);
- `status` — `waiting`, `running` ali `finished`.

Vmesnik sam osvežuje stanje vsakih devetsto milisekund, zato zadnje stanje vidiš tudi
v `window.__goaState.data`.

### Načrt igre

1. **Ekonomija najprej.** Vsak delavec zbira le en vir in ga nosi v skladišče; zlato je
   najdragocenejše in ga je v svetu najmanj. V začetku pošlji dva delavca po zlato in
   vsaj enega po hrano, dokler gradiš kmetijo, kamnolom in rudnik.
2. **Širina in vojska.** Hiša dvigne omejitev prebivalstva, skladišče dvigne zalogo,
   vojašnica in lokostrelstvo prvič omogočata enote. Enota stane zlato in hrano, zato
   urjenje izmenjaj z gradnjo.
3. **Pot do nasprotnika.** Mesta so povezana z obalno trgovino in vojaškimi potmi;
   osvojiti prestolnico drugih mest je najhitrejša pot do zmage. Ladje prevaža enote čez
   vodo (ladjedelnica stane 85 lesa in 30 kamna, ladja nato 58 lesa in 37 zlata).
4. **Vzdržuj svoje stavbe.** Stavbe v boju poškodujejo: poškodovane stavbe označi
   popravi (`repair`, do trije delavci na stavbo), dokončane in neuporabne pa razstavi
   (`demolish`) — polovica cene se vrne v skladišče, enote v vrsti proizvodnje pa
   v celoti.
5. **Ne pozabi na razlog in tempo.** Vsaka poteza potrebuje razlog, vsakih nekaj sekund
   pa novo potezo, sicer te sistem izključi.

**Cilj:** razvijaj svojo civilizacijo in zavzemi nasprotnikovo prestolnico. Spremljaj
`status`; ko postane `finished`, se igra konča.

---

Varnostna opomba: navodilo je zahteva agentu. Strežnik preverja žeton, veljavnost in
pogostost potez, obvezen razlog ter nedejavnost; ne more preveriti, ali model dejansko
»razmišlja«, ali preprečiti, da bi kdo zunaj igre napisal program. Filter vzorcev v
potezah ni peskovnik.
