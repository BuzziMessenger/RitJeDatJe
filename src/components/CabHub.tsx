import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Clock,
  Coffee,
  FileText,
  Flame,
  Moon,
  Navigation,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Search,
  Square,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  ADR_CLASSES,
  DRIVER_COUNTRIES,
  getDrivingBanStatus,
} from '../data/countryRules';
import type {
  ActiveDockTimer,
  AdrClassId,
  AppTab,
  ChecklistItem,
  CustomerDockEntry,
  DriverCountry,
  TachographState,
  TruckProfile,
} from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface CabHubProps {
  activeCountry: DriverCountry;
  onSelectCountry: (country: DriverCountry) => void;
  onQuickSwitchTab: (tab: AppTab) => void;
  tacho: TachographState;
  onChangeTachoStatus: (status: TachographState['status']) => void;
  onToggleAutoStartOnMotion: () => void;
  onResetTacho: () => void;
  onToggleExtendedDay: () => void;
  onUseReducedRest: () => void;
  onResetWeek: () => void;
  onResetBiweek: () => void;
  onAdjustDriveMinutes: (deltaMinutes: number) => void;
  truckProfile: TruckProfile;
  onUpdateTruckProfile: (next: TruckProfile) => void;
  checklist: ChecklistItem[];
  onToggleChecklist: (id: string) => void;
  savedStopsCount: number;
  passesCount: number;
  customerDocks: CustomerDockEntry[];
  dockTimer: ActiveDockTimer | null;
  onAddCustomerDock: (
    entry: Omit<CustomerDockEntry, 'id' | 'totalWaitMinutes' | 'waitLogCount'>
  ) => void;
  onDeleteCustomerDock: (id: string) => void;
  onToggleDockTimer: (customerId: string) => void;
  onNavigateToDock: (entry: CustomerDockEntry) => void;
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s
    .toString()
    .padStart(2, '0')}`;
}

function formatHoursMinutes(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  return `${h}u ${m.toString().padStart(2, '0')}m`;
}

const MAX_CONTINUOUS_DRIVE = 4.5 * 3600; // 4u 30m
const MAX_WEEKLY_DRIVE = 56 * 3600; // 56u per week
const MAX_BIWEEKLY_DRIVE = 90 * 3600; // 90u per 2 weken
const REQUIRED_BREAK = 45 * 60; // 45m

export const CabHub: React.FC<CabHubProps> = ({
  activeCountry,
  onSelectCountry,
  onQuickSwitchTab,
  tacho,
  onChangeTachoStatus,
  onToggleAutoStartOnMotion,
  onResetTacho,
  onToggleExtendedDay,
  onUseReducedRest,
  onResetWeek,
  onResetBiweek,
  onAdjustDriveMinutes,
  truckProfile,
  onUpdateTruckProfile,
  checklist,
  onToggleChecklist,
  savedStopsCount,
  passesCount,
  customerDocks,
  dockTimer,
  onAddCustomerDock,
  onDeleteCustomerDock,
  onToggleDockTimer,
  onNavigateToDock,
}) => {
  const dailyLimitHours = tacho.dailyDriveLimitHours ?? 9;
  const maxDailyDrive = dailyLimitHours * 3600;
  const weeklyDriveSec = tacho.weeklyDriveSeconds ?? tacho.dailyDriveSeconds;
  const biweeklyDriveSec = tacho.biweeklyDriveSeconds ?? weeklyDriveSec;
  const extendedUsed = tacho.extendedDaysUsedThisWeek ?? 0;
  const reducedRestsUsed = tacho.reducedRestsUsedThisWeek ?? 0;

  const remainingContinuous = Math.max(
    0,
    MAX_CONTINUOUS_DRIVE - tacho.continuousDriveSeconds
  );
  const remainingDaily = Math.max(0, maxDailyDrive - tacho.dailyDriveSeconds);
  const remainingWeekly = Math.max(0, MAX_WEEKLY_DRIVE - weeklyDriveSec);
  const remainingBiweekly = Math.max(0, MAX_BIWEEKLY_DRIVE - biweeklyDriveSec);
  const remainingBreak = Math.max(0, REQUIRED_BREAK - tacho.breakSeconds);

  const driveProgressPct = Math.min(
    100,
    Math.round((tacho.continuousDriveSeconds / MAX_CONTINUOUS_DRIVE) * 100)
  );
  const weeklyProgressPct = Math.min(
    100,
    Math.round((weeklyDriveSec / MAX_WEEKLY_DRIVE) * 100)
  );
  const biweeklyProgressPct = Math.min(
    100,
    Math.round((biweeklyDriveSec / MAX_BIWEEKLY_DRIVE) * 100)
  );

  const restTargetHours = tacho.restTargetHours ?? 11;
  const restSeconds = tacho.restSeconds ?? 0;
  const maxRestSeconds = restTargetHours * 3600;
  const remainingRestSeconds = Math.max(0, maxRestSeconds - restSeconds);
  const restProgressPct = Math.min(
    100,
    Math.round((restSeconds / maxRestSeconds) * 100)
  );

  // Driving ban date selector (defaults to today)
  const [banCheckDate, setBanCheckDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const parsedBanDate = useMemo(() => {
    const parts = banCheckDate.split('-').map(Number);
    if (parts.length === 3 && !parts.some(Number.isNaN)) {
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }
    return new Date();
  }, [banCheckDate]);
  const banStatus = useMemo(
    () => getDrivingBanStatus(activeCountry, parsedBanDate),
    [activeCountry, parsedBanDate]
  );

  // Customer & dock book + live timer tick + worldwide address autocomplete
  const [dockSearch, setDockSearch] = useState('');
  const [worldwideDockResults, setWorldwideDockResults] = useState<
    Array<{ label: string; lat: number; lng: number }>
  >([]);
  const [showAddDockForm, setShowAddDockForm] = useState(false);
  const [newDockName, setNewDockName] = useState('');
  const [newDockCountry, setNewDockCountry] = useState<string>(activeCountry);
  const [newDockAddress, setNewDockAddress] = useState('');
  const [newDockCoords, setNewDockCoords] = useState<{ lat: number; lng: number } | undefined>(
    undefined
  );
  const [newDockAddrSuggest, setNewDockAddrSuggest] = useState<
    Array<{ label: string; lat: number; lng: number }>
  >([]);
  const [showNewDockSuggest, setShowNewDockSuggest] = useState(false);
  const [newDockGate, setNewDockGate] = useState('');
  const [newDockInfo, setNewDockInfo] = useState('');
  const [newDockHours, setNewDockHours] = useState('');
  const [newDockNote, setNewDockNote] = useState('');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    setNewDockCountry(activeCountry);
  }, [activeCountry]);

  useEffect(() => {
    const q = dockSearch.trim();
    if (q.length < 3) {
      setWorldwideDockResults([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode-suggest?q=${encodeURIComponent(q)}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          suggestions?: Array<{ label: string; lat: number; lng: number }>;
        };
        if (!cancelled) {
          setWorldwideDockResults(
            Array.isArray(data.suggestions) ? data.suggestions : []
          );
        }
      } catch {
        if (!cancelled) setWorldwideDockResults([]);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [dockSearch]);

  useEffect(() => {
    if (!showNewDockSuggest) {
      setNewDockAddrSuggest([]);
      return;
    }
    const q = newDockAddress.trim();
    if (q.length < 3) {
      setNewDockAddrSuggest([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode-suggest?q=${encodeURIComponent(q)}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          suggestions?: Array<{ label: string; lat: number; lng: number }>;
        };
        if (!cancelled) {
          setNewDockAddrSuggest(
            Array.isArray(data.suggestions) ? data.suggestions : []
          );
        }
      } catch {
        if (!cancelled) setNewDockAddrSuggest([]);
      }
    }, 320);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [newDockAddress, showNewDockSuggest]);

  useEffect(() => {
    if (!dockTimer) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [dockTimer]);

  const filteredDocks = useMemo(() => {
    const q = dockSearch.trim().toLowerCase();
    if (!q) return customerDocks;
    return customerDocks.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.address.toLowerCase().includes(q) ||
        d.country.toLowerCase().includes(q) ||
        d.note.toLowerCase().includes(q)
    );
  }, [customerDocks, dockSearch]);

  const handleSaveNewDock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDockName.trim() || !newDockAddress.trim()) return;
    onAddCustomerDock({
      name: newDockName.trim(),
      country: newDockCountry,
      address: newDockAddress.trim(),
      coords: newDockCoords,
      gateCode: newDockGate.trim() || 'Melden bij receptie / portier',
      dockInfo: newDockInfo.trim() || 'Dock aanmelden bij aankomst',
      openingHours: newDockHours.trim() || '06:00 – 18:00',
      note: newDockNote.trim(),
    });
    setNewDockName('');
    setNewDockAddress('');
    setNewDockCoords(undefined);
    setNewDockGate('');
    setNewDockInfo('');
    setNewDockHours('');
    setNewDockNote('');
    setShowAddDockForm(false);
  };

  const countryChecklist = checklist.filter(
    (item) => item.country === activeCountry
  );
  const countryCheckedCount = countryChecklist.filter((i) => i.checked).length;

  const currentAdrClass = truckProfile.adrCargo?.adrClass ?? 'none';

  const handleAdrClassChange = (adrClass: AdrClassId) => {
    const spec = ADR_CLASSES.find((a) => a.id === adrClass) ?? ADR_CLASSES[0];
    onUpdateTruckProfile({
      ...truckProfile,
      adrCertified: adrClass !== 'none',
      adrCargo: {
        adrClass,
        unNumber: adrClass === 'none' ? '' : (truckProfile.adrCargo?.unNumber ?? ''),
        tunnelCode: spec.defaultTunnelCode,
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* General Driver Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 h-44 sm:h-52">
        <img
          src="/src/assets/images/scandinavia_highway_night_1796915541539.jpg"
          alt="Vrachtwagen onderweg voor nationaal en internationaal transport"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-slate-950/20" />
        <div className="absolute inset-0 p-5 sm:p-6 flex flex-col justify-end">
          <div className="text-xs font-medium text-amber-300">
            Nationaal & Internationaal Vervoer · EU 561/2006 · {truckProfile.plateNumber} ({activeCountry})
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Chauffeurspagina & Rijtijden
          </h1>
        </div>
      </div>

      {/* Quick Launch Row for Core Daily Tools */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onQuickSwitchTab('route')}
          className="min-h-[64px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 p-4 flex items-center gap-3.5 text-left cursor-pointer transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
            <Navigation className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm text-slate-900 dark:text-white">
              Vrachtwagennavigatie
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Nationaal & internationaal + ADR
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onQuickSwitchTab('radio')}
          className="min-h-[64px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 p-4 flex items-center gap-3.5 text-left cursor-pointer transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-slate-800 text-amber-400 flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm text-slate-900 dark:text-white">
              Radio & Non-Stop Metal/Hits
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              250+ werkende zenders + offline audio
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onQuickSwitchTab('documents')}
          className="min-h-[64px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 p-4 flex items-center gap-3.5 text-left cursor-pointer transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm text-slate-900 dark:text-white">
              Dagdocumenten & CMR
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Vrachtbrieven & dagbundel mailen
            </div>
          </div>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Tachograph (Daily + Weekly + Biweekly), Truck & Customer Docks */}
        <div className="lg:col-span-7 space-y-5">
          {/* Tachograph Tracker (4u30 / 9u-10u / 56u Week / 90u 2-Week) */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Rij- & Rusttijden Tracker (EU 561/2006)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Dagblok, 56u weeklimiet en 90u tweeweekse rijtijd naast je digitale tacho.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onAdjustDriveMinutes(-15)}
                  className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  title="Trek 15 minuten af om gelijk te zetten met tacho"
                >
                  -15m
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustDriveMinutes(15)}
                  className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  title="Tel 15 minuten op om gelijk te zetten met tacho"
                >
                  +15m
                </button>
                <button
                  type="button"
                  onClick={onResetTacho}
                  className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Nieuwe dienst</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Tot 45m pauze
                </div>
                <div
                  className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                    remainingContinuous < 1800
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {formatClock(remainingContinuous)}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Resterend vandaag ({dailyLimitHours}u)
                </div>
                <div
                  className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                    remainingDaily < 1800
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {formatClock(remainingDaily)}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Pauze nog nodig
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1">
                  {formatClock(remainingBreak)}
                </div>
              </div>
            </div>

            {/* 4u30 Progress bar */}
            <div>
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                <span>Ononderbroken rijblok (4u 30m)</span>
                <span className="font-mono tabular-nums">{driveProgressPct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-amber-500 transition-transform origin-left"
                  style={{ width: `${driveProgressPct}%` }}
                />
              </div>
            </div>

            {/* Live Daily Rest Banner when Resting or Rest Accumulated (persists even when closed) */}
            {(tacho.status === 'resting' || restSeconds > 0) && (
              <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
                    <Moon className="w-4 h-4 text-sky-500" />
                    <span>
                      {tacho.status === 'resting'
                        ? `Dagrust actief (doel ${restTargetHours}u · loopt door bij afsluiten)`
                        : `Opgebouwde rusttijd (doel ${restTargetHours}u)`}
                    </span>
                  </span>
                  <span className="font-mono font-bold tabular-nums text-sky-900 dark:text-sky-100">
                    {formatClock(restSeconds)} / {restTargetHours}u 00m
                  </span>
                </div>
                <div className="h-2 rounded-full bg-sky-200/70 dark:bg-sky-950 overflow-hidden">
                  <div
                    className="h-full bg-sky-500 transition-all"
                    style={{ width: `${restProgressPct}%` }}
                  />
                </div>
                <div className="text-[11px] font-mono text-sky-800 dark:text-sky-300">
                  {remainingRestSeconds === 0
                    ? `Volledige ${restTargetHours}u rust behaald — je mag weer rijden.`
                    : `Nog ${formatClock(remainingRestSeconds)} tot ${restTargetHours}u rust voldaan.`}
                </div>
              </div>
            )}

            {/* Primary Tacho Controls */}
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  onChangeTachoStatus(
                    tacho.status === 'driving' ? 'idle' : 'driving'
                  )
                }
                className={`min-h-[48px] rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors border ${
                  tacho.status === 'driving'
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {tacho.status === 'driving' ? (
                  <Square className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span>{tacho.status === 'driving' ? 'Rijden actief' : 'Start rijden'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onChangeTachoStatus(tacho.status === 'break' ? 'idle' : 'break')
                }
                className={`min-h-[48px] rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors border ${
                  tacho.status === 'break'
                    ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Coffee className="w-4 h-4" />
                <span>{tacho.status === 'break' ? 'Pauze actief' : '45m Pauze'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onChangeTachoStatus(
                    tacho.status === 'resting' ? 'idle' : 'resting'
                  )
                }
                className={`min-h-[48px] rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors border ${
                  tacho.status === 'resting'
                    ? 'bg-sky-500 text-slate-950 border-sky-500'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>{tacho.status === 'resting' ? 'Rust actief' : 'Dagrust 11u'}</span>
              </button>
            </div>

            <label className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 px-3.5 py-2.5 text-xs cursor-pointer">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                Rijtijd automatisch starten zodra live GPS beweging heeft (≥ 10 km/u)
              </span>
              <input
                type="checkbox"
                checked={tacho.autoStartOnMotion !== false}
                onChange={onToggleAutoStartOnMotion}
                className="w-4 h-4 accent-amber-500 rounded shrink-0"
              />
            </label>

            {/* Week (56u) & 2-Week (90u) Tachograph Limits */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Weekrijtijd (max 56u)
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-white font-bold">
                      {formatHoursMinutes(weeklyDriveSec)} / 56u
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        weeklyProgressPct > 88 ? 'bg-red-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${weeklyProgressPct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    Nog beschikbaar: {formatHoursMinutes(remainingWeekly)}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      2-Weekse rijtijd (max 90u)
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-white font-bold">
                      {formatHoursMinutes(biweeklyDriveSec)} / 90u
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        biweeklyProgressPct > 88 ? 'bg-red-500' : 'bg-sky-500'
                      }`}
                      style={{ width: `${biweeklyProgressPct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    Nog beschikbaar: {formatHoursMinutes(remainingBiweekly)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleExtendedDay}
                  disabled={dailyLimitHours === 9 && extendedUsed >= 2}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold border cursor-pointer disabled:opacity-50 transition-colors ${
                    dailyLimitHours === 10
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {dailyLimitHours === 10
                    ? `10u rijdag actief (${extendedUsed}/2)`
                    : `Gebruik 10u rijdag (${extendedUsed}/2)`}
                </button>

                <button
                  type="button"
                  onClick={onUseReducedRest}
                  disabled={reducedRestsUsed >= 3}
                  className="min-h-[38px] px-3 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
                >
                  9u verkorte rust ({reducedRestsUsed}/3)
                </button>

                <button
                  type="button"
                  onClick={onResetWeek}
                  className="min-h-[38px] px-3 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Week afsluiten
                </button>

                <button
                  type="button"
                  onClick={onResetBiweek}
                  className="min-h-[38px] px-3 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Reset 90u
                </button>
              </div>
            </div>
          </div>

          {/* Customer & Dock Address Book + Wait-Time Timer */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-amber-500" />
                  <span>Laad- & Losadressenboek + Wachttijdtimer</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Poortcodes, docks en directe wachttijdregistratie per klant.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAddDockForm((v) => !v)}
                className="min-h-[40px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{showAddDockForm ? 'Sluiten' : 'Klant toevoegen'}</span>
              </button>
            </div>

            {showAddDockForm && (
              <form
                onSubmit={handleSaveNewDock}
                className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newDockName}
                    onChange={(e) => setNewDockName(e.target.value)}
                    placeholder="Klantnaam (bijv. Kuehne+Nagel)"
                    className="sm:col-span-2 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white"
                  />
                  <select
                    value={newDockCountry}
                    onChange={(e) => setNewDockCountry(e.target.value)}
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white"
                  >
                    {Array.from(
                      new Set([
                        ...DRIVER_COUNTRIES,
                        'Frankrijk',
                        'Polen',
                        'Spanje',
                        'Italië',
                        'Oostenrijk',
                        'Zwitserland',
                        'Verenigd Koninkrijk',
                        'Overig (Wereldwijd)',
                        ...(newDockCountry ? [newDockCountry] : []),
                      ])
                    ).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    required
                    value={newDockAddress}
                    onFocus={() => setShowNewDockSuggest(true)}
                    onBlur={() => {
                      window.setTimeout(() => setShowNewDockSuggest(false), 180);
                    }}
                    onChange={(e) => {
                      setNewDockAddress(e.target.value);
                      setNewDockCoords(undefined);
                      setShowNewDockSuggest(true);
                    }}
                    placeholder="Zoek volledig wereldwijd laad-/losadres (straat, postcode, stad)..."
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white"
                  />
                  {showNewDockSuggest && newDockAddrSuggest.length > 0 && (
                    <ul className="absolute left-0 right-0 top-12 z-[500] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto">
                      {newDockAddrSuggest.map((s, idx) => (
                        <li key={`${s.lat}-${s.lng}-${idx}`}>
                          <button
                            type="button"
                            onMouseDown={() => {
                              setNewDockAddress(s.label);
                              setNewDockCoords({ lat: s.lat, lng: s.lng });
                              setShowNewDockSuggest(false);
                              const parts = s.label.split(',').map((p) => p.trim());
                              const lastPart = parts[parts.length - 1];
                              if (lastPart && lastPart.length > 2) {
                                setNewDockCountry(lastPart);
                              }
                            }}
                            className="w-full text-left px-3 py-2 text-xs text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {s.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={newDockGate}
                    onChange={(e) => setNewDockGate(e.target.value)}
                    placeholder="Poortcode / PIN"
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={newDockInfo}
                    onChange={(e) => setNewDockInfo(e.target.value)}
                    placeholder="Dock / Aanmelden"
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={newDockHours}
                    onChange={(e) => setNewDockHours(e.target.value)}
                    placeholder="Openingstijden (bijv. 06:00-20:00)"
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newDockNote}
                    onChange={(e) => setNewDockNote(e.target.value)}
                    placeholder="Notitie (pallets ruilen, koelmotor, heftruck, etc.)"
                    className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] px-4 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Adres opslaan
                  </button>
                </div>
              </form>
            )}

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={dockSearch}
                onChange={(e) => setDockSearch(e.target.value)}
                placeholder="Zoek klant, stad, land of dock-notitie..."
                className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {filteredDocks.map((entry) => {
                const isRunning = dockTimer?.customerId === entry.id;
                const elapsedSec = isRunning
                  ? Math.max(0, Math.floor((nowMs - dockTimer.startedAt) / 1000))
                  : 0;
                return (
                  <div
                    key={entry.id}
                    className={`rounded-xl border p-3.5 space-y-2 ${
                      isRunning
                        ? 'border-amber-500 bg-amber-500/10'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {entry.name}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          {entry.country} · {entry.address}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomerDock(entry.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
                        aria-label="Verwijder klantadres"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
                      <div>
                        Poort/PIN: <span className="font-mono text-slate-800 dark:text-slate-200">{entry.gateCode}</span> · {entry.dockInfo}
                      </div>
                      <div>
                        Open: {entry.openingHours}
                        {entry.note ? ` · ${entry.note}` : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200 dark:border-slate-700/70">
                      <div className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                        {isRunning
                          ? `Wachttijd loopt: ${formatClock(elapsedSec)}`
                          : entry.totalWaitMinutes > 0
                          ? `Gelogd: ${entry.totalWaitMinutes} min (${entry.waitLogCount}×)`
                          : 'Nog geen wachttijd gelogd'}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleDockTimer(entry.id)}
                          className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                            isRunning
                              ? 'bg-red-600 hover:bg-red-700 text-white'
                              : 'bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>{isRunning ? 'Stop & bewaar' : 'Start wachttijd'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onNavigateToDock(entry)}
                          className="min-h-[38px] px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Navigeer</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredDocks.length === 0 && worldwideDockResults.length === 0 && (
                <div className="text-center py-6 text-xs text-slate-500 dark:text-slate-400">
                  Geen opgeslagen laad-/losadressen gevonden voor &ldquo;{dockSearch}&rdquo;.
                </div>
              )}

              {worldwideDockResults.length > 0 && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Wereldwijde OpenStreetMap adressen voor &ldquo;{dockSearch}&rdquo;
                  </div>
                  {worldwideDockResults.map((w, idx) => {
                    const parts = w.label.split(',').map((p) => p.trim());
                    const shortName = parts[0] || w.label;
                    const detectedLand = parts[parts.length - 1] || 'Wereldwijd';
                    return (
                      <div
                        key={`ww-${w.lat}-${w.lng}-${idx}`}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {shortName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {w.label}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onAddCustomerDock({
                                name: shortName,
                                country: detectedLand,
                                address: w.label,
                                coords: { lat: w.lat, lng: w.lng },
                                gateCode: 'Melden bij receptie / poort',
                                dockInfo: 'Toegevoegd uit wereldwijd adressenboek',
                                openingHours: 'Onbekend / op afspraak',
                                note: '',
                              })
                            }
                            className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            + Bewaar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onNavigateToDock({
                                id: `ww-${idx}`,
                                name: shortName,
                                country: detectedLand,
                                address: w.label,
                                coords: { lat: w.lat, lng: w.lng },
                                gateCode: '',
                                dockInfo: '',
                                openingHours: '',
                                note: '',
                                totalWaitMinutes: 0,
                                waitLogCount: 0,
                              })
                            }
                            className="min-h-[34px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Navigation className="w-3 h-3" />
                            <span>Navigeer</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Truck Profile & ADR */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Truck className="w-4 h-4 text-amber-500" />
              <span>Mijn Vrachtwagen, Tolbadges & ADR</span>
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Kenteken
                </label>
                <input
                  type="text"
                  value={truckProfile.plateNumber}
                  onChange={(e) =>
                    onUpdateTruckProfile({
                      ...truckProfile,
                      plateNumber: e.target.value.toUpperCase(),
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Hoogte (m)
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={truckProfile.heightMeters}
                  onChange={(e) =>
                    onUpdateTruckProfile({
                      ...truckProfile,
                      heightMeters: Number(e.target.value) || 4.0,
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Gewicht (ton)
                </label>
                <input
                  type="number"
                  value={truckProfile.weightTons}
                  onChange={(e) =>
                    onUpdateTruckProfile({
                      ...truckProfile,
                      weightTons: Number(e.target.value) || 40,
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Lengte (m)
                </label>
                <input
                  type="number"
                  step="0.25"
                  value={truckProfile.lengthMeters}
                  onChange={(e) =>
                    onUpdateTruckProfile({
                      ...truckProfile,
                      lengthMeters: Number(e.target.value) || 16.5,
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="sm:col-span-2">
                <label className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1">
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  <span>ADR-lading voor deze rit (optioneel)</span>
                </label>
                <select
                  value={currentAdrClass}
                  onChange={(e) =>
                    handleAdrClassChange(e.target.value as AdrClassId)
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                >
                  {ADR_CLASSES.map((adr) => (
                    <option key={adr.id} value={adr.id}>
                      {adr.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  UN-nummer
                </label>
                <input
                  type="text"
                  value={truckProfile.adrCargo?.unNumber ?? ''}
                  disabled={currentAdrClass === 'none'}
                  onChange={(e) =>
                    onUpdateTruckProfile({
                      ...truckProfile,
                      adrCargo: {
                        ...(truckProfile.adrCargo ?? {
                          adrClass: currentAdrClass,
                          tunnelCode: 'D',
                        }),
                        unNumber: e.target.value.toUpperCase(),
                      },
                    })
                  }
                  placeholder="bijv. UN1202"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-white disabled:opacity-50"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <label className="min-h-[44px] flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={truckProfile.hasBroBizz}
                  onChange={(e) =>
                    onUpdateTruckProfile({
                      ...truckProfile,
                      hasBroBizz: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span>BroBizz / ØresundGO actief</span>
              </label>

              <label className="min-h-[44px] flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={truckProfile.hasAutoPass}
                  onChange={(e) =>
                    onUpdateTruckProfile({
                      ...truckProfile,
                      hasAutoPass: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span>AutoPASS (Noorwegen)</span>
              </label>

              <label className="min-h-[44px] flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={truckProfile.adrCertified}
                  onChange={(e) =>
                    handleAdrClassChange(e.target.checked ? 'class3' : 'none')
                  }
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span>ADR-lading actief</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Live Driving Bans/Holidays + Country Checklist + Offline Vault */}
        <div className="lg:col-span-5 space-y-5">
          {/* Live Driving Ban & Holiday Checker */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-amber-500" />
                <span>Rijverboden & Feestdagen ({activeCountry})</span>
              </h2>
              <input
                type="date"
                value={banCheckDate}
                onChange={(e) => setBanCheckDate(e.target.value)}
                aria-label="Controleer rijverbod voor datum"
                className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div
              className={`rounded-xl border p-3.5 space-y-1 ${
                banStatus.level === 'ban'
                  ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
                  : banStatus.level === 'advisory'
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                  : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              }`}
            >
              <div className="font-bold text-sm flex items-center gap-2">
                {banStatus.level === 'clear' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>{banStatus.title}</span>
              </div>
              <p className="text-xs leading-relaxed opacity-90">
                {banStatus.summary}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-amber-500" />
                <span>Rit-Checklist ({activeCountry})</span>
              </h2>
              <span className="text-xs font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                {countryCheckedCount}/{countryChecklist.length} gereed
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DRIVER_COUNTRIES.map((country) => (
                <button
                  key={country}
                  type="button"
                  onClick={() => onSelectCountry(country)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors border ${
                    activeCountry === country
                      ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-transparent'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {country}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {countryChecklist.map((item) => (
                <label
                  key={item.id}
                  className="min-h-[52px] p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() => onToggleChecklist(item.id)}
                    className="w-4 h-4 mt-1 accent-amber-500 rounded shrink-0"
                  />
                  <div>
                    <div
                      className={`text-sm font-medium ${
                        item.checked
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {item.label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.detail}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Offline Kluis & App-installatie
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Alles wordt lokaal op je telefoon opgeslagen voor tunnels en overtochten zonder bereik.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {passesCount}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Boot QR-codes
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {savedStopsCount}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Bewaarde stops
                </div>
              </div>
            </div>

            <PWAInstallButton variant="card" />
          </div>
        </div>
      </div>
    </div>
  );
};

