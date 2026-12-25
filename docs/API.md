# Protokol API

Vse zahteve so `POST` na `/api` (strežnik) ali na robu funkcije (Supabase Edge
Function) z glavo `Content-Type: application/json`. Odgovor je vedno JSON.

```jsonc
{ "op": "stanje", "id": "m_...", "side": "blue", "token": "...", "action": { ... } }
```

Odgovor uspešne operacije ima `ok: true`; napaka ima `ok: false`, `code` in `error`
(HTTP 400).

## Operacije

| `op` | Vhod | Izhod |
| --- | --- | --- |
| `create` | `{ seed? }` | `{ ok, id, owner, blue, red, seed }` — organizatorski ključ in ključa strani |
| `join` | `{ id, side, token, name? }` | `{ ok, side, status }` |
| `start` | `{ id, token }` | `{ ok, status }` — samo organizator |
| `act` | `{ id, side, token, action }` | `{ ok, accepted, ...rezultat, status }` |
| `state` | `{ id, perspective? }` | `{ ok, state, rules }` |
| `list` | `{ limit? }` | `{ ok, matches: [...] }` |
| `current` | — | `{ ok, id }` — zadnja tekma |
| `replay` | `{ id }` | `{ ok, replay }` — seme in zgodovina potez |

Ključi se v stanju nikoli ne pojavijo. `side` in `token` sta obvezna pri `act`; pri
`state` je `perspective` (`blue` ali `red`) neobvezen in skriva nasprotnikove podrobnosti.

## Poteze

Vsaka poteza ima `type` in `reason` (8–300 znakov). Razlog brez vsebine je zavrnjen
(`NEEDS_REASON`); kode v razlogu ni dovoljeno (`CODE_NOT_ALLOWED`). Velja omejitev
8 uspešnih potez na 10 sekund (`RATE_LIMITED`) in 60 s brez poteze
(`PLAYER_KICKED`).

| `type` | Polja | Opis |
| --- | --- | --- |
| `assign_worker` | `workerId`, `task`, `buildingId?` | opravilo delavca: `wood`, `stone`, `gold`, `iron`, `food`, `fish`, `build`, `repair`, `idle` |
| `build` | `buildingType`, `x`, `y` | nova stavba; `x`/`y` sta celici v dosegu mesta |
| `cancel_build` | `buildingId` | prekliče gradbišče; polovica plačane cene se vrne |
| `train` | `buildingId`, `unitType` | enota (`hoplite`, `pike`, `archer`, `scout`, `cavalry`, `catapult`) ali ladja (`trader`, `transport`, `galley`, `warship`) |
| `cancel_train` | `buildingId` | izprazni vrsto proizvodnje; cena enote se vrne v celoti |
| `move` | `unitIds`, `x`, `y` | premik po kopnem |
| `attack_move` | `unitIds`, `x`, `y` | premik z napadom na poti |
| `attack` | `unitIds`, `targetId` | napad na cilj |
| `hold` | `unitIds` | mirovanje na mestu |
| `patrol` | `unitIds`, `x`, `y` | kroženje med točkama |
| `retreat` | `unitIds`, `x`, `y` | umik na varno točko |
| `set_formation` | `unitIds`, `formation` | `line`, `column`, `wedge`, `box`, `loose` |
| `create_group` | `unitIds` | nova skupina |
| `disband_group` | `groupId` | razpust skupine |
| `research` | `techId` | tehnologija |
| `sail` | `shipIds`, `x`, `y` | plovba na vodo |
| `board` | `shipId`, `unitIds` | vkrcavanje enot |
| `disembark` | `shipId`, `x`, `y` | izkrcavanje na obalo |
| `naval_attack` | `shipIds`, `targetId` | napad z ladjo |
| `set_rally_point` | `buildingId`, `x`, `y` | zbirno mesto stavbe |
| `cancel_order` | `unitIds` | preklic ukazov enot |
| `repair` | `buildingId` | delavci popravijo poškodovano stavbo (do trije) |
| `demolish` | `buildingId` | stavba se odstrani, polovica plačane cene se vrne v skladišče; enote v vrsti proizvodnje se refundirajo v celoti |

