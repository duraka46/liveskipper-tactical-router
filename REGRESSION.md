# Regresijska provjera — 7.17.4 / eksperimentalna 7.18

Datum: 17.12.2026. Lokalno offline izvršavanje, Node v24.24.0, ZIP s
commitom `da063142abbe9b75bb9725c9926688e5d0ff88f5`. Eksperimentalna kopija
razlikuje se od te baze u samo `strategic-neighborhood-7174.js`, prema
grani `router-718-experimental` (`d234f80621f1c465bd08b7d61de523492689e906`).
Nije testiran preglednik uživo niti stvarno jedrenje.

## Rezultati postojećih testova

Iz korijena svake zasebne kopije:

```sh
for f in *.test.mjs; do
  echo "=== $f ==="
  node "$f" || exit 1
done
```

| Test | 7.17.4 | 7.18 eksperiment (nepromijenjeni testovi) |
|---|---|---|
| adaptive-7172.test.mjs | PASS | PASS |
| route-alert-7170.test.mjs | PASS | PASS |
| route-compare-7168.test.mjs | PASS | PASS |
| sail-advice-7163.test.mjs | PASS (693 usporedbe, 7 klasa) | PASS |
| strategic-7173.test.mjs | PASS | PASS |
| strategic-neighborhood-7174.test.mjs | PASS | FAIL (granica 12 pokušaja) |
| tactical-refine-7164.test.mjs | PASS | PASS |
| wind-barbs-7162.test.mjs | PASS | PASS |

Dijagnostički, *samo u privremenoj lokalnoj kopiji testa*, promjena izraza
`extra.tested<=12` u `extra.tested<=24` dala je PASS i za preostale provjere
neighborhooda: neizmijenjeni seed, potvrđeni gateovi, cancel, blokirano kopno,
partial i TWA bypass. To nije ispravka stvarnog testa na GitHubu.
Ne označavati 7.18 kao 8/8 bez kvalifikacije.

Za aktivne app, router worker i alert worker: statički dohvat 38 lokalnih
JS ovisnosti iz import/new URL referenci; nijedna nije nedostajala, sve
su prošle `node --check`. To nije test HTML/DOM-a, mreže ili WASM-a.

## Dodatni usporedni sintetički test

Ovo **nije stvarna regata** ni full-route benchmark. Za obje verzije
koristi se isti fizički model i seed iz strateške pretrage. Samo se
uspoređuje završni neighborhood stupanj na dva umjetna vremenska scenarija.
Svaki kandidat mora imati potvrđenu putanju i oba gatea, a re-ranking
koristi Endurance vremenski score; pojedinačni rezultati odabira ovise
o skupu kandidata. Vrijeme dorade je jedna lokalna izmjera, ne jamči
trajanje u browseru niti uključuje cijelu pretragu i replay.

- Pozicija 0°N, 0°E, gateovi na 5.5°E i 8°E, oba od -0.4 do +0.4°N.
- Polazak 2026-01-01 00:00 UTC, 72 h horizonta.
- Auto Sail, steering auto, simulationSpeed=1, speedFactor=1, bez maske
  kopna (otvoreno umjetno more). Aktualni TWS 15 + clamp(lat×2, -3, 3) kn,
  TWD 220 + 6 sin(elapsed/6h)°; prethodni TWS 14 + isti dodatak,
  TWD 218 + 5 sin(elapsed/6h)°.
- `generateEnduranceDirect`, `searchStrategicRoutes` iz baze generiraju
  zajednički Race/direct kandidat i prvi strateški seed. Izvršiti
  `refineStrategicNeighborhood` u svakoj varijanti, provjeriti nepromijenjen
  seed, granicu 12 odnosno 24, najviše 24 valjanih kandidata i dva gatea.
  Ponovno odjedriti `evaluateEndurance` u oba scenarija, spajati replayane
  redove s redovima za seed/direct, odabrati `rankEnduranceMatrix` uz
  gateWeight=.5, referenceId='seed'. Provjeriti cancel, partial i TWA bypass.

| Klasa/varijanta | Pokušaji / replay kandidati | Gate 1 aktualni (min od starta) | Cilj aktualni (min) | Gate 1 prethodni (min) | Cilj prethodni (min) | Vremenski trošak samo dorade |
|---|---:|---:|---:|---:|---:|---:|
| VOR65 7.17.4 | 12 / 24 | 1213.20 | 1702.01 | 1274.10 | 1799.15 | 1.166 s |
| VOR65 7.18 exp | 24 / 24 | 1211.06 | 1702.35 | 1272.76 | 1800.64 | 1.870 s |
| MOD70 7.17.4 | 12 / 24 | 948.69 | 1351.69 | 1000.78 | 1434.08 | 1.760 s |
| MOD70 7.18 exp | 24 / 24 | 948.69 | 1351.69 | 1000.78 | 1434.08 | 2.777 s |

