import express from 'express';
import http from 'http';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.post('/api/translate', async (req, res) => {
  try {
    const { text, sourceLang, targetLang } = req.body as {
      text?: string;
      sourceLang?: string;
      targetLang?: string;
    };

    const cleanText = (text ?? '').trim();
    if (!cleanText) {
      res.status(400).json({ error: 'Geen tekst opgegeven om te vertalen.' });
      return;
    }
    if (cleanText.length > 1000) {
      res.status(400).json({ error: 'Tekst is te lang (maximaal 1000 tekens).' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live vertaalservice is momenteel niet geconfigureerd. Gebruik het offline zakboekje hieronder.',
      });
      return;
    }

    const sourceLabel = sourceLang?.trim() || 'automatisch gedetecteerde taal';
    const targetLabel = targetLang?.trim() || 'Zweeds';

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Vertaal de volgende chauffeurs- of klanttekst van ${sourceLabel} naar ${targetLabel}. Context: vrachtwagenchauffeur bij laden/lossen, douane, magazijn, terminal of onderweg met een klant.\n\nTekst:\n"${cleanText}"`,
      config: {
        systemInstruction:
          'Je bent een nauwkeurige, beleefde tolk voor internationale vrachtwagenchauffeurs en logistieke klanten. Vertaal natuurlijk en direct bruikbaar aan het laadperron of aan de balie. Geef ook een korte uitspraakhulp in het Nederlands indien nuttig.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            translatedText: {
              type: Type.STRING,
              description: 'De directe, natuurlijke vertaling in de doeltaal.',
            },
            detectedSourceLanguage: {
              type: Type.STRING,
              description: 'Naam van de herkende brontaal in het Nederlands.',
            },
            phoneticHint: {
              type: Type.STRING,
              description: 'Korte, praktische uitspraaktip voor een Nederlandse chauffeur.',
            },
            backTranslationNl: {
              type: Type.STRING,
              description: 'Terugvertaling of samenvatting in het Nederlands ter controle.',
            },
          },
          required: ['translatedText', 'detectedSourceLanguage', 'phoneticHint', 'backTranslationNl'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      translatedText?: string;
      detectedSourceLanguage?: string;
      phoneticHint?: string;
      backTranslationNl?: string;
    };

    if (!parsed.translatedText) {
      res.status(502).json({ error: 'Geen vertaling ontvangen van de vertaalservice.' });
      return;
    }

    res.json(parsed);
  } catch (err) {
    console.error('Translate API error:', err);
    const message =
      err instanceof Error ? err.message : 'Vertaling mislukt door een serverfout.';
    res.status(500).json({ error: message });
  }
});

interface NominatimItem {
  osm_type?: string;
  osm_id?: number;
  lat: string;
  lon: string;
  category?: string;
  type?: string;
  name?: string;
  display_name?: string;
  extratags?: Record<string, string>;
}

const PARKING_CACHE = new Map<string, { ts: number; data: unknown }>();

function parseOptionalInt(raw?: string): number | undefined {
  if (!raw) return undefined;
  const num = parseInt(raw.replace(/[^\d]/g, ''), 10);
  return Number.isFinite(num) && num > 0 && num < 5000 ? num : undefined;
}

function getLocalRestKeyword(lat: number, lng: number, category: string): string {
  if (category === 'fuel') {
    if (lat >= 50.6 && lat <= 53.7 && lng >= 3.2 && lng <= 7.3) return 'tankstation';
    if (lat >= 47.0 && lat <= 55.1 && lng >= 5.8 && lng <= 15.2) return 'Autohof Tankstelle';
    return 'truck diesel';
  }
  if (category === 'food') {
    if (lat >= 47.0 && lat <= 55.1 && lng >= 5.8 && lng <= 15.2) return 'Rasthof Autohof';
    return 'truck stop';
  }
  if (category === 'shower') {
    return 'Autohof';
  }
  // parking
  if (lat >= 50.6 && lat <= 53.7 && lng >= 3.2 && lng <= 7.3) return 'verzorgingsplaats';
  if (lat >= 47.0 && lat <= 55.1 && lng >= 5.8 && lng <= 15.2) return 'Autohof';
  if (lat >= 54.8 && lat <= 57.9 && lng >= 8.0 && lng < 12.8) return 'rasteplads';
  if (lat >= 55.2 && lng >= 11.0 && lat <= 71.0 && lng <= 32.0) return 'rastplats';
  if (lat >= 42.0 && lat <= 51.2 && lng >= -5.0 && lng <= 8.2) return 'aire de repos';
  return 'rest area';
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const DISALLOWED_NOMINATIM_CATEGORIES = new Set([
  'shop',
  'office',
  'healthcare',
  'tourism',
  'craft',
  'leisure',
  'building',
  'place',
  'natural',
  'historic',
  'landuse',
]);

const DISALLOWED_POI_NAME_REGEX =
  /pedicure|manicure|kapsalon|kapper|praktijk|tandarts|huisarts|fysio|schoonheid|nagel|massage|makelaar|bakkerij|slagerij|bloemist|apotheek|museum|kerk|basisschool|kinderopvang|schoonmaak|kleding|supermarkt/i;

function isValidTruckParkingNominatim(item: NominatimItem, category: string): boolean {
  const cat = (item.category ?? '').toLowerCase();
  const type = (item.type ?? '').toLowerCase();
  const tags = item.extratags ?? {};
  const text = `${item.name ?? ''} ${item.display_name ?? ''}`;

  if (DISALLOWED_NOMINATIM_CATEGORIES.has(cat)) return false;
  if (DISALLOWED_POI_NAME_REGEX.test(text)) return false;

  const isHighwayRest = cat === 'highway' && (type === 'services' || type === 'rest_area');
  const isTruckStop = cat === 'amenity' && type === 'truck_stop';
  const isHgvParking =
    cat === 'amenity' &&
    type === 'parking' &&
    (tags.hgv === 'yes' ||
      tags.hgv === 'designated' ||
      tags.hgv === 'permissive' ||
      Boolean(tags['capacity:hgv']) ||
      /autohof|rasthof|raststätte|verzorgingsplaats|truck|vrachtwagen|lkw|rasteplads|rastplats|lorry/i.test(
        item.name ?? ''
      ));

  if (category === 'fuel') {
    const isTruckFuel =
      cat === 'amenity' &&
      type === 'fuel' &&
      (tags.hgv === 'yes' ||
        tags.hgv === 'designated' ||
        tags['fuel:diesel'] === 'yes' ||
        tags['fuel:HGV_diesel'] === 'yes' ||
        /autohof|rasthof|truck|diesel|shell|bp|esso|total|circle k|okq8|tankpool|as24|ids/i.test(
          item.name ?? ''
        ));
    return isHighwayRest || isTruckStop || isTruckFuel;
  }

  if (category === 'food' || category === 'shower') {
    const isAutohofName =
      /autohof|rasthof|raststätte|truck\s*stop|verzorgingsplaats/i.test(item.name ?? '');
    return isHighwayRest || isTruckStop || (cat === 'amenity' && type === 'restaurant' && isAutohofName);
  }

  return isHighwayRest || isTruckStop || isHgvParking;
}

async function queryServerOverpassParking(
  lat: number,
  lng: number,
  radiusKm: number,
  category: string
): Promise<
  Array<{
    id: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
    hgvSpaces?: number;
    hasShower: boolean;
    hasFood: boolean;
    hasFuel: boolean;
    hasSecurity: boolean;
    isServices: boolean;
    isRestArea: boolean;
  }>
> {
  const ovRadius = Math.min(48000, Math.max(10000, Math.round(radiusKm * 1000)));
  const ovFilter =
    category === 'fuel'
      ? `nwr["highway"="services"](around:${ovRadius},${lat},${lng});nwr["amenity"="fuel"]["hgv"~"yes|designated"](around:${ovRadius},${lat},${lng});nwr["amenity"="truck_stop"](around:${ovRadius},${lat},${lng});`
      : category === 'food' || category === 'shower'
      ? `nwr["highway"="services"](around:${ovRadius},${lat},${lng});nwr["amenity"="truck_stop"](around:${ovRadius},${lat},${lng});`
      : `nwr["highway"~"services|rest_area"](around:${ovRadius},${lat},${lng});nwr["amenity"="truck_stop"](around:${ovRadius},${lat},${lng});nwr["amenity"="parking"]["hgv"~"yes|designated|permissive"](around:${ovRadius},${lat},${lng});`;

  const q = `[out:json][timeout:7];(${ovFilter});out center tags 80;`;
  const resp = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      'User-Agent': 'NordicCabTruckApp/1.0',
    },
    body: `data=${encodeURIComponent(q)}`,
    signal: AbortSignal.timeout(7000),
  });
  if (!resp.ok) return [];
  const data = (await resp.json()) as { elements?: OverpassElement[] };
  if (!Array.isArray(data.elements)) return [];

  const out: Array<{
    id: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
    hgvSpaces?: number;
    hasShower: boolean;
    hasFood: boolean;
    hasFuel: boolean;
    hasSecurity: boolean;
    isServices: boolean;
    isRestArea: boolean;
  }> = [];

  for (const el of data.elements) {
    const elLat = el.lat ?? el.center?.lat;
    const elLng = el.lon ?? el.center?.lon;
    if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;
    const tags = el.tags ?? {};
    const name = (tags.name || tags.brand || tags.operator || '').trim();
    if (name && DISALLOWED_POI_NAME_REGEX.test(name)) continue;

    const isServices =
      tags.highway === 'services' ||
      tags.amenity === 'truck_stop' ||
      /autohof|rasthof|raststätte/i.test(name);
    const isRestArea = tags.highway === 'rest_area';
    const cleanName =
      name ||
      (isServices
        ? 'Verzorgingsplaats / Autohof'
        : isRestArea
        ? 'Snelwegparkeerplaats (LKW)'
        : 'Vrachtwagenparking (HGV)');

    const addrParts = [
      tags.highway ? tags.ref : undefined,
      tags['addr:street']
        ? `${tags['addr:street']} ${tags['addr:housenumber'] ?? ''}`.trim()
        : undefined,
      tags['addr:city'] || tags['addr:town'] || tags['addr:village'],
    ].filter(Boolean);

    out.push({
      id: `ov-${el.type}-${el.id}`,
      name: cleanName,
      address: addrParts.join(', ') || `${elLat.toFixed(4)}, ${elLng.toFixed(4)}`,
      lat: elLat,
      lng: elLng,
      hgvSpaces: parseOptionalInt(tags['capacity:hgv'] ?? tags['hgv:capacity']),
      hasShower: tags.shower === 'yes' || isServices,
      hasFood: tags.restaurant === 'yes' || tags.food === 'yes' || isServices,
      hasFuel: tags.amenity === 'fuel' || tags['fuel:diesel'] === 'yes' || isServices,
      hasSecurity:
        tags.fenced === 'yes' ||
        tags.security === 'yes' ||
        tags.surveillance === 'yes' ||
        tags.lit === 'yes',
      isServices,
      isRestArea,
    });
  }
  return out;
}

async function queryNominatimBox(
  q: string,
  viewbox: string,
  limit = 35
): Promise<NominatimItem[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&extratags=1&limit=${limit}&bounded=1&viewbox=${viewbox}&q=${encodeURIComponent(q)}`;
  const resp = await fetch(url, {
    headers: {
      'User-Agent': 'NordicCabTruckApp/1.0',
      'Accept-Language': 'nl,en',
    },
    signal: AbortSignal.timeout(7000),
  });
  if (!resp.ok) return [];
  const data = (await resp.json()) as NominatimItem[];
  return Array.isArray(data) ? data : [];
}

app.get('/api/truck-parking', async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radiusKmRaw = Number(req.query.radiusKm ?? 55);
    const category = String(req.query.category ?? 'parking');

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ error: 'Ongeldige coördinaten.' });
      return;
    }

    const radiusKm = Math.max(10, Math.min(130, Number.isFinite(radiusKmRaw) ? radiusKmRaw : 55));
    const cacheKey = `v2:${lat.toFixed(2)}:${lng.toFixed(2)}:${Math.round(radiusKm / 10) * 10}:${category}`;
    const cached = PARKING_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.ts < 5 * 60 * 1000) {
      res.json(cached.data);
      return;
    }

    const dLat = radiusKm / 111;
    const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
    const dLng = radiusKm / (111 * cosLat);
    const minLat = Math.max(-85, lat - dLat).toFixed(4);
    const maxLat = Math.min(85, lat + dLat).toFixed(4);
    const minLng = Math.max(-180, lng - dLng).toFixed(4);
    const maxLng = Math.min(180, lng + dLng).toFixed(4);
    const viewbox = `${minLng},${maxLat},${maxLng},${minLat}`;

    const localTerm = getLocalRestKeyword(lat, lng, category);

    const queries =
      category === 'fuel'
        ? ['[highway=services]', '[amenity=fuel]', localTerm]
        : category === 'food' || category === 'shower'
        ? ['[highway=services]', '[amenity=truck_stop]', 'Autohof']
        : ['[highway=services]', '[highway=rest_area]', '[amenity=truck_stop]', localTerm];

    const [overpassPlaces, ...batches] = await Promise.all([
      queryServerOverpassParking(lat, lng, radiusKm, category).catch(() => []),
      ...queries.map((q) => queryNominatimBox(q, viewbox, 30).catch(() => [])),
    ]);

    const seenIds = new Set<string>();
    const mapped: Array<{
      id: string;
      name: string;
      address: string;
      lat: number;
      lng: number;
      hgvSpaces?: number;
      hasShower: boolean;
      hasFood: boolean;
      hasFuel: boolean;
      hasSecurity: boolean;
      isServices: boolean;
      isRestArea: boolean;
    }> = [];

    for (const op of overpassPlaces) {
      if (seenIds.has(op.id)) continue;
      seenIds.add(op.id);
      mapped.push(op);
    }

    for (const batch of batches) {
      for (const item of batch) {
        if (!isValidTruckParkingNominatim(item, category)) continue;
        const elLat = Number(item.lat);
        const elLng = Number(item.lon);
        if (!Number.isFinite(elLat) || !Number.isFinite(elLng)) continue;

        const id = `nom-${item.osm_type ?? 'n'}-${item.osm_id ?? `${elLat.toFixed(4)}_${elLng.toFixed(4)}`}`;
        if (seenIds.has(id)) continue;

        // Avoid duplicate near an existing Overpass entry (< ~200m)
        const nearExisting = mapped.some(
          (m) => Math.abs(m.lat - elLat) < 0.002 && Math.abs(m.lng - elLng) < 0.003
        );
        if (nearExisting) continue;
        seenIds.add(id);

        const tags = item.extratags ?? {};
        const isServices =
          item.type === 'services' ||
          item.type === 'truck_stop' ||
          (item.name ?? '').toLowerCase().includes('autohof');
        const isRestArea = item.type === 'rest_area';

        const displayParts = (item.display_name ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        const fallbackArea = displayParts.slice(0, 2).join(' · ');
        const cleanName =
          item.name?.trim() ||
          (isServices
            ? `Verzorgingsplaats ${displayParts[1] ?? displayParts[0] ?? ''}`.trim()
            : isRestArea
            ? `Parkeerplaats ${displayParts[1] ?? displayParts[0] ?? ''}`.trim()
            : fallbackArea || 'Vrachtwagenparking');

        const hgvSpaces = parseOptionalInt(tags['capacity:hgv'] ?? tags['hgv:capacity']);

        mapped.push({
          id,
          name: cleanName,
          address: displayParts.slice(0, 4).join(', '),
          lat: elLat,
          lng: elLng,
          hgvSpaces,
          hasShower: tags.shower === 'yes' || isServices,
          hasFood: tags.restaurant === 'yes' || tags.food === 'yes' || isServices,
          hasFuel: item.type === 'fuel' || tags['fuel:diesel'] === 'yes' || isServices,
          hasSecurity:
            tags.fenced === 'yes' ||
            tags.security === 'yes' ||
            tags.surveillance === 'yes' ||
            tags.lit === 'yes',
          isServices,
          isRestArea,
        });
      }
    }

    const payload = { places: mapped };
    PARKING_CACHE.set(cacheKey, { ts: Date.now(), data: payload });
    if (PARKING_CACHE.size > 100) {
      const oldestKey = PARKING_CACHE.keys().next().value;
      if (oldestKey) PARKING_CACHE.delete(oldestKey);
    }

    res.json(payload);
  } catch (err) {
    console.error('Truck parking API error:', err);
    res.status(500).json({ error: 'Kon wereldwijde truckparkings niet ophalen.' });
  }
});

