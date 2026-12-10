import React, { useState } from 'react';
import {
  CheckSquare,
  Coffee,
  Flame,
  Moon,
  Music,
  Play,
  RotateCcw,
  Square,
  Truck,
} from 'lucide-react';
import { ADR_CLASSES, DRIVER_COUNTRIES } from '../data/countryRules';
import type {
  AdrClassId,
  ChecklistItem,
  DriverCountry,
  TachographState,
  TruckProfile,
} from '../types';
import { MusicPlayer } from './MusicPlayer';
import { PWAInstallButton } from './PWAInstallButton';

interface CabHubProps {
  activeCountry: DriverCountry;
  onSelectCountry: (country: DriverCountry) => void;
  tacho: TachographState;
  onChangeTachoStatus: (status: TachographState['status']) => void;
  onResetTacho: () => void;
  truckProfile: TruckProfile;
  onUpdateTruckProfile: (next: TruckProfile) => void;
  checklist: ChecklistItem[];
  onToggleChecklist: (id: string) => void;
  savedStopsCount: number;
  passesCount: number;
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

const MAX_CONTINUOUS_DRIVE = 4.5 * 3600; // 4u 30m
const MAX_DAILY_DRIVE = 9 * 3600; // 9u
const REQUIRED_BREAK = 45 * 60; // 45m

export const CabHub: React.FC<CabHubProps> = ({
  activeCountry,
  onSelectCountry,
  tacho,
  onChangeTachoStatus,
  onResetTacho,
  truckProfile,
  onUpdateTruckProfile,
  checklist,
  onToggleChecklist,
  savedStopsCount,
  passesCount,
}) => {
  const [cabSection, setCabSection] = useState<'tacho' | 'music'>('tacho');

  const remainingContinuous = Math.max(
    0,
    MAX_CONTINUOUS_DRIVE - tacho.continuousDriveSeconds
  );
  const remainingDaily = Math.max(0, MAX_DAILY_DRIVE - tacho.dailyDriveSeconds);
  const remainingBreak = Math.max(0, REQUIRED_BREAK - tacho.breakSeconds);
  const driveProgressPct = Math.min(
    100,
    Math.round((tacho.continuousDriveSeconds / MAX_CONTINUOUS_DRIVE) * 100)
  );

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
      {/* Cab Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 h-44 sm:h-52">
        <img
          src="/src/assets/images/scandinavia_highway_night_1796915541539.jpg"
          alt="Vrachtwagen onderweg in Scandinavië"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/20" />
        <div className="absolute inset-0 p-5 sm:p-6 flex flex-col justify-end">
          <div className="text-xs font-medium text-amber-300">
            EU-Verordening 561/2006 · Cabine Audio & Offline Kluis ({activeCountry})
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Cabine, Rijtijden & Muziek
          </h1>
        </div>
      </div>

      {/* Sub-section Switcher */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1.5 max-w-md">
        <button
          type="button"
          onClick={() => setCabSection('tacho')}
          className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            cabSection === 'tacho'
              ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Truck className="w-4 h-4 shrink-0" />
          <span>Rijtijden & Truck</span>
        </button>
        <button
          type="button"
          onClick={() => setCabSection('music')}
          className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            cabSection === 'music'
              ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Music className="w-4 h-4 shrink-0" />
          <span>Muziek & Radio</span>
        </button>
      </div>

      {cabSection === 'music' ? (
        <MusicPlayer activeCountry={activeCountry} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Tachograph & Truck Profile */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Rij- & Rusttijden Tracker
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Houd naast je digitale tachograaf makkelijk je 4u30 pauze en 9u dagtijd bij.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onResetTacho}
                  className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Nieuwe dienst</span>
                </button>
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
                    Resterend vandaag (9u)
                  </div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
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

              {/* Progress bar */}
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

              {/* Action Buttons */}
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
                  <span>{tacho.status === 'resting' ? 'Rust / Boot' : 'Dagrust 11u'}</span>
                </button>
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
                    <span>Standaard ADR-lading (route & bootaanvraag)</span>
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

          {/* Country Checklist + Offline Vault */}
          <div className="lg:col-span-5 space-y-5">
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
      )}
    </div>
  );
};
