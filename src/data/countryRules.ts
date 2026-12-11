import type { AdrClassId, ChecklistItem, DriverCountry } from '../types';

export const DRIVER_COUNTRIES: DriverCountry[] = [
  'Nederland',
  'België',
  'Duitsland',
  'Denemarken',
  'Zweden',
  'Noorwegen',
];

export const COUNTRY_TO_TRANSLATOR_LANG: Record<DriverCountry, string> = {
  Nederland: 'en',
  België: 'fr',
  Duitsland: 'de',
  Denemarken: 'da',
  Zweden: 'sv',
  Noorwegen: 'no',
};

export interface AdrClassSpec {
  id: AdrClassId;
  label: string;
  shortLabel: string;
  defaultTunnelCode: 'none' | 'B' | 'C' | 'D' | 'E';
  avoidElbtunnel: boolean;
  avoidEmstunnel: boolean;
  avoidOresundTunnel: boolean;
  bypassNotes: string[];
}

export const ADR_CLASSES: AdrClassSpec[] = [
  {
    id: 'none',
    label: 'Geen ADR (normale handelsvracht)',
    shortLabel: 'Geen ADR',
    defaultTunnelCode: 'none',
    avoidElbtunnel: false,
    avoidEmstunnel: false,
    avoidOresundTunnel: false,
    bypassNotes: [],
  },
  {
    id: 'class1',
    label: 'ADR Klasse 1 — Ontploffingsgevaarlijke stoffen',
    shortLabel: 'Klasse 1 (Explosief)',
    defaultTunnelCode: 'B',
    avoidElbtunnel: true,
    avoidEmstunnel: true,
    avoidOresundTunnel: true,
    bypassNotes: [
      'A31 Emstunnel (Leer) is Tunnelcategorie B: bij Cat B omgeleid om Leer heen (via B70).',
      'A7 Elbtunnel (Hamburg) is Cat E (05:00–23:00) / Cat C (23:00–05:00): richting Kiel/Flensburg omgeleid via A21/B404 Geesthacht. Let op: Zuidbroek → Bremen → Lübeck gaat via de A1 (oostelijke Elbebruggen) en raakt de Elbtunnel niet.',
      'NL/BE-tunnels (Coentunnel, Beneluxtunnel, Kennedytunnel, Westerschelde) controleren op Cat B/C-beperking.',
    ],
  },
  {
    id: 'class2',
    label: 'ADR Klasse 2 — Gassen (samengeperst / brandbaar)',
    shortLabel: 'Klasse 2 (Gassen)',
    defaultTunnelCode: 'B',
    avoidElbtunnel: true,
    avoidEmstunnel: true,
    avoidOresundTunnel: true,
    bypassNotes: [
      'A31 Emstunnel (Leer) is Tunnelcategorie B: bij Cat B tank/explosiefgevaar omgeleid via Leer (B70).',
      'A7 Elbtunnel (Hamburg) is verboden voor Cat B (05:00–23:00 Cat E / 23:00–05:00 Cat C). Op de A1 Bremen → Lübeck rijd je niet door de Elbtunnel.',
      'Kies op veerboten een open autodek-afvaart en meld ADR vooraf per mail.',
    ],
  },
  {
    id: 'class3',
    label: 'ADR Klasse 3 — Brandbare vloeistoffen (diesel/benzine)',
    shortLabel: 'Klasse 3 (Brandbaar)',
    defaultTunnelCode: 'D',
    avoidElbtunnel: true,
    avoidEmstunnel: false,
    avoidOresundTunnel: true,
    bypassNotes: [
      'A31 Emstunnel (Leer) is Tunnelcategorie B — dus met Cat D/E (zoals diesel UN1202) mag je hier wél doorheen.',
      'A7 Elbtunnel (Hamburg) is overdag Cat E (05:00–23:00 verboden) en ’s nachts Cat C (23:00–05:00); alleen richting A7 Kiel/Denemarken omgeleid via A21/B404. Via de A1 (Zuidbroek → Bremen → Lübeck) rijd je over de Elbebruggen en niet door de Elbtunnel.',
      'NL/BE Cat C/D-tunnels (o.a. Westerscheldetunnel, Coentunnel, Kennedytunnel) vermijden.',
    ],
  },
  {
    id: 'class4_5',
    label: 'ADR Klasse 4 / 5 — Brandbare vaste stoffen & peroxiden',
    shortLabel: 'Klasse 4/5 (Oxiderend)',
    defaultTunnelCode: 'D',
    avoidElbtunnel: true,
    avoidEmstunnel: false,
    avoidOresundTunnel: true,
    bypassNotes: [
      'A31 Emstunnel (Leer, Cat B) is toegestaan voor Cat D/E-lading; let wel op Cat D/E-tunnels in NL/BE.',
      'A7 Elbtunnel (Hamburg, Cat E overdag / Cat C ’s nachts) wordt alleen op A7-trajecten omgeleid via A21/B404. Op de A1 richting Lübeck rijd je buiten de Elbtunnel om.',
    ],
  },
  {
    id: 'class6_8_9',
    label: 'ADR Klasse 6 / 8 / 9 — Giftig, bijtend of milieugevaarlijk',
    shortLabel: 'Klasse 6/8/9 (Bijtend/Giftig)',
    defaultTunnelCode: 'E',
    avoidElbtunnel: true,
    avoidEmstunnel: false,
    avoidOresundTunnel: true,
    bypassNotes: [
      'A31 Emstunnel (Leer) is Cat B: toegestaan voor Cat E. Controleer in NL/BE wel lokale Cat E-tunnels.',
      'A7 Elbtunnel (Hamburg) is verboden voor Cat E tussen 05:00 en 23:00 (23:00–05:00 Cat C toegestaan). Via de A1 richting Lübeck vermijd je de Elbtunnel vanzelf.',
    ],
  },
];