app.get('/api/geocode', async (req, res) => {
  try {
    const q = String(req.query.q ?? '').trim();
    if (!q || q.length > 150) {
      res.status(400).json({ error: 'Ongeldige zoekopdracht.' });
      return;
    }
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`;
    const resp = await fetch(url, {
      headers: {
        'User-Agent': 'NordicCabTruckApp/1.0',
        'Accept-Language': 'nl,en',
      },
      signal: AbortSignal.timeout(7000),
    });
    if (!resp.ok) {
      res.status(502).json({ error: 'Zoekservice tijdelijk niet beschikbaar.' });
      return;
    }
    const data = (await resp.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
    }>;
    if (!Array.isArray(data) || data.length === 0) {
      res.status(404).json({ error: 'Plaats niet gevonden.' });
      return;
    }
    res.json({
      lat: Number(data[0].lat),
      lng: Number(data[0].lon),
      label: data[0].display_name,
    });
  } catch (err) {
    console.error('Geocode API error:', err);
    res.status(500).json({ error: 'Zoeken mislukt.' });
  }
});

const SUGGEST_CACHE = new Map<
  string,
  { ts: number; data: Array<{ label: string; lat: number; lng: number }> }
>();

app.get('/api/geocode-suggest', async (req, res) => {
  try {
    const q = String(req.query.q ?? '').trim();
    if (q.length < 2 || q.length > 150) {
      res.json({ suggestions: [] });
      return;
    }

    const cacheKey = q.toLowerCase();
    const cached = SUGGEST_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.ts < 10 * 60 * 1000) {
      res.json({ suggestions: cached.data });
      return;
    }

    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=${encodeURIComponent(q)}`;
    const resp = await fetch(url, {
      headers: {
        'User-Agent': 'NordicCabTruckApp/1.0',
        'Accept-Language': 'nl,en',
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!resp.ok) {
      res.json({ suggestions: [] });
      return;
    }

    const raw = (await resp.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
    }>;

    const suggestions = (Array.isArray(raw) ? raw : [])
      .map((item) => ({
        label: item.display_name
          .split(',')
          .slice(0, 4)
          .map((p) => p.trim())
          .filter(Boolean)
          .join(', '),
        lat: Number(item.lat),
        lng: Number(item.lon),
      }))
      .filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng) && s.label);

    SUGGEST_CACHE.set(cacheKey, { ts: Date.now(), data: suggestions });
    if (SUGGEST_CACHE.size > 150) {
      const oldest = SUGGEST_CACHE.keys().next().value;
      if (oldest) SUGGEST_CACHE.delete(oldest);
    }

    res.json({ suggestions });
  } catch (err) {
    console.error('Geocode suggest API error:', err);
    res.json({ suggestions: [] });
  }
});

