import React, { useMemo, useRef, useState } from 'react';
import {
  Fuel,
  Minus,
  Navigation,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShowerHead,
  Utensils,
} from 'lucide-react';
import {
  OFFLINE_CORRIDOR_SEGMENTS,
  OFFLINE_TRUCK_PARKING_STOPS,
} from '../data/offlineCorridor';
import type { LatLngPoint, OfflineCorridorStop, SavedStop } from '../types';

interface OfflineCorridorMapProps {
  isDark: boolean;
  isAdrActive?: boolean;
  savedStops?: SavedStop[];
  selectedStopId?: string | null;
  onSelectStop?: (stop: OfflineCorridorStop) => void;
  onNavigateToStop?: (label: string, coords: LatLngPoint) => void;
  filterTraffic?: 'all' | 'vrij' | 'druk' | 'file';
  filterSize?: 'all' | 'klein' | 'middel' | 'groot';
  showFerryLines?: boolean;
}

export function getParkingSizeTier(spaces: number): 'klein' | 'middel' | 'groot' {
  if (spaces >= 140) return 'groot';
  if (spaces >= 75) return 'middel';
  return 'klein';
}

export function getParkingSizeLabel(spaces: number): string {
  const tier = getParkingSizeTier(spaces);
  if (tier === 'groot') return `Grote parking (${spaces} pl.)`;
  if (tier === 'middel') return `Middelgrote parking (${spaces} pl.)`;
  return `Kleine parking (${spaces} pl.)`;
}

// Project European corridor lat/lng [50.8..60.5, 3.4..18.8] cleanly into 800x600 SVG space
const MIN_LAT = 50.8;
const MAX_LAT = 60.5;
const MIN_LNG = 3.4;
const MAX_LNG = 18.8;
const SVG_W = 800;
const SVG_H = 600;

function project(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * (SVG_W - 80) + 40;
  // Mercator-adjusted vertical compression for northern latitudes (~cos 55 deg)
  const normY = (lat - MIN_LAT) / (MAX_LAT - MIN_LAT);
  const y = SVG_H - 40 - normY * (SVG_H - 80);
  return { x, y };
}

const CITY_LABELS: Array<{ name: string; lat: number; lng: number }> = [
  { name: 'Antwerpen', lat: 51.26, lng: 4.35 },
  { name: 'Rotterdam', lat: 51.95, lng: 4.02 },
  { name: 'Venlo', lat: 51.37, lng: 6.17 },
  { name: 'Groningen', lat: 53.21, lng: 6.56 },
  { name: 'Leer', lat: 53.23, lng: 7.46 },
  { name: 'Bremen', lat: 53.07, lng: 8.8 },
  { name: 'Hamburg', lat: 53.52, lng: 10.02 },
  { name: 'Lübeck', lat: 53.94, lng: 10.85 },
  { name: 'Rostock', lat: 54.15, lng: 12.1 },
  { name: 'Kolding', lat: 55.49, lng: 9.47 },
  { name: 'Kopenhagen', lat: 55.64, lng: 12.53 },
  { name: 'Trelleborg', lat: 55.37, lng: 13.15 },
  { name: 'Göteborg', lat: 57.7, lng: 11.97 },
  { name: 'Jönköping', lat: 57.78, lng: 14.16 },
  { name: 'Stockholm', lat: 59.3, lng: 18.03 },
  { name: 'Oslo', lat: 59.92, lng: 10.85 },
];

