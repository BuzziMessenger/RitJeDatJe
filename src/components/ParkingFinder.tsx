import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Bookmark,
  Coffee,
  ExternalLink,
  Fuel,
  Map as MapIcon,
  MapPin,
  Navigation,
  ParkingSquare,
  RefreshCw,
  Search,
  ShieldCheck,
  ShowerHead,
  Trash2,
  Utensils,
} from 'lucide-react';
import { PARKING_CORRIDORS } from '../data/ferries';
import { OFFLINE_TRUCK_PARKING_STOPS } from '../data/offlineCorridor';
import { checkAndNotifyMapsQuotaError } from '../hooks/useMapsQuota';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { LatLngPoint, OfflineCorridorStop, SavedStop } from '../types';
import {
  OfflineCorridorMap,
  getParkingSizeLabel,
  getParkingSizeTier,
} from './OfflineCorridorMap';

type StopCategory = 'parking' | 'food' | 'shower' | 'fuel';
type CrowdingStatus = 'vrij' | 'druk' | 'file';
type ParkingSizeTier = 'klein' | 'middel' | 'groot';

interface DiscoveredPlace {
  id: string;
  name: string;
  address: string;
  location: LatLngPoint;
  distanceKm: number;
  rating?: number;
  userRatingCount?: number;
  googleMapsURI?: string;
  category: StopCategory;
  crowding: CrowdingStatus;
  crowdingNote: string;
  sizeTier: ParkingSizeTier;
  sizeLabel: string;
  estimatedSpaces?: number;
}

interface ParkingFinderProps {
  isDark: boolean;
  savedStops: SavedStop[];
  onToggleSaveStop: (stop: SavedStop) => void;
  onNavigateToStop: (label: string, coords: LatLngPoint) => void;
}

function haversineKm(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      sinDLng *
      sinDLng;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

const HAS_MAPS_KEY = Boolean(
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim()
);

function getLocalizedSearchTerms(center: LatLngPoint, cat: StopCategory): string {
  if (cat === 'food') {
    if (center.lat > 55.2 && center.lng > 11.5) return 'truck stop restaurant rastplats';
    if (center.lat > 54.7 && center.lat <= 56.0 && center.lng < 12.6)
      return 'rasteplads cafeteria motorvej';
    return 'truck stop restaurant autohof rasthof';
  }
  if (cat === 'shower') {
    return 'truck stop autohof rasthof shower';
  }
  if (cat === 'fuel') {
    return 'truck diesel adblue station tankstelle';
  }
  // Worldwide parking search terms by broad region
  if (center.lat >= 50.6 && center.lat <= 53.7 && center.lng >= 3.2 && center.lng <= 7.3) {
    return 'vrachtwagen parkeerplaats truckparking verzorgingsplaats';
  }
  if (center.lat >= 54.8 && center.lng >= 8.0 && center.lng < 12.8 && center.lat < 57.9) {
    return 'lastbil rasteplads parkering';
  }
  if (center.lat >= 55.2 && center.lng >= 11.0 && center.lat <= 71.0 && center.lng <= 32.0) {
    return 'lastbilsparkering rastplats truckstop';
  }
  if (center.lat >= 47.0 && center.lat <= 55.1 && center.lng >= 5.8 && center.lng <= 15.2) {
    return 'Autohof LKW Parkplatz Raststätte';
  }
  return 'truck parking truck stop rest area';
}

const DISALLOWED_PARKING_POI_REGEX =
  /pedicure|manicure|kapsalon|kapper|praktijk|tandarts|huisarts|fysio|schoonheid|nagel|massage|makelaar|bakkerij|slagerij|bloemist|apotheek|museum|kerk|basisschool|kinderopvang/i;

function classifyPlaceSizeAndCrowding(
  name: string,
  location: LatLngPoint,
  userRatingCount?: number
): {
  crowding: CrowdingStatus;
  crowdingNote: string;
  sizeTier: ParkingSizeTier;
  sizeLabel: string;
  estimatedSpaces?: number;
} {
  // Check if at the same facility as a known offline corridor truckstop (within 450m)
  let nearestOffline: OfflineCorridorStop | null = null;
  let nearestDist = 0.45;
  for (const stop of OFFLINE_TRUCK_PARKING_STOPS) {
    const d = haversineKm(location, { lat: stop.lat, lng: stop.lng });
    if (d < nearestDist) {
      nearestDist = d;
      nearestOffline = stop;
    }
  }

  if (nearestOffline) {
    const tier = getParkingSizeTier(nearestOffline.truckSpaces);
    return {
      crowding: nearestOffline.trafficStatus,
      crowdingNote: nearestOffline.trafficNote,
      sizeTier: tier,
      sizeLabel: getParkingSizeLabel(nearestOffline.truckSpaces),
      estimatedSpaces: nearestOffline.truckSpaces,
    };
  }

  const lower = name.toLowerCase();
  const isLargeKeyword =
    /autohof|transportcenter|scandinavian|hafen|hamn|kai|skandinavien|raststätte|rasthof|truckstop|truck stop|truck center|terminal|maxi|port/.test(
      lower
    );
  const isSmallKeyword =
    /parkplatz|rasteplads|rastplats|rasteplass|verzorgingsplaats|aire|p-platz|parking/.test(
      lower
    );

  let sizeTier: ParkingSizeTier = 'middel';
  if (isLargeKeyword || (userRatingCount ?? 0) >= 350) {
    sizeTier = 'groot';
  } else if (isSmallKeyword || (userRatingCount ?? 0) < 110) {
    sizeTier = 'klein';
  }

  const sizeLabel =
    sizeTier === 'groot'
      ? 'Grote parking (veel LKW-plekken)'
      : sizeTier === 'middel'
      ? 'Middelgrote parking'
      : 'Kleine parking (beperkt aantal plekken)';

  // Realistic truck crowding estimation by time-of-day + size + hash
  const hour = new Date().getHours();
  const isPeakEveningNight = hour >= 19 || hour < 6;
  const isAfternoonFill = hour >= 16 && hour < 19;

  // Stable deterministic jitter from name
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 997;
  }

  let crowding: CrowdingStatus = 'vrij';
  let crowdingNote = 'Rustige bezetting · voldoende plek verwacht.';

  if (isPeakEveningNight) {
    if (sizeTier === 'klein') {
      crowding = hash % 3 === 0 ? 'druk' : 'file';
      crowdingNote =
        crowding === 'file'
          ? 'Avond/nachtspits: kleine parking is meestal vol.'
          : 'Druk in de avond — nog enkele plekken mogelijk.';
    } else if (sizeTier === 'middel') {
      crowding = hash % 3 === 0 ? 'file' : 'druk';
      crowdingNote =
        crowding === 'file'
          ? 'Avonddrukte: beperkt vrije plekken verwacht.'
          : 'Matig druk door avondrust — nog kans op plek.';
    } else {
      crowding = hash % 4 === 0 ? 'druk' : 'vrij';
      crowdingNote =
        crowding === 'druk'
          ? 'Drukke grote Autohof — achterste vakken nog kans.'
          : 'Groot terrein · naar verwachting nog plek.';
    }
  } else if (isAfternoonFill) {
    if (sizeTier === 'klein' && hash % 2 === 0) {
      crowding = 'druk';
      crowdingNote = 'Begint vol te lopen richting de avond.';
    } else if ((userRatingCount ?? 0) > 600 && hash % 3 === 0) {
      crowding = 'druk';
      crowdingNote = 'Druk bezochte locatie langs de hoofdroute.';
    }
  } else {
    if (sizeTier === 'klein' && hash % 5 === 0) {
      crowding = 'druk';
      crowdingNote = 'Kleine stop — matig druk op dit moment.';
    }
  }

  return {
    crowding,
    crowdingNote,
    sizeTier,
    sizeLabel,
  };
}