export const ADR_ELBE_BYPASS_WAYPOINT = { lat: 53.4285, lng: 10.3712 }; // A21/B404 Geesthacht Elbebrug
export const ADR_EMS_BYPASS_WAYPOINT = { lat: 53.2175, lng: 7.453 }; // Leer B70 Emsbrücke (voor Cat B om Emstunnel te mijden)

export function detectCountryFromAddress(text: string): DriverCountry | null {
  const s = text.toLowerCase();
  if (!s.trim()) return null;
  if (
    /antwerp|brussel|bruxel|gent|luik|liège|liege|charleroi|kortrijk|zeebrugge|oostende|genk|hasselt|belgi|belgium|\bbe\b/.test(
      s
    )
  ) {
    return 'België';
  }
  if (
    /zuidbroek|venlo|rotterdam|amsterdam|eindhoven|utrecht|maasvlakte|moerdijk|arnhem|zwolle|groningen|meppel|leeuwarden|apeldoorn|tilburg|breda|nederland|netherlands|\bnl\b/.test(
      s
    )
  ) {
    return 'Nederland';
  }
  if (
    /trelleborg|malmö|malmo|göteborg|goteborg|stockholm|jönköping|jonkoping|helsingborg|norrköping|linköping|orebro|örebro|karlstad|uppsala|luleå|zweden|sweden|\bse\b/.test(
      s
    )
  ) {
    return 'Zweden';
  }
  if (
    /oslo|alnabru|kristiansand|larvik|bergen|trondheim|stavanger|drammen|moss|halden|noorwegen|norway|\bno\b/.test(
      s
    )
  ) {
    return 'Noorwegen';
  }
  if (
    /kolding|københavn|kobenhavn|kopenhagen|padborg|odense|aarhus|århus|rødby|rodby|gedser|helsingør|helsingor|hirtshals|esbjerg|vejle|denemarken|denmark|danmark|\bdk\b/.test(
      s
    )
  ) {
    return 'Denemarken';
  }
  if (
    /hamburg|lübeck|lubeck|travemünde|travemunde|rostock|kiel|bremen|osnabrück|osnabruck|dortmund|duisburg|flensburg|puttgarden|hannover|berlijn|berlin|duitsland|germany|deutschland|\bde\b/.test(
      s
    )
  ) {
    return 'Duitsland';
  }
  return null;
}

