import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Maximize2 } from 'lucide-react';
import type { LatLngPoint, OfflineCorridorStop } from '../types';

interface LiveLeafletRouteMapProps {
  isDark: boolean;
  originPin: LatLngPoint;
  destPin: LatLngPoint;
  originLabel: string;
  destLabel: string;
  routePath: LatLngPoint[];
  isAdrActive: boolean;
  isNavigating: boolean;
  liveGpsPos: LatLngPoint | null;
  liveHeadingDeg: number | null;
  activeStepCoord?: LatLngPoint;
  parkingStops: OfflineCorridorStop[];
  onSelectParkingStop: (stop: OfflineCorridorStop) => void;
}

export const LiveLeafletRouteMap: React.FC<LiveLeafletRouteMapProps> = ({
  isDark,
  originPin,
  destPin,
  originLabel,
  destLabel,
  routePath,
  isAdrActive,
  isNavigating,
  liveGpsPos,
  liveHeadingDeg,
  activeStepCoord,
  parkingStops,
  onSelectParkingStop,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const parkingLayerRef = useRef<L.LayerGroup | null>(null);
  const truckMarkerRef = useRef<L.Marker | null>(null);
  const lastFittedSignatureRef = useRef<string>('');
  const [followTruck, setFollowTruck] = useState<boolean>(true);
  const onSelectParkingStopRef = useRef(onSelectParkingStop);

  useEffect(() => {
    onSelectParkingStopRef.current = onSelectParkingStop;
  }, [onSelectParkingStop]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [originPin.lat || 53.16, originPin.lng || 6.87],
      zoom: 7,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const routeGroup = L.layerGroup().addTo(map);
    const parkingGroup = L.layerGroup().addTo(map);

    map.on('dragstart', () => {
      setFollowTruck(false);
    });

    mapRef.current = map;
    routeLayerRef.current = routeGroup;
    parkingLayerRef.current = parkingGroup;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      routeLayerRef.current = null;
      parkingLayerRef.current = null;
      truckMarkerRef.current = null;
    };
  }, []);

  // Swap light / dark OSM tiles cleanly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const tileUrl = isDark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const attribution = isDark
      ? '&copy; OpenStreetMap &copy; CARTO'
      : '&copy; OpenStreetMap';

    tileLayerRef.current = L.tileLayer(tileUrl, {
      attribution,
      maxZoom: 19,
    }).addTo(map);
  }, [isDark]);

  // Render route polyline & start/finish markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = routeLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const coords: [number, number][] =
      routePath.length > 1
        ? routePath.map((pt) => [pt.lat, pt.lng])
        : [
            [originPin.lat, originPin.lng],
            [destPin.lat, destPin.lng],
          ];

    // Outer casing for crisp readability over highways
    L.polyline(coords, {
      color: isDark ? '#090D16' : '#0F172A',
      weight: 9,
      opacity: 0.55,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(layer);

    const routeLine = L.polyline(coords, {
      color: isAdrActive ? '#A855F7' : '#F59E0B',
      weight: 5.5,
      opacity: 0.96,
      lineCap: 'round',
      lineJoin: 'round',
      dashArray: routePath.length > 1 ? undefined : '8 8',
    }).addTo(layer);

    const startIcon = L.divIcon({
      className: '',
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      html: `<div style="width:28px;height:28px;border-radius:9999px;background:#0F172A;border:3px solid #F59E0B;color:#F59E0B;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.45);">A</div>`,
    });

    const endIcon = L.divIcon({
      className: '',
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      html: `<div style="width:30px;height:30px;border-radius:9999px;background:#F59E0B;border:3px solid #0F172A;color:#0F172A;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.45);">B</div>`,
    });

    L.marker([originPin.lat, originPin.lng], { icon: startIcon })
      .bindTooltip(`Vertrek: ${originLabel}`, { direction: 'top' })
      .addTo(layer);

    L.marker([destPin.lat, destPin.lng], { icon: endIcon })
      .bindTooltip(`Bestemming: ${destLabel}`, { direction: 'top' })
      .addTo(layer);

    const sig = `${originPin.lat.toFixed(4)},${originPin.lng.toFixed(4)}->${destPin.lat.toFixed(4)},${destPin.lng.toFixed(4)}:${routePath.length}:${isAdrActive}`;
    if (sig !== lastFittedSignatureRef.current && (!isNavigating || !liveGpsPos)) {
      lastFittedSignatureRef.current = sig;
      const bounds = routeLine.getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [42, 42], maxZoom: 13 });
      }
    }
  }, [
    routePath,
    originPin,
    destPin,
    originLabel,
    destLabel,
    isAdrActive,
    isDark,
    isNavigating,
    liveGpsPos,
  ]);

  // Render corridor truck parkings as interactive circle markers
  useEffect(() => {
    const layer = parkingLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    parkingStops.forEach((stop) => {
      const fill =
        stop.trafficStatus === 'file'
          ? '#EF4444'
          : stop.trafficStatus === 'druk'
          ? '#F97316'
          : '#10B981';

      const marker = L.circleMarker([stop.lat, stop.lng], {
        radius: 6,
        color: '#090D16',
        weight: 2,
        fillColor: fill,
        fillOpacity: 0.92,
      });

      const popupNode = document.createElement('div');
      popupNode.style.minWidth = '175px';
      popupNode.style.fontFamily = 'inherit';

      const title = document.createElement('div');
      title.style.fontWeight = '700';
      title.style.fontSize = '13px';
      title.style.marginBottom = '2px';
      title.textContent = stop.name;

      const meta = document.createElement('div');
      meta.style.fontSize = '11px';
      meta.style.color = '#475569';
      meta.style.marginBottom = '8px';
      meta.textContent = `${stop.highway} (${stop.country}) · ${stop.truckSpaces} LKW-plekken`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Route naar deze parking';
      btn.style.width = '100%';
      btn.style.padding = '6px 10px';
      btn.style.borderRadius = '8px';
      btn.style.background = '#F59E0B';
      btn.style.color = '#0F172A';
      btn.style.fontWeight = '700';
      btn.style.fontSize = '11px';
      btn.style.border = 'none';
      btn.style.cursor = 'pointer';
      btn.onclick = () => {
        onSelectParkingStopRef.current(stop);
        marker.closePopup();
      };

      popupNode.appendChild(title);
      popupNode.appendChild(meta);
      popupNode.appendChild(btn);

      marker.bindPopup(popupNode);
      marker.bindTooltip(`${stop.name} · ${stop.truckSpaces} LKW`);
      marker.addTo(layer);
    });
  }, [parkingStops]);

  // Live truck GPS marker & follow camera
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!liveGpsPos) {
      if (truckMarkerRef.current) {
        map.removeLayer(truckMarkerRef.current);
        truckMarkerRef.current = null;
      }
      return;
    }

    const heading = liveHeadingDeg ?? 0;
    const truckIcon = L.divIcon({
      className: '',
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      html: `<div style="width:36px;height:36px;border-radius:9999px;background:#0EA5E9;border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;transform:rotate(${heading}deg);">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2L19 20L12 16.5L5 20L12 2Z"/>
        </svg>
      </div>`,
    });

    if (!truckMarkerRef.current) {
      truckMarkerRef.current = L.marker([liveGpsPos.lat, liveGpsPos.lng], {
        icon: truckIcon,
        zIndexOffset: 1000,
      }).addTo(map);
    } else {
      truckMarkerRef.current.setLatLng([liveGpsPos.lat, liveGpsPos.lng]);
      truckMarkerRef.current.setIcon(truckIcon);
    }

    if (isNavigating && followTruck) {
      map.setView([liveGpsPos.lat, liveGpsPos.lng], Math.max(map.getZoom(), 14), {
        animate: true,
      });
    }
  }, [liveGpsPos, liveHeadingDeg, isNavigating, followTruck]);

  // Re-enable truck following when starting navigation
  useEffect(() => {
    if (isNavigating) {
      setFollowTruck(true);
    }
  }, [isNavigating]);

  // Focus active manual step coordinate when driver clicks a step
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isNavigating || !activeStepCoord || (liveGpsPos && followTruck)) {
      return;
    }
    map.panTo([activeStepCoord.lat, activeStepCoord.lng], { animate: true });
    if (map.getZoom() < 12) {
      map.setZoom(13);
    }
  }, [activeStepCoord, isNavigating, liveGpsPos, followTruck]);

  const handleFitRoute = () => {
    const map = mapRef.current;
    if (!map) return;
    setFollowTruck(false);
    const coords: [number, number][] =
      routePath.length > 1
        ? routePath.map((p) => [p.lat, p.lng])
        : [
            [originPin.lat, originPin.lng],
            [destPin.lat, destPin.lng],
          ];
    const bounds = L.latLngBounds(coords);
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [42, 42], maxZoom: 13 });
    }
  };

  const handleCenterTruck = () => {
    const map = mapRef.current;
    const focus = liveGpsPos ?? activeStepCoord ?? originPin;
    if (!map) return;
    setFollowTruck(true);
    map.setView([focus.lat, focus.lng], 15, { animate: true });
  };

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Quick Cab Map Controls (Bottom-Left) */}
      <div className="absolute bottom-3 left-3 z-[400] flex items-center gap-2">
        <button
          type="button"
          onClick={handleFitRoute}
          className="min-h-[38px] px-3 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold shadow-md flex items-center gap-1.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Maximize2 className="w-3.5 h-3.5 text-amber-500" />
          <span>Hele route</span>
        </button>

        {(liveGpsPos || isNavigating) && (
          <button
            type="button"
            onClick={handleCenterTruck}
            className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold shadow-md flex items-center gap-1.5 cursor-pointer ${
              followTruck
                ? 'bg-sky-500 border-sky-400 text-white'
                : 'bg-white/95 dark:bg-slate-900/95 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Volg truck</span>
          </button>
        )}
      </div>
    </div>
  );
};
