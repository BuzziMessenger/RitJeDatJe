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
    avoidOresundTunnel: false,
    bypassNotes: [],
  },
  {
    id: 'class1',
    label: 'ADR Klasse 1 — Ontploffingsgevaarlijke stoffen',
    shortLabel: 'Klasse 1 (Explosief)',
    defaultTunnelCode: 'B',
    avoidElbtunnel: true,
    avoidOresundTunnel: true,
    bypassNotes: [
      'A7 Elbtunnel Hamburg verboden: route automatisch omgeleid via A21 / B404 Elbebrug (Geesthacht).',
      'Øresundtunnel (DK→SE) verboden voor Cat B/E: gebruik open-dek veerboot (Helsingør–Helsingborg of Travemünde–Trelleborg ADR-afvaart).',
      'Meld ADR Klasse 1 minimaal 24u vooraf bij de rederij.',
    ],
  },
  {
    id: 'class2',
    label: 'ADR Klasse 2 — Gassen (samengeperst / brandbaar)',
    shortLabel: 'Klasse 2 (Gassen)',
    defaultTunnelCode: 'B',
    avoidElbtunnel: true,
    avoidOresundTunnel: true,
    bypassNotes: [
      'A7 Elbtunnel Hamburg beperkt (Cat E): omgeleid via A21 / B404 Elbebrug (Geesthacht).',
      'Kies op veerboten altijd een open autodek-afvaart (TT-Line / Finnlines / Scandlines ADR).',
    ],
  },
  {
    id: 'class3',
    label: 'ADR Klasse 3 — Brandbare vloeistoffen (diesel/oplosmiddel)',
    shortLabel: 'Klasse 3 (Brandbaar)',
    defaultTunnelCode: 'D',
    avoidElbtunnel: true,
    avoidOresundTunnel: true,
    bypassNotes: [
      'A7 Elbtunnel Hamburg gesloten (Cat E): automatisch omgeleid via A21 / B404 Elbebrug (Geesthacht).',
      'Øresundtunnel / Drogdentunnel verboden voor Cat D/E: vaar via Helsingør–Helsingborg of directe Oostzee-ferry.',
    ],
  },
  {
    id: 'class4_5',
    label: 'ADR Klasse 4 / 5 — Brandbare vaste stoffen & peroxiden',
    shortLabel: 'Klasse 4/5 (Oxiderend)',
    defaultTunnelCode: 'D',
    avoidElbtunnel: true,
    avoidOresundTunnel: true,
    bypassNotes: [
      'Tunnelrestrictie Cat D/E actief: Elbtunnel Hamburg wordt automatisch vermeden via A21 / B404.',
      'Stowage-afstand verplicht op veerboten; vooraf schriftelijk aanmelden per mail.',
    ],
  },
  {
    id: 'class6_8_9',
    label: 'ADR Klasse 6 / 8 / 9 — Giftig, bijtend of milieugevaarlijk',
    shortLabel: 'Klasse 6/8/9 (Bijtend/Giftig)',
    defaultTunnelCode: 'E',
    avoidElbtunnel: true,
    avoidOresundTunnel: true,
    bypassNotes: [
      'Tunnelcategorie E actief: A7 Elbtunnel Hamburg en lange tunnels in NO/SE vermijden via A21 / B404.',
      'Neem oranje borden, ADR-koffer, oogspoeling en schriftelijke instructies bij de hand.',
    ],
  },
];

export const ADR_ELBE_BYPASS_WAYPOINT = { lat: 53.4285, lng: 10.3712 }; // A21/B404 Geesthacht Elbebrug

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
    /venlo|rotterdam|amsterdam|eindhoven|utrecht|maasvlakte|moerdijk|arnhem|zwolle|groningen|tilburg|breda|nederland|netherlands|\bnl\b/.test(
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
