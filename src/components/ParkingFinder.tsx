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

function getLocalizedSearchTerms(center: LatLngPoint, cat: StopCategory): string {
  if (cat === 'food') {
    if (center.lat > 55.2 && center.lng > 11.5) return 'truck stop restaurant rastplats';
    if (center.lat > 54.7 && center.lat <= 56.0 && center.lng < 12.6)
      return 'rasteplads cafeteria motorvej';
    return 'Autohof Rasthof Truck Stop Restaurant';
  }
  if (cat === 'shower') {
    return 'Autohof Rasthof Truck Stop Shower Hotel';
  }
  if (cat === 'fuel') {
    return 'Truck Diesel AdBlue Tankstelle Station';
  }
  // Parking
  if (center.lat < 52.3 && center.lng < 6.8) {
    return 'vrachtwagen parkeerplaats truckparking truck stop';
  }
  if (center.lat >= 54.8 && center.lng < 12.6 && center.lat < 57.9) {
    return 'lastbil rasteplads parkering';
  }
  if (center.lat >= 55.2 && center.lng >= 11.0) {
    return 'lastbilsparkering rastplats truckstop';
  }
  return 'Autohof LKW Parkplatz Raststätte truck parking';
}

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
  // Check if near one of our known offline corridor truckstops (within 4 km)
  let nearestOffline: OfflineCorridorStop | null = null;
  let nearestDist = 4.0;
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
}: {
  targetCenter: LatLngPoint;
  panTrigger: number;
  onUserPanCenter: (coords: LatLngPoint) => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || panTrigger === 0) return;
    map.panTo(targetCenter);
    if ((map.getZoom() ?? 9) < 8) {
      map.setZoom(9);
    }
  }, [map, targetCenter, panTrigger]);

  useEffect(() => {
    if (!map) return;
    const listener = map.addListener('dragend', () => {
      const c = map.getCenter();
      if (c) {
        onUserPanCenter({ lat: c.lat(), lng: c.lng() });
      }
    });
    return () => listener.remove();
  }, [map, onUserPanCenter]);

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

