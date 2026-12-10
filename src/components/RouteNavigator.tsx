import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Flame,
  Fuel,
  Map as MapIcon,
  Navigation,
  RefreshCw,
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
  DRIVER_COUNTRIES,
  detectCountryFromAddress,
} from '../data/countryRules';
import { ROUTE_PRESETS } from '../data/ferries';
import { OFFLINE_TRUCK_PARKING_STOPS } from '../data/offlineCorridor';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import { checkAndNotifyMapsQuotaError } from '../hooks/useMapsQuota';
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
  cachedRoute: CachedRouteSummary | null;
  onSaveCachedRoute: (summary: CachedRouteSummary) => void;
}

type ComputeRoutesPromise = ReturnType<
  typeof google.maps.routes.Route.computeRoutes
>;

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

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}u ${m.toString().padStart(2, '0')}m` : `${m} min`;
}

function TrafficOverlay({ enabled }: { enabled: boolean }) {
  const map = useMap();
  const layerRef = useRef<google.maps.TrafficLayer | null>(null);

  useEffect(() => {
    if (!map) return;
    if (!layerRef.current) {
      layerRef.current = new google.maps.TrafficLayer();
    }
    layerRef.current.setMap(enabled ? map : null);

    return () => {
      layerRef.current?.setMap(null);
    };
  }, [map, enabled]);

  return null;
}

function NavigationCameraController({
  isNavigating,
  focusCoord,
}: {
  isNavigating: boolean;
  focusCoord: LatLngPoint | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !isNavigating || !focusCoord) return;
    map.panTo(focusCoord);
    if ((map.getZoom() ?? 6) < 13) {
      map.setZoom(14);
    }
  }, [map, isNavigating, focusCoord]);

  return null;
}

function RouteComputeLayer({
  origin,
  destination,
  originCoordsHint,
  destCoordsHint,
  truckProfile,
  truckRouteSettings,
  computeNonce,
  onRouteComputed,
  onLoadingChange,
  onErrorChange,
}: {
  origin: string | LatLngPoint;
  destination: string | LatLngPoint;
  originCoordsHint: LatLngPoint;
  destCoordsHint: LatLngPoint;
  truckProfile: TruckProfile;
  truckRouteSettings: TruckRouteSettings;
  computeNonce: number;
  onRouteComputed: (summary: CachedRouteSummary) => void;
  onLoadingChange: (loading: boolean) => void;
  onErrorChange: (err: string | null) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ComputeRoutesPromise;
  } | null>(null);

  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const truckProfileRef = useRef(truckProfile);
  const settingsRef = useRef(truckRouteSettings);
  const onRouteComputedRef = useRef(onRouteComputed);
  const onLoadingRef = useRef(onLoadingChange);
  const onErrorRef = useRef(onErrorChange);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    truckProfileRef.current = truckProfile;
    settingsRef.current = truckRouteSettings;
    onRouteComputedRef.current = onRouteComputed;
    onLoadingRef.current = onLoadingChange;
    onErrorRef.current = onErrorChange;
  });

  const originKey =
    typeof origin === 'string' ? origin.trim() : `${origin.lat},${origin.lng}`;
  const destKey =
    typeof destination === 'string'
      ? destination.trim()
      : `${destination.lat},${destination.lng}`;

  const adrClass = truckProfile.adrCargo.adrClass;
  const adrSpec = ADR_CLASSES.find((a) => a.id === adrClass) ?? ADR_CLASSES[0];
  const needsElbeBypass =
    adrSpec.avoidElbtunnel &&
    ((originCoordsHint.lat < 53.55 && destCoordsHint.lat > 53.65) ||
      (destCoordsHint.lat < 53.55 && originCoordsHint.lat > 53.65));

  const modifiersKey = `${truckRouteSettings.cruiseSpeedKmh}:${truckRouteSettings.avoidTolls}:${truckRouteSettings.avoidFerries}:${truckProfile.weightTons}:${adrClass}:${needsElbeBypass}`;

  useEffect(() => {
    if (!originKey || !destKey || !routesLib || !map) return;

    const requestKey = `${originKey}->${destKey}::${modifiersKey}::${computeNonce}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ComputeRoutesPromise;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: originRef.current,
        destination: destinationRef.current,
        travelMode: 'DRIVING',
        routingPreference: 'TRAFFIC_AWARE',
        ...(needsElbeBypass
          ? {
              intermediates: [
                {
                  location: ADR_ELBE_BYPASS_WAYPOINT,
                  via: true,
                },
              ],
            }
          : {}),
        routeModifiers: {
          avoidTolls: settingsRef.current.avoidTolls,
          avoidFerries: settingsRef.current.avoidFerries,
        },
        fields: [
          'path',
          'distanceMeters',
          'durationMillis',
          'staticDurationMillis',
          'viewport',
          'legs',
        ],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onErrorRef.current(null);
    onLoadingRef.current(true);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);

        if (!routes || routes.length === 0) {
          onErrorRef.current(
            'Geen geschikte vrachtwagenroute gevonden tussen deze locaties.'
          );
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        const isAdr = truckProfileRef.current.adrCargo.adrClass !== 'none';
        newPolylines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: isAdr ? '#A855F7' : '#F59E0B',
            strokeWeight: 6,
            strokeOpacity: 0.92,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 48);
        }

        const distanceKm = Math.round((primaryRoute.distanceMeters ?? 0) / 1000);
        const carDurationMinutes = Math.round(
          (primaryRoute.durationMillis ?? 0) / 60000
        );
        const staticMinutes = Math.round(
          (primaryRoute.staticDurationMillis ??
            primaryRoute.durationMillis ??
            0) / 60000
        );
        const trafficDelayMinutes = Math.max(
          0,
          carDurationMinutes - staticMinutes
        );

        const cruiseSpeed = settingsRef.current.cruiseSpeedKmh || 85;
        const rawTruckDrive = Math.round(
          (distanceKm / cruiseSpeed) * 60 + trafficDelayMinutes
        );
        const truckDriveMinutes = Math.max(carDurationMinutes, rawTruckDrive);
        const requiredBreakMinutes = Math.floor(truckDriveMinutes / 270) * 45;
        const requiredDailyRestMinutes =
          Math.floor(truckDriveMinutes / 540) * 660;
        const totalTruckDurationMinutes =
          truckDriveMinutes + requiredBreakMinutes + requiredDailyRestMinutes;

        const effectiveLitersPer100Km =
          settingsRef.current.fuelLitersPer100Km +
          Math.max(0, truckProfileRef.current.weightTons - 25) * 0.35;
        const estimatedFuelLiters = Math.round(
          (distanceKm / 100) * effectiveLitersPer100Km
        );

        const rawSteps = primaryRoute.legs?.[0]?.steps ?? [];
        const steps: RouteStepItem[] = rawSteps
          .filter((s) => Boolean(s.instructions))
          .slice(0, 35)
          .map((s) => ({
            instruction: s.instructions ?? '',
            distanceText:
              s.localizedValues?.distance ??
              `${(s.distanceMeters / 1000).toFixed(1)} km`,
            distanceMeters: s.distanceMeters,
            maneuver: s.maneuver ?? undefined,
            startLatLng: s.startLocation
              ? { lat: s.startLocation.lat, lng: s.startLocation.lng }
              : undefined,
            endLatLng: s.endLocation
              ? { lat: s.endLocation.lat, lng: s.endLocation.lng }
              : undefined,
          }));

        const activeAdr =
          ADR_CLASSES.find(
            (a) => a.id === truckProfileRef.current.adrCargo.adrClass
          ) ?? ADR_CLASSES[0];

        onRouteComputedRef.current({
          originLabel:
            typeof originRef.current === 'string'
              ? originRef.current
              : 'Huidige GPS-locatie',
          destinationLabel:
            typeof destinationRef.current === 'string'
              ? destinationRef.current
              : 'Geselecteerde bestemming',
          distanceKm,
          carDurationMinutes,
          truckDriveMinutes,
          requiredBreakMinutes,
          requiredDailyRestMinutes,
          totalTruckDurationMinutes,
          trafficDelayMinutes,
          estimatedFuelLiters,
          adrModeLabel:
            activeAdr.id !== 'none'
              ? `${activeAdr.shortLabel}${
                  truckProfileRef.current.adrCargo.unNumber
                    ? ` · ${truckProfileRef.current.adrCargo.unNumber}`
                    : ''
                } (Cat ${truckProfileRef.current.adrCargo.tunnelCode})`
              : undefined,
          adrBypassNotes:
            activeAdr.id !== 'none' ? activeAdr.bypassNotes : undefined,
          updatedAt: new Date().toLocaleTimeString('nl-NL', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          steps,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);
        checkAndNotifyMapsQuotaError(err);
        onErrorRef.current(
          'Kan de live route nu niet ophalen. Gebruik de interactieve Offline Corridor-Kaart of opgeslagen instructies.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [
    routesLib,
    map,
    originKey,
    destKey,
    modifiersKey,
    needsElbeBypass,
    computeNonce,
  ]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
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
  cachedRoute,
  onSaveCachedRoute,
}) => {
  const isOnline = useOnlineStatus();
  const placesLib = useMapsLibrary('places');

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    ROUTE_PRESETS[0].id
  );
  const [originInput, setOriginInput] = useState<string>(
    ROUTE_PRESETS[0].origin
  );
  const [destInput, setDestInput] = useState<string>(
    ROUTE_PRESETS[0].destination
  );
  const [activeOrigin, setActiveOrigin] = useState<string | LatLngPoint>(
    ROUTE_PRESETS[0].origin
  );
  const [activeDest, setActiveDest] = useState<string | LatLngPoint>(
    ROUTE_PRESETS[0].destination
  );
  const [originPin, setOriginPin] = useState<LatLngPoint>(
    ROUTE_PRESETS[0].originCoords
  );
  const [destPin, setDestPin] = useState<LatLngPoint>(
    ROUTE_PRESETS[0].destinationCoords
  );

  const [showTraffic, setShowTraffic] = useState<boolean>(true);
  const [mapMode, setMapMode] = useState<'auto' | 'offline'>('auto');
  const [computeNonce, setComputeNonce] = useState<number>(0);
  const [isLoadingRoute, setIsLoadingRoute] = useState<boolean>(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [showOriginSuggest, setShowOriginSuggest] = useState(false);
  const [showDestSuggest, setShowDestSuggest] = useState(false);

  // Built-in Turn-by-Turn Cab Navigation State
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [navStepIdx, setNavStepIdx] = useState<number>(0);
  const [voiceGuidance, setVoiceGuidance] = useState<boolean>(true);
  const [liveGpsPos, setLiveGpsPos] = useState<LatLngPoint | null>(null);
  const [liveSpeedKmh, setLiveSpeedKmh] = useState<number | null>(null);
  const [distToTurnMeters, setDistToTurnMeters] = useState<number | null>(null);
  const lastSpokenStepRef = useRef<number>(-1);

  const useOfflineMap = !isOnline || mapMode === 'offline';
  const isAdrActive = truckProfile.adrCargo.adrClass !== 'none';
  const activeAdrSpec =
    ADR_CLASSES.find((a) => a.id === truckProfile.adrCargo.adrClass) ??
    ADR_CLASSES[0];

  const originAutocomplete = useAutocompleteSuggestions(
    showOriginSuggest ? originInput : ''
  );
  const destAutocomplete = useAutocompleteSuggestions(
    showDestSuggest ? destInput : ''
  );

  const speakNavInstruction = useCallback(
    (text: string) => {
      if (
        !voiceGuidance ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        return;
      }
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = 'nl-NL';
      utt.rate = 0.96;
      window.speechSynthesis.speak(utt);
    },
    [voiceGuidance]
  );

  // Speak instruction whenever step advances during built-in navigation
  useEffect(() => {
    if (!isNavigating || !cachedRoute || cachedRoute.steps.length === 0) return;
    if (lastSpokenStepRef.current === navStepIdx) return;
    lastSpokenStepRef.current = navStepIdx;
    const step = cachedRoute.steps[navStepIdx];
    if (step) {
      speakNavInstruction(`${step.distanceText}: ${step.instruction}`);
    }
  }, [isNavigating, navStepIdx, cachedRoute, speakNavInstruction]);

  // Live GPS Watch for Built-In Turn-by-Turn Navigation
  useEffect(() => {
    if (!isNavigating || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const current = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setLiveGpsPos(current);
        if (pos.coords.speed !== null && !Number.isNaN(pos.coords.speed)) {
          setLiveSpeedKmh(Math.round(pos.coords.speed * 3.6));
        }

        const steps = cachedRoute?.steps ?? [];
        const currentStep = steps[navStepIdx];
        if (currentStep?.endLatLng) {
          const dist = Math.round(haversineMeters(current, currentStep.endLatLng));
          setDistToTurnMeters(dist);
          if (dist < 85 && navStepIdx < steps.length - 1) {
            setNavStepIdx((i) => Math.min(steps.length - 1, i + 1));
          }
        }
      },
      () => {
        // Silent fallback: user can still step manually in cab view
      },
      { enableHighAccuracy: true, maximumAge: 2500, timeout: 10000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [isNavigating, cachedRoute, navStepIdx]);

  useEffect(() => {
    if (externalDestination) {
      setSelectedPresetId('custom');
      setDestInput(externalDestination.label);
      setActiveDest(externalDestination.coords ?? externalDestination.label);
      if (externalDestination.coords) {
        setDestPin(externalDestination.coords);
      }
      const detected = detectCountryFromAddress(externalDestination.label);
      if (detected) onSelectCountry(detected);
      setComputeNonce((n) => n + 1);
      onClearExternalDestination?.();
    }
  }, [externalDestination, onClearExternalDestination, onSelectCountry]);

  const handleSelectPreset = (presetId: string) => {
    const preset = ROUTE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setOriginInput(preset.origin);
    setDestInput(preset.destination);
    setActiveOrigin(preset.origin);
    setActiveDest(preset.destination);
    setOriginPin(preset.originCoords);
    setDestPin(preset.destinationCoords);
    setShowOriginSuggest(false);
    setShowDestSuggest(false);
    const detected = detectCountryFromAddress(preset.origin);
    if (detected) onSelectCountry(detected);
    setComputeNonce((n) => n + 1);
  };

  const handleUseGpsOrigin = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setOriginInput('Huidige GPS-locatie');
        setActiveOrigin(coords);
        setOriginPin(coords);
        setSelectedPresetId('custom');
        setComputeNonce((n) => n + 1);
      },
      () => {
        setRouteError(
          'GPS-locatie kon niet worden opgehaald. Vul een vertrekplaats in.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handlePickSuggestion = useCallback(
    async (
      suggestion: google.maps.places.AutocompleteSuggestion,
      target: 'origin' | 'destination'
    ) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const label = suggestion.placePrediction.text.text;
      const place = suggestion.placePrediction.toPlace();
      try {
        await place.fetchFields({ fields: ['location', 'formattedAddress'] });
        const loc = place.location;
        const coords = loc ? { lat: loc.lat(), lng: loc.lng() } : null;
        if (target === 'origin') {
          setOriginInput(label);
          setActiveOrigin(coords ?? label);
          if (coords) setOriginPin(coords);
          setShowOriginSuggest(false);
          originAutocomplete.resetSession();
          const detected = detectCountryFromAddress(label);
          if (detected) onSelectCountry(detected);
        } else {
          setDestInput(label);
          setActiveDest(coords ?? label);
          if (coords) setDestPin(coords);
          setShowDestSuggest(false);
          destAutocomplete.resetSession();
        }
        setSelectedPresetId('custom');
      } catch (err) {
        checkAndNotifyMapsQuotaError(err);
      }
    },
    [placesLib, originAutocomplete, destAutocomplete, onSelectCountry]
  );

  const handleSubmitRoute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!originInput.trim() || !destInput.trim()) return;
    setShowOriginSuggest(false);
    setShowDestSuggest(false);
    if (originInput !== 'Huidige GPS-locatie') {
      setActiveOrigin(originInput.trim());
      const detected = detectCountryFromAddress(originInput);
      if (detected) onSelectCountry(detected);
    }
    setActiveDest(destInput.trim());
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
    setNavStepIdx(0);
    lastSpokenStepRef.current = -1;
    setIsNavigating(true);
    if (cachedRoute?.steps[0]) {
      speakNavInstruction(
        `Navigatie gestart. ${cachedRoute.steps[0].distanceText}: ${cachedRoute.steps[0].instruction}`
      );
    }
  };

  const handleStopNavigation = () => {
    setIsNavigating(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const activePreset = ROUTE_PRESETS.find((p) => p.id === selectedPresetId);
  const remainingHoursLabel = `${Math.floor(
    remainingDriveSeconds / 3600
  )}u ${Math.floor((remainingDriveSeconds % 3600) / 60)
    .toString()
    .padStart(2, '0')}m`;

  const activeStep = cachedRoute?.steps[navStepIdx];
  const cameraFocus =
    liveGpsPos ?? activeStep?.startLatLng ?? originPin;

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
              Ingebouwde Vrachtwagen & ADR Navigatie
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {truckProfile.plateNumber} · {truckProfile.heightMeters.toFixed(2)}m hoog · {truckProfile.weightTons}t · {truckProfile.lengthMeters}m · {truckRouteSettings.cruiseSpeedKmh} km/u
              {isAdrActive ? ` · ${activeAdrSpec.shortLabel}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setMapMode((m) => (m === 'offline' ? 'auto' : 'offline'))
              }
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border flex items-center gap-1.5 ${
                useOfflineMap
                  ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" />
              <span>
                {useOfflineMap ? 'Offline Kaart (0 MB)' : 'Google Maps Kaart'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowTraffic((v) => !v)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                showTraffic
                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {showTraffic ? 'Verkeer: Aan' : 'Verkeer: Uit'}
            </button>
          </div>
        </div>

        {/* Active Country Sync Bar -> links directly to Radio, Tolk, Checklist */}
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
              Direct openen voor {activeCountry}:
            </span>
            <button
              type="button"
              onClick={() => onQuickSwitchTab('translator')}
              className="font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              Tolk
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onQuickSwitchTab('cab')}
              className="font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              Checklist & Radio
            </button>
          </div>
        </div>

        {/* Preset Corridor Buttons */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {ROUTE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.id)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                selectedPresetId === preset.id
                  ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                  : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {preset.label}
            </button>
          ))}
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
                onChange={(e) => {
                  const val = e.target.value;
                  setOriginInput(val);
                  setShowOriginSuggest(true);
                  const detected = detectCountryFromAddress(val);
                  if (detected) onSelectCountry(detected);
                }}
                placeholder="Beginadres of land (bijv. Antwerpen, Venlo, Hamburg)"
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

            {showOriginSuggest && originAutocomplete.suggestions.length > 0 && (
              <ul className="absolute left-0 right-0 top-12 z-30 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
                {originAutocomplete.suggestions.map((s) => {
                  const pred = s.placePrediction;
                  if (!pred) return null;
                  return (
                    <li key={pred.placeId}>
                      <button
                        type="button"
                        onClick={() => void handlePickSuggestion(s, 'origin')}
                        className="w-full text-left px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {pred.text.text}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="relative lg:col-span-5">
            <input
              type="text"
              value={destInput}
              onFocus={() => setShowDestSuggest(true)}
              onChange={(e) => {
                setDestInput(e.target.value);
                setShowDestSuggest(true);
              }}
              placeholder="Bestemming wereldwijd (bijv. Trelleborg, Kopenhagen, Oslo)"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />

            {showDestSuggest && destAutocomplete.suggestions.length > 0 && (
              <ul className="absolute left-0 right-0 top-12 z-30 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
                {destAutocomplete.suggestions.map((s) => {
                  const pred = s.placePrediction;
                  if (!pred) return null;
                  return (
                    <li key={pred.placeId}>
                      <button
                        type="button"
                        onClick={() =>
                          void handlePickSuggestion(s, 'destination')
                        }
                        className="w-full text-left px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {pred.text.text}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <button
            type="submit"
            disabled={!isOnline}
            className="lg:col-span-2 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-semibold text-sm px-4 flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Navigation className="w-4 h-4 shrink-0" />
            <span>Bereken route</span>
          </button>
        </form>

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

        {/* ADR Bypass Advisory */}
        {isAdrActive && (
          <div className="rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 p-3 text-xs text-purple-950 dark:text-purple-200 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
              <span>
                ADR-Route actief ({activeAdrSpec.shortLabel} · Tunnel Cat{' '}
                {truckProfile.adrCargo.tunnelCode}) — route aangepast om tunnelrestricties te vermijden:
              </span>
            </div>
            <ul className="list-disc pl-5 space-y-0.5 text-purple-900 dark:text-purple-300">
              {activeAdrSpec.bypassNotes.map((n, idx) => (
                <li key={idx}>{n}</li>
              ))}
            </ul>
          </div>
        )}

        {activePreset?.ferryNote && (
          <p className="text-xs text-amber-700 dark:text-amber-300">
            Veerboot-aansluiting: {activePreset.ferryNote}
          </p>
        )}
      </div>

      {/* Main Split: Interactive Map + Built-in Navigation HUD & Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-900 relative min-h-[400px] h-[56vh] lg:h-[600px]">
          {!useOfflineMap ? (
            <GoogleMap
              key={isDark ? 'map-dark' : 'map-light'}
              mapId="DEMO_MAP_ID"
              colorScheme={isDark ? 'DARK' : 'LIGHT'}
              defaultCenter={{ lat: 53.5, lng: 9.8 }}
              defaultZoom={6}
              gestureHandling="greedy"
              disableDefaultUI={false}
              streetViewControl={false}
              mapTypeControl={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <TrafficOverlay enabled={showTraffic} />
              <NavigationCameraController
                isNavigating={isNavigating}
                focusCoord={cameraFocus}
              />
              <RouteComputeLayer
                origin={activeOrigin}
                destination={activeDest}
                originCoordsHint={originPin}
                destCoordsHint={destPin}
                truckProfile={truckProfile}
                truckRouteSettings={truckRouteSettings}
                computeNonce={computeNonce}
                onRouteComputed={onSaveCachedRoute}
                onLoadingChange={setIsLoadingRoute}
                onErrorChange={setRouteError}
              />
              {OFFLINE_TRUCK_PARKING_STOPS.map((stop) => (
                <AdvancedMarker
                  key={stop.id}
                  position={{ lat: stop.lat, lng: stop.lng }}
                  title={`${stop.name} (${stop.highway} · ${stop.truckSpaces} LKW)`}
                  onClick={() => {
                    setSelectedPresetId('custom');
                    setDestInput(stop.name);
                    setActiveDest({ lat: stop.lat, lng: stop.lng });
                    setDestPin({ lat: stop.lat, lng: stop.lng });
                    setComputeNonce((n) => n + 1);
                  }}
                >
                  <Pin
                    background={
                      stop.trafficStatus === 'file'
                        ? '#EF4444'
                        : stop.trafficStatus === 'druk'
                        ? '#F97316'
                        : '#10B981'
                    }
                    borderColor="#090D16"
                    glyphColor="#090D16"
                    scale={0.75}
                  />
                </AdvancedMarker>
              ))}
              {liveGpsPos && (
                <AdvancedMarker position={liveGpsPos} title="Mijn vrachtwagen">
                  <Pin
                    background="#38BDF8"
                    borderColor="#090D16"
                    glyphColor="#090D16"
                    scale={1.15}
                  />
                </AdvancedMarker>
              )}
              <AdvancedMarker position={originPin} title="Vertrek">
                <Pin
                  background="#0F172A"
                  borderColor="#F59E0B"
                  glyphColor="#F59E0B"
                />
              </AdvancedMarker>
              <AdvancedMarker position={destPin} title="Bestemming">
                <Pin
                  background="#F59E0B"
                  borderColor="#0F172A"
                  glyphColor="#0F172A"
                />
              </AdvancedMarker>
            </GoogleMap>
          ) : (
            <OfflineCorridorMap
              isDark={isDark}
              isAdrActive={isAdrActive}
              savedStops={savedStops}
              onNavigateToStop={(label, coords) => {
                setSelectedPresetId('custom');
                setDestInput(label);
                setActiveDest(coords);
                setDestPin(coords);
                if (isOnline) {
                  setMapMode('auto');
                  setComputeNonce((n) => n + 1);
                }
              }}
            />
          )}

          {/* Built-in Turn-by-Turn Cab Navigation HUD Overlay */}
          {isNavigating && cachedRoute && cachedRoute.steps.length > 0 && (
            <div className="absolute top-3 left-3 right-3 z-20 rounded-2xl bg-slate-950/95 text-white border border-amber-500/60 p-3.5 sm:p-4 shadow-2xl space-y-2.5">
              <div className="flex items-start justify-between gap-3">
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
                    {liveSpeedKmh !== null && (
                      <>
                        <span>·</span>
                        <span>{liveSpeedKmh} km/u</span>
                      </>
                    )}
                  </div>
                  <div className="text-base sm:text-lg font-bold leading-snug mt-0.5">
                    {activeStep?.instruction}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setVoiceGuidance((v) => !v)}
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
                <span className="font-mono text-slate-300 tabular-nums">
                  Pauze over {remainingHoursLabel}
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
          )}

          {isLoadingRoute && !useOfflineMap && !isNavigating && (
            <div className="absolute top-3 left-3 z-10 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center gap-2 shadow-sm">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500" />
              <span>Vrachtwagen- & ADR-route berekenen...</span>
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
                    <span>Actuele vertraging</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        cachedRoute.trafficDelayMinutes > 10
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {cachedRoute.trafficDelayMinutes > 0
                        ? `+${cachedRoute.trafficDelayMinutes} min file`
                        : 'Vrije doorstroming'}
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
                    <span>Start Ingebouwde Navigatie</span>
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
                Selecteer een traject om afstand, ADR-route, vrachtwagen-reistijd en verkeersdrukte te berekenen.
              </p>
            )}
          </div>

          {/* Interactive Turn-by-Turn Steps */}
          {cachedRoute && cachedRoute.steps.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                Routestappen ({cachedRoute.steps.length} · ook offline)
              </h3>
              <ol className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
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
    </div>
  );
};
