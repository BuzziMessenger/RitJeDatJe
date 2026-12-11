import React, { useEffect, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import {
  FileText,
  Globe,
  Languages,
  Moon,
  Navigation,
  ParkingSquare,
  Pause,
  Play,
  QrCode,
  Radio,
  SkipBack,
  SkipForward,
  Star,
  Sun,
  Truck,
} from 'lucide-react';
import { CabHub } from './components/CabHub';
import { CustomerTranslator } from './components/CustomerTranslator';
import { DocumentsLog } from './components/DocumentsLog';
import { FerryBooking } from './components/FerryBooking';
import { GlobalAudioProvider, useGlobalAudio } from './components/GlobalAudioContext';
import { MusicPlayer } from './components/MusicPlayer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ParkingFinder } from './components/ParkingFinder';
import { RouteNavigator } from './components/RouteNavigator';
import { DEFAULT_COUNTRY_CHECKLISTS, DRIVER_COUNTRIES } from './data/countryRules';
import type {
  ActiveDockTimer,
  AppTab,
  CachedRouteSummary,
  ChecklistItem,
  CustomerDockEntry,
  DriverCountry,
  FerryCheckinPass,
  LatLngPoint,
  SavedStop,
  TachographState,
  TruckProfile,
  TruckRouteSettings,
} from './types';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

const DEFAULT_TRUCK_PROFILE: TruckProfile = {
  plateNumber: '88-BTR-4',
  heightMeters: 4.0,
  weightTons: 40,
  lengthMeters: 16.5,
  hasBroBizz: true,
  hasAutoPass: true,
  adrCertified: false,
  adrCargo: {
    adrClass: 'none',
    unNumber: '',
    tunnelCode: 'none',
  },
};

const DEFAULT_ROUTE_SETTINGS: TruckRouteSettings = {
  cruiseSpeedKmh: 85,
  avoidTolls: false,
  avoidFerries: false,
  fuelLitersPer100Km: 30,
};

const DEFAULT_TACHO: TachographState = {
  status: 'idle',
  continuousDriveSeconds: 0,
  dailyDriveSeconds: 0,
  weeklyDriveSeconds: 0,
  biweeklyDriveSeconds: 0,
  extendedDaysUsedThisWeek: 0,
  reducedRestsUsedThisWeek: 0,
  dailyDriveLimitHours: 9,
  breakSeconds: 0,
  restSeconds: 0,
  restTargetHours: 11,
  autoStartOnMotion: true,
  lastTickAt: Date.now(),
};

function haversineMeters(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

const DEFAULT_CUSTOMER_DOCKS: CustomerDockEntry[] = [
  {
    id: 'dock-rotterdam-ect',
    name: 'Hutchison Ports ECT Delta (Maasvlakte)',
    country: 'Nederland',
    address: 'Europaweg 875, 3199 LD Maasvlakte Rotterdam',
    coords: { lat: 51.9557, lng: 4.0518 },
    gateCode: 'CargoCard + pincode voormelding (Portbase)',
    dockInfo: 'Inrit West / Check-in kiosk balie · Route volgen via lane',
    openingHours: '24/7 Open',
    note: 'CargoCard + PBM (helm, hesje, veiligheidsschoenen) verplicht',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-venlo-dc',
    name: 'Fresh Logistics / Trade Port Noord Venlo',
    country: 'Nederland',
    address: 'Venrayseweg 118, 5928 RH Venlo',
    coords: { lat: 51.4041, lng: 6.1318 },
    gateCode: 'Ritnummer + referentie via intercom slagboom',
    dockInfo: 'Dock 14–22 · Melden rechts bij expeditiekantoor',
    openingHours: '05:00 – 22:00',
    note: 'Europallets 1-op-1 ruilen · koelmotor uit bij aanrijden dock',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-amsterdam-westpoort',
    name: 'DFDS / Westpoort Logistics Terminal',
    country: 'Nederland',
    address: 'Vlothavenweg 10, 1013 BJ Amsterdam',
    coords: { lat: 52.4045, lng: 4.8495 },
    gateCode: 'Kentekenherkenning / portier Westpoort',
    dockInfo: 'Melden receptie loods 2 · papieren CMR afgeven',
    openingHours: '06:00 – 21:00',
    note: 'Geen milieuzone-boete bij Euro 6 via Ring A10 West/S102',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-zuidbroek-a7',
    name: 'Noord-NL Logistiek Knooppunt A7 / N33',
    country: 'Nederland',
    address: 'Europaweg 2, 9636 HT Zuidbroek',
    coords: { lat: 53.1686, lng: 6.8669 },
    gateCode: 'Vrije inrit / aanmelden bij laadbrug A',
    dockInfo: 'A7 Afrit 43 Zuidbroek · wachtstrook voor trekkers',
    openingHours: '05:30 – 20:30',
    note: 'Handig overlaadpunt richting A280 / Leer / Bremen',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-moerdijk-cct',
    name: 'Combined Cargo Terminals (CCT) Moerdijk',
    country: 'Nederland',
    address: 'Middenweg 30, 4782 PM Moerdijk',
    coords: { lat: 51.6754, lng: 4.5973 },
    gateCode: 'Portbase pincode bij check-in poort',
    dockInfo: 'A17 Afrit 26 · volg borden Havennummer M200–M240',
    openingHours: '06:00 – 22:00 (vr tot 20:00)',
    note: 'Container- en trailerdepot · veiligheidsschoenen verplicht',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-antwerpen-dpworld',
    name: 'DP World Antwerp Gateway (Kaai 1700)',
    country: 'België',
    address: 'Sint-Antoniusweg Kaai 1700, 9130 Beveren',
    coords: { lat: 51.2812, lng: 4.2478 },
    gateCode: 'Alfapass + boekingreferentie aan kiosk',
    dockInfo: 'Deurganckdok (Linkeroever R2) · Parkeerstrook check-in',
    openingHours: '05:00 – 22:00 (za 06:00–14:00)',
    note: 'Alfapass verplicht · houd rekening met Liefkenshoektunnel (tol)',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-zeebrugge-terminal',
    name: 'CSP Zeebrugge / P&O Freight Terminal',
    country: 'België',
    address: 'Leopold II-dam 13, 8380 Zeebrugge',
    coords: { lat: 51.3446, lng: 3.1924 },
    gateCode: 'Havenpas / QR-boeking bij Pre-Gate',
    dockInfo: 'Volg havenborden 100–120 · Incheckbalie vrachtvervoer',
    openingHours: '24/7 Open',
    note: 'Douane- en ferrydocumenten vooraf vrijgeven (RX/SeaPort)',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-duisburg-dit',
    name: 'DIT Duisburg Intermodal Terminal (Logport)',
    country: 'Duitsland',
    address: 'Am Logport 10, 47229 Duisburg',
    coords: { lat: 51.4043, lng: 6.7062 },
    gateCode: 'Check-in slotnummer + kenteken aan Gate 1',
    dockInfo: 'A40/A42 · Wachtzone voor vrachtwagens naast ingang',
    openingHours: '06:00 – 22:00',
    note: 'Spoor/schip-knooppunt · veiligheidskleding & veiligheidsbril',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-hamburg-waltershof',
    name: 'Eurogate Container Terminal Hamburg',
    country: 'Duitsland',
    address: 'Kurt-Eckelmann-Straße 1, 21129 Hamburg',
    coords: { lat: 53.5315, lng: 9.8981 },
    gateCode: 'Trucker-Card + Slot-PIN bij Pre-Gate Waltershof',
    dockInfo: 'A7 Afrit Waltershof · Waitzone P2 voor aanmelden',
    openingHours: '24/7 (ma–za)',
    note: 'Veiligheidshesje & werkschoenen verplicht op hele terrein',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-lubeck-skandinavienkai',
    name: 'Lübeck-Travemünde Skandinavienkai (RoRo)',
    country: 'Duitsland',
    address: 'Zum Hafenplatz 1, 23570 Lübeck-Travemünde',
    coords: { lat: 53.9412, lng: 10.8524 },
    gateCode: 'Check-in Lane / Boekingsnummer TT-Line & Finnlines',
    dockInfo: 'B75 volgen tot Check-In Havenkantoor · incheck >60 min vooraf',
    openingHours: '24/7 Open',
    note: 'ADR vooraf aanmelden · douche en warme maaltijd in Haus der Seefahrt',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-padborg-dtc',
    name: 'Padborg Transportcenter (DK Grens)',
    country: 'Denemarken',
    address: 'Hermesvej 19, 6330 Padborg',
    coords: { lat: 54.8352, lng: 9.3541 },
    gateCode: 'Open inrit / douanebalie indien vereist',
    dockInfo: 'E45 Afrit 76 · Koel- & stukgoedoverslag',
    openingHours: '24/7 terrein · kantoor 06:00–22:00',
    note: 'Grootste Deense overslagterminal + bewaakte truckparking',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-kopenhagen-dsv',
    name: 'DSV Transport Hub Høje-Taastrup',
    country: 'Denemarken',
    address: 'Hedelandvej 24, 2640 Hedehusene',
    coords: { lat: 55.6396, lng: 12.1924 },
    gateCode: 'Kentekenscanner of intercom Terminal Noord',
    dockInfo: 'E20 Afrit 7a · Melden bij Chauffeursreceptie',
    openingHours: '05:00 – 22:00',
    note: 'Docks 1–80 · Let op 25-uurs regel langs Deense snelwegen',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-trelleborg-hamn',
    name: 'Trelleborgs Hamn / Check-in Terminal',
    country: 'Zweden',
    address: 'Hamngatan 9, 231 42 Trelleborg',
    coords: { lat: 55.3712, lng: 13.1516 },
    gateCode: 'Check-in Lane 4 (QR / Kenteken)',
    dockInfo: 'Inchecken min. 45 min voor afvaart (TT-Line / Stena)',
    openingHours: '24/7 Open',
    note: 'Bij ADR op open dek melden bij Terminal Office',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-malmo-cmp',
    name: 'CMP Copenhagen Malmö Port (Norra Hamnen)',
    country: 'Zweden',
    address: 'Terminalgatan 14, 211 24 Malmö',
    coords: { lat: 55.6295, lng: 13.0056 },
    gateCode: 'Boekingsreferentie bij Gate Norra Hamnen',
    dockInfo: 'E6/E20 Afrit 18 · RoRo en containerterminal',
    openingHours: '06:00 – 22:00',
    note: 'Vlak na Øresundbrug · paspoort/ID paraat houden',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-goteborg-skandiahamnen',
    name: 'Gothenburg RoRo / Skandiahamnen',
    country: 'Zweden',
    address: 'Skandiahamnen, 418 34 Göteborg',
    coords: { lat: 57.6948, lng: 11.8482 },
    gateCode: 'Haven-ID / pincode via opdrachtgever',
    dockInfo: 'Hisingen Rv155 · Gate 4 voor vrachtverkeer',
    openingHours: '24/7 (afhankelijk van afvaart)',
    note: 'Stena Line & DFDS · strikte winterbandenplicht 1 dec–31 mrt',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-oslo-alnabru',
    name: 'Alnabru Freight Terminal (PostNord / CargoNet)',
    country: 'Noorwegen',
    address: 'Alfaset 3. industrivei 22, 0668 Oslo',
    coords: { lat: 59.9277, lng: 10.8489 },
    gateCode: 'Slagboom met boekingscode + Tvinn-douane vrijgegeven',
    dockInfo: 'E6 Afrit Alnabru · aanmelden bij Terminal Office',
    openingHours: '06:00 – 21:00',
    note: 'AutoPASS & Tvinn/Digitoll vereist · kettingen mee in winterseizoen',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-calais-port',
    name: 'Port de Calais Freight Check-In',
    country: 'Frankrijk',
    address: 'Avenue du Commandant Cousteau, 62100 Calais',
    coords: { lat: 50.9673, lng: 1.8703 },
    gateCode: 'MRN / GMR barcode voor UK-overtocht',
    dockInfo: 'A16/A216 Afrit 47 · Direct bij veerterminal',
    openingHours: '24/7 Open',
    note: 'Controleer verzegeling & slot voor migranten-check (UK border)',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
  {
    id: 'dock-swinoujscie-ferry',
    name: 'Świnoujście Ferry Terminal (naar Trelleborg/Ystad)',
    country: 'Polen',
    address: 'Dworcowa 1, 72-602 Świnoujście',
    coords: { lat: 53.8962, lng: 14.2591 },
    gateCode: 'Unity Line / Polferries ticketnummer bij poort',
    dockInfo: 'E65/S3 · Chauffeurswachtrij rechts van terminalgebouw',
    openingHours: '24/7 Open',
    note: 'Verplichte aankomst 60–90 min voor vertrek nachtboot Zweden',
    totalWaitMinutes: 0,
    waitLogCount: 0,
  },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getInitialDarkMode(): boolean {
  const saved = localStorage.getItem('nordiccab_dark');
  if (saved !== null) return saved === 'true';
  const hour = new Date().getHours();
  return hour >= 20 || hour < 6;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'cab', label: 'Chauffeur', icon: Truck },
  { id: 'route', label: 'Navigatie', icon: Navigation },
  { id: 'radio', label: 'Radio', icon: Radio },
  { id: 'documents', label: 'Docs', icon: FileText },
  { id: 'parking', label: 'Parken', icon: ParkingSquare },
  { id: 'intl', label: 'Buitenland', icon: Globe },
];

function CabMiniPlayer({
  activeTab,
  onOpenRadioTab,
}: {
  activeTab: AppTab;
  onOpenRadioTab: () => void;
}) {
  const {
    mode,
    isPlaying,
    hasStartedOnce,
    currentTitle,
    currentSubtitle,
    activeStation,
    favoriteIds,
    toggleFavorite,
    togglePlayback,
    handleNext,
    handlePrev,
  } = useGlobalAudio();

  if (activeTab === 'radio' || (!isPlaying && !hasStartedOnce)) {
    return null;
  }

  const isFav = mode === 'radio' && favoriteIds.includes(activeStation.id);

  return (
    <div className="fixed bottom-[72px] md:bottom-4 right-3 left-3 md:left-auto md:w-[390px] z-40 rounded-2xl bg-slate-900/95 text-white border border-slate-700/80 shadow-2xl backdrop-blur-md px-3.5 py-2.5 flex items-center justify-between gap-2.5">
      <button
        type="button"
        onClick={onOpenRadioTab}
        className="min-w-0 flex-1 text-left flex items-center gap-2.5 cursor-pointer"
      >
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            isPlaying ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-amber-400'
          }`}
        >
          <Radio className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-bold truncate">{currentTitle}</div>
          <div className="text-[11px] text-slate-400 truncate">
            {currentSubtitle}
          </div>
        </div>
      </button>

      <div className="flex items-center gap-1 shrink-0">
        {mode === 'radio' && (
          <button
            type="button"
            onClick={() => toggleFavorite(activeStation.id)}
            className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            aria-label="Favoriet"
          >
            <Star
              className={`w-3.5 h-3.5 ${
                isFav ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
              }`}
            />
          </button>
        )}
        <button
          type="button"
          onClick={() => handlePrev()}
          className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-slate-800 flex items-center justify-center cursor-pointer"
          aria-label="Vorige"
        >
          <SkipBack className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => void togglePlayback()}
          className="min-h-[36px] min-w-[36px] rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center justify-center cursor-pointer"
          aria-label={isPlaying ? 'Pauze' : 'Afspelen'}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4 ml-0.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => handleNext()}
          className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-slate-800 flex items-center justify-center cursor-pointer"
          aria-label="Volgende"
        >
          <SkipForward className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    const saved = localStorage.getItem('nordiccab_active_tab');
    return saved === 'cab' ||
      saved === 'route' ||
      saved === 'radio' ||
      saved === 'documents' ||
      saved === 'parking' ||
      saved === 'intl'
      ? saved
      : 'cab';
  });
  const [intlSubTab, setIntlSubTab] = useState<'translator' | 'ferry'>(() => {
    const saved = localStorage.getItem('nordiccab_intl_subtab');
    return saved === 'ferry' ? 'ferry' : 'translator';
  });
  const [isDark, setIsDark] = useState<boolean>(getInitialDarkMode);
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(false);
  const [externalDest, setExternalDest] = useState<{
    label: string;
    coords?: LatLngPoint;
  } | null>(null);

  const [activeCountry, setActiveCountry] = useState<DriverCountry>(() => {
    const saved = readStorage<string>('nordiccab_country', 'Nederland');
    return DRIVER_COUNTRIES.includes(saved as DriverCountry)
      ? (saved as DriverCountry)
      : 'Nederland';
  });

  const [ferryPasses, setFerryPasses] = useState<FerryCheckinPass[]>(() =>
    readStorage<FerryCheckinPass[]>('nordiccab_ferry_passes', [])
  );
  const [savedStops, setSavedStops] = useState<SavedStop[]>(() =>
    readStorage<SavedStop[]>('nordiccab_saved_stops', [])
  );
  const [customerDocks, setCustomerDocks] = useState<CustomerDockEntry[]>(() => {
    const stored = readStorage<CustomerDockEntry[] | null>('nordiccab_customer_docks', null);
    const dismissed = new Set(readStorage<string[]>('nordiccab_dismissed_docks', []));
    if (!Array.isArray(stored) || stored.length === 0) {
      return DEFAULT_CUSTOMER_DOCKS.filter((d) => !dismissed.has(d.id));
    }
    const defaultById = new Map(DEFAULT_CUSTOMER_DOCKS.map((d) => [d.id, d]));
    const hydrated = stored.map((entry) => {
      const def = defaultById.get(entry.id);
      if (!def) return entry;
      return {
        ...def,
        ...entry,
        coords: entry.coords ?? def.coords,
      };
    });
    const existingIds = new Set(hydrated.map((d) => d.id));
    const additions = DEFAULT_CUSTOMER_DOCKS.filter(
      (d) => !existingIds.has(d.id) && !dismissed.has(d.id)
    );
    return [...hydrated, ...additions];
  });
  const [dockTimer, setDockTimer] = useState<ActiveDockTimer | null>(() =>
    readStorage<ActiveDockTimer | null>('nordiccab_dock_timer', null)
  );
  const [cachedRoute, setCachedRoute] = useState<CachedRouteSummary | null>(() => {
    const raw = readStorage<
      (Partial<CachedRouteSummary> & { durationMinutes?: number }) | null
    >('nordiccab_cached_route', null);
    if (!raw || typeof raw.distanceKm !== 'number') return null;
    const truckDrive =
      raw.truckDriveMinutes ??
      Math.max(
        raw.carDurationMinutes ?? raw.durationMinutes ?? 0,
        Math.round((raw.distanceKm / 85) * 60 + (raw.trafficDelayMinutes ?? 0))
      );
    const reqBreak = raw.requiredBreakMinutes ?? Math.floor(truckDrive / 270) * 45;
    const reqRest =
      raw.requiredDailyRestMinutes ?? Math.floor(truckDrive / 540) * 660;
    return {
      originLabel: raw.originLabel ?? '',
      destinationLabel: raw.destinationLabel ?? '',
      distanceKm: raw.distanceKm,
      carDurationMinutes: raw.carDurationMinutes ?? raw.durationMinutes ?? 0,
      truckDriveMinutes: truckDrive,
      requiredBreakMinutes: reqBreak,
      requiredDailyRestMinutes: reqRest,
      totalTruckDurationMinutes:
        raw.totalTruckDurationMinutes ?? truckDrive + reqBreak + reqRest,
      trafficDelayMinutes: raw.trafficDelayMinutes ?? 0,
      estimatedFuelLiters:
        raw.estimatedFuelLiters ?? Math.round((raw.distanceKm / 100) * 35),
      adrModeLabel: undefined,
      adrBypassNotes: undefined,
      updatedAt: raw.updatedAt ?? '',
      path: Array.isArray(raw.path) ? raw.path : undefined,
      steps: Array.isArray(raw.steps) ? raw.steps : [],
    };
  });
  const [truckProfile, setTruckProfile] = useState<TruckProfile>(() => {
    const stored = readStorage<Partial<TruckProfile>>(
      'nordiccab_truck',
      DEFAULT_TRUCK_PROFILE
    );
    return {
      ...DEFAULT_TRUCK_PROFILE,
      ...stored,
      adrCertified: false,
      adrCargo: {
        adrClass: 'none',
        unNumber: '',
        tunnelCode: 'none',
      },
    };
  });
  const [truckRouteSettings, setTruckRouteSettings] =
    useState<TruckRouteSettings>(() =>
      readStorage<TruckRouteSettings>(
        'nordiccab_route_settings',
        DEFAULT_ROUTE_SETTINGS
      )
    );
  const [checklist, setChecklist] = useState<ChecklistItem[]>(() => {
    const stored = readStorage<ChecklistItem[] | null>('nordiccab_checklist', null);
    if (!Array.isArray(stored) || stored.some((i) => !i.country)) {
      const checkedMap = new Map(
        Array.isArray(stored) ? stored.map((i) => [i.id, i.checked]) : []
      );
      return DEFAULT_COUNTRY_CHECKLISTS.map((item) => ({
        ...item,
        checked: checkedMap.get(item.id) ?? item.checked,
      }));
    }
    if (stored.length !== DEFAULT_COUNTRY_CHECKLISTS.length) {
      const checkedMap = new Map(stored.map((i) => [i.id, i.checked]));
      return DEFAULT_COUNTRY_CHECKLISTS.map((item) => ({
        ...item,
        checked: checkedMap.get(item.id) ?? item.checked,
      }));
    }
    return stored;
  });
  const [tacho, setTacho] = useState<TachographState>(() => {
    const raw = readStorage<Partial<TachographState>>('nordiccab_tacho', DEFAULT_TACHO);
    const stored: TachographState = {
      ...DEFAULT_TACHO,
      ...raw,
      weeklyDriveSeconds: raw.weeklyDriveSeconds ?? raw.dailyDriveSeconds ?? 0,
      biweeklyDriveSeconds: raw.biweeklyDriveSeconds ?? raw.weeklyDriveSeconds ?? raw.dailyDriveSeconds ?? 0,
      extendedDaysUsedThisWeek: raw.extendedDaysUsedThisWeek ?? 0,
      reducedRestsUsedThisWeek: raw.reducedRestsUsedThisWeek ?? 0,
      dailyDriveLimitHours: raw.dailyDriveLimitHours ?? 9,
      restSeconds: raw.restSeconds ?? 0,
      restTargetHours: raw.restTargetHours ?? 11,
      autoStartOnMotion: raw.autoStartOnMotion !== false,
    };
    const elapsedSec = Math.max(
      0,
      Math.floor((Date.now() - (stored.lastTickAt || Date.now())) / 1000)
    );
    if (stored.status === 'driving') {
      return {
        ...stored,
        continuousDriveSeconds: stored.continuousDriveSeconds + elapsedSec,
        dailyDriveSeconds: stored.dailyDriveSeconds + elapsedSec,
        weeklyDriveSeconds: (stored.weeklyDriveSeconds ?? 0) + elapsedSec,
        biweeklyDriveSeconds: (stored.biweeklyDriveSeconds ?? 0) + elapsedSec,
        lastTickAt: Date.now(),
      };
    }
    if (stored.status === 'break') {
      const nextBreak = stored.breakSeconds + elapsedSec;
      return {
        ...stored,
        breakSeconds: nextBreak,
        continuousDriveSeconds:
          nextBreak >= 45 * 60 ? 0 : stored.continuousDriveSeconds,
        lastTickAt: Date.now(),
      };
    }
    if (stored.status === 'resting') {
      return {
        ...stored,
        restSeconds: (stored.restSeconds ?? 0) + elapsedSec,
        lastTickAt: Date.now(),
      };
    }
    return { ...stored, lastTickAt: Date.now() };
  });

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('nordiccab_dark', String(isDark));
  }, [isDark]);

  // Listen for Google Maps quota exceeded events (Tier 1 & Tier 2)
  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  // Persist local state for offline & reopen continuity
  useEffect(() => {
    localStorage.setItem('nordiccab_active_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    localStorage.setItem('nordiccab_intl_subtab', intlSubTab);
  }, [intlSubTab]);

  useEffect(() => {
    localStorage.setItem('nordiccab_country', JSON.stringify(activeCountry));
  }, [activeCountry]);

  useEffect(() => {
    localStorage.setItem('nordiccab_ferry_passes', JSON.stringify(ferryPasses));
  }, [ferryPasses]);

  useEffect(() => {
    localStorage.setItem('nordiccab_saved_stops', JSON.stringify(savedStops));
  }, [savedStops]);

  useEffect(() => {
    localStorage.setItem('nordiccab_cached_route', JSON.stringify(cachedRoute));
  }, [cachedRoute]);

  useEffect(() => {
    const persistedProfile: TruckProfile = {
      ...truckProfile,
      adrCertified: false,
      adrCargo: {
        adrClass: 'none',
        unNumber: '',
        tunnelCode: 'none',
      },
    };
    localStorage.setItem('nordiccab_truck', JSON.stringify(persistedProfile));
  }, [truckProfile]);

  useEffect(() => {
    localStorage.setItem(
      'nordiccab_route_settings',
      JSON.stringify(truckRouteSettings)
    );
  }, [truckRouteSettings]);

  useEffect(() => {
    localStorage.setItem('nordiccab_checklist', JSON.stringify(checklist));
  }, [checklist]);

  useEffect(() => {
    localStorage.setItem('nordiccab_tacho', JSON.stringify(tacho));
  }, [tacho]);

  useEffect(() => {
    localStorage.setItem('nordiccab_customer_docks', JSON.stringify(customerDocks));
  }, [customerDocks]);

  useEffect(() => {
    localStorage.setItem('nordiccab_dock_timer', JSON.stringify(dockTimer));
  }, [dockTimer]);

  // Live 1-second tachograph ticker + immediate catch-up when returning from background
  useEffect(() => {
    if (
      tacho.status !== 'driving' &&
      tacho.status !== 'break' &&
      tacho.status !== 'resting'
    ) {
      return;
    }

    const advanceFromLastTick = () => {
      const now = Date.now();
      setTacho((prev) => {
        const delta = Math.max(
          1,
          Math.floor((now - (prev.lastTickAt || now)) / 1000)
        );
        if (prev.status === 'driving') {
          return {
            ...prev,
            continuousDriveSeconds: prev.continuousDriveSeconds + delta,
            dailyDriveSeconds: prev.dailyDriveSeconds + delta,
            weeklyDriveSeconds: (prev.weeklyDriveSeconds ?? 0) + delta,
            biweeklyDriveSeconds: (prev.biweeklyDriveSeconds ?? 0) + delta,
            lastTickAt: now,
          };
        }
        if (prev.status === 'break') {
          const nextBreak = prev.breakSeconds + delta;
          return {
            ...prev,
            breakSeconds: nextBreak,
            continuousDriveSeconds:
              nextBreak >= 45 * 60 ? 0 : prev.continuousDriveSeconds,
            lastTickAt: now,
          };
        }
        if (prev.status === 'resting') {
          return {
            ...prev,
            restSeconds: (prev.restSeconds ?? 0) + delta,
            lastTickAt: now,
          };
        }
        return prev;
      });
    };

    const interval = window.setInterval(advanceFromLastTick, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        advanceFromLastTick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [tacho.status]);

  const manualNonDriveOverrideUntilRef = useRef<number>(0);

  // Global GPS motion watcher: auto-start driving time when real movement (>= 10 km/u) is detected
  useEffect(() => {
    const autoEnabled = tacho.autoStartOnMotion !== false;
    if (!autoEnabled || tacho.status === 'driving') return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;

    let prevFix: {
      lat: number;
      lng: number;
      ts: number;
      accuracy: number | null;
    } | null = null;
    let motionHits = 0;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (Date.now() < manualNonDriveOverrideUntilRef.current) {
          motionHits = 0;
          return;
        }

        const current = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        const ts = pos.timestamp || Date.now();
        const accuracy = Number.isFinite(pos.coords.accuracy)
          ? pos.coords.accuracy
          : null;

        // Ignore coarse Wi-Fi / cell-tower jumps that cause stationary drift
        if (accuracy !== null && accuracy > 120) {
          return;
        }

        let detectedMoving = false;
        let highConfidenceDoppler = false;

        if (
          pos.coords.speed !== null &&
          !Number.isNaN(pos.coords.speed) &&
          pos.coords.speed >= 0
        ) {
          const speedKmh = pos.coords.speed * 3.6;
          if (speedKmh >= 10 && speedKmh <= 140) {
            if (accuracy === null || accuracy <= 65) {
              detectedMoving = true;
              if (speedKmh >= 12 && accuracy !== null && accuracy <= 50) {
                highConfidenceDoppler = true;
              }
            }
          } else if (speedKmh < 4) {
            motionHits = 0;
          }
        } else if (prevFix) {
          const dtSec = (ts - prevFix.ts) / 1000;
          const distM = haversineMeters(prevFix, current);
          if (
            dtSec >= 2 &&
            dtSec <= 25 &&
            (accuracy === null || accuracy <= 65) &&
            (prevFix.accuracy === null || prevFix.accuracy <= 65)
          ) {
            const derivedKmh = (distM / dtSec) * 3.6;
            if (distM >= 35 && derivedKmh >= 10 && derivedKmh <= 135) {
              detectedMoving = true;
            } else if (dtSec >= 4 && derivedKmh < 5) {
              motionHits = 0;
            }
          }
        }

        if (accuracy === null || accuracy <= 80) {
          prevFix = { lat: current.lat, lng: current.lng, ts, accuracy };
        }

        if (detectedMoving) {
          motionHits += 1;
        }

        if (highConfidenceDoppler || motionHits >= 2) {
          setTacho((prev) => {
            if (prev.status === 'driving' || prev.autoStartOnMotion === false) {
              return prev;
            }
            return {
              ...prev,
              status: 'driving',
              restSeconds: 0,
              lastTickAt: Date.now(),
            };
          });
        }
      },
      () => {
        // Silent ignore when GPS permission is denied or unavailable
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [tacho.status, tacho.autoStartOnMotion]);

  const handleToggleSaveStop = (stop: SavedStop) => {
    setSavedStops((prev) => {
      const exists = prev.some((s) => s.id === stop.id);
      if (exists) return prev.filter((s) => s.id !== stop.id);
      return [stop, ...prev];
    });
  };

  const handleNavigateToDestination = (label: string, coords?: LatLngPoint) => {
    setExternalDest({ label, coords });
    setActiveTab('route');
  };

  const handleChangeTachoStatus = (status: TachographState['status']) => {
    if (status !== 'driving') {
      manualNonDriveOverrideUntilRef.current = Date.now() + 25_000;
    } else {
      manualNonDriveOverrideUntilRef.current = 0;
    }
    setTacho((prev) => ({
      ...prev,
      status,
      breakSeconds: status === 'resting' ? 0 : prev.breakSeconds,
      continuousDriveSeconds:
        status === 'resting' ? 0 : prev.continuousDriveSeconds,
      dailyDriveSeconds: status === 'resting' ? 0 : prev.dailyDriveSeconds,
      dailyDriveLimitHours: status === 'resting' ? 9 : prev.dailyDriveLimitHours ?? 9,
      restSeconds:
        status === 'resting'
          ? 0
          : status === 'driving'
          ? 0
          : prev.restSeconds ?? 0,
      restTargetHours: status === 'resting' ? 11 : prev.restTargetHours ?? 11,
      lastTickAt: Date.now(),
    }));
  };

  const handleToggleAutoStartOnMotion = () => {
    setTacho((prev) => ({
      ...prev,
      autoStartOnMotion: prev.autoStartOnMotion === false,
    }));
  };

  const handleResetTacho = () => {
    setTacho((prev) => ({
      ...prev,
      status: 'idle',
      continuousDriveSeconds: 0,
      dailyDriveSeconds: 0,
      dailyDriveLimitHours: 9,
      breakSeconds: 0,
      restSeconds: 0,
      restTargetHours: 11,
      lastTickAt: Date.now(),
    }));
  };

  const handleToggleExtendedDay = () => {
    setTacho((prev) => {
      const currentLimit = prev.dailyDriveLimitHours ?? 9;
      const used = prev.extendedDaysUsedThisWeek ?? 0;
      if (currentLimit === 9) {
        if (used >= 2) return prev;
        return {
          ...prev,
          dailyDriveLimitHours: 10,
          extendedDaysUsedThisWeek: used + 1,
        };
      }
      return {
        ...prev,
        dailyDriveLimitHours: 9,
        extendedDaysUsedThisWeek: Math.max(0, used - 1),
      };
    });
  };

  const handleUseReducedRest = () => {
    setTacho((prev) => ({
      ...prev,
      status: 'resting',
      continuousDriveSeconds: 0,
      dailyDriveSeconds: 0,
      breakSeconds: 0,
      restSeconds: 0,
      restTargetHours: 9,
      dailyDriveLimitHours: 9,
      reducedRestsUsedThisWeek: Math.min(3, (prev.reducedRestsUsedThisWeek ?? 0) + 1),
      lastTickAt: Date.now(),
    }));
  };

  const handleResetWeek = () => {
    setTacho((prev) => ({
      ...prev,
      weeklyDriveSeconds: 0,
      extendedDaysUsedThisWeek: 0,
      reducedRestsUsedThisWeek: 0,
      dailyDriveLimitHours: 9,
      lastTickAt: Date.now(),
    }));
  };

  const handleResetBiweek = () => {
    setTacho((prev) => ({
      ...prev,
      weeklyDriveSeconds: 0,
      biweeklyDriveSeconds: 0,
      extendedDaysUsedThisWeek: 0,
      reducedRestsUsedThisWeek: 0,
      dailyDriveLimitHours: 9,
      lastTickAt: Date.now(),
    }));
  };

  const handleAdjustDriveMinutes = (deltaMinutes: number) => {
    const delta = deltaMinutes * 60;
    setTacho((prev) => ({
      ...prev,
      continuousDriveSeconds: Math.max(0, prev.continuousDriveSeconds + delta),
      dailyDriveSeconds: Math.max(0, prev.dailyDriveSeconds + delta),
      weeklyDriveSeconds: Math.max(0, (prev.weeklyDriveSeconds ?? 0) + delta),
      biweeklyDriveSeconds: Math.max(0, (prev.biweeklyDriveSeconds ?? 0) + delta),
      lastTickAt: Date.now(),
    }));
  };

  const handleAddCustomerDock = (
    entry: Omit<CustomerDockEntry, 'id' | 'totalWaitMinutes' | 'waitLogCount'>
  ) => {
    const created: CustomerDockEntry = {
      ...entry,
      id: `dock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      totalWaitMinutes: 0,
      waitLogCount: 0,
    };
    setCustomerDocks((prev) => [created, ...prev]);
  };

  const handleDeleteCustomerDock = (id: string) => {
    if (dockTimer?.customerId === id) {
      setDockTimer(null);
    }
    try {
      const dismissed = readStorage<string[]>('nordiccab_dismissed_docks', []);
      if (!dismissed.includes(id)) {
        localStorage.setItem(
          'nordiccab_dismissed_docks',
          JSON.stringify([...dismissed, id])
        );
      }
    } catch {
      // ignore
    }
    setCustomerDocks((prev) => prev.filter((d) => d.id !== id));
  };

  const handleToggleDockTimer = (customerId: string) => {
    if (dockTimer && dockTimer.customerId === customerId) {
      const elapsedMin = Math.max(
        1,
        Math.round((Date.now() - dockTimer.startedAt) / 60000)
      );
      const todayStr = new Date().toISOString().slice(0, 10);
      setCustomerDocks((prev) =>
        prev.map((d) =>
          d.id === customerId
            ? {
                ...d,
                totalWaitMinutes: d.totalWaitMinutes + elapsedMin,
                waitLogCount: d.waitLogCount + 1,
                lastVisitedAt: todayStr,
              }
            : d
        )
      );
      setDockTimer(null);
      return;
    }

    if (dockTimer && dockTimer.customerId !== customerId) {
      // Stop previous timer cleanly and save its minutes before starting the new one
      const prevElapsed = Math.max(
        1,
        Math.round((Date.now() - dockTimer.startedAt) / 60000)
      );
      const todayStr = new Date().toISOString().slice(0, 10);
      setCustomerDocks((prev) =>
        prev.map((d) =>
          d.id === dockTimer.customerId
            ? {
                ...d,
                totalWaitMinutes: d.totalWaitMinutes + prevElapsed,
                waitLogCount: d.waitLogCount + 1,
                lastVisitedAt: todayStr,
              }
            : d
        )
      );
    }

    setDockTimer({ customerId, startedAt: Date.now() });
  };

  const handleToggleChecklist = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const remainingDriveSeconds = Math.max(
    0,
    4.5 * 3600 - tacho.continuousDriveSeconds
  );
  const remainingDailySeconds = Math.max(
    0,
    (tacho.dailyDriveLimitHours ?? 9) * 3600 - tacho.dailyDriveSeconds
  );

  const mainContent = (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100 pb-24 md:pb-10 transition-colors">
      {/* Quota Exceeded Banner (required for Demo / GHP Key apps) */}
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 h-[52px] bg-white/90 dark:bg-[#090D16]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('cab')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            NordicCab
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-2 ${
                    active
                      ? 'text-slate-900 dark:text-amber-400 border-amber-500 font-semibold'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 shrink-0" />
                  <span>Dagmodus</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 shrink-0" />
                  <span>Nachtmodus</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <OfflineIndicator />

      {/* Main Workspace */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
        {activeTab === 'cab' && (
          <CabHub
            activeCountry={activeCountry}
            onSelectCountry={setActiveCountry}
            onQuickSwitchTab={setActiveTab}
            tacho={tacho}
            onChangeTachoStatus={handleChangeTachoStatus}
            onToggleAutoStartOnMotion={handleToggleAutoStartOnMotion}
            onResetTacho={handleResetTacho}
            onToggleExtendedDay={handleToggleExtendedDay}
            onUseReducedRest={handleUseReducedRest}
            onResetWeek={handleResetWeek}
            onResetBiweek={handleResetBiweek}
            onAdjustDriveMinutes={handleAdjustDriveMinutes}
            truckProfile={truckProfile}
            onUpdateTruckProfile={setTruckProfile}
            checklist={checklist}
            onToggleChecklist={handleToggleChecklist}
            savedStopsCount={savedStops.length}
            passesCount={ferryPasses.length}
            customerDocks={customerDocks}
            dockTimer={dockTimer}
            onAddCustomerDock={handleAddCustomerDock}
            onDeleteCustomerDock={handleDeleteCustomerDock}
            onToggleDockTimer={handleToggleDockTimer}
            onNavigateToDock={(entry) =>
              handleNavigateToDestination(
                `${entry.name}, ${entry.address}`,
                entry.coords
              )
            }
          />
        )}

        {activeTab === 'route' && (
          <RouteNavigator
            isDark={isDark}
            activeCountry={activeCountry}
            onSelectCountry={setActiveCountry}
            onQuickSwitchTab={setActiveTab}
            externalDestination={externalDest}
            onClearExternalDestination={() => setExternalDest(null)}
            truckProfile={truckProfile}
            onUpdateTruckProfile={setTruckProfile}
            truckRouteSettings={truckRouteSettings}
            onUpdateTruckRouteSettings={setTruckRouteSettings}
            savedStops={savedStops}
            remainingDriveSeconds={remainingDriveSeconds}
            remainingDailySeconds={remainingDailySeconds}
            tachoStatus={tacho.status}
            autoStartTachoOnMotion={tacho.autoStartOnMotion !== false}
            onToggleAutoStartTachoOnMotion={handleToggleAutoStartOnMotion}
            cachedRoute={cachedRoute}
            onSaveCachedRoute={setCachedRoute}
          />
        )}

        {activeTab === 'radio' && <MusicPlayer activeCountry={activeCountry} />}

        {activeTab === 'documents' && (
          <DocumentsLog activeCountry={activeCountry} />
        )}

        {activeTab === 'parking' && (
          <ParkingFinder
            isDark={isDark}
            savedStops={savedStops}
            onToggleSaveStop={handleToggleSaveStop}
            onNavigateToStop={handleNavigateToDestination}
          />
        )}

        {activeTab === 'intl' && (
          <div className="space-y-5">
            <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1">
              <button
                type="button"
                onClick={() => setIntlSubTab('translator')}
                className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                  intlSubTab === 'translator'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Languages className="w-4 h-4" />
                <span>Klantentolk (Wereldwijd)</span>
              </button>
              <button
                type="button"
                onClick={() => setIntlSubTab('ferry')}
                className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                  intlSubTab === 'ferry'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>Boot QR & E-mail Boeking</span>
              </button>
            </div>

            {intlSubTab === 'translator' ? (
              <CustomerTranslator activeCountry={activeCountry} />
            ) : (
              <FerryBooking
                passes={ferryPasses}
                truckProfile={truckProfile}
                onAddPass={(p) => setFerryPasses((prev) => [p, ...prev])}
                onDeletePass={(id) =>
                  setFerryPasses((prev) => prev.filter((p) => p.id !== id))
                }
                onNavigateToTerminal={handleNavigateToDestination}
              />
            )}
          </div>
        )}
      </main>

      <CabMiniPlayer
        activeTab={activeTab}
        onOpenRadioTab={() => setActiveTab('radio')}
      />

      {/* Mobile Bottom Thumb-Zone Navigation Bar (64px) */}
      <nav
        aria-label="Hoofdnavigatie"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-6 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                active
                  ? 'text-amber-600 dark:text-amber-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );

  const wrappedWithAudio = <GlobalAudioProvider>{mainContent}</GlobalAudioProvider>;

  if (!MAPS_API_KEY) {
    return wrappedWithAudio;
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      language="nl"
      region="NL"
      libraries={['places', 'routes', 'marker']}
    >
      {wrappedWithAudio}
    </APIProvider>
  );
}