export const ParkingFinder: React.FC<ParkingFinderProps> = ({
  isDark,
  savedStops,
  onToggleSaveStop,
  onNavigateToStop,
}) => {
  const isOnline = useOnlineStatus();
  const placesLib = useMapsLibrary('places');

  const [selectedCorridorId, setSelectedCorridorId] = useState<string>(
    PARKING_CORRIDORS[0].id
  );
  const [category, setCategory] = useState<StopCategory>('parking');
  const [searchCenter, setSearchCenter] = useState<LatLngPoint>(
    PARKING_CORRIDORS[0].center
  );
  const [mapCameraTarget, setMapCameraTarget] = useState<LatLngPoint>(
    PARKING_CORRIDORS[0].center
  );
  const [searchHint, setSearchHint] = useState<string>(PARKING_CORRIDORS[0].queryHint);
  const [customQuery, setCustomQuery] = useState<string>('');
  const [panTrigger, setPanTrigger] = useState<number>(0);
  const [draggedMapCenter, setDraggedMapCenter] = useState<LatLngPoint | null>(null);

  const [results, setResults] = useState<DiscoveredPlace[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showTraffic, setShowTraffic] = useState(true);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [mapMode, setMapMode] = useState<'auto' | 'offline'>('auto');
  const [trafficFilter, setTrafficFilter] = useState<'all' | CrowdingStatus>('all');
  const [sizeFilter, setSizeFilter] = useState<'all' | ParkingSizeTier>('all');
  const [selectedOfflineStopId, setSelectedOfflineStopId] = useState<string | null>(
    OFFLINE_TRUCK_PARKING_STOPS[2]?.id ?? null
  );

  const useOfflineMap = !isOnline || mapMode === 'offline';

  const lastQueryKeyRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);

  const buildFallbackNearby = useCallback(
    (center: LatLngPoint, cat: StopCategory): DiscoveredPlace[] => {
      return OFFLINE_TRUCK_PARKING_STOPS.map((stop) =>
        offlineToDiscovered(stop, center, cat)
      )
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 10);
    },
    []
  );

  const runSearch = useCallback(
    async (center: LatLngPoint, hint: string, cat: StopCategory, force = false) => {
      if (!placesLib || !isOnline) {
        const localFallback = buildFallbackNearby(center, cat);
        setResults(localFallback);
        setSelectedPlaceId(localFallback[0]?.id ?? null);
        return;
      }

      const queryKey = `${center.lat.toFixed(3)},${center.lng.toFixed(3)}::${cat}::${hint}`;
      if (!force && lastQueryKeyRef.current === queryKey) return;
      lastQueryKeyRef.current = queryKey;

      const reqId = ++requestIdRef.current;
      setIsSearching(true);
      setErrorMsg(null);

      try {
        const localizedTerms = getLocalizedSearchTerms(center, cat);
        const textQuery = hint.trim() ? `${localizedTerms} ${hint.trim()}` : localizedTerms;

        const { places } = await placesLib.Place.searchByText({
          textQuery,
          fields: [
            'displayName',
            'location',
            'formattedAddress',
            'rating',
            'userRatingCount',
            'businessStatus',
            'googleMapsURI',
          ],
          locationBias: {
            center,
            radius: 50000,
          },
          maxResultCount: 16,
          language: 'nl',
        });

        if (reqId !== requestIdRef.current) return;

        const mapped: DiscoveredPlace[] = (places ?? [])
          .filter((p) => Boolean(p.location))
          .map((p) => {
            const loc = {
              lat: p.location!.lat(),
              lng: p.location!.lng(),
            };
            const name = p.displayName ?? 'Vrachtwagenstop';
            const dist = Math.round(haversineKm(center, loc));
            const meta = classifyPlaceSizeAndCrowding(
              name,
              loc,
              p.userRatingCount ?? undefined
            );
            return {
              id: p.id,
              name,
              address: p.formattedAddress ?? '',
              location: loc,
              distanceKm: dist,
              rating: p.rating ?? undefined,
              userRatingCount: p.userRatingCount ?? undefined,
              googleMapsURI: p.googleMapsURI ?? undefined,
              category: cat,
              ...meta,
            };
          })
          // Keep results relevant to the selected region (within 180km) or fallback if empty
          .filter((p) => p.distanceKm <= 180)
          .sort((a, b) => a.distanceKm - b.distanceKm);

        const finalResults =
          mapped.length > 0 ? mapped : buildFallbackNearby(center, cat);

        setResults(finalResults);
        setSelectedPlaceId(finalResults[0]?.id ?? null);
        setIsSearching(false);
      } catch (err) {
        if (reqId !== requestIdRef.current) return;
        checkAndNotifyMapsQuotaError(err);
        setIsSearching(false);
        const fallback = buildFallbackNearby(center, cat);
        setResults(fallback);
        setSelectedPlaceId(fallback[0]?.id ?? null);
        setErrorMsg(
          'Live Google Places tijdelijk niet beschikbaar — dichtstbijzijnde corridor-parkings worden getoond.'
        );
      }
    },
    [placesLib, isOnline, buildFallbackNearby]
  );

  // Run search whenever corridor target, hint, or category changes
  useEffect(() => {
    void runSearch(searchCenter, searchHint, category);
  }, [searchCenter, searchHint, category, runSearch]);

  const handleUseMyGps = () => {
    if (!navigator.geolocation) return;
    setIsSearching(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setSelectedCorridorId('gps');
        setDraggedMapCenter(null);
        setSearchHint('');
        setSearchCenter(coords);
        setMapCameraTarget(coords);
        setPanTrigger((n) => n + 1);
        setShowSavedOnly(false);
        void runSearch(coords, '', category, true);
      },
      () => {
        setIsSearching(false);
        setErrorMsg('Kon GPS-locatie niet bepalen. Kies een traject of zoek een plaats.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSelectCorridor = (id: string) => {
    const corridor = PARKING_CORRIDORS.find((c) => c.id === id);
    if (!corridor) return;
    setSelectedCorridorId(corridor.id);
    setDraggedMapCenter(null);
    setSearchHint(corridor.queryHint);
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

    setShowSavedOnly(false);
    setSelectedCorridorId('custom');
    setDraggedMapCenter(null);

    // If Geocoding/Places is available, first locate the place so the map moves there!
    if (placesLib && isOnline) {
      setIsSearching(true);
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: q,
          fields: ['location', 'displayName'],
          maxResultCount: 1,
          language: 'nl',
        });
        const firstLoc = places?.[0]?.location;
        if (firstLoc) {
          const coords = { lat: firstLoc.lat(), lng: firstLoc.lng() };
          setSearchHint(q);
          setSearchCenter(coords);
          setMapCameraTarget(coords);
          setPanTrigger((n) => n + 1);
          void runSearch(coords, q, category, true);
          return;
        }
      } catch {
        // fall through to direct search
      }
    }

    // Fallback: match closest offline corridor stop by name/highway
    const lowerQ = q.toLowerCase();
    const matchedStop = OFFLINE_TRUCK_PARKING_STOPS.find(
      (s) =>
        s.name.toLowerCase().includes(lowerQ) ||
        s.highway.toLowerCase().includes(lowerQ) ||
        s.addressHint.toLowerCase().includes(lowerQ)
    );
    if (matchedStop) {
      const coords = { lat: matchedStop.lat, lng: matchedStop.lng };
      setSearchHint(q);
      setSearchCenter(coords);
      setMapCameraTarget(coords);
      setSelectedOfflineStopId(matchedStop.id);
      setPanTrigger((n) => n + 1);
      void runSearch(coords, q, category, true);
    } else {
      setSearchHint(q);
      void runSearch(searchCenter, q, category, true);
    }
  };

  const handleSearchDraggedArea = () => {
    if (!draggedMapCenter) return;
    setSelectedCorridorId('map-area');
    setSearchHint('');
    setSearchCenter(draggedMapCenter);
    setMapCameraTarget(draggedMapCenter);
    setDraggedMapCenter(null);
    void runSearch(draggedMapCenter, '', category, true);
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
              Parkeerplaatsvinder & Onderweg Rusten
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Vind vrachtwagenparkings met druktekleur (groen/oranje/rood) en grootte (klein/groot).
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
              placeholder="Zoek plaats, snelweg of haven (bijv. Hamburg, Kolding, Göteborg, A1)..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-3.5 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            Zoek parkings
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
            <span>Rond mijn locatie</span>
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
              defaultCenter={PARKING_CORRIDORS[0].center}
              defaultZoom={9}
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
                onUserPanCenter={setDraggedMapCenter}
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
          {draggedMapCenter && !useOfflineMap && !showSavedOnly && (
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
                  void runSearch(searchCenter, searchHint, category, true);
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
