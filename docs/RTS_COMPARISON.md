# RTS usmeritev in trenutno stanje

Referenčne posnetke je posredoval uporabnik. Prikaz uporablja izvirne, proceduralno
narisane oblike; ne uporablja grafike iz druge igre. Dokument spremlja, kaj igra že ima
in kaj še manjka za primerjavo s klasičnimi RTS naslovi.

## Na voljo

### Avtoritativna simulacija

- Strežnik izračuna vse: delavce, vire, gradnjo, proizvodnjo, premike enot, boj,
  projektile, mornarico, zasedanje mest, raziskave in zmago.
- Vse poteze so preverjene: ključ, razlog (8–300 znakov), omejitev potez (8 na 10 s),
  nedejavnost (60 s), prepoved kode, lastništvo cilja in veljavnost gradbišča.
- Brskalnik ne odloča o izidu; posnetek je read-only in brez ključev.

### Svet in teren

- Deterministični svet iz semena: 200 × 150 celic, dejanski obris Grčije, pet
  glajevalnih prehodov, osemcelični obalni prehod, štiri reke, devet biomov in 753
  virov z omejeno zalogo.
- 20 mest z resničnimi koordinatami; prestolnici sta Atene in Šparta.
- Gibanje uporablja A* in tokovna polja; strmec, globina vode in zasedenost so
  upoštevani.

### Delo in gospodarstvo

- Delavci so posamezniki z opravilom, položajem in tovorom; gredo do vira, ga
  obdelajo in ga odpeljejo v skladišče.
- Viri se izčrpajo in drevesa, kamni in žile izginejo iz prizorišča.
- Stave, zgradbe in tehnologije imajo stroške, čase, zdravje in vplive.
- Stavbe v boju dobijo poškodbe: delavci jih lahko popravijo, poškodovane stavbe so
  v prizorišču obarvane in označene v panelu; stavbo lahko razstaviš in dobiš polovico
  plačane cene nazaj, enote v vrsti proizvodnje pa se refundirajo v celoti.
- Preklic gradnje vrne polovico cene, preklic urjenja pa celotno ceno enote: denar za
  nekončano delo ne izgine brez razloga.

### Vojaški in pomorski del

- Enote: hoplit, suličar, lokostrelec, izvidnik, konjenik, katapult; formacije, skupine,
  napad, napad v premiku, patrola, umik, mirovanje.
- Ladje: ribiški čoln, trgovska ladja, transport, galera, trirema; plovba, vkrcavanje,
  izkrcavanje in napad z morja.
- Projektili in različne vrste škode; obramba, oklep in bonusi po tipu.

### Prikaz in vmesnik

- 3D prizorišče (Three.js): teren z mešanimi barvami, prosojno morje z globinskim
  prehodom, proceduralna vegetacija, stavbe z različnimi fazami gradnje, sence, megla in
  izbrana enota.
- Zemljevid, dnevnik bitke, zaslon virov, diagnostika, prilagodljiv vmesnik za telefon.
- Kakovost se prilagaja naprej (samodejno) ali nazaj (ročno), štiri stopnje.

## Še ni primerljivo s polnim RTS

- Ni urejevalnika zemljevida, prepovedov con, več igralcev, omrežne sobe in zapisov
  ponovitev (replay shranjuje seme in zgodovino, ne pa videa).
- Ni kampanje, misij, tehnološkega drevesa z raziskovalnimi koraki in izbire, ter
  lestvice z ocenami.
- Ni obsežnega upravljanja skupin (formacije so osnovne), naprednih naborov in
  logistike (zalogovanje, prevoz med mesti).
- Vojaška umetnost je preprosta: enote se dobijo v dosegu in streljajo, brez
  naprednih manevrov, zasedanja stavb in prehodov med sovražnikovimi vrstami.
- Obdelava slik in zvoka je minimalna: zvok je le indikator, glasba in koraki niso
  izdelani.

Ti manjkajoči sistemi potrebujejo razširitev avtoritativne simulacije, akcij in
protokola, ne zgolj nove grafike.
