import React, { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import {
  FileText,
  Languages,
  Moon,
  Navigation,
  ParkingSquare,
  QrCode,
  Sun,
  Truck,
} from 'lucide-react';
import { CabHub } from './components/CabHub';
import { CustomerTranslator } from './components/CustomerTranslator';
import { DocumentsLog } from './components/DocumentsLog';
import { FerryBooking } from './components/FerryBooking';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ParkingFinder } from './components/ParkingFinder';
import { RouteNavigator } from './components/RouteNavigator';
import { DEFAULT_COUNTRY_CHECKLISTS, DRIVER_COUNTRIES } from './data/countryRules';
import type {
  AppTab,
  CachedRouteSummary,
  ChecklistItem,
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
  breakSeconds: 0,
  lastTickAt: Date.now(),
};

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
  { id: 'route', label: 'Route', icon: Navigation },
  { id: 'parking', label: 'Parken', icon: ParkingSquare },
  { id: 'ferry', label: 'Boot QR', icon: QrCode },
  { id: 'translator', label: 'Tolk', icon: Languages },
  { id: 'documents', label: 'CMR', icon: FileText },
  { id: 'cab', label: 'Cabine', icon: Truck },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('route');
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
      adrModeLabel: raw.adrModeLabel,
      adrBypassNotes: Array.isArray(raw.adrBypassNotes) ? raw.adrBypassNotes : undefined,
      updatedAt: raw.updatedAt ?? '',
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
      adrCargo: stored.adrCargo ?? DEFAULT_TRUCK_PROFILE.adrCargo,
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
    const stored = readStorage<TachographState>('nordiccab_tacho', DEFAULT_TACHO);
    const elapsedSec = Math.max(
      0,
      Math.floor((Date.now() - (stored.lastTickAt || Date.now())) / 1000)
    );
    if (stored.status === 'driving') {
      return {
        ...stored,
        continuousDriveSeconds: stored.continuousDriveSeconds + elapsedSec,
        dailyDriveSeconds: stored.dailyDriveSeconds + elapsedSec,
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

  // Persist local state for offline access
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
    localStorage.setItem('nordiccab_truck', JSON.stringify(truckProfile));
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

  // Live 1-second tachograph ticker
  useEffect(() => {
    if (tacho.status !== 'driving' && tacho.status !== 'break') return;
    const interval = window.setInterval(() => {
      setTacho((prev) => {
        if (prev.status === 'driving') {
          return {
            ...prev,
            continuousDriveSeconds: prev.continuousDriveSeconds + 1,
            dailyDriveSeconds: prev.dailyDriveSeconds + 1,
            lastTickAt: Date.now(),
          };
        }
        if (prev.status === 'break') {
          const nextBreak = prev.breakSeconds + 1;
          return {
            ...prev,
            breakSeconds: nextBreak,
            continuousDriveSeconds:
              nextBreak >= 45 * 60 ? 0 : prev.continuousDriveSeconds,
            lastTickAt: Date.now(),
          };
        }
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [tacho.status]);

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
    setTacho((prev) => ({
      ...prev,
      status,
      breakSeconds: status === 'resting' ? 0 : prev.breakSeconds,
      continuousDriveSeconds:
        status === 'resting' ? 0 : prev.continuousDriveSeconds,
      dailyDriveSeconds: status === 'resting' ? 0 : prev.dailyDriveSeconds,
      lastTickAt: Date.now(),
    }));
  };

  const handleResetTacho = () => {
    setTacho({
      status: 'idle',
      continuousDriveSeconds: 0,
      dailyDriveSeconds: 0,
      breakSeconds: 0,
      lastTickAt: Date.now(),
    });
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
            onClick={() => setActiveTab('route')}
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
            cachedRoute={cachedRoute}
            onSaveCachedRoute={setCachedRoute}
          />
        )}

        {activeTab === 'parking' && (
          <ParkingFinder
            isDark={isDark}
            savedStops={savedStops}
            onToggleSaveStop={handleToggleSaveStop}
            onNavigateToStop={handleNavigateToDestination}
          />
        )}

        {activeTab === 'ferry' && (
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

        {activeTab === 'translator' && (
          <CustomerTranslator activeCountry={activeCountry} />
        )}

        {activeTab === 'documents' && (
          <DocumentsLog activeCountry={activeCountry} />
        )}

        {activeTab === 'cab' && (
          <CabHub
            activeCountry={activeCountry}
            onSelectCountry={setActiveCountry}
            tacho={tacho}
            onChangeTachoStatus={handleChangeTachoStatus}
            onResetTacho={handleResetTacho}
            truckProfile={truckProfile}
            onUpdateTruckProfile={setTruckProfile}
            checklist={checklist}
            onToggleChecklist={handleToggleChecklist}
            savedStopsCount={savedStops.length}
            passesCount={ferryPasses.length}
          />
        )}
      </main>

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

  if (!MAPS_API_KEY) {
    return mainContent;
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      language="nl"
      region="NL"
      libraries={['places', 'routes', 'marker']}
    >
      {mainContent}
    </APIProvider>
  );
}
