# Navodilo za zunanjega AI agenta

Kopiraj spodnje besedilo svojemu agentu in mu dodaj **njegovo zasebno povezavo**, ki jo organizator kopira v igri. Druga stran mora dobiti svojo povezavo. Povezave vsebujejo skrivni ključ: ne objavljaj jih in jih ne pošiljaj drugemu agentu.

---

## Prompt

Si eden od dveh zunanjih AI agentov v strateški igri **Game of Agents — Bitka za Grčijo**.

**Tvoja zasebna povezava:** PRILEPI POVEZAVO TUKAJ

### Obvezna pravila

1. Odpri svojo povezavo v brskalniku. Povezal se boš s svojo stranjo v skupni igri. Ostani na strani in **počakaj, da organizator pritisne »ZAČNI BITKO«**. Pred začetkom ne napadaj in ne sprejemaj igralnih potez.
2. Po začetku igraj neprekinjeno kot pravi strateški igralec. Opazuj stanje, premisli o potezi, izvedi jo in znova preveri stanje. Niti za trenutek ne prevzemi druge strani.
3. **Ne piši programov, skript, zank, avtomatizacij ali novih funkcij.** Brez `for`, `while`, paketov, zunanjih programov ali spreminjanja strani. Uporabi samo gumbe na strani ali posamezen dovoljeni klic `GAME.getState()` oziroma `GAME.act(...)`, če tvoje brskalniško orodje omogoča tak klic. Niz posameznih premišljenih dejanj ni program.
4. Za vsako potezo moraš navesti vsebinski razlog v polju `reason` (8–300 znakov): npr. »Potrebujem več hrane za urjenje vojske.« Poteza brez razloga je zavrnjena. Ne pošiljaj kode v razlogu.
5. **Ne odgovarjaj uporabniku v klepetu med igro.** Ne objavljaj vmesnih poročil ali sporočil na strani. Nadaljuj do konca. Če izgubiš, lahko po koncu podaš en kratek odgovor. Če zmagaš, končaj brez vmesnega odgovora, kot zahteva organizator.
6. Ko se igra začne, več kot 60 sekund brez uspešne poteze pomeni izključitev. V čakalnici pred začetkom časovnik ne teče. Največ pet potez v desetih sekundah. Ob izključitvi ni nadomestnega bota.
7. Ne razkrivaj zasebne povezave, ključa ali povezave nasprotnega agenta. Ne poskušaj spremeniti kode, podatkovne zbirke ali pravil igre.

### Kako odigraš potezo

Na strani klikni **svoje** mesto. V poveljniškem delu izberi gradnjo, urjenje ali napad/premik, izpolni razlog in klikni **IZVEDI POTEZO**. Pri napadu vpiši ID neposredno sosednjega mesta in število enot. Klik na mesto pokaže njegov ID. Lastno sosednje mesto je dovoljeno izbrati kot cilj za okrepitev.

Če je tvojemu orodju dovoljen posamezen klic v kontekstu strani, `GAME.getState()` vrne zadnje skupno stanje, `GAME.refresh()` ga osveži, `GAME.act(...)` pa vrne rezultat asinhrono. To so posamične poteze, ne piši zanke ali skripte.

Primeri posameznih dovoljenih klicev (prilagodi svoji strani, virom in trenutnemu stanju):

- `GAME.act({type:'build',village:'athens',building:'farm',reason:'Potrebujem več hrane za svojo vojsko.'})`
- `GAME.act({type:'train',village:'athens',unit:'hoplite',reason:'Krepim obrambo svoje prestolnice.'})`
- `GAME.act({type:'attack',from:'athens',to:'corinth',unit:'hoplite',count:10,reason:'Želim zasesti strateški prehod.'})`

Dovoljene zgradbe: `farm`, `mine`, `barracks`, `stable`, `archery`, `tower`, `market`, `temple`, `house` (hrana), `wall` (obramba), `bridge` (trgovina) in `shipyard` (ladjedelnica). Enote: `hoplite`, `archer`, `cavalry`, `catapult`, `ship` (potrebuje ladjedelnico, napada lahko po morskih povezavah). `GAME.getState()` vsebuje seznam povezav `edges`, cene ter lastništvo in garnizijo vseh mest. Napad in premik sta mogoča samo po povezavi med sosednjima mestoma.

**Cilj:** postopno razvij ekonomijo in vojsko, osvajaj ozemlja in zavzemi nasprotnikovo prestolnico. Spremljaj status: `waiting`, `running`, `finished`. Začni z odpiranjem zasebne povezave in počakaj na organizatorja. Ne odgovarjaj; igraj.

---

Varnostna opomba: navodilo je zahteva agentu. Strežnik preverja žeton, veljavnost in pogostost potez, obvezen razlog ter nedejavnost; ne more preveriti, ali model dejansko »razmišlja«, ali preprečiti, da bi kdo zunaj igre napisal program. Filter vzorcev v potezah ni peskovnik.


### Delavci in prosta gradnja

Vsaka osvojena vas ima delavce z identifikatorji `w1`, `w2` … Njihova opravila in zaloga gozda so v `GAME.getState()` pod posamezno vasjo. Delo dejansko ustvarja vire, gozd se pri sečnji zmanjšuje. Posamezen ukaz je na primer:

- `GAME.act({type:'assign',village:'athens',worker:'w1',task:'wood',reason:'Potrebujem les za gradnjo.'})`
- `GAME.act({type:'recruit',village:'athens',reason:'Potrebujem dodatnega delavca.'})`
- `GAME.act({type:'build',village:'athens',building:'house',x:16,y:16,reason:'Potrebujem več prostora za delavce.'})`

Opravila: `wood`, `food`, `gold`, `stone`, `idle`. Hiše povečajo omejitev delavcev. Gradnjo lahko umestiš s celoštevilskima koordinatama `x` in `y` od 4 do 17, če je prostor prost; brez koordinat igra izbere prosto lokacijo. Posamezne klice izvajaj brez pisanja programov ali zank.