interface RoutePointInput {
  lat: number;
  lng: number;
}

interface TruckRouteOptionsInput {
  heightMeters?: number;
  weightTons?: number;
  lengthMeters?: number;
  hazmat?: boolean;
  avoidTolls?: boolean;
  avoidFerries?: boolean;
  cruiseSpeedKmh?: number;
}

interface TranslatedStep {
  instruction: string;
  distanceText: string;
  distanceMeters: number;
  maneuver?: string;
  startLatLng?: RoutePointInput;
  endLatLng?: RoutePointInput;
}

const ROUTE_CACHE = new Map<
  string,
  {
    ts: number;
    data: {
      engine: 'valhalla-truck' | 'osrm-fallback';
      distanceMeters: number;
      durationSeconds: number;
      path: RoutePointInput[];
      steps: TranslatedStep[];
    };
  }
>();

function decodePolyline6(str: string): RoutePointInput[] {
  let index = 0;
  let lat = 0;
  let lng = 0;
  const coordinates: RoutePointInput[] = [];

  while (index < str.length) {
    let b: number;
    let shift = 0;
    let result = 0;
    do {
      b = str.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      b = str.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    coordinates.push({ lat: lat / 1e6, lng: lng / 1e6 });
  }
  return coordinates;
}

function mapValhallaManeuverType(typeNum?: number): string {
  switch (typeNum) {
    case 1:
    case 2:
    case 3:
      return 'depart';
    case 4:
    case 5:
    case 6:
      return 'arrive';
    case 10:
    case 15:
      return 'turn right';
    case 11:
    case 16:
      return 'turn left';
    case 26:
    case 27:
      return 'roundabout';
    case 18:
    case 19:
      return 'off ramp';
    case 20:
    case 21:
      return 'on ramp';
    default:
      return 'continue';
  }
}

function formatDutchDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  if (meters < 10000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters / 1000)} km`;
}

function translateModifier(mod?: string): string {
  switch (mod) {
    case 'left':
      return 'links';
    case 'right':
      return 'rechts';
    case 'slight left':
      return 'flauw links';
    case 'slight right':
      return 'flauw rechts';
    case 'sharp left':
      return 'scherp links';
    case 'sharp right':
      return 'scherp rechts';
    case 'uturn':
      return 'om';
    case 'straight':
      return 'rechtdoor';
    default:
      return '';
  }
}

function buildDutchInstruction(step: {
  name?: string;
  ref?: string;
  maneuver?: {
    type?: string;
    modifier?: string;
    exit?: number;
  };
}): string {
  const mType = step.maneuver?.type ?? 'continue';
  const modRaw = step.maneuver?.modifier;
  const mod = translateModifier(modRaw);
  const exitNum = step.maneuver?.exit;

  const refClean = step.ref?.split(';')[0]?.trim();
  const nameClean = step.name?.trim();
  const roadLabel =
    refClean && nameClean && !nameClean.includes(refClean)
      ? `${refClean} (${nameClean})`
      : refClean || nameClean || '';

  const ontoRoad = roadLabel ? ` naar ${roadLabel}` : '';
  const onRoad = roadLabel ? ` op ${roadLabel}` : '';

  switch (mType) {
    case 'depart':
      return roadLabel ? `Vertrek richting ${roadLabel}` : 'Vertrek vanaf startpunt';
    case 'arrive':
      if (modRaw === 'left') return 'U bereikt uw bestemming aan de linkerzijde';
      if (modRaw === 'right') return 'U bereikt uw bestemming aan de rechterzijde';
      return 'U heeft uw bestemming bereikt';
    case 'roundabout':
    case 'rotary':
      return exitNum
        ? `Neem op de rotonde de ${exitNum}e afslag${ontoRoad}`
        : `Neem de rotonde${ontoRoad}`;
    case 'exit roundabout':
    case 'exit rotary':
      return `Verlaat de rotonde${ontoRoad}`;
    case 'off ramp':
      return `Neem de afrit${mod ? ` ${mod}` : ''}${ontoRoad}`;
    case 'on ramp':
      return `Neem de oprit${mod ? ` ${mod}` : ''}${ontoRoad}`;
    case 'fork':
      return `Houd bij de splitsing ${mod || 'rechtdoor'} aan${ontoRoad}`;
    case 'merge':
      return `Voeg ${mod || ''} in${ontoRoad}`.replace(/\s+/g, ' ').trim();
    case 'end of road':
      if (modRaw === 'uturn') return `Keer om aan het einde van de weg${ontoRoad}`;
      return `Sla aan het einde van de weg ${mod ? `${mod}af` : 'af'}${ontoRoad}`;
    case 'turn':
      if (modRaw === 'uturn') return `Keer om${ontoRoad}`;
      if (modRaw === 'left' || modRaw === 'right') {
        return `Sla ${mod}af${ontoRoad}`;
      }
      if (mod) return `Sla ${mod} af${ontoRoad}`;
      return `Sla af${ontoRoad}`;
    case 'new name':
    case 'continue':
    case 'notification':
    default:
      if (modRaw === 'uturn') return `Keer om${ontoRoad}`;
      if (modRaw && modRaw !== 'straight') {
        return `Houd ${mod} aan${onRoad}`;
      }
      return roadLabel ? `Volg ${roadLabel}` : 'Volg de weg rechtdoor';
  }
}

app.post('/api/route', async (req, res) => {
  try {
    const body = req.body as {
      waypoints?: RoutePointInput[];
      truckOptions?: TruckRouteOptionsInput;
    };
    const waypoints = Array.isArray(body?.waypoints) ? body.waypoints : [];
    const truck = body?.truckOptions ?? {};

    if (
      waypoints.length < 2 ||
      waypoints.length > 6 ||
      waypoints.some(
        (w) =>
          !w ||
          !Number.isFinite(w.lat) ||
          !Number.isFinite(w.lng) ||
          w.lat < -90 ||
          w.lat > 90 ||
          w.lng < -180 ||
          w.lng > 180
      )
    ) {
      res.status(400).json({ error: 'Ongeldige routecoördinaten.' });
      return;
    }

    const heightMeters = Math.max(2.0, Math.min(4.8, Number(truck.heightMeters ?? 4.0)));
    const weightTons = Math.max(3.5, Math.min(60, Number(truck.weightTons ?? 40)));
    const lengthMeters = Math.max(5, Math.min(25.25, Number(truck.lengthMeters ?? 16.5)));
    const hazmat = Boolean(truck.hazmat);
    const avoidTolls = Boolean(truck.avoidTolls);
    const avoidFerries = Boolean(truck.avoidFerries);
    const topSpeed = Math.max(70, Math.min(90, Number(truck.cruiseSpeedKmh ?? 85)));

    const cacheKey = [
      waypoints.map((w) => `${w.lat.toFixed(4)},${w.lng.toFixed(4)}`).join(';'),
      heightMeters.toFixed(2),
      weightTons.toFixed(1),
      lengthMeters.toFixed(1),
      hazmat ? '1' : '0',
      avoidTolls ? '1' : '0',
      avoidFerries ? '1' : '0',
      topSpeed,
    ].join('|');

    const cached = ROUTE_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.ts < 5 * 60 * 1000) {
      res.json(cached.data);
      return;
    }

    // 1. Primary: Valhalla OpenStreetMap Truck Routing (no API key, height/weight/length/hazmat/tolls/ferries, nl-NL)
    try {
      const valhallaBody = {
        locations: waypoints.map((w, idx) => ({
          lat: w.lat,
          lon: w.lng,
          type: idx === 0 || idx === waypoints.length - 1 ? 'break' : 'through',
        })),
        costing: 'truck',
        costing_options: {
          truck: {
            height: heightMeters,
            weight: weightTons,
            length: lengthMeters,
            width: 2.55,
            hazmat,
            use_tolls: avoidTolls ? 0 : 0.65,
            use_ferry: avoidFerries ? 0 : 0.65,
            top_speed: topSpeed,
          },
        },
        language: 'nl-NL',
        units: 'kilometers',
      };

      const vResp = await fetch('https://valhalla1.openstreetmap.de/route', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'NordicCabTruckApp/1.0',
        },
        body: JSON.stringify(valhallaBody),
        signal: AbortSignal.timeout(12000),
      });

      if (vResp.ok) {
        const vData = (await vResp.json()) as {
          trip?: {
            summary?: { length?: number; time?: number };
            legs?: Array<{
              shape?: string;
              maneuvers?: Array<{
                type?: number;
                instruction?: string;
                length?: number;
                begin_shape_index?: number;
                end_shape_index?: number;
              }>;
            }>;
          };
        };

        const legs = vData.trip?.legs ?? [];
        if (legs.length > 0 && legs.some((l) => Boolean(l.shape))) {
          const fullPath: RoutePointInput[] = [];
          const steps: TranslatedStep[] = [];

          for (const leg of legs) {
            const legPts = leg.shape ? decodePolyline6(leg.shape) : [];
            if (legPts.length > 0) {
              if (fullPath.length > 0) {
                fullPath.push(...legPts.slice(1));
              } else {
                fullPath.push(...legPts);
              }
            }

            for (const m of leg.maneuvers ?? []) {
              const distM = Math.round((m.length ?? 0) * 1000);
              const sIdx = Math.max(0, Math.min(legPts.length - 1, m.begin_shape_index ?? 0));
              const eIdx = Math.max(0, Math.min(legPts.length - 1, m.end_shape_index ?? sIdx));
              steps.push({
                instruction: (m.instruction ?? 'Volg de route').trim(),
                distanceText: formatDutchDistance(distM),
                distanceMeters: distM,
                maneuver: mapValhallaManeuverType(m.type),
                startLatLng: legPts[sIdx],
                endLatLng: legPts[eIdx] ?? legPts[legPts.length - 1],
              });
            }
          }

          const totalMeters = Math.round((vData.trip?.summary?.length ?? 0) * 1000);
          const totalSec = Math.round(vData.trip?.summary?.time ?? 0);

          if (fullPath.length > 1 && totalMeters > 0) {
            const payload = {
              engine: 'valhalla-truck' as const,
              distanceMeters: totalMeters,
              durationSeconds: totalSec,
              path: fullPath,
              steps,
            };

            ROUTE_CACHE.set(cacheKey, { ts: Date.now(), data: payload });
            if (ROUTE_CACHE.size > 80) {
              const oldest = ROUTE_CACHE.keys().next().value;
              if (oldest) ROUTE_CACHE.delete(oldest);
            }
            res.json(payload);
            return;
          }
        }
      }
    } catch (valErr) {
      console.warn('Valhalla truck fallback to OSRM:', valErr);
    }

    // 2. Fallback: Public OSRM routing with toll/ferry exclusions
    const coordStr = waypoints.map((w) => `${w.lng},${w.lat}`).join(';');
    const excludes: string[] = [];
    if (avoidTolls) excludes.push('toll');
    if (avoidFerries) excludes.push('ferry');
    const excludeParam = excludes.length > 0 ? `&exclude=${excludes.join(',')}` : '';
    const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson&steps=true${excludeParam}`;

    const resp = await fetch(url, {
      headers: { 'User-Agent': 'NordicCabTruckApp/1.0' },
      signal: AbortSignal.timeout(12000),
    });

    if (!resp.ok) {
      res.status(502).json({ error: 'Routeservice tijdelijk onbereikbaar.' });
      return;
    }

    const osrm = (await resp.json()) as {
      code?: string;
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

    const route = osrm.routes?.[0];
    if (!route) {
      res.status(404).json({ error: 'Geen vrachtwagenroute gevonden tussen deze locaties.' });
      return;
    }

    const rawPath = (route.geometry?.coordinates ?? []).map(([lng, lat]) => ({
      lat,
      lng,
    }));

    const rawSteps = (route.legs ?? []).flatMap((leg) => leg.steps ?? []);
    const steps: TranslatedStep[] = rawSteps.map((s, idx) => {
      const nextStep = rawSteps[idx + 1];
      const startLoc = s.maneuver?.location;
      const nextLoc = nextStep?.maneuver?.location;
      const lastPoint = waypoints[waypoints.length - 1];
      return {
        instruction: buildDutchInstruction(s),
        distanceText: formatDutchDistance(s.distance ?? 0),
        distanceMeters: Math.round(s.distance ?? 0),
        maneuver: s.maneuver?.type,
        startLatLng: startLoc ? { lat: startLoc[1], lng: startLoc[0] } : undefined,
        endLatLng: nextLoc
          ? { lat: nextLoc[1], lng: nextLoc[0] }
          : { lat: lastPoint.lat, lng: lastPoint.lng },
      };
    });

    const payload = {
      engine: 'osrm-fallback' as const,
      distanceMeters: Math.round(route.distance ?? 0),
      durationSeconds: Math.round(route.duration ?? 0),
      path: rawPath,
      steps,
    };

    ROUTE_CACHE.set(cacheKey, { ts: Date.now(), data: payload });
    if (ROUTE_CACHE.size > 80) {
      const oldest = ROUTE_CACHE.keys().next().value;
      if (oldest) ROUTE_CACHE.delete(oldest);
    }

    res.json(payload);
  } catch (err) {
    console.error('Route API error:', err);
    res.status(500).json({ error: 'Route berekenen op de server is mislukt.' });
  }
});

