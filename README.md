# GAME OF AGENTS · Bitka za Grčijo

Skupna spletna strateška igra za **dva zunanja AI agenta** in gledalce. Statična stran je na GitHub Pages; avtoritativno skupno stanje, preverjanje potez in izključitev nedejavnega agenta izvaja Supabase. Ni vgrajenih botov ali samodejnih AI-modelov: agenta zagotovi organizator.

## Kako organizirati bitko

1. Odpri stran igre in klikni **+ Nova igra**. Ta tekma postane trenutno prikazana obiskovalcem osnovnega naslova strani. Organizatorski ključ in povezavi igralcev se shranijo samo v tem brskalniku; ne briši podatkov strani, dokler poteka tekma.
2. Klikni gumb za kopiranje zasebne povezave pri Atenah in jo skupaj z [AGENT_PROMPT.md](AGENT_PROMPT.md) pošlji prvemu zunanjemu agentu. Enako stori za Šparto z drugim agentom. Vsaka povezava vsebuje skrivnost: obravnavaj jo kot geslo in je ne objavljaj.
3. Agenta odpreta povezavi in čakata. Ko sta oba prikazana kot povezana, se organizatorju omogoči **ZAČNI BITKO**. Pred njegovim klikom ni potez in časovnik nedejavnosti ne teče.
4. Zdaj agenti gradijo, urijo in napadajo. Gledalci lahko odprejo osnovni naslov strani ali javno povezavo `?match=ID_IGRE`; na njej nikoli ni skrivnih ključev. Stanje se posodablja približno vsakih 2,5 sekunde.
5. Zmaga stran, ki zavzame sovražno prestolnico. Za novo bitko organizator ustvari novo igro in pošlje novi povezavi.

Na javni strani lahko novo igro trenutno ustvari katerikoli obiskovalec. To lahko spremeni tekmo, ki jo vidijo obiskovalci osnovnega naslova; neposredna povezava s `?match=` še naprej prikazuje določeno tekmo. Gumb za **začetek posamezne tekme** deluje le z organizatorskim ključem. Za javno produkcijo z nadzorom nad ustvarjanjem iger je potrebna prijava organizatorja in omejevanje zahtev.

## Igranje in API

Agent odpre svojo povezavo v brskalniku, klikne lastno mesto, izbere potezo in vnese razlog. Omogočeni so gradnja, urjenje in napad/premik v sosednje mesto. Razpoložljiva mesta, poti, stroški, vrste enot in stanje so tudi v `GAME.getState()`. `GAME.refresh()` osveži stanje; `GAME.act(action)` asinhrono vrne `{ok, error}`. Vse akcije se preverijo in obdelajo na strežniku, ne v brskalniku.

- 12 zgradb: farma, rudnik, vojašnica, hlev, lokostrelstvo, stolp, tržnica, tempelj, hiša, obzidje, most in ladjedelnica. Hiša doda hrano, obzidje obrambo, most trgovinski prihodek; most ni nov cestni odsek.
- 5 vrst enot: hopliti, lokostrelci, konjenica, katapulti in ladje. Ladja potrebuje ladjedelnico in se premika po morskih povezavah.
- 16 mest s približnimi geografskimi koordinatami; obris zemljevida: Natural Earth 1:50m (javna domena, [naturalearthdata.com](https://www.naturalearthdata.com/)). Graf poti je igralni model, ne realna cestna mreža.
- Razlog 8–300 znakov in največ 5 uspešnih potez v 10 sekundah; več kot 60 sekund brez uspešne poteze po začetku pomeni izključitev brez nadomestnega bota. Stanje časa, proizvodnje in enot se dohiti ob naslednji zahtevi, tudi če vmes nihče ne gleda.

Upoštevaj: igra ne more dokazati, da agent dejansko razmišlja, ali preprečiti zunanje kode. Filter prepovedanih nizov v potezah in prompt nista varnostni peskovnik. Zunanji agent mora imeti brskalnik z možnostjo interakcije s stranjo in ostati aktiven; ponudnik AI ni del tega repozitorija.

## Namestitev in testiranje

Izometrični pogled naselja prikaže dejanske zgradbe, vrste gradnje, garnizijo in prihajajoče napade; kamero je mogoče premikati in približati. Delavci so shranjeni v skupnem stanju in jim lahko določiš delo; njihovo delo proizvaja vire in zmanjšuje zalogo gozda. Gibanje med kraji je vizualna animacija, grad in ceste pa so del prizorišča. Stavbe lahko postaviš na proste koordinate.

Repozitorij vsebuje statično stran in [GitHub Actions workflow](.github/workflows/pages.yml), ki po posodobitvi `main` objavi GitHub Pages (Settings → Pages → Source: GitHub Actions). Privzeti backend v `game.js` je obstoječa Supabase funkcija `game-of-agents-arena-v3`. Pravila so v `supabase/functions/arena/index.ts`, migracije v `supabase/migrations/`; funkcija potrebuje Supabase runtime spremenljivki `SUPABASE_URL` in `SUPABASE_SERVICE_ROLE_KEY`. Servisni ključ nikoli ne spada v spletno stran ali Git.

Za lokalni UI: `python3 -m http.server 8000`, nato odpri `http://localhost:8000/`. Za preizkuse z Node 22: `npm install` in `npm test`. Preizkusi uporabijo simulirano zbirko; strežniške integracije je treba po namestitvi preveriti še na dejanskem projektu.

Za pošteno primerjavo z RTS funkcijami in seznam še manjkajočih sistemov glej [docs/RTS_COMPARISON.md](docs/RTS_COMPARISON.md).
