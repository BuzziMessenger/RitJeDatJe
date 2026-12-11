import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  CornerUpLeft,
  CornerUpRight,
  ExternalLink,
  Flag,
  Flame,
  Fuel,
  Gauge,
  LocateFixed,
  Map as MapIcon,
  Navigation,
  ParkingSquare,
  RefreshCw,
  RotateCw,
  Route as RouteIcon,
  ShieldAlert,
  Square,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ADR_CLASSES,
  ADR_ELBE_BYPASS_WAYPOINT,
  ADR_EMS_BYPASS_WAYPOINT,
  DRIVER_COUNTRIES,
  detectCountryFromAddress,
  getDrivingBanStatus,
} from '../data/countryRules';
import { OFFLINE_TRUCK_PARKING_STOPS } from '../data/offlineCorridor';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type {
  AdrClassId,
  AppTab,
  CachedRouteSummary,
  DriverCountry,
  LatLngPoint,
  RouteStepItem,
  SavedStop,
  TruckProfile,
  TruckRouteSettings,
} from '../types';
import { LiveLeafletRouteMap } from './LiveLeafletRouteMap';
import { OfflineCorridorMap } from './OfflineCorridorMap';

interface RouteNavigatorProps {
  isDark: boolean;
  activeCountry: DriverCountry;
  onSelectCountry: (country: DriverCountry) => void;
  onQuickSwitchTab: (tab: AppTab) => void;
  externalDestination?: { label: string; coords?: LatLngPoint } | null;
  onClearExternalDestination?: () => void;
  truckProfile: TruckProfile;
  onUpdateTruckProfile: (next: TruckProfile) => void;
  truckRouteSettings: TruckRouteSettings;
  onUpdateTruckRouteSettings: (next: TruckRouteSettings) => void;
  savedStops: SavedStop[];
  remainingDriveSeconds: number;
  remainingDailySeconds?: number;
  tachoStatus?: 'driving' | 'break' | 'resting' | 'idle';
  autoStartTachoOnMotion?: boolean;
  onToggleAutoStartTachoOnMotion?: () => void;
  cachedRoute: CachedRouteSummary | null;
  onSaveCachedRoute: (summary: CachedRouteSummary) => void;
}

interface AddressSuggestion {
  label: string;
  lat: number;
  lng: number;
}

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