interface OfflineChartItem {
  id: string;
  rank?: number;
  title: string;
  artist: string;
  genre: string;
  artworkUrl?: string;
  streamUrl: string;
  downloadUrl: string;
  durationSeconds: number;
  durationLabel: string;
  isFullTrack: boolean;
  sourceLabel: string;
}

const CHART_CACHE = new Map<string, { ts: number; items: OfflineChartItem[] }>();

function isAllowedAudioHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === 'audio-ssl.itunes.apple.com') return true;
  if (host.endsWith('.mzstatic.com')) return true;
  if (host === 'discoveryprovider.audius.co' || host.endsWith('.audius.co')) {
    return true;
  }
  return false;
}

function formatTrackDuration(sec: number): string {
  const safe = Math.max(1, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

app.get('/api/offline-charts', async (req, res) => {
  try {
    const source = String(req.query.source ?? 'top40-nl').trim();
    const q = String(req.query.q ?? '').trim();
    const cacheKey = `${source}::${q.toLowerCase()}`;

    const cached = CHART_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.ts < 600_000) {
      res.json({ items: cached.items });
      return;
    }

    const items: OfflineChartItem[] = [];

    if (q.length >= 2) {
      // Combined real search: Audius full-length tracks + iTunes Top/commercial hits
      const [audiusResp, itunesResp] = await Promise.allSettled([
        fetch(
          `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(
            q
          )}&limit=15&app_name=NordicCab`,
          { signal: AbortSignal.timeout(7000) }
        ),
        fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(
            q
          )}&country=NL&media=music&entity=song&limit=25`,
          { signal: AbortSignal.timeout(7000) }
        ),
      ]);

      if (itunesResp.status === 'fulfilled' && itunesResp.value.ok) {
        const iData = (await itunesResp.value.json()) as {
          results?: Array<{
            trackId?: number;
            trackName?: string;
            artistName?: string;
            primaryGenreName?: string;
            artworkUrl100?: string;
            previewUrl?: string;
          }>;
        };
        for (const r of iData.results ?? []) {
          if (!r.trackId || !r.trackName || !r.previewUrl) continue;
          items.push({
            id: `itunes-${r.trackId}`,
            title: r.trackName,
            artist: r.artistName ?? 'Onbekend',
            genre: r.primaryGenreName ?? 'Pop / Hits',
            artworkUrl: r.artworkUrl100,
            streamUrl: r.previewUrl,
            downloadUrl: `/api/audio-proxy?url=${encodeURIComponent(r.previewUrl)}`,
            durationSeconds: 30,
            durationLabel: '0:30 preview',
            isFullTrack: false,
            sourceLabel: 'Hitlijsten (30s preview)',
          });
        }
      }

      if (audiusResp.status === 'fulfilled' && audiusResp.value.ok) {
        const aData = (await audiusResp.value.json()) as {
          data?: Array<{
            id?: string;
            title?: string;
            genre?: string;
            duration?: number;
            user?: { name?: string };
            artwork?: { '150x150'?: string };
          }>;
        };
        for (const t of aData.data ?? []) {
          if (!t.id || !t.title || !t.duration || t.duration < 35) continue;
          const rawStream = `https://discoveryprovider.audius.co/v1/tracks/${encodeURIComponent(
            t.id
          )}/stream?app_name=NordicCab`;
          items.push({
            id: `audius-${t.id}`,
            title: t.title.trim(),
            artist: t.user?.name?.trim() || 'Onafhankelijke artiest',
            genre: t.genre || 'Muziek',
            artworkUrl: t.artwork?.['150x150'],
            streamUrl: rawStream,
            downloadUrl: `/api/audio-proxy?url=${encodeURIComponent(rawStream)}`,
            durationSeconds: t.duration,
            durationLabel: formatTrackDuration(t.duration),
            isFullTrack: true,
            sourceLabel: 'Volledig nummer',
          });
        }
      }
    } else if (source === 'full-pop' || source === 'full-rock') {
      const genres =
        source === 'full-rock' ? ['Rock', 'Metal', 'Electronic'] : ['Pop', 'Dance', 'Hip-Hop/Rap'];
      const results = await Promise.allSettled(
        genres.map((g) =>
          fetch(
            `https://discoveryprovider.audius.co/v1/tracks/trending?genre=${encodeURIComponent(
              g
            )}&limit=12&app_name=NordicCab`,
            { signal: AbortSignal.timeout(7000) }
          )
        )
      );

      const seen = new Set<string>();
      for (const r of results) {
        if (r.status !== 'fulfilled' || !r.value.ok) continue;
        const aData = (await r.value.json()) as {
          data?: Array<{
            id?: string;
            title?: string;
            genre?: string;
            duration?: number;
            user?: { name?: string };
            artwork?: { '150x150'?: string };
          }>;
        };
        for (const t of aData.data ?? []) {
          if (!t.id || !t.title || !t.duration || t.duration < 45 || t.duration > 600) {
            continue;
          }
          if (seen.has(t.id)) continue;
          seen.add(t.id);
          const rawStream = `https://discoveryprovider.audius.co/v1/tracks/${encodeURIComponent(
            t.id
          )}/stream?app_name=NordicCab`;
          items.push({
            id: `audius-${t.id}`,
            rank: items.length + 1,
            title: t.title.trim(),
            artist: t.user?.name?.trim() || 'Artiest',
            genre: t.genre || (source === 'full-rock' ? 'Rock' : 'Pop'),
            artworkUrl: t.artwork?.['150x150'],
            streamUrl: rawStream,
            downloadUrl: `/api/audio-proxy?url=${encodeURIComponent(rawStream)}`,
            durationSeconds: t.duration,
            durationLabel: formatTrackDuration(t.duration),
            isFullTrack: true,
            sourceLabel: 'Volledig nummer',
          });
        }
      }
    } else {
      const countryCode =
        source === 'top40-be' ? 'be' : source === 'top40-de' ? 'de' : 'nl';
      const sourceLabel =
        countryCode === 'be'
          ? 'BE Top 40'
          : countryCode === 'de'
          ? 'DE Top 40'
          : 'NL Top 40';

      const rssResp = await fetch(
        `https://rss.marketingtools.apple.com/api/v2/${countryCode}/music/most-played/40/songs.json`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (rssResp.ok) {
        const rssData = (await rssResp.json()) as {
          feed?: {
            results?: Array<{
              id?: string;
              name?: string;
              artistName?: string;
              artworkUrl100?: string;
              genres?: Array<{ name?: string }>;
            }>;
          };
        };
        const chartList = (rssData.feed?.results ?? []).filter((x) => Boolean(x.id));
        const ids = chartList.map((x) => x.id).join(',');
        if (ids) {
          const lookupResp = await fetch(
            `https://itunes.apple.com/lookup?id=${encodeURIComponent(
              ids
            )}&country=${countryCode.toUpperCase()}`,
            { signal: AbortSignal.timeout(8000) }
          );
          if (lookupResp.ok) {
            const lookupData = (await lookupResp.json()) as {
              results?: Array<{
                trackId?: number;
                trackName?: string;
                artistName?: string;
                primaryGenreName?: string;
                artworkUrl100?: string;
                previewUrl?: string;
              }>;
            };
            const byId = new Map(
              (lookupData.results ?? [])
                .filter((r) => r.trackId && r.previewUrl)
                .map((r) => [String(r.trackId), r])
            );

            chartList.forEach((entry, idx) => {
              const id = String(entry.id);
              const detail = byId.get(id);
              if (!detail?.previewUrl) return;
              items.push({
                id: `top40-${countryCode}-${id}`,
                rank: idx + 1,
                title: detail.trackName || entry.name || 'Nummer',
                artist: detail.artistName || entry.artistName || 'Artiest',
                genre:
                  detail.primaryGenreName ||
                  entry.genres?.[0]?.name ||
                  'Top 40 Hits',
                artworkUrl: detail.artworkUrl100 || entry.artworkUrl100,
                streamUrl: detail.previewUrl,
                downloadUrl: `/api/audio-proxy?url=${encodeURIComponent(
                  detail.previewUrl
                )}`,
                durationSeconds: 30,
                durationLabel: '0:30 preview',
                isFullTrack: false,
                sourceLabel,
              });
            });
          }
        }
      }
    }

    CHART_CACHE.set(cacheKey, { ts: Date.now(), items });
    if (CHART_CACHE.size > 40) {
      const oldest = CHART_CACHE.keys().next().value;
      if (oldest) CHART_CACHE.delete(oldest);
    }

    res.json({ items });
  } catch (err) {
    console.error('Offline charts API error:', err);
    res.status(502).json({
      items: [],
      error: 'Kon de actuele hitlijst nu niet laden.',
    });
  }
});

