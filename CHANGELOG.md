# Povijest LiveSkipper Tactical Routera

**Stabilna baza za nastavak rada (17.12.2026.): 7.17.4**, commit
`da063142abbe9b75bb9725c9926688e5d0ff88f5` na `main`.
ZIP aktualnog repozitorija nosi isti commit. Ovaj dokument ne mijenja izvršni
kod, polare, spremljene regate ni deployment.

## Izvor istine

Aktivni ulaz je `index.html` → `race-7174-main.html` →
`app-7174.js` → `router-worker-7174.js` (ili izračun u glavnoj niti).
Glavni fizički model je `core-7165.js`. Stariji `README.md` završava na 7.12;
`race.html` i brojne stare numerirane datoteke nisu aktualni multi-race
ulaz. Ne vraćati cijelu stariju ZIP verziju preko novije.

Povijest 7.0–7.12 je sažeta iz postojećeg README-a; 7.13–7.17.4 iz GitHub
commitova i provjere aktivnih modula. Dnevnik nije tvrdnja da su sve stare
poruke ili svi rezultati regata dostupni. Zabilježeni testovi nisu jamstvo
identičnog ponašanja igre.

## 7.17 — aktivna linija

| Verzija | Već implementirano | Commit |
|---|---|---|
| 7.17.4 | Ograničena dorada odabranog Endurance/Adaptive strateškog kursa: kombinacije HDG i vremena okreta, ponovna plovidba kroz prognoze. | `da063142ab` |
| 7.17.3 | Strateške višesatne devijacije na obje strane pravca, do četiri dulje dionice; ponovna provjera plovidbe i gateova. | `4b71bed4d4` |
| 7.17.2 | Adaptive kao opcionalni beta način: slaganje GFS ciklusa, težine dionica/checkpointa i horizonta; fallback ako nema potvrde. | `f900ba33d8` |
| 7.17.1 | Endurance beta uspoređuje istu putanju u aktualnom i prethodnom GFS-u; Race ostaje zadani izbor. | `db2071b0d0`, `2c6f7ad3c0` |
| 7.17.0 | Obavijest o potencijalno bržoj ruti u pozadini; polazište je procijenjeni nastavak postojećeg plana, nije potvrđena telemetrija broda. | `60c79e4899` |

## 7.16 — preciznost, brzina, savjetovanje i usporedba

| Verzija | Već implementirano | Commit |
|---|---|---|
| 7.16.9 | Pojednostavljena usporedba ETA; jedna odabrana ruta na karti. | `7ffdbba1a5` |
| 7.16.8 | Ponovna plovidba stare i usporedba s novom rutom od iste pozicije/vremena, pod istom prognozom. | `2540e6fae2` |
| 7.16.7 | Smart Steering jedina korisnička postavka upravljanja; automatski HDG/TWA, migracija starih TWA postavki. | `b7e5eaf4c7` |
| 7.16.6 | Kompaktni dashboard, precizni izbori i prioriteti savjeta za okret/jedro. | `41fe762a59` |
| 7.16.5 | Cache točnog podudaranja za provjere obale. | `bf1beeb0a2` |
| 7.16.4 | Ograničena taktička dorada za brži ETA, uz stvarnu simulaciju i fallback. | `1e385e83ce` |
| 7.16.3 | Savjet pojedinačnih jedara, ne samo globalni polar. | `b2a79f99d9` |
| 7.16.2 | GRIB wind barbs. | `66d4dc2097` |
| 7.16.1 | Optimizirani obalni prostorni indeksi i lookahead prognoze. | `ddba1ffb34` |
| 7.16 | Rangiranje vjetra na više horizonata i šira pretraga kandidata. | `2513ec125b`, `8361064e38` |

## 7.13–7.15

| Verzija | Već implementirano | Commit |
|---|---|---|
| 7.15 | Mješoviti HDG/TWA i Auto Sail; ispravak tooltipa za eksplicitno jedro. | `1fba655f8b`, `efec6561e5`, `a9d5fb95a6` |
| 7.14 | Validirani opcionalni lokalni WASM reference model; pohrana i ponovna uporaba kroz tabove/reload. Nije dokaz da je referenca učitana u svakom pregledniku. | `8da008c7c8`, `e10e59582e` |
| 7.13 | Pretraga cjelobrojnih kurseva na gateu, Foil MAX pojedinačna interpolacija jedara prije odabira maksimuma, adaptivno rangiranje prolaza. | `01fd2b563e`, `c858834a14`, `08b73858b2` |

## 7.0–7.12 (povijesne značajke; ne uvoditi ponovno)

- 7.0: fizičko rutiranje, vjetar, polari, regate, karta, izvoz i osnovne taktičke mogućnosti.
- 7.1: promjena layouta bez promjene jezgre.
- 7.2: fizička stabilizacija kursa, jedna odabrana ruta, jasni hover podatci.
- 7.3: kalibracija globalnih polara Class40, IMOCA 2018 i Foil MAX na dostavljenim podacima.
- 7.4: manje komandi, razlika zadanog HDG/TWA i prognoziranog headinga.
- 7.5: stvarna optimizacija pristupa gateu, opcija na parcijalnoj ruti.
- 7.6: slobodan kontinuirani prolaz A–B i pogled prema sljedećoj oznaci.
- 7.7: više kandidata prolaza, stabilizacija zaključanog TWA, dijagnostički JSON.
- 7.8: ispravni defaulti srednjih gateova; eksplicitni fiksni A/B ostaju mogućnost.
- 7.9: lokalna ponovna plovidba, ne kozmetičko zaglađivanje.
- 7.10: brži Turbo i vraćena isprekidana referentna linija preko središta gateova.
- 7.11: adaptivna preciznost i provjera fizički odjedrenih stabilnijih komandi.
- 7.12: stvarna krivulja zaključanog TWA; potpisani TWA i promjenjiv HDG.

Napomena: nazivi starih korisničkih opcija nisu nužno jednaki aktualnim.
Povijesni detalji i raniji testovi nalaze se u README-u.

## 7.18 — samo eksperiment, nije objavljena verzija

Grana `router-718-experimental` (`d234f80621f1c465bd08b7d61de523492689e906`).
U odnosu na 7.17.4 mijenja samo dvije linije u
`strategic-neighborhood-7174.js`: do 24 umjesto 12 pokušaja, vremenska
odstupanja ±1/5/10/15 minuta i povezane promjene ±1°/±5 minuta
ispituju se prije postojećih pomaka za sate. Granica do 24 kandidata i
kooperativni budžet 8 s ostaju jednaki. Nije čvrsta garancija ukupnog vremena.

Nije izmijenjena jezgra Race, polar, kopno, GFS ni karta. Zbog redoslijeda i
budžeta novi kratki pokušaji mogu istisnuti stare grublje pokušaje. Stari
test granice 12 očekivano pada; dijagnostička kopija s granicom 24 prolazi.
U dva sintetička testa VOR65/MOD70 nije demonstriran brži završetak, a
lokalna dorada je sporija. Vidi REGRESSION.md. Bez mergea i bez objave.

Postoji i odvojena grana `test/strategic-neighborhood-7174`
(`889dc32755df7c193a95ba733cbdc3cac1f9e9cd`), divergentna od maina;
ne spajati je bez zasebnog pregleda.