function computeBearingDegrees(from: LatLngPoint, to: LatLngPoint): number {
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function downsamplePath(path: LatLngPoint[], maxPoints = 320): LatLngPoint[] {
  if (path.length <= maxPoints) return path;
  const step = Math.ceil(path.length / maxPoints);
  const sampled: LatLngPoint[] = [];
  for (let i = 0; i < path.length; i += step) {
    sampled.push(path[i]);
  }
  const last = path[path.length - 1];
  if (
    sampled.length === 0 ||
    sampled[sampled.length - 1].lat !== last.lat ||
    sampled[sampled.length - 1].lng !== last.lng
  ) {
    sampled.push(last);
  }
  return sampled;
}

function formatDuration(minutes: number): string {
  const safeMin = Math.max(0, Math.round(minutes));
  const h = Math.floor(safeMin / 60);
  const m = safeMin % 60;
  return h > 0 ? `${h}u ${m.toString().padStart(2, '0')}m` : `${m} min`;
}

function renderManeuverIcon(instruction: string, maneuver?: string) {
  const txt = `${maneuver ?? ''} ${instruction}`.toLowerCase();
  if (txt.includes('bestemming') || txt.includes('arrive')) {
    return <Flag className="w-7 h-7 text-emerald-400 shrink-0" />;
  }
  if (txt.includes('rotonde') || txt.includes('roundabout') || txt.includes('rotary') || txt.includes('keer om')) {
    return <RotateCw className="w-7 h-7 text-amber-400 shrink-0" />;
  }
  if (txt.includes('links')) {
    return <CornerUpLeft className="w-7 h-7 text-amber-400 shrink-0" />;
  }
  if (txt.includes('rechts') || txt.includes('afrit') || txt.includes('oprit')) {
    return <CornerUpRight className="w-7 h-7 text-amber-400 shrink-0" />;
  }
  return <ArrowUp className="w-7 h-7 text-amber-400 shrink-0" />;
}

function getTruckSpeedLimitForCountry(country: DriverCountry): number {
  switch (country) {
    case 'België':
      return 90;
    case 'Nederland':
    case 'Duitsland':
    case 'Denemarken':
    case 'Zweden':
    case 'Noorwegen':
    default:
      return 80;
  }
}

function buildFallbackDutchInstruction(step: {
  name?: string;
  ref?: string;
  maneuver?: { type?: string; modifier?: string; exit?: number };
}): string {
  const mType = step.maneuver?.type ?? 'continue';
  const mod = step.maneuver?.modifier;
  const modNl =
    mod === 'left'
      ? 'links'
      : mod === 'right'
      ? 'rechts'
      : mod === 'slight left'
      ? 'flauw links'
      : mod === 'slight right'
      ? 'flauw rechts'
      : mod === 'sharp left'
      ? 'scherp links'
      : mod === 'sharp right'
      ? 'scherp rechts'
      : '';
  const road = step.ref?.split(';')[0] || step.name || '';
  const onto = road ? ` naar ${road}` : '';

  if (mType === 'depart') return road ? `Vertrek richting ${road}` : 'Vertrek vanaf startpunt';
  if (mType === 'arrive') return 'U heeft uw bestemming bereikt';
  if (mType === 'roundabout' || mType === 'rotary') {
    return step.maneuver?.exit
      ? `Neem op de rotonde de ${step.maneuver.exit}e afslag${onto}`
      : `Neem de rotonde${onto}`;
  }
  if (mType === 'off ramp') return `Neem de afrit${modNl ? ` ${modNl}` : ''}${onto}`;
  if (mType === 'on ramp') return `Neem de oprit${modNl ? ` ${modNl}` : ''}${onto}`;
  if (mType === 'fork') return `Houd ${modNl || 'rechtdoor'} aan${onto}`;
  if (mType === 'turn') {
    if (mod === 'left' || mod === 'right') return `Sla ${modNl}af${onto}`;
    return `Sla ${modNl || ''} af${onto}`.replace(/\s+/g, ' ').trim();
  }
  return road ? `Volg ${road}` : 'Volg de weg rechtdoor';
}

interface KnownAdrTunnel {
  id: string;
  name: string;
  category: 'B' | 'C' | 'D' | 'E';
  coord: LatLngPoint;
  note: string;
}

const KNOWN_ADR_TUNNELS: KnownAdrTunnel[] = [
  {
    id: 'emstunnel',
    name: 'A31 Emstunnel (Leer)',
    category: 'B',
    coord: { lat: 53.218, lng: 7.42 },
    note: 'A31 Emstunnel (Leer) is Tunnelcategorie B: bij Cat B omgeleid om Leer heen (via B70).',
  },
  {
    id: 'elbtunnel',
    name: 'A7 Elbtunnel (Hamburg)',
    category: 'E',
    coord: { lat: 53.545, lng: 9.914 },
    note: 'A7 Elbtunnel (Hamburg) is Cat E (05:00–23:00) / Cat C (23:00–05:00): richting noord/zuid omgeleid via A21/B404 Geesthacht.',
  },
  {
    id: 'coentunnel',
    name: 'A10 Coentunnel (Amsterdam)',
    category: 'C',
    coord: { lat: 52.421, lng: 4.871 },
    note: 'A10 Coentunnel (Amsterdam) is Tunnelcategorie C: controleer omleiding via A10-Oost/Zuid.',
  },
  {
    id: 'beneluxtunnel',
    name: 'A4 Beneluxtunnel (Rotterdam)',
    category: 'C',
    coord: { lat: 51.901, lng: 4.342 },
    note: 'A4 Beneluxtunnel (Rotterdam) is Tunnelcategorie C: alternatief via A16 Van Brienenoordbrug.',
  },
  {
    id: 'westerscheldetunnel',
    name: 'N62 Westerscheldetunnel (Zeeland)',
    category: 'C',
    coord: { lat: 51.375, lng: 3.828 },
    note: 'N62 Westerscheldetunnel (Zeeland) is Tunnelcategorie C.',
  },
  {
    id: 'kennedytunnel',
    name: 'R1 Kennedytunnel (Antwerpen)',
    category: 'D',
    coord: { lat: 51.201, lng: 4.377 },
    note: 'R1 Kennedytunnel (Antwerpen) is Tunnelcategorie D: gebruik eventueel Liefkenshoektunnel (Cat A).',
  },
  {
    id: 'oresundtunnel',
    name: 'E20 Øresundtunnel (Kopenhagen–Malmö)',
    category: 'E',
    coord: { lat: 55.605, lng: 12.712 },
    note: 'E20 Øresundtunnel (DK–SE) heeft ADR-beperking (Cat B–E): meld vooraf of kies open-dek veerboot.',
  },
];

function isTunnelRestrictedForCargo(
  tunnelCat: 'B' | 'C' | 'D' | 'E',
  cargoCode: 'none' | 'B' | 'C' | 'D' | 'E'
): boolean {
  if (cargoCode === 'none') return false;
  const rank: Record<'B' | 'C' | 'D' | 'E', number> = { B: 1, C: 2, D: 3, E: 4 };
  return rank[cargoCode] <= rank[tunnelCat];
}

function getRelevantAdrTunnelsForPath(
  path: LatLngPoint[],
  tunnelCode: 'none' | 'B' | 'C' | 'D' | 'E',
  needsEmsBypass: boolean,
  needsElbeBypass: boolean
): string[] {
  const notes: string[] = [];
  if (needsEmsBypass) {
    notes.push('A31 Emstunnel (Leer, Cat B) vermeden — omleiding via Leer/Papenburg (B70).');
  }
  if (needsElbeBypass) {
    notes.push('A7 Elbtunnel (Hamburg) vermeden — omleiding via A21/B404 Geesthacht / Elbebrücken.');
  }
  if (path.length < 2 || tunnelCode === 'none') return notes;

  const sampled = downsamplePath(path, 260);
  for (const tunnel of KNOWN_ADR_TUNNELS) {
    if (tunnel.id === 'emstunnel' && needsEmsBypass) continue;
    if (tunnel.id === 'elbtunnel' && needsElbeBypass) continue;
    if (!isTunnelRestrictedForCargo(tunnel.category, tunnelCode)) continue;

    const passesTunnel = sampled.some((pt) => haversineMeters(pt, tunnel.coord) <= 4500);
    if (passesTunnel) {
      notes.push(tunnel.note);
    }
  }
  return notes;
}

interface PersistedNavState {
  originInput: string;
  destInput: string;
  originPin: LatLngPoint;
  destPin: LatLngPoint;
  mapMode: 'osm' | 'offline';
  voiceGuidance: boolean;
  useLiveGpsOrigin: boolean;
  gpsTrackingEnabled: boolean;
}

const LIVE_GPS_ORIGIN_LABEL = 'Huidige GPS-locatie';
const DEFAULT_ORIGIN_LABEL = 'Zuidbroek, Nederland';
const DEFAULT_DEST_LABEL = 'Hamburg, Duitsland';
const DEFAULT_ORIGIN_PIN: LatLngPoint = { lat: 53.1686, lng: 6.8669 };
const DEFAULT_DEST_PIN: LatLngPoint = { lat: 53.5511, lng: 9.9937 };

function readInitialNavState(): PersistedNavState {
  try {
    const raw = localStorage.getItem('nordiccab_nav_state');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedNavState>;
      if (
        typeof parsed.originInput === 'string' &&
        typeof parsed.destInput === 'string' &&
        parsed.originPin &&
        typeof parsed.originPin.lat === 'number' &&
        typeof parsed.originPin.lng === 'number' &&
        parsed.destPin &&
        typeof parsed.destPin.lat === 'number' &&
        typeof parsed.destPin.lng === 'number'
      ) {
        const useLiveGpsOrigin =
          typeof parsed.useLiveGpsOrigin === 'boolean'
            ? parsed.useLiveGpsOrigin
            : parsed.originInput === DEFAULT_ORIGIN_LABEL ||
              parsed.originInput === LIVE_GPS_ORIGIN_LABEL;
        return {
          originInput: useLiveGpsOrigin
            ? LIVE_GPS_ORIGIN_LABEL
            : parsed.originInput,
          destInput: parsed.destInput,
          originPin: parsed.originPin,
          destPin: parsed.destPin,
          mapMode: parsed.mapMode === 'offline' ? 'offline' : 'osm',
          voiceGuidance: parsed.voiceGuidance !== false,
          useLiveGpsOrigin,
          gpsTrackingEnabled: parsed.gpsTrackingEnabled !== false,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    originInput: LIVE_GPS_ORIGIN_LABEL,
    destInput: DEFAULT_DEST_LABEL,
    originPin: DEFAULT_ORIGIN_PIN,
    destPin: DEFAULT_DEST_PIN,
    mapMode: 'osm',
    voiceGuidance: true,
    useLiveGpsOrigin: true,
    gpsTrackingEnabled: true,
  };
}

export const RouteNavigator: React.FC<RouteNavigatorProps> = ({
  isDark,
  activeCountry,
  onSelectCountry,
  onQuickSwitchTab,
  externalDestination,
  onClearExternalDestination,
  truckProfile,
  onUpdateTruckProfile,
  truckRouteSettings,
  onUpdateTruckRouteSettings,
  savedStops,
  remainingDriveSeconds,
  remainingDailySeconds = 9 * 3600,
  tachoStatus = 'idle',
  autoStartTachoOnMotion = true,
  cachedRoute,
  onSaveCachedRoute,
}) => {
  const isOnline = useOnlineStatus();
  const initialNav = useMemo(() => readInitialNavState(), []);

  const [originInput, setOriginInput] = useState<string>(initialNav.originInput);
  const [destInput, setDestInput] = useState<string>(initialNav.destInput);
  const [activeOrigin, setActiveOrigin] = useState<string | LatLngPoint>(
    initialNav.originPin
  );
  const [activeDest, setActiveDest] = useState<string | LatLngPoint>(
    initialNav.destPin
  );
  const [originPin, setOriginPin] = useState<LatLngPoint>(initialNav.originPin);
  const [destPin, setDestPin] = useState<LatLngPoint>(initialNav.destPin);
  const [liveRoutePath, setLiveRoutePath] = useState<LatLngPoint[]>(
    cachedRoute?.path ?? []
  );

  const [mapMode, setMapMode] = useState<'osm' | 'offline'>(initialNav.mapMode);
  const [computeNonce, setComputeNonce] = useState<number>(0);
  const [isLoadingRoute, setIsLoadingRoute] = useState<boolean>(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  // Live address suggestions from Nominatim /api/geocode-suggest
  const [showOriginSuggest, setShowOriginSuggest] = useState(false);
  const [showDestSuggest, setShowDestSuggest] = useState(false);
  const [originSuggestions, setOriginSuggestions] = useState<AddressSuggestion[]>([]);
  const [destSuggestions, setDestSuggestions] = useState<AddressSuggestion[]>([]);

  // Built-in Turn-by-Turn Cab Navigation & Live GPS State
  const [useLiveGpsOrigin, setUseLiveGpsOrigin] = useState<boolean>(
    initialNav.useLiveGpsOrigin
  );
  const [gpsTrackingEnabled, setGpsTrackingEnabled] = useState<boolean>(
    initialNav.gpsTrackingEnabled
  );
  const [isNavigating, setIsNavigating] = useState<boolean>(() =>
    Boolean(
      cachedRoute &&
        cachedRoute.steps.length > 0 &&
        initialNav.gpsTrackingEnabled
    )
  );
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [navStepIdx, setNavStepIdx] = useState<number>(0);
  const [voiceGuidance, setVoiceGuidance] = useState<boolean>(initialNav.voiceGuidance);
  const [liveGpsPos, setLiveGpsPos] = useState<LatLngPoint | null>(null);
  const [liveSpeedKmh, setLiveSpeedKmh] = useState<number | null>(null);
  const [liveHeadingDeg, setLiveHeadingDeg] = useState<number | null>(null);
  const [gpsAccuracyMeters, setGpsAccuracyMeters] = useState<number | null>(null);
  const [distToTurnMeters, setDistToTurnMeters] = useState<number | null>(null);

  const lastSpokenStepRef = useRef<number>(-1);
  const announcedStageRef = useRef<{ stepIdx: number; stage: 'init' | '300m' | 'now' | 'arrived' }>({
    stepIdx: -1,
    stage: 'init',
  });
  const lastSpeedAlertAtRef = useRef<number>(0);
  const lastComputedKeyRef = useRef<string>('');
  const prevGpsFixRef = useRef<{ pos: LatLngPoint; ts: number } | null>(null);
  const lastRerouteAtRef = useRef<number>(0);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const userManuallyStoppedNavRef = useRef<boolean>(false);
  const appliedInitialGpsOriginRef = useRef<boolean>(false);
  const onSaveCachedRouteRef = useRef(onSaveCachedRoute);

  useEffect(() => {
    onSaveCachedRouteRef.current = onSaveCachedRoute;
  }, [onSaveCachedRoute]);

  useEffect(() => {
    try {
      const payload: PersistedNavState = {
        originInput,
        destInput,
        originPin,
        destPin,
        mapMode,
        voiceGuidance,
        useLiveGpsOrigin,
        gpsTrackingEnabled,
      };
      localStorage.setItem('nordiccab_nav_state', JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [
    originInput,
    destInput,
    originPin,
    destPin,
    mapMode,
    voiceGuidance,
    useLiveGpsOrigin,
    gpsTrackingEnabled,
  ]);

  const useOfflineMap = !isOnline || mapMode === 'offline';
  const isAdrActive = truckProfile.adrCargo.adrClass !== 'none';
  const activeAdrSpec =
    ADR_CLASSES.find((a) => a.id === truckProfile.adrCargo.adrClass) ??
    ADR_CLASSES[0];

  // Fetch debounced address suggestions for origin
  useEffect(() => {
    if (!isOnline || !showOriginSuggest) {
      setOriginSuggestions([]);
      return;
    }
    const q = originInput.trim();
    if (q.length < 3 || q === 'Huidige GPS-locatie') {
      setOriginSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode-suggest?q=${encodeURIComponent(q)}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { suggestions?: AddressSuggestion[] };
        if (!cancelled) {
          setOriginSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
        }
      } catch {
        if (!cancelled) setOriginSuggestions([]);
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [originInput, showOriginSuggest, isOnline]);

  // Fetch debounced address suggestions for destination
  useEffect(() => {
    if (!isOnline || !showDestSuggest) {
      setDestSuggestions([]);
      return;
    }
    const q = destInput.trim();
    if (q.length < 3) {
      setDestSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode-suggest?q=${encodeURIComponent(q)}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { suggestions?: AddressSuggestion[] };
        if (!cancelled) {
          setDestSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
        }
      } catch {
        if (!cancelled) setDestSuggestions([]);
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [destInput, showDestSuggest, isOnline]);

  const speakNavInstruction = useCallback(
    (text: string) => {
      if (
        !voiceGuidance ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = 'nl-NL';
        utt.rate = 0.96;
        window.speechSynthesis.speak(utt);
      } catch {
        // Ignore speech autoplay restrictions prior to user gesture
      }
    },
    [voiceGuidance]
  );

  // Automatically start live turn-by-turn cab navigation as soon as route steps are ready
  useEffect(() => {
    if (
      !isNavigating &&
      !userManuallyStoppedNavRef.current &&
      gpsTrackingEnabled &&
      cachedRoute &&
      cachedRoute.steps.length > 0
    ) {
      setIsNavigating(true);
    }
  }, [isNavigating, gpsTrackingEnabled, cachedRoute]);

  // Immediately acquire current GPS position on mount when live GPS origin is enabled
  useEffect(() => {
    if (!gpsTrackingEnabled || !useLiveGpsOrigin || appliedInitialGpsOriginRef.current) {
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (appliedInitialGpsOriginRef.current) return;
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        appliedInitialGpsOriginRef.current = true;
        setLiveGpsPos(coords);
        if (Number.isFinite(pos.coords.accuracy)) {
          setGpsAccuracyMeters(Math.round(pos.coords.accuracy));
        }
        setGpsError(null);
        setOriginInput(LIVE_GPS_ORIGIN_LABEL);
        setActiveOrigin(coords);
        setOriginPin(coords);
        setNavStepIdx(0);
        setComputeNonce((n) => n + 1);
      },
      () => {
        // Silent fallback: watchPosition keeps trying and reports error if needed
      },
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 7000 }
    );
  }, [gpsTrackingEnabled, useLiveGpsOrigin]);

  // Real Live Route Computation via /api/route (OSRM) + ADR tunnel bypasses
  useEffect(() => {
    if (!isOnline) return;

    const originKey =
      typeof activeOrigin === 'string'
        ? activeOrigin.trim()
        : `${activeOrigin.lat.toFixed(4)},${activeOrigin.lng.toFixed(4)}`;
    const destKey =
      typeof activeDest === 'string'
        ? activeDest.trim()
        : `${activeDest.lat.toFixed(4)},${activeDest.lng.toFixed(4)}`;

    if (!originKey || !destKey) return;

    const adrClass = truckProfile.adrCargo.adrClass;
    const tunnelCode = truckProfile.adrCargo.tunnelCode;
    const requestKey = [
      originKey,
      destKey,
      originPin.lat.toFixed(4),
      originPin.lng.toFixed(4),
      destPin.lat.toFixed(4),
      destPin.lng.toFixed(4),
      adrClass,
      tunnelCode,
      truckProfile.heightMeters.toFixed(2),
      truckProfile.weightTons.toFixed(1),
      truckProfile.lengthMeters.toFixed(1),
      truckRouteSettings.avoidTolls ? '1' : '0',
      truckRouteSettings.avoidFerries ? '1' : '0',
      truckRouteSettings.cruiseSpeedKmh,
      truckRouteSettings.fuelLitersPer100Km,
      computeNonce,
    ].join('::');

    if (lastComputedKeyRef.current === requestKey) return;

    let cancelled = false;

    const resolveAddressIfString = async (
      val: string | LatLngPoint,
      fallback: LatLngPoint
    ): Promise<LatLngPoint> => {
      if (typeof val !== 'string') return val;
      if (val === 'Huidige GPS-locatie') return fallback;
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(val)}`);
        if (res.ok) {
          const d = (await res.json()) as { lat?: number; lng?: number };
          if (typeof d.lat === 'number' && typeof d.lng === 'number') {
            return { lat: d.lat, lng: d.lng };
          }
        }
      } catch {
        // fallback to hint pin
      }
      return fallback;
    };

    const run = async () => {
      setIsLoadingRoute(true);
      setRouteError(null);

      try {
        const [resolvedStart, resolvedEnd] = await Promise.all([
          resolveAddressIfString(activeOrigin, originPin),
          resolveAddressIfString(activeDest, destPin),
        ]);

        if (cancelled) return;

        if (
          Math.abs(resolvedStart.lat - originPin.lat) > 0.0005 ||
          Math.abs(resolvedStart.lng - originPin.lng) > 0.0005
        ) {
          setOriginPin(resolvedStart);
        }
        if (
          Math.abs(resolvedEnd.lat - destPin.lat) > 0.0005 ||
          Math.abs(resolvedEnd.lng - destPin.lng) > 0.0005
        ) {
          setDestPin(resolvedEnd);
        }

        // ADR Tunnel check using exact resolved coordinates
        const adrSpec =
          ADR_CLASSES.find((a) => a.id === adrClass) ?? ADR_CLASSES[0];
        const crossesHamburgNorthSouth =
          (resolvedStart.lat < 53.55 && resolvedEnd.lat > 53.65) ||
          (resolvedEnd.lat < 53.55 && resolvedStart.lat > 53.65);
        const northPt =
          resolvedEnd.lat > resolvedStart.lat ? resolvedEnd : resolvedStart;
        const usesA7CorridorNorth = northPt.lng < 10.35 && northPt.lng > 8.6;
        const needsElbeBypass =
          adrSpec.avoidElbtunnel &&
          crossesHamburgNorthSouth &&
          usesA7CorridorNorth;

        const crossesEastGroningenToLeer =
          (resolvedStart.lng >= 6.2 &&
            resolvedStart.lng <= 7.35 &&
            resolvedStart.lat >= 52.8 &&
            resolvedStart.lat <= 53.5 &&
            resolvedEnd.lng >= 7.45) ||
          (resolvedEnd.lng >= 6.2 &&
            resolvedEnd.lng <= 7.35 &&
            resolvedEnd.lat >= 52.8 &&
            resolvedEnd.lat <= 53.5 &&
            resolvedStart.lng >= 7.45);
        const needsEmsBypass =
          adrClass !== 'none' &&
          tunnelCode === 'B' &&
          crossesEastGroningenToLeer;

        const waypoints: LatLngPoint[] = [
          resolvedStart,
          ...(needsEmsBypass ? [ADR_EMS_BYPASS_WAYPOINT] : []),
          ...(needsElbeBypass ? [ADR_ELBE_BYPASS_WAYPOINT] : []),
          resolvedEnd,
        ];

        let distanceMeters = 0;
        let durationSeconds = 0;
        let path: LatLngPoint[] = [];
        let steps: RouteStepItem[] = [];

        const serverResp = await fetch('/api/route', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            waypoints,
            truckOptions: {
              heightMeters: truckProfile.heightMeters,
              weightTons: truckProfile.weightTons,
              lengthMeters: truckProfile.lengthMeters,
              hazmat: adrClass !== 'none',
              avoidTolls: truckRouteSettings.avoidTolls,
              avoidFerries: truckRouteSettings.avoidFerries,
              cruiseSpeedKmh: truckRouteSettings.cruiseSpeedKmh,
            },
          }),
        });

        if (serverResp.ok) {
          const data = (await serverResp.json()) as {
            distanceMeters: number;
            durationSeconds: number;
            path: LatLngPoint[];
            steps: RouteStepItem[];
          };
          distanceMeters = data.distanceMeters;
          durationSeconds = data.durationSeconds;
          path = data.path ?? [];
          steps = data.steps ?? [];
        } else {
          // Direct OSRM client fallback if proxy unavailable
          const coordStr = waypoints.map((w) => `${w.lng},${w.lat}`).join(';');
          const osrmRes = await fetch(
            `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson&steps=true`
          );
          if (!osrmRes.ok) {
            throw new Error('Routeservice gaf geen geldig antwoord.');
          }
          const osrmData = (await osrmRes.json()) as {
            routes?: Array<{
              distance: number;
              duration: number;
              geometry?: { coordinates?: Array<[number, number]> };
              legs?: Array<{
                steps?: Array<{
                  distance: number;
                  name?: string;
                  ref?: string;
                  maneuver?: {
                    type?: string;
                    modifier?: string;
                    exit?: number;
                    location?: [number, number];
                  };
                }>;
              }>;
            }>;
          };
          const fallbackRoute = osrmData.routes?.[0];
          if (!fallbackRoute) {
            throw new Error('Geen route gevonden tussen deze locaties.');
          }
          distanceMeters = Math.round(fallbackRoute.distance);
          durationSeconds = Math.round(fallbackRoute.duration);
          path = (fallbackRoute.geometry?.coordinates ?? []).map(([lng, lat]) => ({
            lat,
            lng,
          }));
          const rawSteps = (fallbackRoute.legs ?? []).flatMap(
            (l) => l.steps ?? []
          );
          steps = rawSteps.map((s, idx) => {
            const nextStep = rawSteps[idx + 1];
            const distM = Math.round(s.distance ?? 0);
            return {
              instruction: buildFallbackDutchInstruction(s),
              distanceText:
                distM < 1000
                  ? `${Math.max(10, Math.round(distM / 10) * 10)} m`
                  : `${(distM / 1000).toFixed(1)} km`,
              distanceMeters: distM,
              maneuver: s.maneuver?.type,
              startLatLng: s.maneuver?.location
                ? { lat: s.maneuver.location[1], lng: s.maneuver.location[0] }
                : undefined,
              endLatLng: nextStep?.maneuver?.location
                ? {
                    lat: nextStep.maneuver.location[1],
                    lng: nextStep.maneuver.location[0],
                  }
                : resolvedEnd,
            };
          });
        }

        if (cancelled) return;

        lastComputedKeyRef.current = requestKey;
        setLiveRoutePath(path);

        const distanceKm = Math.max(1, Math.round(distanceMeters / 1000));
        const carDurationMinutes = Math.max(1, Math.round(durationSeconds / 60));
        const cruiseSpeed = truckRouteSettings.cruiseSpeedKmh || 85;
        const truckDriveMinutes = Math.max(
          carDurationMinutes,
          Math.round((distanceKm / cruiseSpeed) * 60)
        );
        const requiredBreakMinutes = Math.floor(truckDriveMinutes / 270) * 45;
        const requiredDailyRestMinutes =
          Math.floor(truckDriveMinutes / 540) * 660;
        const totalTruckDurationMinutes =
          truckDriveMinutes + requiredBreakMinutes + requiredDailyRestMinutes;
        const effectiveLitersPer100Km =
          truckRouteSettings.fuelLitersPer100Km +
          Math.max(0, truckProfile.weightTons - 25) * 0.35;
        const estimatedFuelLiters = Math.round(
          (distanceKm / 100) * effectiveLitersPer100Km
        );

        const activeBypassNotes =
          adrSpec.id !== 'none'
            ? getRelevantAdrTunnelsForPath(
                path,
                tunnelCode,
                needsEmsBypass,
                needsElbeBypass
              )
            : [];

        onSaveCachedRouteRef.current({
          originLabel: originInput.trim() || 'Startpunt',
          destinationLabel: destInput.trim() || 'Bestemming',
          distanceKm,
          carDurationMinutes,
          truckDriveMinutes,
          requiredBreakMinutes,
          requiredDailyRestMinutes,
          totalTruckDurationMinutes,
          trafficDelayMinutes: 0,
          estimatedFuelLiters,
          adrModeLabel:
            adrSpec.id !== 'none'
              ? `${adrSpec.shortLabel}${
                  truckProfile.adrCargo.unNumber
                    ? ` · ${truckProfile.adrCargo.unNumber}`
                    : ''
                } (Cat ${tunnelCode})`
              : undefined,
          adrBypassNotes:
            adrSpec.id !== 'none' ? activeBypassNotes : undefined,
          updatedAt: new Date().toLocaleTimeString('nl-NL', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          path: downsamplePath(path, 320),
          steps,
        });
      } catch (err) {
        if (cancelled) return;
        setRouteError(
          err instanceof Error
            ? err.message
            : 'Kan route nu niet berekenen. Controleer de opgegeven plaatsen.'
        );
      } finally {
        if (!cancelled) {
          setIsLoadingRoute(false);
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [
    isOnline,
    activeOrigin,
    activeDest,
    originPin,
    destPin,
    originInput,
    destInput,
    truckProfile.adrCargo.adrClass,
    truckProfile.adrCargo.tunnelCode,
    truckProfile.adrCargo.unNumber,
    truckProfile.heightMeters,
    truckProfile.weightTons,
    truckProfile.lengthMeters,
    truckRouteSettings.avoidTolls,
    truckRouteSettings.avoidFerries,
    truckRouteSettings.cruiseSpeedKmh,
    truckRouteSettings.fuelLitersPer100Km,
    computeNonce,
  ]);

  // Keep screen awake during active cab navigation when supported
  useEffect(() => {
    let active = true;
    const navWithWakeLock = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };

    if (isNavigating && navWithWakeLock.wakeLock) {
      navWithWakeLock.wakeLock
        .request('screen')
        .then((sentinel) => {
          if (active) {
            wakeLockRef.current = sentinel;
          } else {
            void sentinel.release();
          }
        })
        .catch(() => {
          // Silent ignore if device blocks wake lock
        });
    }

    return () => {
      active = false;
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [isNavigating]);

  // Speak initial instruction when step index changes during built-in navigation
  useEffect(() => {
    if (!isNavigating || !cachedRoute || cachedRoute.steps.length === 0) return;
    if (lastSpokenStepRef.current === navStepIdx) return;
    lastSpokenStepRef.current = navStepIdx;
    announcedStageRef.current = { stepIdx: navStepIdx, stage: 'init' };
    const step = cachedRoute.steps[navStepIdx];
    if (step) {
      speakNavInstruction(`Over ${step.distanceText}: ${step.instruction}`);
    }
  }, [isNavigating, navStepIdx, cachedRoute, speakNavInstruction]);

  // Live Browser GPS Watch: real speed calculation, overspeed alert, forward step match & distance-triggered voice prompts
  useEffect(() => {
    if (!isNavigating && !gpsTrackingEnabled) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Dit apparaat ondersteunt geen GPS-locatiebepaling.');
      return;
    }

    setGpsError(null);
    const truckSpeedLimit = getTruckSpeedLimitForCountry(activeCountry);

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const current = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        const fixTs = pos.timestamp || Date.now();
        const accuracyM = Number.isFinite(pos.coords.accuracy)
          ? Math.round(pos.coords.accuracy)
          : null;

        setLiveGpsPos(current);
        setGpsAccuracyMeters(accuracyM);
        setGpsError(null);

        if (useLiveGpsOrigin && !appliedInitialGpsOriginRef.current) {
          appliedInitialGpsOriginRef.current = true;
          setOriginInput(LIVE_GPS_ORIGIN_LABEL);
          setActiveOrigin(current);
          setOriginPin(current);
          setNavStepIdx(0);
          setComputeNonce((n) => n + 1);
        }

        // Speed: prefer native GNSS speed; otherwise derive from consecutive accurate GPS fixes
        let measuredSpeedKmh: number | null = null;
        if (
          pos.coords.speed !== null &&
          !Number.isNaN(pos.coords.speed) &&
          pos.coords.speed >= 0
        ) {
          measuredSpeedKmh = Math.round(pos.coords.speed * 3.6);
        } else if (prevGpsFixRef.current) {
          const dtSec = (fixTs - prevGpsFixRef.current.ts) / 1000;
          const distM = haversineMeters(prevGpsFixRef.current.pos, current);
          if (dtSec >= 1 && (accuracyM === null || accuracyM <= 75)) {
            if (distM >= 3) {
              const rawKmh = (distM / dtSec) * 3.6;
              if (rawKmh <= 140) {
                measuredSpeedKmh = Math.round(rawKmh);
              }
            } else if (dtSec >= 10) {
              measuredSpeedKmh = 0;
            }
          }
        }

        if (measuredSpeedKmh !== null) {
          setLiveSpeedKmh(measuredSpeedKmh);
          if (
            isNavigating &&
            measuredSpeedKmh > Math.max(92, truckSpeedLimit + 8) &&
            Date.now() - lastSpeedAlertAtRef.current > 35_000
          ) {
            lastSpeedAlertAtRef.current = Date.now();
            speakNavInstruction(
              `Let op snelheid: ${measuredSpeedKmh} kilometer per uur.`
            );
          }
        }

        if (
          pos.coords.heading !== null &&
          !Number.isNaN(pos.coords.heading) &&
          pos.coords.heading >= 0
        ) {
          setLiveHeadingDeg(Math.round(pos.coords.heading));
        } else if (
          prevGpsFixRef.current &&
          haversineMeters(prevGpsFixRef.current.pos, current) > 8
        ) {
          setLiveHeadingDeg(
            Math.round(computeBearingDegrees(prevGpsFixRef.current.pos, current))
          );
        }
        prevGpsFixRef.current = { pos: current, ts: fixTs };

        if (!isNavigating) return;

        const steps = cachedRoute?.steps ?? [];
        const currentStep = steps[navStepIdx];
        const isFinalStep = navStepIdx >= steps.length - 1;

        if (currentStep?.endLatLng) {
          const dist = Math.round(
            haversineMeters(current, currentStep.endLatLng)
          );
          setDistToTurnMeters(dist);

          // Distance-triggered Dutch turn-by-turn voice alerts (300m -> 95m -> arrival)
          if (isFinalStep && dist <= 65) {
            if (announcedStageRef.current.stage !== 'arrived') {
              announcedStageRef.current = { stepIdx: navStepIdx, stage: 'arrived' };
              speakNavInstruction('U heeft uw bestemming bereikt.');
            }
          } else if (dist <= 95) {
            if (
              announcedStageRef.current.stepIdx !== navStepIdx ||
              (announcedStageRef.current.stage !== 'now' &&
                announcedStageRef.current.stage !== 'arrived')
            ) {
              announcedStageRef.current = { stepIdx: navStepIdx, stage: 'now' };
              speakNavInstruction(`Nu: ${currentStep.instruction}`);
            }
          } else if (dist <= 350 && dist > 110) {
            if (
              announcedStageRef.current.stepIdx !== navStepIdx ||
              announcedStageRef.current.stage === 'init'
            ) {
              announcedStageRef.current = { stepIdx: navStepIdx, stage: '300m' };
              speakNavInstruction(`Over 300 meter: ${currentStep.instruction}`);
            }
          }

          if (dist < 75 && navStepIdx < steps.length - 1) {
            setNavStepIdx((i) => Math.min(steps.length - 1, i + 1));
          } else {
            // Smart forward step sync if truck joined partway or skipped GPS fix
            const maxLookahead = Math.min(steps.length - 1, navStepIdx + 6);
            for (let k = navStepIdx + 1; k <= maxLookahead; k++) {
              const sStart = steps[k]?.startLatLng;
              if (sStart && haversineMeters(current, sStart) < 65) {
                setNavStepIdx(k);
                break;
              }
            }
          }
        }

        // Off-route detection (> 450m from active polyline, max once per 25s)
        const activePath =
          liveRoutePath.length > 1 ? liveRoutePath : cachedRoute?.path ?? [];
        if (
          activePath.length > 2 &&
          Date.now() - lastRerouteAtRef.current > 25_000
        ) {
          const sampleStep = Math.max(1, Math.floor(activePath.length / 100));
          let minDist = Infinity;
          for (let i = 0; i < activePath.length; i += sampleStep) {
            const d = haversineMeters(current, activePath[i]);
            if (d < minDist) minDist = d;
          }
          if (minDist > 450 && haversineMeters(current, destPin) > 250) {
            lastRerouteAtRef.current = Date.now();
            setOriginInput('Huidige GPS-locatie');
            setActiveOrigin(current);
            setOriginPin(current);
            setNavStepIdx(0);
            setComputeNonce((n) => n + 1);
            speakNavInstruction('Route wordt opnieuw berekend');
          }
        }
      },
      (err) => {
        if (err.code === 1) {
          setGpsError(
            'Locatietoegang geweigerd in browser — sta locatie toe voor live GPS-tracking.'
          );
        } else {
          setGpsError(
            'Geen actief GPS-signaal gevonden (controleer locatie-instellingen).'
          );
        }
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [
    isNavigating,
    gpsTrackingEnabled,
    useLiveGpsOrigin,
    activeCountry,
    cachedRoute,
    navStepIdx,
    liveRoutePath,
    destPin,
    speakNavInstruction,
  ]);

  // Handle external navigation requests from Parking / Ferry / Customer Docks
  useEffect(() => {
    if (externalDestination) {
      userManuallyStoppedNavRef.current = false;
      setGpsTrackingEnabled(true);
      if (useLiveGpsOrigin && liveGpsPos) {
        setOriginInput(LIVE_GPS_ORIGIN_LABEL);
        setActiveOrigin(liveGpsPos);
        setOriginPin(liveGpsPos);
      }
      setDestInput(externalDestination.label);
      setActiveDest(externalDestination.coords ?? externalDestination.label);
      if (externalDestination.coords) {
        setDestPin(externalDestination.coords);
      }
      const detected = detectCountryFromAddress(externalDestination.label);
      if (detected) onSelectCountry(detected);
      setNavStepIdx(0);
      setComputeNonce((n) => n + 1);
      onClearExternalDestination?.();
    }
  }, [
    externalDestination,
    onClearExternalDestination,
    onSelectCountry,
    useLiveGpsOrigin,
    liveGpsPos,
  ]);

  const handleUseGpsOrigin = () => {
    if (!navigator.geolocation) {
      setGpsError('Dit apparaat ondersteunt geen GPS-locatie.');
      return;
    }
    userManuallyStoppedNavRef.current = false;
    appliedInitialGpsOriginRef.current = false;
    setUseLiveGpsOrigin(true);
    setGpsTrackingEnabled(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        appliedInitialGpsOriginRef.current = true;
        setLiveGpsPos(coords);
        setOriginInput(LIVE_GPS_ORIGIN_LABEL);
        setActiveOrigin(coords);
        setOriginPin(coords);
        setNavStepIdx(0);
        setComputeNonce((n) => n + 1);
      },
      () => {
        setGpsError(
          'GPS-locatie kon niet worden opgehaald. Vul handmatig een vertrekplaats in.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handlePickSuggestion = (
    suggestion: AddressSuggestion,
    target: 'origin' | 'destination'
  ) => {
    const coords = { lat: suggestion.lat, lng: suggestion.lng };
    userManuallyStoppedNavRef.current = false;
    if (target === 'origin') {
      setUseLiveGpsOrigin(false);
      setOriginInput(suggestion.label);
      setActiveOrigin(coords);
      setOriginPin(coords);
      setShowOriginSuggest(false);
      setOriginSuggestions([]);
      const detected = detectCountryFromAddress(suggestion.label);
      if (detected) onSelectCountry(detected);
    } else {
      setDestInput(suggestion.label);
      setActiveDest(coords);
      setDestPin(coords);
      setShowDestSuggest(false);
      setDestSuggestions([]);
    }
    setNavStepIdx(0);
    setComputeNonce((n) => n + 1);
  };

  const handleSubmitRoute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!originInput.trim() || !destInput.trim()) return;
    setShowOriginSuggest(false);
    setShowDestSuggest(false);
    userManuallyStoppedNavRef.current = false;

    const originTrim = originInput.trim();
    const destTrim = destInput.trim();

    if (originTrim !== LIVE_GPS_ORIGIN_LABEL) {
      setUseLiveGpsOrigin(false);
      const detected = detectCountryFromAddress(originTrim);
      if (detected) onSelectCountry(detected);
      setActiveOrigin(originTrim);
    } else {
      setUseLiveGpsOrigin(true);
      setGpsTrackingEnabled(true);
      if (liveGpsPos) {
        setActiveOrigin(liveGpsPos);
        setOriginPin(liveGpsPos);
      }
    }

    setActiveDest(destTrim);
    setNavStepIdx(0);
    setComputeNonce((n) => n + 1);
  };

  const handleChangeAdrClass = (newClass: AdrClassId) => {
    const spec = ADR_CLASSES.find((a) => a.id === newClass) ?? ADR_CLASSES[0];
    onUpdateTruckProfile({
      ...truckProfile,
      adrCertified: newClass !== 'none',
      adrCargo: {
        adrClass: newClass,
        unNumber: newClass === 'none' ? '' : truckProfile.adrCargo.unNumber,
        tunnelCode: spec.defaultTunnelCode,
      },
    });
    setComputeNonce((n) => n + 1);
  };

  const handleStartNavigation = () => {
    userManuallyStoppedNavRef.current = false;
    setNavStepIdx(0);
    lastSpokenStepRef.current = -1;
    setGpsTrackingEnabled(true);
    setIsNavigating(true);
    if (cachedRoute?.steps[0]) {
      speakNavInstruction(
        `Navigatie gestart. ${cachedRoute.steps[0].distanceText}: ${cachedRoute.steps[0].instruction}`
      );
    }
  };

  const handleStopNavigation = () => {
    userManuallyStoppedNavRef.current = true;
    setIsNavigating(false);
    setDistToTurnMeters(null);
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore speech synthesis errors
    }
  };

  const effectiveWindowSeconds = Math.min(
    remainingDriveSeconds,
    remainingDailySeconds
  );
  const remainingHoursLabel = `${Math.floor(
    remainingDriveSeconds / 3600
  )}u ${Math.floor((remainingDriveSeconds % 3600) / 60)
    .toString()
    .padStart(2, '0')}m`;

  const detectedOriginCountry =
    detectCountryFromAddress(originInput) ?? activeCountry;
  const detectedDestCountry =
    detectCountryFromAddress(destInput) ?? activeCountry;

  const originBan = useMemo(
    () => getDrivingBanStatus(detectedOriginCountry),
    [detectedOriginCountry]
  );
  const destBan = useMemo(
    () => getDrivingBanStatus(detectedDestCountry),
    [detectedDestCountry]
  );

  // Live remaining distance & ETA while navigating
  const liveRemainingMetrics = useMemo(() => {
    if (!isNavigating || !cachedRoute) return null;
    const steps = cachedRoute.steps;
    let remainingMeters = 0;

    if (steps.length > 0 && navStepIdx < steps.length) {
      const currentDist =
        distToTurnMeters ?? steps[navStepIdx]?.distanceMeters ?? 0;
      const tailDist = steps
        .slice(navStepIdx + 1)
        .reduce((acc, s) => acc + (s.distanceMeters ?? 0), 0);
      remainingMeters = currentDist + tailDist;
    } else if (liveGpsPos) {
      remainingMeters = haversineMeters(liveGpsPos, destPin) * 1.15;
    } else {
      remainingMeters = cachedRoute.distanceKm * 1000;
    }

    const remainingKm = Math.max(0, Math.round(remainingMeters / 1000));
    const refSpeed =
      liveSpeedKmh && liveSpeedKmh > 25
        ? Math.min(90, Math.round((liveSpeedKmh + truckRouteSettings.cruiseSpeedKmh) / 2))
        : truckRouteSettings.cruiseSpeedKmh;
    const remainingMinutes = Math.max(
      1,
      Math.round((remainingKm / Math.max(30, refSpeed)) * 60)
    );
    const etaDate = new Date(Date.now() + remainingMinutes * 60_000);
    const etaClock = etaDate.toLocaleTimeString('nl-NL', {
      hour: '2-digit',
      minute: '2-digit',
    });

    return { remainingKm, remainingMinutes, etaClock };
  }, [
    isNavigating,
    cachedRoute,
    navStepIdx,
    distToTurnMeters,
    liveGpsPos,
    destPin,
    liveSpeedKmh,
    truckRouteSettings.cruiseSpeedKmh,
  ]);

  // Corridor Rest Stops matched accurately against the actual route polyline when available
  const corridorRestStops = useMemo(() => {
    const startPt = liveGpsPos ?? originPin;
    const activePath =
      liveRoutePath.length > 2 ? liveRoutePath : cachedRoute?.path ?? [];
    const directKm = Math.max(
      1,
      (haversineMeters(startPt, destPin) / 1000) * 1.16
    );
    const maxWindowMinutes = Math.round(effectiveWindowSeconds / 60);

    const sampledPath =
      activePath.length > 2 ? downsamplePath(activePath, 90) : [];

    const candidates = OFFLINE_TRUCK_PARKING_STOPS.map((stop) => {
      const distFromStartKm = Math.round(
        (haversineMeters(startPt, stop) / 1000) * 1.16
      );
      const distToDestKm = Math.round(
        (haversineMeters(stop, destPin) / 1000) * 1.16
      );

      let minCorridorKm = Math.round(
        distFromStartKm + distToDestKm - directKm
      );
      if (sampledPath.length > 2) {
        let minMeters = Infinity;
        for (const pt of sampledPath) {
          const d = haversineMeters(pt, stop);
          if (d < minMeters) minMeters = d;
        }
        minCorridorKm = Math.round(minMeters / 1000);
      }

      const driveMinutes = Math.max(
        5,
        Math.round((distFromStartKm / truckRouteSettings.cruiseSpeedKmh) * 60)
      );
      const marginMinutes = maxWindowMinutes - driveMinutes;

      return {
        stop,
        distFromStartKm,
        corridorOffsetKm: minCorridorKm,
        driveMinutes,
        marginMinutes,
      };
    })
      .filter((c) => {
        if (c.distFromStartKm < 10) return false;
        if (sampledPath.length > 2) {
          return c.corridorOffsetKm <= 22;
        }
        return c.corridorOffsetKm <= Math.max(95, directKm * 0.35);
      })
      .sort((a, b) => {
        const aReach = a.marginMinutes >= 0;
        const bReach = b.marginMinutes >= 0;
        if (aReach && !bReach) return -1;
        if (!aReach && bReach) return 1;
        if (aReach && bReach) return a.marginMinutes - b.marginMinutes;
        return b.marginMinutes - a.marginMinutes;
      });

    return candidates.slice(0, 6);
  }, [
    liveGpsPos,
    originPin,
    destPin,
    liveRoutePath,
    cachedRoute?.path,
    effectiveWindowSeconds,
    truckRouteSettings.cruiseSpeedKmh,
  ]);

  const activeStep = cachedRoute?.steps[navStepIdx];
  const activeRoutePolyline =
    liveRoutePath.length > 1 ? liveRoutePath : cachedRoute?.path ?? [];

  const externalMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    typeof activeOrigin === 'string'
      ? activeOrigin
      : `${activeOrigin.lat},${activeOrigin.lng}`
  )}&destination=${encodeURIComponent(
    typeof activeDest === 'string'
      ? activeDest
      : `${activeDest.lat},${activeDest.lng}`
  )}&travelmode=driving`;

  return (
    <div className="space-y-5">
      {/* Top Route, Country & ADR Control Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Vrachtwagennavigatie · Nationaal & Internationaal
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {truckProfile.plateNumber} · {truckProfile.heightMeters.toFixed(2)}m hoog · {truckProfile.weightTons}t · {truckProfile.lengthMeters}m · {truckRouteSettings.cruiseSpeedKmh} km/u
              {isAdrActive ? ` · ${activeAdrSpec.shortLabel}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setGpsTrackingEnabled((v) => {
                  const next = !v;
                  if (next) userManuallyStoppedNavRef.current = false;
                  return next;
                });
              }}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border flex items-center gap-1.5 ${
                gpsTrackingEnabled || isNavigating
                  ? 'bg-sky-500 text-white border-sky-500'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              <LocateFixed className="w-3.5 h-3.5 shrink-0" />
              <span>{gpsTrackingEnabled || isNavigating ? 'Live GPS: Aan' : 'Live GPS'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setMapMode((m) => (m === 'offline' ? 'osm' : 'offline'))
              }
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border flex items-center gap-1.5 ${
                useOfflineMap
                  ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" />
              <span>
                {useOfflineMap ? 'Offline Kaart (0 MB)' : 'Live Wegenkaart (OSM)'}
              </span>
            </button>
          </div>
        </div>

        {/* Active Country Sync Bar -> links directly to Radio, Documenten, Cabine */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 mr-1">
              Land / Ritregels:
            </span>
            {DRIVER_COUNTRIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onSelectCountry(c)}
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                  activeCountry === c
                    ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Snel openen ({activeCountry}):
            </span>
            <button
              type="button"
              onClick={() => onQuickSwitchTab('radio')}
              className="font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              Radiozenders
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onQuickSwitchTab('documents')}
              className="font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              Vrachtbrieven
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onQuickSwitchTab('cab')}
              className="font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              Rijtijden & Checklist
            </button>
          </div>
        </div>

        {/* Custom Route Input Form */}
        <form
          onSubmit={handleSubmitRoute}
          className="grid grid-cols-1 lg:grid-cols-12 gap-2.5"
        >
          <div className="relative lg:col-span-5">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={originInput}
                onFocus={() => setShowOriginSuggest(true)}
                onBlur={() => {
                  window.setTimeout(() => setShowOriginSuggest(false), 180);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setOriginInput(val);
                  setUseLiveGpsOrigin(val.trim() === LIVE_GPS_ORIGIN_LABEL);
                  setShowOriginSuggest(true);
                  const detected = detectCountryFromAddress(val);
                  if (detected) onSelectCountry(detected);
                }}
                placeholder="Beginadres of plaats (bijv. Antwerpen, Venlo, Hamburg)"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={handleUseGpsOrigin}
                title="Gebruik huidige GPS-locatie"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
              >
                <Compass className="w-4 h-4" />
              </button>
            </div>

            {showOriginSuggest && originSuggestions.length > 0 && (
              <ul className="absolute left-0 right-0 top-12 z-[500] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
                {originSuggestions.map((s, idx) => (
                  <li key={`${s.lat}-${s.lng}-${idx}`}>
                    <button
                      type="button"
                      onMouseDown={() => handlePickSuggestion(s, 'origin')}
                      className="w-full text-left px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {s.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="relative lg:col-span-5">
            <input
              type="text"
              value={destInput}
              onFocus={() => setShowDestSuggest(true)}
              onBlur={() => {
                window.setTimeout(() => setShowDestSuggest(false), 180);
              }}
              onChange={(e) => {
                setDestInput(e.target.value);
                setShowDestSuggest(true);
              }}
              placeholder="Bestemming wereldwijd (bijv. Trelleborg, Hamburg, Oslo)"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />

            {showDestSuggest && destSuggestions.length > 0 && (
              <ul className="absolute left-0 right-0 top-12 z-[500] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
                {destSuggestions.map((s, idx) => (
                  <li key={`${s.lat}-${s.lng}-${idx}`}>
                    <button
                      type="button"
                      onMouseDown={() => handlePickSuggestion(s, 'destination')}
                      className="w-full text-left px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {s.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="submit"
            disabled={!isOnline || isLoadingRoute}
            className="lg:col-span-2 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-semibold text-sm px-4 flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isLoadingRoute ? (
              <RefreshCw className="w-4 h-4 shrink-0 animate-spin" />
            ) : (
              <Navigation className="w-4 h-4 shrink-0" />
            )}
            <span>Bereken route</span>
          </button>
        </form>

        {gpsError && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
            {gpsError}
          </div>
        )}

        {/* Pre-Departure ADR Cargo & Route Settings */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          <div className="lg:col-span-7 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Flame
                className={`w-4 h-4 ${
                  isAdrActive ? 'text-purple-500' : 'text-slate-400'
                }`}
              />
              <span>ADR voor vertrek:</span>
            </span>

            <select
              value={truckProfile.adrCargo.adrClass}
              onChange={(e) =>
                handleChangeAdrClass(e.target.value as AdrClassId)
              }
              className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-white"
            >
              {ADR_CLASSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            {isAdrActive && (
              <>
                <input
                  type="text"
                  value={truckProfile.adrCargo.unNumber}
                  onChange={(e) =>
                    onUpdateTruckProfile({
                      ...truckProfile,
                      adrCargo: {
                        ...truckProfile.adrCargo,
                        unNumber: e.target.value.toUpperCase(),
                      },
                    })
                  }
                  placeholder="UN-nr (bijv. UN1203)"
                  className="w-32 min-h-[38px] rounded-xl border border-purple-300 dark:border-purple-700 bg-purple-50 dark:bg-purple-950/40 px-2.5 text-xs font-mono text-slate-900 dark:text-white"
                />

                <select
                  value={truckProfile.adrCargo.tunnelCode}
                  onChange={(e) =>
                    onUpdateTruckProfile({
                      ...truckProfile,
                      adrCargo: {
                        ...truckProfile.adrCargo,
                        tunnelCode: e.target.value as
                          | 'none'
                          | 'B'
                          | 'C'
                          | 'D'
                          | 'E',
                      },
                    })
                  }
                  className="min-h-[38px] rounded-xl border border-purple-300 dark:border-purple-700 bg-purple-50 dark:bg-purple-950/40 px-2.5 text-xs font-mono font-semibold text-slate-900 dark:text-white"
                >
                  <option value="B">Tunnel Cat B</option>
                  <option value="C">Tunnel Cat C</option>
                  <option value="D">Tunnel Cat D</option>
                  <option value="E">Tunnel Cat E</option>
                </select>
              </>
            )}
          </div>

          <div className="lg:col-span-5 flex flex-wrap items-center lg:justify-end gap-3 text-xs text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-1">
              {([80, 85, 90] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() =>
                    onUpdateTruckRouteSettings({
                      ...truckRouteSettings,
                      cruiseSpeedKmh: spd,
                    })
                  }
                  className={`min-h-[34px] px-2 rounded-lg text-xs font-mono font-semibold cursor-pointer border transition-colors ${
                    truckRouteSettings.cruiseSpeedKmh === spd
                      ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {spd} km/u
                </button>
              ))}
            </div>

            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={truckRouteSettings.avoidTolls}
                onChange={(e) =>
                  onUpdateTruckRouteSettings({
                    ...truckRouteSettings,
                    avoidTolls: e.target.checked,
                  })
                }
                className="w-4 h-4 accent-amber-500 rounded"
              />
              <span>Vermijd tol</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={truckRouteSettings.avoidFerries}
                onChange={(e) =>
                  onUpdateTruckRouteSettings({
                    ...truckRouteSettings,
                    avoidFerries: e.target.checked,
                  })
                }
                className="w-4 h-4 accent-amber-500 rounded"
              />
              <span>Vermijd boot</span>
            </label>
          </div>
        </div>

        {/* Route-Specific ADR Tunnel Advisory (only shown for tunnels along current route) */}
        {isAdrActive && (() => {
          const routeSpecificNotes =
            cachedRoute?.adrBypassNotes ??
            getRelevantAdrTunnelsForPath(
              activeRoutePolyline,
              truckProfile.adrCargo.tunnelCode,
              false,
              false
            );
          return (
            <div className="rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 p-3 text-xs text-purple-950 dark:text-purple-200 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                  <span>
                    ADR actief ({activeAdrSpec.shortLabel} · Tunnel Cat{' '}
                    {truckProfile.adrCargo.tunnelCode})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleChangeAdrClass('none')}
                  className="px-2.5 py-1 rounded-lg bg-purple-200/70 dark:bg-purple-900/60 hover:bg-purple-300 dark:hover:bg-purple-800 text-[11px] font-semibold cursor-pointer"
                >
                  ADR uitzetten
                </button>
              </div>
              {routeSpecificNotes.length > 0 ? (
                <ul className="list-disc pl-5 space-y-0.5 text-purple-900 dark:text-purple-300">
                  {routeSpecificNotes.map((n, idx) => (
                    <li key={idx}>{n}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-purple-900 dark:text-purple-300">
                  Geen beperkte ADR-tunnels langs deze huidige route gevonden.
                </p>
              )}
            </div>
          );
        })()}

        {/* Route Driving Ban & Holiday Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {[
            { label: `Vertrek (${detectedOriginCountry})`, status: originBan },
            ...(detectedDestCountry !== detectedOriginCountry
              ? [{ label: `Bestemming (${detectedDestCountry})`, status: destBan }]
              : []),
          ].map((item) => (
            <div
              key={item.label}
              className={`rounded-xl border px-3 py-2.5 text-xs flex items-start gap-2 ${
                item.status.level === 'ban'
                  ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
                  : item.status.level === 'advisory'
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                  : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              }`}
            >
              {item.status.level === 'clear' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-bold">
                  {item.label}: {item.status.title}
                </div>
                <div className="opacity-90 mt-0.5">{item.status.summary}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Split: Live Interactive Leaflet GPS Map + Built-in Navigation HUD & Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-900 relative min-h-[420px] h-[58vh] lg:h-[620px]">
          {!useOfflineMap ? (
            <LiveLeafletRouteMap
              isDark={isDark}
              originPin={originPin}
              destPin={destPin}
              originLabel={originInput}
              destLabel={destInput}
              routePath={activeRoutePolyline}
              isAdrActive={isAdrActive}
              isNavigating={isNavigating}
              liveGpsPos={liveGpsPos}
              liveHeadingDeg={liveHeadingDeg}
              activeStepCoord={activeStep?.startLatLng}
              parkingStops={OFFLINE_TRUCK_PARKING_STOPS}
              onSelectParkingStop={(stop) => {
                userManuallyStoppedNavRef.current = false;
                setGpsTrackingEnabled(true);
                if (useLiveGpsOrigin && liveGpsPos) {
                  setOriginInput(LIVE_GPS_ORIGIN_LABEL);
                  setActiveOrigin(liveGpsPos);
                  setOriginPin(liveGpsPos);
                }
                setDestInput(stop.name);
                setActiveDest({ lat: stop.lat, lng: stop.lng });
                setDestPin({ lat: stop.lat, lng: stop.lng });
                setNavStepIdx(0);
                setComputeNonce((n) => n + 1);
              }}
            />
          ) : (
            <OfflineCorridorMap
              isDark={isDark}
              isAdrActive={isAdrActive}
              savedStops={savedStops}
              onNavigateToStop={(label, coords) => {
                userManuallyStoppedNavRef.current = false;
                setGpsTrackingEnabled(true);
                if (useLiveGpsOrigin && liveGpsPos) {
                  setOriginInput(LIVE_GPS_ORIGIN_LABEL);
                  setActiveOrigin(liveGpsPos);
                  setOriginPin(liveGpsPos);
                }
                setDestInput(label);
                setActiveDest(coords);
                setDestPin(coords);
                if (isOnline) {
                  setMapMode('osm');
                  setComputeNonce((n) => n + 1);
                }
              }}
            />
          )}

          {/* Built-in Turn-by-Turn Cab Navigation HUD Overlay */}
          {isNavigating && cachedRoute && cachedRoute.steps.length > 0 && (() => {
            const truckMax = getTruckSpeedLimitForCountry(activeCountry);
            const speedNow = liveSpeedKmh;
            const isOverLimit = speedNow !== null && speedNow > truckMax + 5;
            const nextStep = cachedRoute.steps[navStepIdx + 1];

            return (
              <div className="absolute top-3 left-3 right-3 z-[450] rounded-2xl bg-slate-950/95 text-white border border-amber-500/60 p-3.5 sm:p-4 shadow-2xl space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                      {renderManeuverIcon(
                        activeStep?.instruction ?? '',
                        activeStep?.maneuver
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-amber-400 flex flex-wrap items-center gap-2">
                        <span>
                          STAP {navStepIdx + 1} / {cachedRoute.steps.length}
                        </span>
                        <span>·</span>
                        <span>
                          {distToTurnMeters !== null
                            ? `${
                                distToTurnMeters > 1000
                                  ? `${(distToTurnMeters / 1000).toFixed(1)} km`
                                  : `${distToTurnMeters} m`
                              } tot punt`
                            : activeStep?.distanceText}
                        </span>
                        {gpsAccuracyMeters !== null && (
                          <>
                            <span>·</span>
                            <span className="text-sky-400">
                              GPS ±{gpsAccuracyMeters}m
                            </span>
                          </>
                        )}
                        {liveRemainingMetrics && (
                          <>
                            <span>·</span>
                            <span className="text-emerald-400">
                              Nog {liveRemainingMetrics.remainingKm} km (ETA{' '}
                              {liveRemainingMetrics.etaClock})
                            </span>
                          </>
                        )}
                      </div>
                      <div className="text-base sm:text-lg font-bold leading-snug mt-0.5">
                        {activeStep?.instruction}
                      </div>
                      {nextStep && (
                        <div className="text-xs text-slate-400 mt-0.5 truncate">
                          Daarna ({nextStep.distanceText}): {nextStep.instruction}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Live GPS Speedometer & Truck Limit */}
                    <div
                      className={`min-h-[40px] px-2.5 rounded-xl border flex items-center gap-1.5 font-mono tabular-nums ${
                        isOverLimit
                          ? 'bg-red-600/25 border-red-500 text-red-300'
                          : 'bg-slate-900 border-slate-700 text-white'
                      }`}
                      title={`Truck limiet ${activeCountry}: ${truckMax} km/u`}
                    >
                      <Gauge className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="text-sm font-bold">
                        {speedNow !== null ? `${speedNow}` : '--'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        /{truckMax} km/u
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setVoiceGuidance((v) => {
                          const next = !v;
                          if (!next && 'speechSynthesis' in window) {
                            window.speechSynthesis.cancel();
                          } else if (next && activeStep) {
                            speakNavInstruction(activeStep.instruction);
                          }
                          return next;
                        });
                      }}
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
                      title={
                        voiceGuidance
                          ? 'Spraakbegeleiding aan'
                          : 'Spraakbegeleiding uit'
                      }
                    >
                      {voiceGuidance ? (
                        <Volume2 className="w-4 h-4 text-amber-400" />
                      ) : (
                        <VolumeX className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleStopNavigation}
                      className="min-h-[40px] px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5" />
                      <span>Stop</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs">
                  <button
                    type="button"
                    disabled={navStepIdx === 0}
                    onClick={() => setNavStepIdx((i) => Math.max(0, i - 1))}
                    className="min-h-[36px] px-3 rounded-lg bg-slate-800 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Vorige</span>
                  </button>
                  <span className="font-mono text-slate-300 tabular-nums text-center">
                    {liveGpsPos ? 'Live GPS' : 'Wacht op GPS'} ·{' '}
                    {tachoStatus === 'driving' ? (
                      <span className="text-emerald-400 font-semibold">Rijtijd loopt</span>
                    ) : autoStartTachoOnMotion ? (
                      'Start bij beweging'
                    ) : (
                      'Rijtijd gepauzeerd'
                    )}{' '}
                    · Pauze over {remainingHoursLabel}
                  </span>
                  <button
                    type="button"
                    disabled={navStepIdx >= cachedRoute.steps.length - 1}
                    onClick={() =>
                      setNavStepIdx((i) =>
                        Math.min(cachedRoute.steps.length - 1, i + 1)
                      )
                    }
                    className="min-h-[36px] px-3 rounded-lg bg-amber-500 text-slate-950 font-semibold disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Volgende stap</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })()}

          {isLoadingRoute && !useOfflineMap && !isNavigating && (
            <div className="absolute top-3 left-3 z-[450] rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center gap-2 shadow-sm">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500" />
              <span>Echte route & ADR-afslagen berekenen...</span>
            </div>
          )}
        </div>

        {/* Route Telemetry & In-App Turn-by-Turn Steps */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <RouteIcon className="w-4 h-4 text-amber-500" />
                <span>Vrachtwagen Ritberekening</span>
              </h2>
              {cachedRoute && (
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {cachedRoute.updatedAt}
                </span>
              )}
            </div>

            {routeError && (
              <div className="mb-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>{routeError}</span>
              </div>
            )}

            {cachedRoute ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Afstand
                    </div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {cachedRoute.distanceKm} km
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Truck-rijtijd ({truckRouteSettings.cruiseSpeedKmh} km/u)
                    </div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {formatDuration(cachedRoute.truckDriveMinutes)}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                    <span>Verplichte EU-pauzes (45m / 11u)</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatDuration(
                        cachedRoute.requiredBreakMinutes +
                          cachedRoute.requiredDailyRestMinutes
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                    <span>Totale vrachtwagen-ETA</span>
                    <span className="font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">
                      {formatDuration(cachedRoute.totalTruckDurationMinutes)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="flex items-center gap-1.5">
                      <Fuel className="w-3.5 h-3.5 text-amber-500" />
                      <span>Geschatte diesel ({truckProfile.weightTons}t)</span>
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      ~{cachedRoute.estimatedFuelLiters} L
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="flex items-center gap-1.5">
                      <Timer className="w-3.5 h-3.5 text-amber-500" />
                      <span>Resterend voor 45m pauze</span>
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {remainingHoursLabel}
                    </span>
                  </div>
                </div>

                {cachedRoute.adrModeLabel && (
                  <div className="rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 p-2.5 text-xs font-semibold text-purple-900 dark:text-purple-200">
                    ADR: {cachedRoute.adrModeLabel}
                  </div>
                )}

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    Doorrijhoogte {truckProfile.heightMeters.toFixed(2)}m ·{' '}
                    {truckProfile.weightTons}t · {truckProfile.lengthMeters}m.
                  </span>
                </div>

                {/* Primary In-App Navigation CTA */}
                {!isNavigating ? (
                  <button
                    type="button"
                    onClick={handleStartNavigation}
                    disabled={cachedRoute.steps.length === 0}
                    className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Navigation className="w-4 h-4 shrink-0" />
                    <span>Start Ingebouwde GPS-Navigatie</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStopNavigation}
                    className="w-full min-h-[48px] rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Square className="w-4 h-4 shrink-0" />
                    <span>Stop Navigatie</span>
                  </button>
                )}

                <a
                  href={externalMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span>Reserve: open in externe Google Maps</span>
                </a>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Selecteer een traject om afstand, ADR-route, vrachtwagen-reistijd en routestappen te berekenen.
              </p>
            )}
          </div>

          {/* Interactive Turn-by-Turn Steps */}
          {cachedRoute && cachedRoute.steps.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                Routestappen ({cachedRoute.steps.length} · klik om te bekijken)
              </h3>
              <ol className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {cachedRoute.steps.map((step, idx) => {
                  const active = isNavigating && idx === navStepIdx;
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => {
                          setNavStepIdx(idx);
                          if (!isNavigating) setIsNavigating(true);
                        }}
                        className={`w-full text-left flex items-start justify-between gap-3 text-xs p-2 rounded-lg cursor-pointer transition-colors ${
                          active
                            ? 'bg-amber-500/15 border border-amber-500 text-slate-900 dark:text-white font-semibold'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="leading-relaxed">
                          <span className="font-mono text-slate-400 mr-1.5">
                            {idx + 1}.
                          </span>
                          {step.instruction}
                        </span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                          {step.distanceText}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </div>
      </div>

      {/* Corridor Rest-Stop Planner Based on Remaining Drive Time */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ParkingSquare className="w-4 h-4 text-amber-500" />
              <span>Ruststop-Planner op Resterende Rijtijd</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Advies langs jouw route bij {truckRouteSettings.cruiseSpeedKmh} km/u · Resterend rijblok:{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                {formatDuration(Math.round(effectiveWindowSeconds / 60))}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onQuickSwitchTab('cab')}
            className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
          >
            Tachograaf aanpassen
          </button>
        </div>

        {corridorRestStops.length === 0 ? (
          <div className="text-xs text-slate-500 dark:text-slate-400 py-3">
            Geen vaste corridor-parkings gevonden binnen deze afstand; bekijk het volledige wereldwijde aanbod onder het tabblad Parken.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {corridorRestStops.map(
              ({ stop, distFromStartKm, driveMinutes, marginMinutes }) => {
                const statusText =
                  marginMinutes >= 25
                    ? `Ruim op tijd (+${marginMinutes}m marge)`
                    : marginMinutes >= 0
                    ? `Krap voor limiet (+${marginMinutes}m)`
                    : `${Math.abs(marginMinutes)}m na huidige pauze`;

                const facilities = [
                  stop.hasShower ? 'Douche' : null,
                  stop.hasHotFood ? 'Warm eten' : null,
                  stop.hasSecurityFence ? 'Beveiligd' : null,
                  stop.hasFuelAdBlue ? 'Diesel/AdBlue' : null,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <div
                    key={stop.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-sm text-slate-900 dark:text-white">
                          {stop.name}
                        </div>
                        <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                          {stop.highway} · {stop.country}
                        </span>
                      </div>

                      <div className="text-xs font-mono text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>
                          {distFromStartKm} km · ~{formatDuration(driveMinutes)}
                        </span>
                      </div>

                      <div
                        className={`text-xs font-semibold ${
                          marginMinutes >= 25
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : marginMinutes >= 0
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {statusText}
                      </div>

                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {stop.truckSpaces} LKW-plekken
                        {facilities ? ` · ${facilities}` : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        userManuallyStoppedNavRef.current = false;
                        setGpsTrackingEnabled(true);
                        if (useLiveGpsOrigin && liveGpsPos) {
                          setOriginInput(LIVE_GPS_ORIGIN_LABEL);
                          setActiveOrigin(liveGpsPos);
                          setOriginPin(liveGpsPos);
                        }
                        setDestInput(stop.name);
                        setActiveDest({ lat: stop.lat, lng: stop.lng });
                        setDestPin({ lat: stop.lat, lng: stop.lng });
                        setNavStepIdx(0);
                        setComputeNonce((n) => n + 1);
                      }}
                      className="w-full min-h-[38px] rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Navigeer naar deze stop</span>
                    </button>
                  </div>
                );
              }
            )}
          </div>
        )}
      </div>
    </div>
  );
};