app.get('/api/audio-proxy', async (req, res) => {
  try {
    const rawUrl = String(req.query.url ?? '').trim();
    if (!rawUrl) {
      res.status(400).json({ error: 'Geen audio-URL opgegeven.' });
      return;
    }

    let currentUrl: URL;
    try {
      currentUrl = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Ongeldige audio-URL.' });
      return;
    }

    if (currentUrl.protocol !== 'https:' || !isAllowedAudioHost(currentUrl.hostname)) {
      res.status(403).json({ error: 'Audiobron is niet toegestaan.' });
      return;
    }

    // Follow up to 4 redirects manually while validating every destination host
    let upstream: globalThis.Response | null = null;
    for (let hop = 0; hop < 5; hop++) {
      const resp = await fetch(currentUrl.toString(), {
        redirect: 'manual',
        headers: { 'User-Agent': 'NordicCabTruckApp/1.0' },
        signal: AbortSignal.timeout(20000),
      });

      if (resp.status >= 300 && resp.status < 400) {
        const loc = resp.headers.get('location');
        if (!loc) break;
        const nextUrl = new URL(loc, currentUrl);
        if (nextUrl.protocol !== 'https:' || !isAllowedAudioHost(nextUrl.hostname)) {
          res.status(403).json({ error: 'Doorverwijzing naar niet-toegestane host geblokkeerd.' });
          return;
        }
        currentUrl = nextUrl;
        continue;
      }

      upstream = resp;
      break;
    }

    if (!upstream || !upstream.ok) {
      res.status(502).json({ error: 'Audiobestand kon niet worden gedownload.' });
      return;
    }

    const contentLength = Number(upstream.headers.get('content-length') || '0');
    const maxBytes = 25 * 1024 * 1024; // 25 MB safety limit
    if (contentLength > maxBytes) {
      res.status(413).json({ error: 'Audiobestand is te groot (> 25 MB).' });
      return;
    }

    const arrayBuf = await upstream.arrayBuffer();
    if (arrayBuf.byteLength > maxBytes) {
      res.status(413).json({ error: 'Audiobestand is te groot (> 25 MB).' });
      return;
    }

    const contentType = upstream.headers.get('content-type') || 'audio/mp4';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(Buffer.from(arrayBuf));
  } catch (err) {
    console.error('Audio proxy error:', err);
    res.status(500).json({ error: 'Downloaden van nummer voor offline afspelen mislukt.' });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`NordicCab server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