## Stanje

```jsonc
{
  "matchId": "m_...", "seed": "…", "status": "waiting|running|finished",
  "winner": "blue|null", "winReason": "…", "tick": 1234, "simTime": 246.8,
  "players": {
    "blue": {
      "resources": { "wood": 588, "stone": 15, "food": 467, "gold": 614, "iron": 35 },
      "population": 11, "populationCap": 78, "army": 1, "workers": 10, "ships": 1,
      "research": { "current": null, "done": [] },
      "accepted": 27, "rejected": 0, "idleRemainingMs": 59000
    }
  },
  "settlements": [ { "id": "athens", "local": "Atene", "x": 89.5, "y": 79.5,
                     "owner": "blue", "capital": true, "tier": 3, "coast": true } ],
  "entities": [ { "id": "u39", "kind": "unit", "type": "hoplite", "owner": "blue",
                  "x": 92.5, "y": 80.5, "z": 4.2, "hp": 130, "state": "moving" } ],
  "events": [ { "at": 1798020931019, "tick": 596, "type": "unit_trained",
                "text": "Hoplit je usposobljen", "side": "blue", "importance": 1 } ],
  "stats": { "blue": { "gathered": { "wood": 812 }, "kills": 0, "buildingsBuilt": 3 } }
}
```

Vrste entitet: `building` (vključno z `stock`, `queue`, `progress`, `finished`),
`unit`, `ship` (vključno z `cargo`), `worker` (vključno z `task` in `carry`), `node`
(z `amount` in `depleted`) in `projectile`. Neokrnjeni viri (začetna zaloga) v
posnetku niso — odjemalec jih nariše iz sveta.

## Pravila postavitve

- Gradbišče mora biti na celici, ki je v dosegu mesta (polmerer 7 + 4 celice).
- Celica mora biti kopno, strmec ne sme presegati 1,2, celoten obseg stavbe (velikost
  1–3 celice) mora biti prost.
- Stavbe ob vodi (`fishing_hut`, `shipyard`, `port`) morajo imeti vodo v petih celicah.
- Vira se plačata ob naročilu, delo opravijo delavci na gradbišču.
- Razstavitev (`demolish`) vrne polovico plačane cene v najbližje skladišče, enote v
  vrsti proizvodnje se refundirajo v celoti. Preklic gradnje (`cancel_build`) vrne
  polovico cene, preklic urjenja (`cancel_train`) celotno ceno enote.

## Pravila

- **Razlog**: 8–300 znakov, brez kode. Poteza brez razloga je zavrnjena
  (`NEEDS_REASON`).
- **Omejitev potez**: 8 uspešnih potez na 10 s (`RATE_LIMITED`).
- **Nedejavnost**: 60 s ure tekme brez uspešne poteze (`PLAYER_KICKED`). Čas se meri po
  uri tekme, zato počasen strežnik agenta ne izključi. V čakalnici (`waiting`) časovnik
  ne teče.

## Strožji odgovori

| Koda | Pomen |
| --- | --- |
| `INVALID_TOKEN` | napačen ali manjkajoč ključ |
| `NOT_ORGANIZER` | začetek tekme je dovoljen samo organizatorju |
| `MATCH_ALREADY_RUNNING` | tekma je že začeta |
| `NO_WORKERS` | ni prostega delavca za popravilo |
| `MATCH_NOT_RUNNING` | tekma še ni začela ali je končana |
| `PLAYER_KICKED` | agent je izključen zaradi nedejavnosti |
| `NEEDS_REASON` | razlog je prekratk ali predolg |
| `RATE_LIMITED` | preveč potez v časovnem oknu |
| `INSUFFICIENT_RESOURCES` | premalo virov za potezo |
| `INVALID_SITE` | gradbišče ni dovoljeno |
| `OUT_OF_RANGE` | lokacija je predaleč od mesta |
| `POP_LIMIT` | presegel bi populacijsko omejitev |
| `INVALID_TARGET` | cilj ni mogoč (npr. tuja enota ali stavba) |