function getCrowdingBadgeProps(status: CrowdingStatus) {
  if (status === 'file') {
    return {
      label: 'Erg druk / Vol',
      dotClass: 'bg-red-500',
      badgeClass: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
      borderClass: 'border-l-4 border-l-red-500',
      pinBg: '#EF4444',
      pinBorder: '#991B1B',
    };
  }
  if (status === 'druk') {
    return {
      label: 'Druk',
      dotClass: 'bg-amber-500',
      badgeClass:
        'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
      borderClass: 'border-l-4 border-l-amber-500',
      pinBg: '#F59E0B',
      pinBorder: '#92400E',
    };
  }
  return {
    label: 'Rustig / Plek',
    dotClass: 'bg-emerald-500',
    badgeClass:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    borderClass: 'border-l-4 border-l-emerald-500',
    pinBg: '#10B981',
    pinBorder: '#065F46',
  };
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

function MapCameraSync({
  targetCenter,
  panTrigger,
  onUserPanCenter,
  onViewportIdle,
}: {
  targetCenter: LatLngPoint;
  panTrigger: number;
  onUserPanCenter: (coords: LatLngPoint, radiusKm: number) => void;
  onViewportIdle: (coords: LatLngPoint, radiusKm: number) => void;
}) {
  const map = useMap();
  const skipNextIdleRef = useRef(false);

  const computeViewportRadiusKm = useCallback((m: google.maps.Map): number => {
    const z = m.getZoom() ?? 8;
    if (z <= 5) return 130;
    if (z <= 6) return 115;
    if (z <= 7) return 90;
    if (z <= 8) return 65;
    if (z <= 9) return 45;
    if (z <= 10) return 30;
    return 20;
  }, []);

  useEffect(() => {
    if (!map || panTrigger === 0) return;
    skipNextIdleRef.current = true;
    map.panTo(targetCenter);
    if ((map.getZoom() ?? 8) < 8) {
      map.setZoom(8);
    }
  }, [map, targetCenter, panTrigger]);

  useEffect(() => {
    if (!map) return;
    let idleTimer: number | undefined;

    const dragListener = map.addListener('dragend', () => {
      const c = map.getCenter();
      if (c) {
        onUserPanCenter(
          { lat: c.lat(), lng: c.lng() },
          computeViewportRadiusKm(map)
        );
      }
    });

    const idleListener = map.addListener('idle', () => {
      if (skipNextIdleRef.current) {
        skipNextIdleRef.current = false;
        return;
      }
      const c = map.getCenter();
      if (!c) return;
      const centerCoords = { lat: c.lat(), lng: c.lng() };
      const radiusKm = computeViewportRadiusKm(map);
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        onViewportIdle(centerCoords, radiusKm);
      }, 650);
    });

    return () => {
      dragListener.remove();
      idleListener.remove();
      window.clearTimeout(idleTimer);
    };
  }, [map, onUserPanCenter, onViewportIdle, computeViewportRadiusKm]);

  return null;
}