export const OfflineCorridorMap: React.FC<OfflineCorridorMapProps> = ({
  isDark,
  isAdrActive = false,
  savedStops = [],
  selectedStopId,
  onSelectStop,
  onNavigateToStop,
  filterTraffic = 'all',
  filterSize = 'all',
  showFerryLines = true,
}) => {
  const [zoom, setZoom] = useState(1.1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [internalSelected, setInternalSelected] =
    useState<OfflineCorridorStop | null>(
      OFFLINE_TRUCK_PARKING_STOPS.find((s) => s.id === 'stop-zuidbroek-a7') ??
        OFFLINE_TRUCK_PARKING_STOPS[0]
    );

  const draggingRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0 });

  const filteredStops = useMemo(() => {
    return OFFLINE_TRUCK_PARKING_STOPS.filter((s) => {
      const trafficOk = filterTraffic === 'all' || s.trafficStatus === filterTraffic;
      const sizeOk =
        filterSize === 'all' || getParkingSizeTier(s.truckSpaces) === filterSize;
      return trafficOk && sizeOk;
    });
  }, [filterTraffic, filterSize]);

  const activeStop = useMemo(() => {
    if (selectedStopId) {
      return (
        OFFLINE_TRUCK_PARKING_STOPS.find((s) => s.id === selectedStopId) ??
        internalSelected
      );
    }
    return internalSelected;
  }, [selectedStopId, internalSelected]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    draggingRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.startX;
    const dy = e.clientY - draggingRef.current.startY;
    setPan({
      x: Math.max(-320, Math.min(320, draggingRef.current.origPanX + dx)),
      y: Math.max(-260, Math.min(260, draggingRef.current.origPanY + dy)),
    });
  };

  const handlePointerUp = () => {
    draggingRef.current.active = false;
  };

  const trafficStroke = (status: 'vrij' | 'druk' | 'file') => {
    if (status === 'file') return '#EF4444';
    if (status === 'druk') return '#F59E0B';
    return '#10B981';
  };

  return (
    <div className="relative w-full h-full flex flex-col select-none overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#070B14]">
      {/* Map Canvas */}
      <div className="relative flex-1 min-h-[320px] overflow-hidden">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <defs>
            <pattern
              id="grid-corridor"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke={isDark ? 'rgba(148,163,184,0.07)' : 'rgba(15,23,42,0.06)'}
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <rect width={SVG_W} height={SVG_H} fill="url(#grid-corridor)" />

          <g
            transform={`translate(${SVG_W / 2 + pan.x}, ${SVG_H / 2 + pan.y}) scale(${zoom}) translate(${-SVG_W / 2}, ${-SVG_H / 2})`}
          >
            {/* Subtle Baltic / North Sea water zone hint */}
            <path
              d="M 280 280 Q 430 300 540 240 L 660 220 L 670 390 L 340 410 Z"
              fill={isDark ? 'rgba(14,116,144,0.12)' : 'rgba(56,189,248,0.13)'}
            />

            {/* Corridor Highways & Ferry Routes */}
            {OFFLINE_CORRIDOR_SEGMENTS.map((seg) => {
              if (seg.kind === 'ferry' && !showFerryLines) return null;
              const d = seg.points
                .map((pt, idx) => {
                  const { x, y } = project(pt.lat, pt.lng);
                  return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                })
                .join(' ');

              if (seg.kind === 'ferry') {
                return (
                  <path
                    key={seg.id}
                    d={d}
                    fill="none"
                    stroke={isDark ? '#38BDF8' : '#0284C7'}
                    strokeWidth={2.5 / Math.sqrt(zoom)}
                    strokeDasharray="6 5"
                    opacity={0.85}
                  />
                );
              }

              return (
                <g key={seg.id}>
                  <path
                    d={d}
                    fill="none"
                    stroke={isDark ? '#1E293B' : '#CBD5E1'}
                    strokeWidth={7 / Math.sqrt(zoom)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={trafficStroke(seg.traffic)}
                    strokeWidth={3.2 / Math.sqrt(zoom)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}

            {/* ADR Elbe Geesthacht Bypass & Restricted Tunnels */}
            {isAdrActive && (() => {
              const p1 = project(53.41, 10.0);
              const pBypass = project(53.4285, 10.3712);
              const p2 = project(53.86, 10.68);
              const elbTunnel = project(53.545, 9.925);
              const oresund = project(55.61, 12.71);
              return (
                <g>
                  <path
                    d={`M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L ${pBypass.x.toFixed(1)} ${pBypass.y.toFixed(1)} L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`}
                    fill="none"
                    stroke="#A855F7"
                    strokeWidth={3.5 / Math.sqrt(zoom)}
                    strokeDasharray="5 3"
                  />
                  {[elbTunnel, oresund].map((pt, i) => (
                    <g key={i} transform={`translate(${pt.x}, ${pt.y})`}>
                      <circle
                        r={8 / Math.sqrt(zoom)}
                        fill="#DC2626"
                        stroke="#FFFFFF"
                        strokeWidth={1.5 / Math.sqrt(zoom)}
                      />
                      <text
                        textAnchor="middle"
                        dy={2.5 / Math.sqrt(zoom)}
                        fontSize={6 / Math.sqrt(zoom)}
                        fontWeight="800"
                        fill="#FFFFFF"
                      >
                        ADR
                      </text>
                    </g>
                  ))}
                </g>
              );
            })()}

            {/* City Labels */}
            {CITY_LABELS.map((city) => {
              const { x, y } = project(city.lat, city.lng);
              return (
                <g key={city.name} transform={`translate(${x}, ${y})`}>
                  <circle
                    r={2.8 / Math.sqrt(zoom)}
                    fill={isDark ? '#94A3B8' : '#475569'}
                  />
                  <text
                    x={6 / Math.sqrt(zoom)}
                    y={3 / Math.sqrt(zoom)}
                    fontSize={10.5 / Math.sqrt(zoom)}
                    fontWeight="600"
                    fill={isDark ? '#CBD5E1' : '#334155'}
                  >
                    {city.name}
                  </text>
                </g>
              );
            })}

            {/* User-saved custom stops */}
            {savedStops.map((s) => {
              if (
                s.lat < MIN_LAT ||
                s.lat > MAX_LAT ||
                s.lng < MIN_LNG ||
                s.lng > MAX_LNG
              ) {
                return null;
              }
              const { x, y } = project(s.lat, s.lng);
              return (
                <g key={s.id} transform={`translate(${x}, ${y})`}>
                  <circle
                    r={6 / Math.sqrt(zoom)}
                    fill="#38BDF8"
                    stroke="#0F172A"
                    strokeWidth={1.5 / Math.sqrt(zoom)}
                  />
                </g>
              );
            })}

            {/* Truck Parking Pins */}
            {filteredStops.map((stop) => {
              const { x, y } = project(stop.lat, stop.lng);
              const isSelected = activeStop?.id === stop.id;
              const fill =
                stop.trafficStatus === 'file'
                  ? '#EF4444'
                  : stop.trafficStatus === 'druk'
                  ? '#F59E0B'
                  : '#10B981';

              return (
                <g
                  key={stop.id}
                  transform={`translate(${x}, ${y})`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setInternalSelected(stop);
                    onSelectStop?.(stop);
                  }}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      r={14.5 / Math.sqrt(zoom)}
                      fill="none"
                      stroke={isDark ? '#F8FAFC' : '#0F172A'}
                      strokeWidth={2 / Math.sqrt(zoom)}
                    />
                  )}
                  <circle
                    r={(isSelected ? 10.5 : 7.5) / Math.sqrt(zoom)}
                    fill={fill}
                    stroke={isDark ? '#090D16' : '#FFFFFF'}
                    strokeWidth={2 / Math.sqrt(zoom)}
                  />
                  <text
                    textAnchor="middle"
                    dy={3 / Math.sqrt(zoom)}
                    fontSize={(isSelected ? 8.5 : 7.5) / Math.sqrt(zoom)}
                    fontWeight="700"
                    fill="#090D16"
                  >
                    P
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Top-left Legend */}
        <div className="absolute top-3 left-3 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200 dark:border-slate-800 px-3 py-2 text-[11px] text-slate-700 dark:text-slate-300 space-y-1">
          <div className="font-semibold text-slate-900 dark:text-white">
            Offline Corridor-Kaart (BE/NL → SE/NO)
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
              Vrij
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
              Druk
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
              File
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 border-t-2 border-dashed border-sky-500 inline-block" />
              Boot
            </span>
            {isAdrActive && (
              <span className="flex items-center gap-1 text-purple-600 dark:text-purple-400 font-semibold">
                <span className="w-3 border-t-2 border-dashed border-purple-500 inline-block" />
                ADR A21
              </span>
            )}
          </div>
        </div>

        {/* Top-right Zoom Controls */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.8, Number((z + 0.3).toFixed(2))))}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-800 dark:text-slate-100 shadow-sm cursor-pointer"
            aria-label="Zoom in"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.3).toFixed(2))))}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-800 dark:text-slate-100 shadow-sm cursor-pointer"
            aria-label="Zoom uit"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1.1);
              setPan({ x: 0, y: 0 });
            }}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-800 dark:text-slate-100 shadow-sm cursor-pointer"
            aria-label="Reset kaart"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Selected Stop Bottom Drawer */}
      {activeStop && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold ${
                  activeStop.trafficStatus === 'file'
                    ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                    : activeStop.trafficStatus === 'druk'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    activeStop.trafficStatus === 'file'
                      ? 'bg-red-500'
                      : activeStop.trafficStatus === 'druk'
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                />
                {activeStop.trafficStatus === 'file'
                  ? 'Vol / File'
                  : activeStop.trafficStatus === 'druk'
                  ? 'Druk'
                  : 'Rustig'}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
                {getParkingSizeLabel(activeStop.truckSpaces)}
              </span>
              <span className="font-mono text-amber-600 dark:text-amber-400">
                {activeStop.country} · {activeStop.highway}
              </span>
            </div>
            <div className="font-bold text-sm text-slate-900 dark:text-white">
              {activeStop.name}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400">
              {activeStop.trafficNote}
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {activeStop.hasShower && (
                <span className="inline-flex items-center gap-1">
                  <ShowerHead className="w-3.5 h-3.5 text-amber-500" />
                  Douche
                </span>
              )}
              {activeStop.hasHotFood && (
                <span className="inline-flex items-center gap-1">
                  <Utensils className="w-3.5 h-3.5 text-amber-500" />
                  Warm eten
                </span>
              )}
              {activeStop.hasFuelAdBlue && (
                <span className="inline-flex items-center gap-1">
                  <Fuel className="w-3.5 h-3.5 text-amber-500" />
                  Diesel/AdBlue
                </span>
              )}
              {activeStop.hasSecurityFence && (
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  Beveiligd
                </span>
              )}
            </div>
          </div>

          {onNavigateToStop && (
            <button
              type="button"
              onClick={() =>
                onNavigateToStop(activeStop.name, {
                  lat: activeStop.lat,
                  lng: activeStop.lng,
                })
              }
              className="min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Navigation className="w-4 h-4" />
              <span>Route hierheen</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
