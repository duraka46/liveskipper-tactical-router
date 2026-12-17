# Plan daljnjeg razvoja — stabilna baza 7.17.4

Cilj: kompetitivan neovisan router za virtualno jedrenje, s preciznim
vremenima, stvarno provedivim komandama i bez nepotrebnih cik-cakova.
Ovo je plan, ne promjena algoritma.

## Pravila koja se ne smiju izgubiti

- Ne prepisivati 7.17.4 starim ZIP-om. Raditi s točnog commita, u novoj
  eksperimentalnoj grani; dokumentirati svaki patch i njegov razlog.
- Ne usporavati simulaciju izmišljenom penalizacijom tack/gybe ili promjene
  jedra. Potrebni okret mora ostati moguć; među usporedivim odjedrivim
  putanjama preferirati manje nepotrebnih manevara.
- Nikada ne zaglađivati samo crtež. Nova vizualna putanja mora proizlaziti iz
  novih stvarnih komandi; zadani HDG je stalan, zaključani potpisani TWA
  zadržava kut prema vjetru, a stvarni HDG može se mijenjati.
- Slobodni gate = cijela linija A–B; optimizirati dolazak i izlaz prema
  sljedećem gateu, ne nametati najbližu bovu, sredinu ili kraj A/B.
  Eksplicitno fiksni prolaz i zadani smjer ostaju po pravilima regate.
- Bez preskakanja kopna, gateova, horizonta prognoze ili proizvoljnih
  polara. Isprekidana orijentacijska linija nije izračunata ruta.
- Jedna odabrana ruta na karti, različiti kandidati interno. Nastavak rada
  drugog race taba i spremljene postavke ne smiju se pokvariti.
- ETA, lokalno vrijeme i UTC prikaz moraju odgovarati istom timestampu.
  Uvijek odvojiti prognoziranu brzinu od stvarnog mjerenja igre.
- Ne tvrditi da reprodukcija u internom simulatoru dokazuje jednaku
  prognozu, kopno ili fiziku u igri.

## Što radi aktualna verzija

- `core-7165.js`: HDG/TWA simulacija (HDG do 5 min, TWA do 2 min
  internog intervala; odvojeno od koraka pretrage), prognostički sample
  u sredini koraka, gate presjek, obalna maska i plovidba po polarima.
- `precision-716.js`, `stability-716.js`, `twa-holds-716.js`,
  `tactical-refine-7164.js`: dorade stvarno plovljivih komandi,
  stabilizacija i provjera ETA, bez zaglađivanja crteža.
- `reference-714.js`: opcionalna validirana lokalna referenca; provjeriti
  stanje učitavanja prije usporedbe polara. Sedam klasa brodova već postoji.
- `strategic-search-7173.js`: simetrično pretraživanje većih strateških
  odstupanja na duljim dionicama (minimum 10 h i 65 NM).
- **Race**: zadani način, cilj je najbrži potvrđeni ETA u aktualnom GFS-u
  unutar ograničene pretrage. Nije matematičko jamstvo globalnog optimuma.
- **Endurance**: izbor među provjerenim kandidatima u aktualnom i
  prethodnom GFS-u; minimizira najgori gubitak u scenarijima uz težinu
  sljedećeg gatea. Može svjesno odabrati sporiji ETA u aktualnom GFS-u.
- **Adaptive beta**: Endurance uz slaganje prognoza i checkpoint/horizon
  rangiranje; bez dovoljno potvrde vraća se na obični Endurance ili Race.
  Dva deterministička GFS ciklusa nisu prognozna probabilistička ansambl
  metoda. U aplikacijskom fallbacku može ostati brža provjerena strateška
  Race varijanta iz aktualnog GFS-a.
- `strategic-neighborhood-7174.js`: samo drugi stupanj Endurance/Adaptive
  dorade odabranog višesatnog prvog strateškog HDG lega (najmanje 2 h,
  najmanje dva targeta, puna ruta, nije zaključani TWA). Nije univerzalni
  optimizator za svaki okret ili svaku regatu.
- `route-compare-7168.js`, `route-alert-7170.js`: valjana usporedba ETA
  i pozadinska obavijest; obavijest prema aktualnom GFS-u i procijenjenoj
  poziciji plana, ne automatsko upravljanje brodom.

## Redoslijed rada

1. **Zamrznuti bazu:** sačuvati SHA, ugovorene funkcije i pokrenuti
   [REGRESSION.md](REGRESSION.md). Na istim ulazima sačuvati izlaze i vrijeme
   izvođenja. Ponoviti eksplicitno Race/Endurance/Adaptive i worker/fallback.
2. **Najprije preciznost modela:** usporedba planirane i stvarne pozicije,
   TWA, HDG, BSP, TWS/TWD i jedra na istim vremenima i koordinatama. Prioritet
   Foil MAX 25–40 kn, VOR65, MOD70, Class40 slab vjetar; ne mijenjati globalni
   faktor na temelju jednog odstupanja. Provjeriti referentni model i GFS ID.
3. **Testirati eksperiment 7.18:** isto početno stanje, GFS, gateovi,
   postavke i brod. Usporediti fizičke komande i ETA, ne samo broj kandidata.
   Uključiti realne spremljene VOR65/MOD70 regate, ne samo umjetni vjetar.
   Trenutačni sintetički test ne opravdava zamjenu 7.17.4.
4. **Ako iskustvo pokaže korist**, testirati rezervirane odvojene budžete
   za grubu i minutnu doradu (da 7.18 ne istisne izvorne pokušaje). Ovo
   je prijedlog, nije implementirano. Uvijek zadržati prethodni potvrđeni
   kandidat i check ponovne plovidbe.
5. Zasebno analizirati zig-zag metrike, gateove i vrijeme izvođenja na
   kratkim/srednjim/dugim regatama. Ne vraćati strogu zabranu manevara i
   ne dodavati bez dokaza već implementirane funkcije.
6. Tek kad testovi i ponovljive regate pokazuju korist, predložiti novu
   verziju s popisom stvarnih razlika. Bez automatskog mergea/deploymenta.

## Podaci za realne testove

Debug JSON + CSV **iste rute** i odgovarajući game plan/screenshot ili
telemetrija, klasa/jedro, race strategy, kvaliteta, korak, polazak u UTC,
GFS run ID i vrijeme, stvarne koordinate s ispravnim predznakom (W/S
negativni). Ako uspoređujemo novu povijesnu prognozu treba i prethodni
ciklus/prethodno arhivirani forecast. Za ispitivanje modela trebaju
stvarni game uzorci ili lokalna validirana referenca, ne samo plan rutera.

Za VOR65 i MOD70 korisnik je ranije spomenuo dostavljene izvoze, ali nisu
pronađeni u trenutačno dostupnom ZIP-u i lokalnim ulazima za ovu reviziju.
Ne predstavljati umjetne testove kao rezultate tih stvarnih regata.