VOR65: odabir u eksperimentu je oko 2.14 min raniji kod prvog gatea u
aktualnom umjetnom scenariju, ali oko 0.34 min kasniji na cilju; u
prethodnom scenariju oko 1.34 min raniji na gateu, 1.49 min kasniji na cilju.
MOD70: isti odabrani plan i vremena. Lokalno trajanje dorade poraslo je
oko 60% odnosno 58%. Ne generalizirati na sve regate, ne objaviti 7.18
samo zato što nudi više pokušaja. Rezultati nisu potpuna end-to-end
Endurance/Adaptive selekcija.

## Kontrolna lista za sljedeću stvarnu promjenu

| Područje | Provjera | Uvjet prolaza |
|---|---|---|
| Ulaz | Aktivna HTML/JS/worker verzija, race tab, migracija localStorage, reload, postavke | Točna baza, bez gubitka regata |
| Gateovi | Slobodni cijeli A–B, optimum kod B/sredine/A, nastavak prema sljedećem gateu, fiksni način ako izričito zadan, start/cilj, redoslijed i smjer | Stvarni presjek, nijedan preskočen ili izmišljen gate |
| Obala | Tanki otoci, obalni segmenti, blokirane putanje, W/S i antimeridijan | Nijedan nevaljani presjek aktualne maske; ručno usporediti game obalu |
| Fizika HDG | Promjena smjera vjetra uz zaključani HDG | HDG komanda ostaje ista, mijenja se predviđeni TWA |
| Fizika TWA | Rotirajući vjetar, signed TWA, zavoj prema gateu | Kut komande stalan, kurs i nacrt izmijenjeni prema simulaciji |
| Manevri | Broj komandi, tack/gybe, obrnuti veliki okreti unutar 1 h i 5 NM, oštri okreti ≥60° | Nema nepotrebne degradacije; nužni okret ostaje dopušten; bez lažne kazne brzine |
| Polari | Svih sedam klasa, auto i eksplicitno jedro, Foil MAX iznad 25 kn, Class40 slab vjetar, granice tablica, opcionalna referenca | Usporedba s potvrđenim podacima, ne proizvoljno poboljšanje brzine |
| GFS | Isti manifest/run ID, dekodiranje u/v, kutni wrap, iste točke i vrijeme, pri kraju horizonta | Nema ekstrapoliranog lažnog ETA; parcijalni izlaz jasno označen |
| UTC/ETA | Karta, tooltip, CSV i UTC/Europe-Zagreb; ljetno/zimsko vrijeme | Isti timestamp; prikaz lokalnog offseta bez dvostruke konverzije |
| Race | Jednaki ulazi, usporedba s bazom, brzo/normalno/detaljno, worker i fallback | Jedna valjana ruta; nema sporijeg ETA osim jasno obrazložene promjene; mjeriti runtime |
| Endurance/Adaptive | Isti trenutni/prethodni GFS, puni replay, nestali arhiv, partial, cancel | Valjani kandidati i robustni score, provjereni fallback; jasno označiti način |
| UI i upozorenja | Jedna ruta, isprekidana referenca, hover HDG/TWA/BSP/jedro, CSV/JSON; upozorenja bez zamjene plana | Podaci odgovaraju stvarnim simuliranim uzorcima; aktivna regata ostaje |
| Brzina | Tri ili više ponavljanja istih slučajeva, ista mašina, cache stanje dokumentirano | Medijan i sporiji slučajevi; nikad ne skrivati gubitak preciznosti |

Ovo su kriteriji za buduću provjeru, ne tvrdnja da su svi gore navedeni
browser/live testovi već prošli. Za realni replay odvojeno bilježiti
pozicijsku grešku u NM, grešku TWS/TWD, BSP i ETA na svakom gateu/cilju,
broj manevara, GFS ciklus i stanje opcionalnog WASM-a. Za usporedbu
stare/nove rute polazak, koordinate, gateovi, prognoza, mod, jedra i
korak moraju biti identični. Race i Endurance imaju različitu funkciju
rangiranja; ne miješati dobitke ETA s robusnošću.

## Nedostaju stvarni ulazi

U dostupnim lokalnim dijagnostikama pronađeni su stariji Naish Windsurf
(7.7/7.8) i Foil MAX (7.11/7.12) JSON-i, ne VOR65 i MOD70 izvozi.
Za njih trebaju stvarni parovi JSON/CSV i po mogućnosti igra telemetrija.
Ne tvrditi da su stari rezultati ponovno reproducirani iz tih podataka
dok se to stvarno ne izvrši. Stari debug može biti koristan dodatni
regresijski fixture uz provjeru verzije i pokrivenosti crop prognoze.