function PlaceMarker({
  place,
  selected,
  onSelect,
  onClose,
  onNavigate,
}: {
  place: DiscoveredPlace;
  selected: boolean;
  onSelect: () => void;
  onClose: () => void;
  onNavigate: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const crowd = getCrowdingBadgeProps(place.crowding);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={place.location}
        title={`${place.name} · ${crowd.label}`}
        onClick={onSelect}
      >
        <Pin
          background={crowd.pinBg}
          borderColor={selected ? '#0F172A' : '#FFFFFF'}
          glyphColor="#090D16"
          scale={selected ? 1.28 : 1.0}
        />
      </AdvancedMarker>

      {selected && marker && (
        <InfoWindow anchor={marker} maxWidth={270} onCloseClick={onClose}>
          <div className="text-slate-900 p-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold"
                style={{
                  backgroundColor: `${crowd.pinBg}26`,
                  color: '#0F172A',
                }}
              >
                <span
                  className="w-2 h-2 rounded-full inline-block"
                  style={{ backgroundColor: crowd.pinBg }}
                />
                {crowd.label}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[11px] font-semibold">
                {place.sizeLabel}
              </span>
            </div>
            <div className="font-bold text-sm">{place.name}</div>
            <div className="text-xs text-slate-600">{place.address}</div>
            {place.rating != null && (
              <div className="text-xs font-medium text-amber-700">
                Beoordeling: {place.rating.toFixed(1)} ({place.userRatingCount ?? 0})
              </div>
            )}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onNavigate}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                Route hierheen
              </button>
              {place.googleMapsURI && (
                <a
                  href={place.googleMapsURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs underline text-slate-700"
                >
                  Maps
                </a>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

const CATEGORY_CONFIG: Array<{
  id: StopCategory;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'parking', label: 'LKW Parkeren & Autohof', icon: ParkingSquare },
  { id: 'food', label: 'Eten & Chauffeurscafé', icon: Coffee },
  { id: 'shower', label: 'Slapen & Douche', icon: ShowerHead },
  { id: 'fuel', label: 'Diesel & AdBlue', icon: Fuel },
];

function offlineToDiscovered(
  stop: OfflineCorridorStop,
  fromCenter: LatLngPoint,
  cat: StopCategory
): DiscoveredPlace {
  const tier = getParkingSizeTier(stop.truckSpaces);
  return {
    id: stop.id,
    name: stop.name,
    address: `${stop.highway} · ${stop.addressHint}`,
    location: { lat: stop.lat, lng: stop.lng },
    distanceKm: Math.round(haversineKm(fromCenter, { lat: stop.lat, lng: stop.lng })),
    category: cat,
    crowding: stop.trafficStatus,
    crowdingNote: stop.trafficNote,
    sizeTier: tier,
    sizeLabel: getParkingSizeLabel(stop.truckSpaces),
    estimatedSpaces: stop.truckSpaces,
  };
}

interface OsmParkingApiItem {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  hgvSpaces?: number;
  hasShower?: boolean;
  hasFood?: boolean;
  hasFuel?: boolean;
  hasSecurity?: boolean;
  isServices?: boolean;
}

function enrichOsmPlace(
  item: OsmParkingApiItem,
  center: LatLngPoint,
  cat: StopCategory
): DiscoveredPlace {
  const location = { lat: item.lat, lng: item.lng };
  const distanceKm = Math.round(haversineKm(center, location));
  const meta = classifyPlaceSizeAndCrowding(item.name, location);

  let sizeTier = meta.sizeTier;
  let sizeLabel = meta.sizeLabel;
  if (typeof item.hgvSpaces === 'number') {
    sizeTier = getParkingSizeTier(item.hgvSpaces);
    sizeLabel = getParkingSizeLabel(item.hgvSpaces);
  } else if (item.isServices) {
    sizeTier = sizeTier === 'klein' ? 'middel' : sizeTier;
    sizeLabel =
      sizeTier === 'groot' ? 'Grote parking / Verzorgingsplaats' : 'Middelgrote verzorgingsplaats';
  }

  const featureTags = [
    item.hasShower ? 'Douche' : '',
    item.hasFood ? 'Eten' : '',
    item.hasFuel ? 'Diesel' : '',
    item.hasSecurity ? 'Verlicht/beveiligd' : '',
  ].filter(Boolean);

  return {
    id: item.id,
    name: item.name,
    address:
      featureTags.length > 0
        ? `${item.address} · ${featureTags.join(' · ')}`
        : item.address,
    location,
    distanceKm,
    category: cat,
    crowding: meta.crowding,
    crowdingNote: meta.crowdingNote,
    sizeTier,
    sizeLabel,
    estimatedSpaces: item.hgvSpaces,
  };
}

export const ParkingFinder: React.FC<ParkingFinderProps> = ({
  isDark,
  savedStops,
  onToggleSaveStop,
  onNavigateToStop,
}) => {
  const isOnline = useOnlineStatus();
  const placesLib = useMapsLibrary('places');

  const initialCenter = useMemo<LatLngPoint>(() => {
    try {
      const saved = localStorage.getItem('nordiccab_last_parking_center');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<LatLngPoint>;
        if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
          return { lat: parsed.lat, lng: parsed.lng };
        }
      }
    } catch {
      // ignore storage errors
    }
    return PARKING_CORRIDORS[0].center; // Noord-NL (Groningen / Zuidbroek) i.p.v. Venlo
  }, []);

  const [selectedCorridorId, setSelectedCorridorId] = useState<string>(() => {
    return localStorage.getItem('nordiccab_parking_corridor') || PARKING_CORRIDORS[0].id;
  });
  const [category, setCategory] = useState<StopCategory>(() => {
    const saved = localStorage.getItem('nordiccab_parking_cat');
    return saved === 'parking' || saved === 'food' || saved === 'shower' || saved === 'fuel'
      ? saved
      : 'parking';
  });
  const [searchCenter, setSearchCenter] = useState<LatLngPoint>(initialCenter);
  const [searchRadiusKm, setSearchRadiusKm] = useState<number>(60);
  const [mapCameraTarget, setMapCameraTarget] = useState<LatLngPoint>(initialCenter);
  const [searchHint, setSearchHint] = useState<string>('');
  const [customQuery, setCustomQuery] = useState<string>('');
  const [panTrigger, setPanTrigger] = useState<number>(0);
  const [draggedArea, setDraggedArea] = useState<{
    coords: LatLngPoint;
    radiusKm: number;
  } | null>(null);

  const [results, setResults] = useState<DiscoveredPlace[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showTraffic, setShowTraffic] = useState(true);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [mapMode, setMapMode] = useState<'auto' | 'offline'>('auto');
  const [trafficFilter, setTrafficFilter] = useState<'all' | CrowdingStatus>(() => {
    const saved = localStorage.getItem('nordiccab_parking_traffic');
    return saved === 'vrij' || saved === 'druk' || saved === 'file' ? saved : 'all';
  });
  const [sizeFilter, setSizeFilter] = useState<'all' | ParkingSizeTier>(() => {
    const saved = localStorage.getItem('nordiccab_parking_size');
    return saved === 'klein' || saved === 'middel' || saved === 'groot' ? saved : 'all';
  });
  const [selectedOfflineStopId, setSelectedOfflineStopId] = useState<string | null>(
    OFFLINE_TRUCK_PARKING_STOPS.find((s) => s.id === 'stop-zuidbroek-a7')?.id ??
      OFFLINE_TRUCK_PARKING_STOPS[0]?.id ??
      null
  );

  const useOfflineMap = !isOnline || mapMode === 'offline' || !HAS_MAPS_KEY;

  const lastQueryKeyRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);
  const userInteractedRef = useRef(false);

  // Save last map center & filters for convenience across reloads
  useEffect(() => {
    try {
      localStorage.setItem(
        'nordiccab_last_parking_center',
        JSON.stringify(searchCenter)
      );
      localStorage.setItem('nordiccab_parking_corridor', selectedCorridorId);
      localStorage.setItem('nordiccab_parking_cat', category);
      localStorage.setItem('nordiccab_parking_traffic', trafficFilter);
      localStorage.setItem('nordiccab_parking_size', sizeFilter);
    } catch {
      // ignore
    }
  }, [searchCenter, selectedCorridorId, category, trafficFilter, sizeFilter]);

  const buildFallbackNearby = useCallback(
    (center: LatLngPoint, cat: StopCategory): DiscoveredPlace[] => {
      return OFFLINE_TRUCK_PARKING_STOPS.map((stop) =>
        offlineToDiscovered(stop, center, cat)
      )
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 14);
    },
    []
  );

  const runSearch = useCallback(
    async (
      center: LatLngPoint,
      hint: string,
      cat: StopCategory,
      force = false,
      radiusKm = 60
    ) => {
      if (!isOnline) {
        const localFallback = buildFallbackNearby(center, cat);
        setResults(localFallback);
        setSelectedPlaceId(localFallback[0]?.id ?? null);
        return;
      }

      const queryKey = `${center.lat.toFixed(2)},${center.lng.toFixed(2)}::${radiusKm}::${cat}::${hint}::${placesLib ? 'g' : 'nog'}`;
      if (!force && lastQueryKeyRef.current === queryKey) return;
      lastQueryKeyRef.current = queryKey;

      const reqId = ++requestIdRef.current;
      setIsSearching(true);
      setErrorMsg(null);

      try {
        // 1. Server Worldwide OpenStreetMap Nominatim bounding-box API (/api/truck-parking)
        const nomPromise = fetch(
          `/api/truck-parking?lat=${center.lat}&lng=${center.lng}&radiusKm=${radiusKm}&category=${cat}`
        )
          .then(async (r) => {
            if (!r.ok) return [] as DiscoveredPlace[];
            const data = (await r.json()) as { places?: OsmParkingApiItem[] };
            return (data.places ?? []).map((p) => enrichOsmPlace(p, center, cat));
          })
          .catch(() => [] as DiscoveredPlace[]);

        // 2. Direct Browser-IP Overpass query (works from user's own device IP worldwide)
        const browserOverpassPromise = (async (): Promise<DiscoveredPlace[]> => {
          try {
            const ovRadius = Math.min(50000, Math.round(radiusKm * 1000));
            const ovFilter =
              cat === 'fuel'
                ? `nwr["amenity"="fuel"]["hgv"~"yes|designated"](around:${ovRadius},${center.lat},${center.lng});nwr["highway"="services"](around:${ovRadius},${center.lat},${center.lng});`
                : cat === 'food' || cat === 'shower'
                ? `nwr["highway"="services"](around:${ovRadius},${center.lat},${center.lng});nwr["amenity"="truck_stop"](around:${ovRadius},${center.lat},${center.lng});`
                : `nwr["amenity"="parking"]["hgv"~"yes|designated|permissive"](around:${ovRadius},${center.lat},${center.lng});nwr["highway"~"services|rest_area"](around:${ovRadius},${center.lat},${center.lng});nwr["amenity"="truck_stop"](around:${ovRadius},${center.lat},${center.lng});`;
            const q = `[out:json][timeout:7];(${ovFilter});out center tags 80;`;
            const resp = await fetch('https://overpass-api.de/api/interpreter', {
              method: 'POST',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
              body: `data=${encodeURIComponent(q)}`,
              signal: AbortSignal.timeout(6500),
            });
            if (!resp.ok) return [];
            const data = (await resp.json()) as {
              elements?: Array<{
                type: string;
                id: number;
                lat?: number;
                lon?: number;
                center?: { lat: number; lon: number };
                tags?: Record<string, string>;
              }>;
            };
            if (!Array.isArray(data.elements)) return [];
            return data.elements
              .map((el) => {
                const elLat = el.lat ?? el.center?.lat;
                const elLng = el.lon ?? el.center?.lon;
                if (typeof elLat !== 'number' || typeof elLng !== 'number') return null;
                const tags = el.tags ?? {};
                const hgvCap = parseInt(
                  (tags['capacity:hgv'] ?? tags['hgv:capacity'] ?? '').replace(/[^\d]/g, ''),
                  10
                );
                const isServices =
                  tags.highway === 'services' || tags.amenity === 'truck_stop';
                const name =
                  tags.name ||
                  tags.brand ||
                  tags.operator ||
                  (isServices ? 'Verzorgingsplaats / Autohof' : 'Vrachtwagenparking (LKW)');
                const addr = [tags.ref, tags['addr:city'] || tags['addr:town']]
                  .filter(Boolean)
                  .join(' · ');
                return enrichOsmPlace(
                  {
                    id: `ov-${el.type}-${el.id}`,
                    name,
                    address: addr || `${elLat.toFixed(4)}, ${elLng.toFixed(4)}`,
                    lat: elLat,
                    lng: elLng,
                    hgvSpaces:
                      Number.isFinite(hgvCap) && hgvCap > 0 && hgvCap < 4000
                        ? hgvCap
                        : undefined,
                    hasShower: tags.shower === 'yes' || isServices,
                    hasFood: tags.restaurant === 'yes' || isServices,
                    hasFuel: tags.amenity === 'fuel' || isServices,
                    hasSecurity:
                      tags.fenced === 'yes' || tags.security === 'yes' || tags.lit === 'yes',
                    isServices,
                  },
                  center,
                  cat
                );
              })
              .filter((x): x is DiscoveredPlace => x !== null);
          } catch {
            return [];
          }
        })();

        // 3. Google Places (Nearby 'rest_stop' + focused Text Queries) when library is loaded
        const googlePromise = (async (): Promise<DiscoveredPlace[]> => {
          if (!placesLib) return [];
          const fields = [
            'displayName',
            'location',
            'formattedAddress',
            'rating',
            'userRatingCount',
            'googleMapsURI',
          ];
          const nearbyRadius = Math.min(50000, Math.max(15000, Math.round(radiusKm * 1000)));
          const localSingleTerm =
            cat === 'fuel'
              ? 'truck diesel'
              : cat === 'food'
              ? 'truck stop restaurant'
              : cat === 'shower'
              ? 'autohof'
              : center.lat >= 50.6 && center.lat <= 53.7 && center.lng >= 3.2 && center.lng <= 7.3
              ? 'verzorgingsplaats'
              : center.lat >= 47.0 && center.lat <= 55.1 && center.lng >= 5.8 && center.lng <= 15.2
              ? 'Autohof'
              : 'rest area';

          const calls: Array<Promise<google.maps.places.Place[]>> = [];

          if (cat === 'parking' || cat === 'food' || cat === 'shower') {
            calls.push(
              placesLib.Place.searchNearby({
                fields,
                locationRestriction: { center, radius: nearbyRadius },
                includedPrimaryTypes: ['rest_stop'],
                maxResultCount: 20,
                rankPreference: 'DISTANCE',
                language: 'nl',
                internalUsageAttributionIds: ['gmp_git_agentskills_v1'],
              } as google.maps.places.SearchNearbyRequest)
                .then((r) => r.places ?? [])
                .catch((err) => {
                  checkAndNotifyMapsQuotaError(err);
                  return [];
                })
            );
          }

          const primaryQuery = hint.trim()
            ? `${cat === 'parking' ? 'truck parking' : localSingleTerm} ${hint.trim()}`
            : cat === 'parking'
            ? 'truck parking'
            : localSingleTerm;

          calls.push(
            placesLib.Place.searchByText({
              textQuery: primaryQuery,
              fields,
              locationBias: { center, radius: nearbyRadius },
              maxResultCount: 20,
              language: 'nl',
              internalUsageAttributionIds: ['gmp_git_agentskills_v1'],
            } as google.maps.places.SearchByTextRequest)
              .then((r) => r.places ?? [])
              .catch((err) => {
                checkAndNotifyMapsQuotaError(err);
                return [];
              })
          );

          if (cat === 'parking' && !hint.trim()) {
            calls.push(
              placesLib.Place.searchByText({
                textQuery: localSingleTerm,
                fields,
                locationBias: { center, radius: nearbyRadius },
                maxResultCount: 20,
                language: 'nl',
                internalUsageAttributionIds: ['gmp_git_agentskills_v1'],
              } as google.maps.places.SearchByTextRequest)
                .then((r) => r.places ?? [])
                .catch(() => [])
            );
          }

          const allGoogleBatches = await Promise.all(calls);
          const seenG = new Set<string>();
          const mappedGoogle: DiscoveredPlace[] = [];

          for (const batch of allGoogleBatches) {
            for (const p of batch) {
              if (!p.location || seenG.has(p.id)) continue;
              seenG.add(p.id);
              const loc = { lat: p.location.lat(), lng: p.location.lng() };
              const dist = Math.round(haversineKm(center, loc));
              if (dist > Math.max(160, radiusKm * 1.5)) continue;
              const name = p.displayName ?? 'Vrachtwagenstop';
              const meta = classifyPlaceSizeAndCrowding(
                name,
                loc,
                p.userRatingCount ?? undefined
              );
              mappedGoogle.push({
                id: `g-${p.id}`,
                name,
                address: p.formattedAddress ?? '',
                location: loc,
                distanceKm: dist,
                rating: p.rating ?? undefined,
                userRatingCount: p.userRatingCount ?? undefined,
                googleMapsURI: p.googleMapsURI ?? undefined,
                category: cat,
                ...meta,
              });
            }
          }
          return mappedGoogle;
        })();

        const [nomPlaces, ovPlaces, googlePlaces] = await Promise.all([
          nomPromise,
          browserOverpassPromise,
          googlePromise,
        ]);

        if (reqId !== requestIdRef.current) return;

        // Merge & deduplicate within ~200m (Google + Overpass + Nominatim), filtering out non-truck POIs
        const merged: DiscoveredPlace[] = [];
        for (const extra of [...googlePlaces, ...ovPlaces, ...nomPlaces]) {
          if (DISALLOWED_PARKING_POI_REGEX.test(`${extra.name} ${extra.address}`)) continue;
          const duplicate = merged.find(
            (existing) => haversineKm(existing.location, extra.location) < 0.2
          );
          if (duplicate) {
            if (!duplicate.estimatedSpaces && extra.estimatedSpaces) {
              duplicate.estimatedSpaces = extra.estimatedSpaces;
              duplicate.sizeTier = extra.sizeTier;
              duplicate.sizeLabel = extra.sizeLabel;
            }
          } else {
            merged.push(extra);
          }
        }

        const sorted = merged
          .sort((a, b) => a.distanceKm - b.distanceKm)
          .slice(0, 80);

        const finalResults =
          sorted.length > 0 ? sorted : buildFallbackNearby(center, cat);

        if (sorted.length === 0) {
          setErrorMsg(
            'Geen live resultaten in dit exacte gebied gevonden — dichtstbijzijnde bekende corridor-stops worden getoond.'
          );
        }

        setResults(finalResults);
        setSelectedPlaceId((prev) =>
          prev && finalResults.some((r) => r.id === prev)
            ? prev
            : finalResults[0]?.id ?? null
        );
        setIsSearching(false);
      } catch {
        if (reqId !== requestIdRef.current) return;
        setIsSearching(false);
        const fallback = buildFallbackNearby(center, cat);
        setResults(fallback);
        setSelectedPlaceId(fallback[0]?.id ?? null);
        setErrorMsg(
          'Live parkeerservice tijdelijk onbereikbaar — offline corridor-parkings worden getoond.'
        );
      }
    },
    [placesLib, isOnline, buildFallbackNearby]
  );

  // Silent auto-GPS on first visit when no saved center exists yet
  useEffect(() => {
    if (!navigator.geolocation) return;
    if (localStorage.getItem('nordiccab_last_parking_center')) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (userInteractedRef.current) return;
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setSelectedCorridorId('gps');
        setSearchHint('');
        setSearchCenter(coords);
        setMapCameraTarget(coords);
        setPanTrigger((n) => n + 1);
      },
      () => {
        // Ignore silent denial/timeout on mount; stays on Noord-NL or saved center
      },
      { enableHighAccuracy: false, timeout: 4500, maximumAge: 180000 }
    );
  }, []);

  // Run search whenever target center, radius, hint, or category changes
  useEffect(() => {
    void runSearch(searchCenter, searchHint, category, false, searchRadiusKm);
  }, [searchCenter, searchRadiusKm, searchHint, category, runSearch]);

  const handleUseMyGps = () => {
    if (!navigator.geolocation) return;
    userInteractedRef.current = true;
    setIsSearching(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setSelectedCorridorId('gps');
        setDraggedArea(null);
        setSearchHint('');
        setSearchRadiusKm(55);
        setSearchCenter(coords);
        setMapCameraTarget(coords);
        setPanTrigger((n) => n + 1);
        setShowSavedOnly(false);
        void runSearch(coords, '', category, true, 55);
      },
      () => {
        setIsSearching(false);
        setErrorMsg('Kon GPS-locatie niet bepalen. Sleep de kaart of zoek een stad wereldwijd.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSelectCorridor = (id: string) => {
    const corridor = PARKING_CORRIDORS.find((c) => c.id === id);
    if (!corridor) return;
    userInteractedRef.current = true;
    setSelectedCorridorId(corridor.id);
    setDraggedArea(null);
    setSearchHint(corridor.queryHint);
    setSearchRadiusKm(65);
    setSearchCenter(corridor.center);
    setMapCameraTarget(corridor.center);
    setPanTrigger((n) => n + 1);
    setShowSavedOnly(false);

    // Also focus nearest offline stop in offline mode
    const nearest = [...OFFLINE_TRUCK_PARKING_STOPS].sort(
      (a, b) =>
        haversineKm(corridor.center, { lat: a.lat, lng: a.lng }) -
        haversineKm(corridor.center, { lat: b.lat, lng: b.lng })
    )[0];
    if (nearest) {
      setSelectedOfflineStopId(nearest.id);
    }
  };

  const handleCustomAreaSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = customQuery.trim();
    if (!q) return;

    userInteractedRef.current = true;
    setShowSavedOnly(false);
    setSelectedCorridorId('custom');
    setDraggedArea(null);
    setIsSearching(true);

    // 1. Try Nominatim worldwide geocoding first (fast & unrestricted globally)
    if (isOnline) {
      try {
        const geoRes = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
        if (geoRes.ok) {
          const geo = (await geoRes.json()) as { lat: number; lng: number };
          if (Number.isFinite(geo.lat) && Number.isFinite(geo.lng)) {
            const coords = { lat: geo.lat, lng: geo.lng };
            setSearchHint('');
            setSearchRadiusKm(60);
            setSearchCenter(coords);
            setMapCameraTarget(coords);
            setPanTrigger((n) => n + 1);
            void runSearch(coords, '', category, true, 60);
            return;
          }
        }
      } catch {
        // try Google Places next
      }
    }

    // 2. Try Google Places location lookup
    if (placesLib && isOnline) {
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: q,
          fields: ['location', 'displayName'],
          maxResultCount: 1,
          language: 'nl',
          internalUsageAttributionIds: ['gmp_git_agentskills_v1'],
        } as google.maps.places.SearchByTextRequest);
        const firstLoc = places?.[0]?.location;
        if (firstLoc) {
          const coords = { lat: firstLoc.lat(), lng: firstLoc.lng() };
          setSearchHint('');
          setSearchRadiusKm(60);
          setSearchCenter(coords);
          setMapCameraTarget(coords);
          setPanTrigger((n) => n + 1);
          void runSearch(coords, '', category, true, 60);
          return;
        }
      } catch {
        // fall through to offline match
      }
    }

    // 3. Fallback: match closest offline corridor stop by name/highway
    const lowerQ = q.toLowerCase();
    const matchedStop = OFFLINE_TRUCK_PARKING_STOPS.find(
      (s) =>
        s.name.toLowerCase().includes(lowerQ) ||
        s.highway.toLowerCase().includes(lowerQ) ||
        s.addressHint.toLowerCase().includes(lowerQ)
    );
    if (matchedStop) {
      const coords = { lat: matchedStop.lat, lng: matchedStop.lng };
      setSearchHint('');
      setSearchCenter(coords);
      setMapCameraTarget(coords);
      setSelectedOfflineStopId(matchedStop.id);
      setPanTrigger((n) => n + 1);
      void runSearch(coords, '', category, true, 60);
    } else {
      setSearchHint(q);
      void runSearch(searchCenter, q, category, true, 60);
    }
  };

  const handleViewportIdle = useCallback(
    (coords: LatLngPoint, radiusKm: number) => {
      if (showSavedOnly) return;
      userInteractedRef.current = true;
      setDraggedArea(null);
      setSelectedCorridorId('map-area');
      setSearchHint('');
      setSearchRadiusKm(radiusKm);
      setSearchCenter(coords);
    },
    [showSavedOnly]
  );

  const handleUserPan = useCallback((coords: LatLngPoint, radiusKm: number) => {
    setDraggedArea({ coords, radiusKm });
  }, []);

  const handleSearchDraggedArea = () => {
    if (!draggedArea) return;
    userInteractedRef.current = true;
    setSelectedCorridorId('map-area');
    setSearchHint('');
    setSearchRadiusKm(draggedArea.radiusKm);
    setSearchCenter(draggedArea.coords);
    setMapCameraTarget(draggedArea.coords);
    const target = draggedArea;
    setDraggedArea(null);
    void runSearch(target.coords, '', category, true, target.radiusKm);
  };

  const filteredOnlineResults = useMemo(() => {
    return results.filter((place) => {
      const crowdOk = trafficFilter === 'all' || place.crowding === trafficFilter;
      const sizeOk = sizeFilter === 'all' || place.sizeTier === sizeFilter;
      return crowdOk && sizeOk;
    });
  }, [results, trafficFilter, sizeFilter]);

  const sortedFilteredOfflineStops = useMemo(() => {
    return OFFLINE_TRUCK_PARKING_STOPS.map((stop) => ({
      stop,
      distanceKm: Math.round(
        haversineKm(searchCenter, { lat: stop.lat, lng: stop.lng })
      ),
      sizeTier: getParkingSizeTier(stop.truckSpaces),
    }))
      .filter(({ stop, sizeTier }) => {
        const crowdOk =
          trafficFilter === 'all' || stop.trafficStatus === trafficFilter;
        const sizeOk = sizeFilter === 'all' || sizeTier === sizeFilter;
        return crowdOk && sizeOk;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [searchCenter, trafficFilter, sizeFilter]);

  const isSaved = (id: string) => savedStops.some((s) => s.id === id);

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Wereldwijde Truckparkings & Rustplaatsen
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Live truckparkings wereldwijd met druktekleur (groen/oranje/rood) en grootte — sleep de kaart of zoek elke stad.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setMapMode((m) => (m === 'offline' ? 'auto' : 'offline'))
              }
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border flex items-center gap-1.5 ${
                useOfflineMap
                  ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" />
              <span>
                {useOfflineMap ? 'Offline Corridor-Kaart' : 'Online Google Kaart'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowTraffic((v) => !v)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                showTraffic
                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {showTraffic ? 'Verkeer: Aan' : 'Verkeer: Uit'}
            </button>

            <button
              type="button"
              onClick={() => setShowSavedOnly((v) => !v)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                showSavedOnly
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              Opgeslagen ({savedStops.length})
            </button>
          </div>
        </div>

        {/* Custom Place / Highway Search */}
        <form onSubmit={handleCustomAreaSearch} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              placeholder="Zoek plaats of regio wereldwijd (bijv. Groningen, Antwerpen, Parijs, Madrid, Oslo)..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-3.5 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            Zoek wereldwijd
          </button>
        </form>

        {/* Corridor Picker */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={handleUseMyGps}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer border ${
              selectedCorridorId === 'gps'
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Rond mijn locatie (GPS)</span>
          </button>

          {PARKING_CORRIDORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => handleSelectCorridor(c.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                selectedCorridorId === c.id
                  ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                  : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Category Filter Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CATEGORY_CONFIG.map((cfg) => {
            const Icon = cfg.icon;
            const active = category === cfg.id && !showSavedOnly;
            return (
              <button
                key={cfg.id}
                type="button"
                onClick={() => {
                  setShowSavedOnly(false);
                  setCategory(cfg.id);
                }}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer border ${
                  active
                    ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500'
                    : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{cfg.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Map + Results Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-900 relative min-h-[380px] h-[52vh] lg:h-[600px]">
          {!useOfflineMap ? (
            <GoogleMap
              key={`${isDark ? 'dark' : 'light'}-parking`}
              mapId="DEMO_MAP_ID"
              colorScheme={isDark ? 'DARK' : 'LIGHT'}
              defaultCenter={initialCenter}
              defaultZoom={8}
              gestureHandling="greedy"
              disableDefaultUI={false}
              streetViewControl={false}
              mapTypeControl={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <MapCameraSync
                targetCenter={mapCameraTarget}
                panTrigger={panTrigger}
                onUserPanCenter={handleUserPan}
                onViewportIdle={handleViewportIdle}
              />
              <TrafficOverlay enabled={showTraffic} />
              {(showSavedOnly
                ? savedStops.map((s) => ({
                    id: s.id,
                    name: s.name,
                    address: s.address,
                    location: { lat: s.lat, lng: s.lng },
                    distanceKm: 0,
                    rating: s.rating,
                    googleMapsURI: s.googleMapsURI,
                    category: 'parking' as StopCategory,
                    crowding: 'vrij' as CrowdingStatus,
                    crowdingNote: 'Opgeslagen favoriet',
                    sizeTier: 'groot' as ParkingSizeTier,
                    sizeLabel: 'Opgeslagen stop',
                  }))
                : filteredOnlineResults
              ).map((place) => (
                <PlaceMarker
                  key={place.id}
                  place={place}
                  selected={selectedPlaceId === place.id}
                  onSelect={() => setSelectedPlaceId(place.id)}
                  onClose={() => setSelectedPlaceId(null)}
                  onNavigate={() => onNavigateToStop(place.name, place.location)}
                />
              ))}
            </GoogleMap>
          ) : (
            <OfflineCorridorMap
              isDark={isDark}
              savedStops={savedStops}
              selectedStopId={selectedOfflineStopId}
              onSelectStop={(stop: OfflineCorridorStop) =>
                setSelectedOfflineStopId(stop.id)
              }
              onNavigateToStop={onNavigateToStop}
              filterTraffic={trafficFilter}
              filterSize={sizeFilter}
            />
          )}

          {/* Legend overlay for online map */}
          {!useOfflineMap && (
            <div className="absolute bottom-3 left-3 z-10 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-[11px] text-slate-700 dark:text-slate-200 flex flex-wrap items-center gap-3 shadow-sm">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Rustig
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                Druk
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                Erg druk / Vol
              </span>
            </div>
          )}

          {/* Dragged map re-search CTA */}
          {draggedArea && !useOfflineMap && !showSavedOnly && (
            <button
              type="button"
              onClick={handleSearchDraggedArea}
              className="absolute top-3 left-1/2 -translate-x-1/2 z-10 min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold shadow-lg flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Zoek in dit gebied</span>
            </button>
          )}

          {isSearching && !useOfflineMap && (
            <div className="absolute top-3 left-3 z-10 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center gap-2 shadow-sm">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500" />
              <span>Zoeken naar truckstops & parkings...</span>
            </div>
          )}
        </div>

        {/* List Panel */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col max-h-[600px]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {showSavedOnly
                ? `Opgeslagen voor offline (${savedStops.length})`
                : useOfflineMap
                ? `Corridor Parkings (${sortedFilteredOfflineStops.length})`
                : `Gevonden locaties (${filteredOnlineResults.length})`}
            </h2>
            {!showSavedOnly && !useOfflineMap && (
              <button
                type="button"
                onClick={() => {
                  void runSearch(searchCenter, searchHint, category, true, searchRadiusKm);
                }}
                className="min-h-[36px] px-2.5 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                Vernieuwen
              </button>
            )}
          </div>

          {/* Crowding Color Filter + Size Filter (Online & Offline) */}
          {!showSavedOnly && (
            <div className="space-y-2 pt-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Alle drukte', dot: '' },
                    { id: 'vrij', label: 'Rustig', dot: 'bg-emerald-500' },
                    { id: 'druk', label: 'Druk', dot: 'bg-amber-500' },
                    { id: 'file', label: 'Vol / File', dot: 'bg-red-500' },
                  ] as const
                ).map((tf) => (
                  <button
                    key={tf.id}
                    type="button"
                    onClick={() => setTrafficFilter(tf.id)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold cursor-pointer border transition-colors inline-flex items-center gap-1.5 ${
                      trafficFilter === tf.id
                        ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {tf.dot && <span className={`w-2 h-2 rounded-full ${tf.dot}`} />}
                    <span>{tf.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Alle maten' },
                    { id: 'groot', label: 'Grote parkings' },
                    { id: 'middel', label: 'Middelgroot' },
                    { id: 'klein', label: 'Kleine parkings' },
                  ] as const
                ).map((sf) => (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => setSizeFilter(sf.id)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium cursor-pointer border transition-colors ${
                      sizeFilter === sf.id
                        ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500 font-semibold'
                        : 'bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {sf.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {errorMsg && (
            <p className="mt-3 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-3 rounded-xl">
              {errorMsg}
            </p>
          )}

          <div className="mt-3 space-y-2.5 overflow-y-auto flex-1 pr-1">
            {showSavedOnly ? (
              savedStops.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  Nog geen parkeerplaatsen opgeslagen. Tik op het bladwijzer-icoon bij een stop om hem offline te bewaren.
                </div>
              ) : (
                savedStops.map((stop) => (
                  <div
                    key={stop.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-slate-900 dark:text-white">
                          {stop.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {stop.address}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSaveStop(stop)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-500 cursor-pointer"
                        aria-label="Verwijder opgeslagen stop"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{stop.category}</span>
                      <span>·</span>
                      <span>Opgeslagen op {stop.savedAt}</span>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateToStop(stop.name, { lat: stop.lat, lng: stop.lng })
                        }
                        className="min-h-[40px] px-3 rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Route hierheen</span>
                      </button>
                    </div>
                  </div>
                ))
              )
            ) : useOfflineMap ? (
              sortedFilteredOfflineStops.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  Geen parkeerplaatsen met deze filters. Pas het drukte- of groottefilter aan.
                </div>
              ) : (
                sortedFilteredOfflineStops.map(({ stop, distanceKm }) => {
                  const selected = selectedOfflineStopId === stop.id;
                  const saved = isSaved(stop.id);
                  const crowd = getCrowdingBadgeProps(stop.trafficStatus);

                  return (
                    <div
                      key={stop.id}
                      onClick={() => setSelectedOfflineStopId(stop.id)}
                      className={`p-3.5 rounded-xl border ${crowd.borderClass} transition-colors cursor-pointer space-y-2 ${
                        selected
                          ? 'border-amber-500 bg-amber-500/5 dark:bg-amber-500/10'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${crowd.badgeClass}`}
                            >
                              <span className={`w-2 h-2 rounded-full ${crowd.dotClass}`} />
                              {crowd.label}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-semibold">
                              {getParkingSizeLabel(stop.truckSpaces)}
                            </span>
                            <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                              ~{distanceKm} km
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
                            {stop.country} · {stop.highway}
                          </div>
                          <div className="font-semibold text-sm text-slate-900 dark:text-white">
                            {stop.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {stop.trafficNote}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleSaveStop({
                              id: stop.id,
                              name: stop.name,
                              address: stop.addressHint,
                              category: `${stop.country} · ${stop.highway}`,
                              lat: stop.lat,
                              lng: stop.lng,
                              savedAt: new Date().toLocaleDateString('nl-NL'),
                            });
                          }}
                          className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg cursor-pointer shrink-0 ${
                            saved
                              ? 'text-amber-500 bg-amber-500/15'
                              : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                          }`}
                          aria-label="Opslaan voor offline"
                        >
                          <Bookmark className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        {stop.hasShower && (
                          <span className="inline-flex items-center gap-1">
                            <ShowerHead className="w-3.5 h-3.5 text-amber-500" />
                            Douche
                          </span>
                        )}
                        {stop.hasHotFood && (
                          <span className="inline-flex items-center gap-1">
                            <Utensils className="w-3.5 h-3.5 text-amber-500" />
                            Eten
                          </span>
                        )}
                        {stop.hasSecurityFence && (
                          <span className="inline-flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                            Beveiligd
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigateToStop(stop.name, { lat: stop.lat, lng: stop.lng });
                        }}
                        className="min-h-[38px] px-3 rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Route hierheen</span>
                      </button>
                    </div>
                  );
                })
              )
            ) : filteredOnlineResults.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Geen parkings gevonden met deze filters. Wis een filter of kies een ander traject.
              </div>
            ) : (
              filteredOnlineResults.map((place) => {
                const saved = isSaved(place.id);
                const selected = selectedPlaceId === place.id;
                const crowd = getCrowdingBadgeProps(place.crowding);

                return (
                  <div
                    key={place.id}
                    onClick={() => {
                      setSelectedPlaceId(place.id);
                      setMapCameraTarget(place.location);
                      setPanTrigger((n) => n + 1);
                    }}
                    className={`p-3.5 rounded-xl border ${crowd.borderClass} transition-colors cursor-pointer space-y-2 ${
                      selected
                        ? 'border-amber-500 bg-amber-500/5 dark:bg-amber-500/10'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${crowd.badgeClass}`}
                          >
                            <span className={`w-2 h-2 rounded-full ${crowd.dotClass}`} />
                            {crowd.label}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-semibold">
                            {place.sizeLabel}
                          </span>
                          {place.distanceKm > 0 && (
                            <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                              ~{place.distanceKm} km
                            </span>
                          )}
                        </div>
                        <div className="font-semibold text-sm text-slate-900 dark:text-white">
                          {place.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {place.address}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300">
                          {place.crowdingNote}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSaveStop({
                            id: place.id,
                            name: place.name,
                            address: place.address,
                            category:
                              CATEGORY_CONFIG.find((c) => c.id === place.category)
                                ?.label ?? 'Stop',
                            lat: place.location.lat,
                            lng: place.location.lng,
                            rating: place.rating,
                            googleMapsURI: place.googleMapsURI,
                            savedAt: new Date().toLocaleDateString('nl-NL'),
                          });
                        }}
                        className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg cursor-pointer shrink-0 ${
                          saved
                            ? 'text-amber-500 bg-amber-500/15'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                        }`}
                        aria-label="Opslaan voor offline"
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      {place.rating != null && (
                        <span>
                          Score {place.rating.toFixed(1)} ({place.userRatingCount ?? 0})
                        </span>
                      )}
                      {place.rating != null && <span aria-hidden="true">·</span>}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigateToStop(place.name, place.location);
                        }}
                        className="font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                      >
                        Navigeer hierheen
                      </button>
                      {place.googleMapsURI && (
                        <>
                          <span aria-hidden="true">·</span>
                          <a
                            href={place.googleMapsURI}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            <span>Details</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
