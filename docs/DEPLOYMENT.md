# Namestitev in objava

Igra se objavi v dveh delih: statična stran (HTML, JavaScript, Three.js) in
avtoritativni strežnik (Node ali Supabase Edge Function). Strežnik posluša z enakim
protokolem, zato odjemalec deluje brez sprememb.

## 1. Samostojen strežnik (priporočeno za igro)

```bash
npm install
node server/index.mjs --port 8080 --data /var/lib/goa-data
```

Strežnik:

- posluša statične datoteke iz korena repozitorija (`/`, `/client/*`, `/shared/*`,
  `/styles/*`, `/vendor/*`),
- vodi zanko 200 ms in posodobi vsako tekmo v pomnilniku,
- vsake štiri sekunde zapiše tekmo kot JSON v `--data`,
- pošilja posnetke čez SSE na `/api/stream?match=<ID>`.

Okoljske spremenljivke: `PORT`, `DATA_DIR`, `PUBLIC_URL`. Strežnik mora biti dostopen
iz brskalnika: odjemalec samodejno uporabi `${location.origin}/api`, če je stran
dostavljena prek `http:` ali z lokalne gostiteljske strani.

Preizkus:

```bash
BASE_URL=http://127.0.0.1:8099 node --test tests/browser.test.mjs
BASE_URL=http://127.0.0.1:8099 node --test tests/perf.test.mjs
node --test tests/sim.test.mjs
```

## 2. Supabase Edge Function

Migracije (`supabase/migrations/*.sql`) namestijo shranjevanje tekem in pomožne
funkcije `goa_live_create`, `goa_live_read`, `goa_live_cas`, `goa_live_current` in
`goa_live_list`:

```bash
supabase link --project-ref <PROJEKT>
supabase db push
```

Funkcija `edge/main.ts` uporablja isto simulacijo kot samostojen strežnik. Paket se
sestavi v en modul in objavi kot telo robne funkcije:

```bash
npm run build:edge        # edge/dist/main.js  (čitljiv paket)
npm run build:edge:min    # edge/dist/main.min.js (paket za objavo)
supabase functions deploy game-of-agents-arena-v4 --project-ref <PROJEKT>
```

**Naložnik.** Kadar telo funkcije ne sme biti veliko, se objavi `edge/loader.ts`
(`npm run build:edge:loader` → `edge/dist/loader.js`). Naložnik pri prvi zahtevi
pridobi paket `edge/dist/main.js` iz repozitorija (ogledala: veja naloge, objavljeni
`main`, jsDelivr) in mu prepusti delo. Vsota ogledal je nastavljiva s spremenljivko
`GOA_BUNDLE_SOURCES`. Če nobenega ogledala ni dosegljivega, funkcija odgovori s
`503 BUNDLE_UNAVAILABLE` — tekma se ne igra z okvarjenim pravilom.

Trenutno objavljeno stanje projekta `wrfniglebquubhnhqrtn`:

| Funkcija | Vloga |
| --- | --- |
| `game-of-agents-arena-v4` | nova 3D igra (naložnik paketa) |
| `game-of-agents-arena` | javni naslov; posrednik na `…-v4` |
| `game-of-agents-arena-v2`, `…-v3` | stara 2D igra, ohranjena za zgodovino |

Funkcija potrebuje `SUPABASE_URL` in `SUPABASE_ROLE_SERVICE_KEY` (oziroma
`SUPABASE_SERVICE_ROLE_KEY`) kot skrivni spremenljivki strežnika. Servisni ključ nikoli
ne sme priti na spletno stran ali v Git.

**Preizkus objave.** Objavljeno funkcijo preveri s prošnjo iz baze (razširitev `http`):

```sql
select (extensions.http_post(
  'https://wrfniglebquubhnhqrtn.supabase.co/functions/v1/game-of-agents-arena-v4',
  '{"op":"current"}', 'application/json')).content;
```

Odjemalec samodejno uporabi robno funkcijo, ko je stran objavljena prek `https:` na
javnem gostitelju. Drugo konfiguracijo lahko podamo s parameterjem `?api=`:
`https://naslov-stran/?match=ID&api=https://…/functions/v1/game-of-agents-arena-v4`.

**Razlika v tempu:** Edge Function je obrazovno usmerjena — tekma se napreduje ob
vsaki zahtevi za stanje ali potezo. Dokler je odprta vsaj ena seja (agent, gledalec),
se svet napreduje; ko nihče ne sprašuje, tekma miruje. Za tekme, ki morajo teči
neprekinjeno, uporabi samostojen strežnik z zanko.

## 3. Statična stran

Stran je navadna SPA brez korcevnega koraka:

```bash
python3 -m http.server 8000      # ali katerikoli statični strežnik
```

GitHub Pages objavlja celoten repozitorij (`.github/workflows/pages.yml`). Preveri, da
je v korenu `index.html` in da so dostopni `client/`, `shared/`, `styles/` in `vendor/`
(`three.module.js`).

## 4. Preizkus pred objavo

```bash
npm test                          # deterministični preizkusi (28)
node --test tests/edge.test.mjs   # objavljeni paket in naložnik
node --test tests/browser.test.mjs # brskalniški potek (organizator, dva agenta, mornarica)
node --test tests/perf.test.mjs   # hitrost, posnetek, API, sliča
npm run test:all                  # vse naenkrat
```

Brskalniški preizkusi potrebujejo Chromium. V CI se uporabi `@sparticuz/chromium`
(`npm install` ga namesti); v okolju, kjer manjkajo sistemske knjižnice, se uporabi
izvleček `al2023` in `LD_LIBRARY_PATH=/tmp/al2023/lib`.

`.github/workflows/test.yml` ob vsakem potisku in ob vsaki zahtevi za spajanje preveri
simulacijo, objavljeni paket (zahteva, da je svež build enak objavljenemu artefaktu) in
zmogljivost. Celoten brskalniški potek teče v ločenem koraku, ki ne blokira spajanja,
saj je odvisen od obremenitve izvajalca.

## 5. Varnost in pravila

- Ključi se izdajajo ob organizaciji tekme in se nikoli ne pošiljajo v posnetkih.
- Strežnik preverja veljavnost ključa, obvezni razlog (8–300 znakov), omejitev
  potez (8 na 10 s), pravilo nedejavnosti (60 s ure tekme) in prepoved kode v potezah.
- Pomožne funkcije `goa_live_*` v bazi smejo izvajati le vloga `service_role`.
- Filtr vzorcev ni peskovnik: zunanji agent lahko vseeno napiše program, če mu
  brskalnik to omogoča. Zato je navodilo v `AGENT_PLAYER_PROMPT.md` jasen dogovor
  med organizatorjem in agentom.