## Reprodukcija sintetičkog usporednog testa

U roditeljsku mapu dviju zasebnih kopija nazvanih `liveskipper-tactical-router-main` i `experimental` staviti sljedeći sadržaj kao `compare-neighborhood.mjs`, pa pokrenuti `node compare-neighborhood.mjs`. Eksperimentalna kopija mora imati točno navedeni commit.

```js
import assert from 'node:assert/strict';
import {boats} from './liveskipper-tactical-router-main/core-7165.js';
import {generateEnduranceDirect} from './liveskipper-tactical-router-main/endurance-candidates-7171.js';
import {searchStrategicRoutes} from './liveskipper-tactical-router-main/strategic-search-7173.js';
import {makeRouteReference} from './liveskipper-tactical-router-main/route-compare-7168.js';
import {evaluateEndurance,rankEnduranceMatrix} from './liveskipper-tactical-router-main/endurance-7173.js';
import {refineStrategicNeighborhood as stable} from './liveskipper-tactical-router-main/strategic-neighborhood-7174.js';
import {refineStrategicNeighborhood as exp} from './experimental/strategic-neighborhood-7174.js';
const H=3600000,departure=Date.UTC(2026,0,1),gate=lon=>({type:'gate',a:{lat:-.4,lon},b:{lat:.4,lon}});
for (const name of ['vor65','mod70']) {
 const wind=(lat,lon,t)=>({tws:15+Math.min(3,Math.max(-3,lat*2)),twd:220+6*Math.sin((t-departure)/(6*H))});
 const prev=(lat,lon,t)=>({tws:14+Math.min(3,Math.max(-3,lat*2)),twd:218+5*Math.sin((t-departure)/(6*H))});
 const opts={start:{lat:0,lon:0},targets:[gate(5.5),gate(8)],departure,maxTime:departure+72*H,boat:{...boats[name],sail:'auto',simulationSpeed:1,speedFactor:1},wind,steeringMode:'auto',land:null};
 const base=(await generateEnduranceDirect(opts))[0]?.result;
 if(!base){console.log(name,'no base');continue;}
 const scan=await searchStrategicRoutes(base,opts);const seed=scan.candidates.find(c=>c.result.strategic?.leg===0)?.result;
 if(!seed){console.log(name,'no eligible seed',scan.tested,scan.legs);continue;}
 const before=JSON.stringify(seed),scenarios=[{id:'prev',wind:prev},{id:'curr',wind}];
 const initial=await evaluateEndurance([{id:'seed',result:seed},{id:'direct',result:base}],opts,scenarios);assert.ok(initial.ok);
 const outputs=[];
 for(const [label,refine,bound] of [['7.17.4',stable,12],['7.18-exp',exp,24]]){
  const t=performance.now(),result=await refine(seed,opts),ms=Math.round(performance.now()-t);
  assert.ok(result.tested>0&&result.tested<=bound);assert.ok(result.candidates.length<=24);assert.equal(JSON.stringify(seed),before);
  for(const c of result.candidates){assert.ok(makeRouteReference(c.result,opts.targets));assert.equal(c.result.path.filter(p=>p.finished).length,2);}
  const checked=await evaluateEndurance(result.candidates,opts,scenarios);
  const rows=checked.ok?checked.rows:[],rank=rankEnduranceMatrix([...initial.rows,...rows],{gateWeight:.5,referenceId:'seed'});assert.ok(rank.ok);
  const selected=rank.ranked.find(q=>q.id===rank.selectedId);
  outputs.push({label,tested:result.tested,valid:result.candidates.length,replayed:rows.length,ms,selected:selected.id,currentMin:+((selected.scenarios[1].eta-departure)/60000).toFixed(2),previousMin:+((selected.scenarios[0].eta-departure)/60000).toFixed(2),gateCurrentMin:+((selected.scenarios[1].nextEta-departure)/60000).toFixed(2),gatePreviousMin:+((selected.scenarios[0].nextEta-departure)/60000).toFixed(2)});
  assert.equal((await refine(seed,{...opts,cancel:()=>true})).tested,0); assert.equal((await refine(seed,{...opts,steeringMode:'twa'})).tested,0);assert.equal((await refine({...seed,partial:true},opts)).tested,0);
 }
 console.log(JSON.stringify({name,kind:'synthetic only, same seed; candidate neighborhood + replay, not entire routing',outputs}));
}
```