export const DEFAULT_COUNTRY_CHECKLISTS: ChecklistItem[] = [
  // Nederland
  {
    id: 'nl-docs',
    country: 'Nederland',
    label: 'Rijbewijs C/CE, Code 95, bestuurderskaart & Eurovergunning',
    detail: 'Controleer geldigheid voordat je de grens overgaat.',
    checked: true,
  },
  {
    id: 'nl-zeventon',
    country: 'Nederland',
    label: 'Milieuzones & Zero-Emissie zones (Rotterdam/Utrecht/A’dam)',
    detail: 'Euro-6 ontheffing en haven-ID (CargoCard) bij je voor Maasvlakte.',
    checked: true,
  },
  {
    id: 'nl-lashing',
    country: 'Nederland',
    label: 'Ladingzekering, antislipmatten & spanbanden gekeurd',
    detail: 'Inspectie op leesbare blauwe keuringslabels en hoekbeschermers.',
    checked: false,
  },
  {
    id: 'nl-eurovignet',
    country: 'Nederland',
    label: 'Eurovignet / Vrachtwagenheffing actief',
    detail: 'Gekoppeld op kenteken van de trekker.',
    checked: true,
  },

  // België
  {
    id: 'be-viapass',
    country: 'België',
    label: 'Viapass OBU (kilometerheffing) staat op GROEN',
    detail: 'Verplicht in Vlaanderen, Wallonië en Brussel (zware boetes bij rood/uit).',
    checked: true,
  },
  {
    id: 'be-antwerp-ring',
    country: 'België',
    label: 'Antwerpen R1 / Liefkenshoektunnel & inhaalverbod vrachtwagens',
    detail: 'Let op dynamisch inhaalverbod bij regen (>7,5t) en ADR-tunnelklasse in Kennedytunnel.',
    checked: false,
  },
  {
    id: 'be-cmr',
    country: 'België',
    label: 'CMR-vrachtbrief & haven-pincode (Antwerpen / Zeebrugge)',
    detail: 'Alfapass / terminal-pincode gecontroleerd voor aankomst.',
    checked: true,
  },

  // Duitsland
  {
    id: 'de-tollcollect',
    country: 'Duitsland',
    label: 'Toll Collect OBU actief + juiste gewichtsklasse (>18t / assen)',
    detail: 'Inclusief CO2-emissieklasse gecontroleerd op OBU-display.',
    checked: true,
  },
  {
    id: 'de-sunday',
    country: 'Duitsland',
    label: 'Zondagsrijverbod (00:00–22:00) & vakantie-rijverbod check',
    detail: 'Controleer uitzondering voor koelvers/bloemtransport indien nodig.',
    checked: false,
  },
  {
    id: 'de-rettungsgasse',
    country: 'Duitsland',
    label: 'Rettungsgasse bij file + veiligheidsafstand 50 meter (>50 km/u)',
    detail: 'Strenge BAG/Polizei-controles op A1 en A7 richting Hamburg.',
    checked: true,
  },
  {
    id: 'de-adr-elbtunnel',
    country: 'Duitsland',
    label: 'A7 Elbtunnel ADR- & hoogtecheck (max 4,00m / Cat E)',
    detail: 'Met ADR omrijden via A21 / B404 Elbebrug bij Geesthacht.',
    checked: false,
  },

  // Denemarken
  {
    id: 'dk-km-toll',
    country: 'Denemarken',
    label: 'Deense kilometerheffing / BroBizz (Storebælt & Øresund)',
    detail: 'Zorg dat je BroBizz of tolbox achter de voorruit voor Denemarken actief is.',
    checked: true,
  },
  {
    id: 'dk-25h-park',
    country: 'Denemarken',
    label: '25-uurs parkeerlimiet op Deense rijksweg-parkings (Rasteplads)',
    detail: 'Let op: op openbare Deense snelwegparkings mag je max 25 uur aaneengesloten staan.',
    checked: false,
  },
  {
    id: 'dk-cabotage',
    country: 'Denemarken',
    label: 'IMI / Detacheringsverklaring (Posting Declaration) in cabine',
    detail: 'Digitaal of op papier beschikbaar bij Deense wegcontrole.',
    checked: true,
  },

  // Zweden
  {
    id: 'se-winter',
    country: 'Zweden',
    label: 'Winterbanden verplicht (1 dec – 31 mrt, min. 5 mm profiel)',
    detail: 'Geldt voor alle assen van trekker én oplegger bij winterse omstandigheden.',
    checked: true,
  },
  {
    id: 'se-oresund',
    country: 'Zweden',
    label: 'ØresundGO / BroBizz klaar of TT-Line check-in QR voor Trelleborg',
    detail: 'Paspoort / ID bij grenscontrole Malmö/Trelleborg.',
    checked: true,
  },
  {
    id: 'se-weights',
    country: 'Zweden',
    label: 'Zweedse BK1 aslast & combinatielengte gecontroleerd',
    detail: 'Let op extra beveiligde rustplaatsen langs E4/E6 tegen dieseldiefstal.',
    checked: false,
  },

  // Noorwegen
  {
    id: 'no-autopass',
    country: 'Noorwegen',
    label: 'AutoPASS tolbadge verplicht (>3,5 ton) & vooraf gekoppeld',
    detail: 'Zonder actieve AutoPASS hoge administratieboetes bij grens/tolpoorten.',
    checked: true,
  },
  {
    id: 'no-chains',
    country: 'Noorwegen',
    label: 'Sneeuwkettingen (min. 3 stuks voor trekker/trailer) in cabine',
    detail: 'Verplicht aan boord van 1 november t/m maandag na Pasen.',
    checked: false,
  },
  {
    id: 'no-tvinn',
    country: 'Noorwegen',
    label: 'Noorse douane (Tvinn / Digitoll) & transit-MRN vooraf klaar',
    detail: 'Niet-EU grens: meld altijd op het juiste grenskantoor (Svinesund / Ørje / haven).',
    checked: false,
  },
  {
    id: 'no-tunnels',
    country: 'Noorwegen',
    label: 'Motorrem / retarder-test & tunnelhoogtes (Noorse E6/E18)',
    detail: 'Lange steile afdalingen en steile tunnels; ADR-beperkingen strikt nageleefd.',
    checked: true,
  },
];

export interface DrivingBanStatus {
  level: 'clear' | 'advisory' | 'ban';
  title: string;
  summary: string;
  holidayName?: string;
}

function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=March, 4=April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

function sameMonthDay(a: Date, b: Date): boolean {
  return a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function getDrivingBanStatus(
  country: DriverCountry,
  inputDate: Date = new Date()
): DrivingBanStatus {
  const date = new Date(
    inputDate.getFullYear(),
    inputDate.getMonth(),
    inputDate.getDate()
  );
  const year = date.getFullYear();
  const month = date.getMonth() + 1; // 1..12
  const day = date.getDate();
  const dow = date.getDay(); // 0=Sun, 6=Sat

  const easter = getEasterSunday(year);
  const goodFriday = addDays(easter, -2);
  const easterMonday = addDays(easter, 1);
  const ascension = addDays(easter, 39);
  const whitMonday = addDays(easter, 50);
  const corpusChristi = addDays(easter, 60);

  if (country === 'Duitsland') {
    const nationwideHolidays: Array<{ match: boolean; name: string }> = [
      { match: month === 1 && day === 1, name: 'Neujahrstag (1 jan)' },
      { match: sameMonthDay(date, goodFriday), name: 'Karfreitag (Goede Vrijdag)' },
      { match: sameMonthDay(date, easterMonday), name: 'Ostermontag (2e Paasdag)' },
      { match: month === 5 && day === 1, name: 'Tag der Arbeit (1 mei)' },
      { match: sameMonthDay(date, ascension), name: 'Christi Himmelfahrt (Hemelvaart)' },
      { match: sameMonthDay(date, whitMonday), name: 'Pfingstmontag (2e Pinksterdag)' },
      { match: month === 10 && day === 3, name: 'Tag der Deutschen Einheit (3 okt)' },
      { match: month === 12 && day === 25, name: '1. Weihnachtstag (25 dec)' },
      { match: month === 12 && day === 26, name: '2. Weihnachtstag (26 dec)' },
    ];
    const activeHoliday = nationwideHolidays.find((h) => h.match);
    if (activeHoliday) {
      return {
        level: 'ban',
        holidayName: activeHoliday.name,
        title: `Duits Feestdag-rijverbod (${activeHoliday.name})`,
        summary:
          'LKW-Fahrverbot (>7,5t) van 00:00 tot 22:00 op het hele Duitse wegennet (uitgezonderd o.a. verse zuivel/vis/bloemen met ontheffing).',
      };
    }

    if (sameMonthDay(date, corpusChristi)) {
      return {
        level: 'ban',
        holidayName: 'Fronleichnam (NRW/BW/BY/HE/RP/SL)',
        title: 'Regionaal rijverbod in Duitsland (Fronleichnam)',
        summary:
          '00:00–22:00 verboden in NRW, Hessen, Baden-Württemberg, Bayern, Rheinland-Pfalz en Saarland. Nedersaksen/Hamburg/SH (A1/A7/A31) is VRIJ.',
      };
    }

    if (month === 11 && day === 1) {
      return {
        level: 'ban',
        holidayName: 'Allerheiligen (NRW/BW/BY/RP/SL)',
        title: 'Regionaal rijverbod in Duitsland (Allerheiligen)',
        summary:
          '00:00–22:00 verboden in o.a. NRW (via Venlo/Ruhrgebied). Noord-Duitsland (A31/A1/A7 naar Hamburg & Denemarken) is VRIJ.',
      };
    }

    if (month === 10 && day === 31) {
      return {
        level: 'advisory',
        holidayName: 'Reformationstag (Noord-/Oost-Duitsland)',
        title: 'Reformationstag (Noord-Duitsland): normale doorgang',
        summary:
          'Feestdag in SH, MV, Hamburg, Bremen en Nedersaksen, maar géén algemeen LKW-rijverbod meer (opgeheven in noordelijke deelstaten; check lokaal).',
      };
    }

    if (dow === 0) {
      return {
        level: 'ban',
        title: 'Duits Zondagsrijverbod actief (00:00–22:00)',
        summary:
          'Rijden >7,5t of met aanhanger verboden tot 22:00 uur. Plan aankomst bij Autohof/Rasthof vóór middernacht of vertrek na 22:00.',
      };
    }

    if (dow === 6 && (month === 7 || month === 8)) {
      return {
        level: 'ban',
        title: 'Zomervakantie-rijverbod (Ferienreiseverordnung)',
        summary:
          'Zaterdag in juli/augustus: 07:00–20:00 rijverbod op o.a. A1, A2, A3, A7, A8 en A9. Houd alternatieve routes of rust aan.',
      };
    }

    if (dow === 6) {
      return {
        level: 'advisory',
        title: 'Zaterdag: let op zondagsrijverbod vanaf 00:00',
        summary:
          'Vandaag vrije doorgang in Duitsland. Zorg dat je vóór zondag 00:00 uur op een geschikte parkeerplaats staat.',
      };
    }

    return {
      level: 'clear',
      title: 'Geen Duits rijverbod vandaag',
      summary:
        'Vrije doorgang voor vrachtwagens in heel Duitsland. Vergeet Toll Collect OBU en Rettungsgasse niet.',
    };
  }

  if (country === 'België') {
    const beHolidays: Array<{ match: boolean; name: string }> = [
      { match: month === 1 && day === 1, name: 'Nieuwjaar' },
      { match: sameMonthDay(date, easterMonday), name: 'Paasmaandag' },
      { match: month === 5 && day === 1, name: 'Dag van de Arbeid' },
      { match: sameMonthDay(date, ascension), name: 'O.L.H. Hemelvaart' },
      { match: sameMonthDay(date, whitMonday), name: 'Pinkstermaandag' },
      { match: month === 7 && day === 21, name: 'Nationale Feestdag' },
      { match: month === 8 && day === 15, name: 'O.L.V. Hemelvaart' },
      { match: month === 11 && day === 1, name: 'Allerheiligen' },
      { match: month === 11 && day === 11, name: 'Wapenstilstand' },
      { match: month === 12 && day === 25, name: 'Kerstmis' },
    ];
    const h = beHolidays.find((x) => x.match);
    return {
      level: h ? 'advisory' : 'clear',
      holidayName: h?.name,
      title: h
        ? `Belgische feestdag (${h.name}): geen algemeen rijverbod`
        : 'Geen algemeen rijverbod in België',
      summary:
        'België kent geen zondag- of feestdagrijverbod voor vrachtwagens. Let wel op Viapass OBU, regen-inhaalverbod (>7,5t) en ADR-tunnels.',
    };
  }

  if (country === 'Nederland') {
    const nlHolidays: Array<{ match: boolean; name: string }> = [
      { match: month === 1 && day === 1, name: 'Nieuwjaarsdag' },
      { match: sameMonthDay(date, easterMonday), name: 'Tweede Paasdag' },
      { match: month === 4 && day === 27, name: 'Koningsdag' },
      { match: sameMonthDay(date, ascension), name: 'Hemelvaartsdag' },
      { match: sameMonthDay(date, whitMonday), name: 'Tweede Pinksterdag' },
      { match: month === 12 && day === 25, name: 'Eerste Kerstdag' },
      { match: month === 12 && day === 26, name: 'Tweede Kerstdag' },
    ];
    const h = nlHolidays.find((x) => x.match);
    return {
      level: h ? 'advisory' : 'clear',
      holidayName: h?.name,
      title: h
        ? `Nederlandse feestdag (${h.name}): extra rustig op de weg`
        : 'Geen vrachtwagen-rijverbod in Nederland',
      summary:
        'Vrije doorgang 24/7 op rijkswegen. Controleer bij stedelijke distributie wel venstertijden, Euro-6 milieuzones en Zero-Emissiezones.',
    };
  }

  if (country === 'Denemarken') {
    const dkHolidays: Array<{ match: boolean; name: string }> = [
      { match: month === 1 && day === 1, name: 'Nytårsdag' },
      { match: sameMonthDay(date, addDays(easter, -3)), name: 'Skærtorsdag' },
      { match: sameMonthDay(date, goodFriday), name: 'Langfredag' },
      { match: sameMonthDay(date, easterMonday), name: '2. Påskedag' },
      { match: sameMonthDay(date, ascension), name: 'Kristi Himmelfartsdag' },
      { match: sameMonthDay(date, whitMonday), name: '2. Pinsedag' },
      { match: month === 6 && day === 5, name: 'Grundlovsdag' },
      { match: month === 12 && day === 25, name: 'Juledag' },
    ];
    const h = dkHolidays.find((x) => x.match);
    return {
      level: h ? 'advisory' : 'clear',
      holidayName: h?.name,
      title: h
        ? `Deense feestdag (${h.name}) · vrije doorgang`
        : 'Geen zondagsrijverbod in Denemarken',
      summary:
        'Vrachtwagens mogen doorrijden. Let wel op de 25-uurs maximale parkeerduur op rijksweg-parkings (Rasteplads) en Storebælt-windwaarschuwingen.',
    };
  }

  if (country === 'Zweden') {
    const winterPeriod = month === 12 || month <= 3;
    return {
      level: winterPeriod ? 'advisory' : 'clear',
      title: winterPeriod
        ? 'Zweedse winterbandenplicht actief (1 dec – 31 mrt)'
        : 'Geen zondagsrijverbod in Zweden',
      summary: winterPeriod
        ? 'Verplicht min. 5 mm winterprofiel op alle assen van trekker én oplegger bij winterse omstandigheden. Geen zondagsrijverbod.'
        : 'Vrije doorgang 24/7 in heel Zweden. Controleer Øresund/veerboot-tijden en nachtelijke dieselbeveiliging langs E4/E6.',
    };
  }

  // Noorwegen
  const easterMondayAfter = addDays(easter, 1);
  const inChainSeason =
    (month >= 11 && (month === 11 || month === 12)) ||
    date <= easterMondayAfter;
  return {
    level: inChainSeason ? 'advisory' : 'clear',
    title: inChainSeason
      ? 'Noorse sneeuwketting- en winterplicht actief'
      : 'Geen algemeen zondagsrijverbod in Noorwegen',
    summary: inChainSeason
      ? 'Van 1 november t/m maandag na Pasen verplicht min. 3 sneeuwkettingen in cabine + winterbanden (min. 5 mm). Douane/AutoPASS actief.'
      : 'Vrije doorgang 24/7; let in het noorden en op bergpassen wel op plotselinge sneeuw, AutoPASS en Tvinn-douane.',
  };
}

