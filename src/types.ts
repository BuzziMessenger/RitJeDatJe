export type AppTab = 'cab' | 'route' | 'radio' | 'documents' | 'parking' | 'intl';

export type DriverCountry =
  | 'Nederland'
  | 'België'
  | 'Duitsland'
  | 'Denemarken'
  | 'Zweden'
  | 'Noorwegen';

export type AdrClassId =
  | 'none'
  | 'class1'
  | 'class2'
  | 'class3'
  | 'class4_5'
  | 'class6_8_9';

export interface AdrCargoProfile {
  adrClass: AdrClassId;
  unNumber: string;
  tunnelCode: 'none' | 'B' | 'C' | 'D' | 'E';
}

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface RoutePreset {
  id: string;
  scope?: 'nationaal' | 'internationaal';
  label: string;
  origin: string;
  destination: string;
  originCoords: LatLngPoint;
  destinationCoords: LatLngPoint;
  ferryNote?: string;
}

export interface TruckRouteSettings {
  cruiseSpeedKmh: 80 | 85 | 90;
  avoidTolls: boolean;
  avoidFerries: boolean;
  fuelLitersPer100Km: number;
}

export interface RouteStepItem {
  instruction: string;
  distanceText: string;
  distanceMeters?: number;
  maneuver?: string;
  startLatLng?: LatLngPoint;
  endLatLng?: LatLngPoint;
}

export interface CachedRouteSummary {
  originLabel: string;
  destinationLabel: string;
  distanceKm: number;
  carDurationMinutes: number;
  truckDriveMinutes: number;
  requiredBreakMinutes: number;
  requiredDailyRestMinutes: number;
  totalTruckDurationMinutes: number;
  trafficDelayMinutes: number;
  estimatedFuelLiters: number;
  adrModeLabel?: string;
  adrBypassNotes?: string[];
  updatedAt: string;
  path?: LatLngPoint[];
  steps: RouteStepItem[];
}

export interface ParkingCorridor {
  id: string;
  label: string;
  regionLabel: string;
  center: LatLngPoint;
  queryHint: string;
}

export interface OfflineCorridorStop {
  id: string;
  name: string;
  highway: string;
  country: 'NL' | 'BE' | 'DE' | 'DK' | 'SE' | 'NO';
  lat: number;
  lng: number;
  truckSpaces: number;
  hasShower: boolean;
  hasHotFood: boolean;
  hasSecurityFence: boolean;
  hasFuelAdBlue: boolean;
  trafficStatus: 'vrij' | 'druk' | 'file';
  trafficNote: string;
  addressHint: string;
}

export interface SavedStop {
  id: string;
  name: string;
  address: string;
  category: string;
  lat: number;
  lng: number;
  rating?: number;
  googleMapsURI?: string;
  note?: string;
  savedAt: string;
}

export interface FerryRoute {
  id: string;
  operator: string;
  fromPort: string;
  toPort: string;
  fromCountry: string;
  toCountry: string;
  terminalQuery: string;
  terminalCoords: LatLngPoint;
  durationLabel: string;
  durationMinutes: number;
  departures: string[];
  basePriceEur: number;
  amenities: string[];
  checkInMinutesBefore: number;
}

export interface FerryCheckinPass {
  id: string;
  bookingRef: string;
  operator: string;
  fromPort: string;
  toPort: string;
  date: string;
  departureTime: string;
  plateNumber: string;
  qrPayload: string;
  uploadedQrDataUrl?: string;
  adrNote?: string;
  terminalCoords: LatLngPoint;
  createdAt: string;
}

export interface FerryBooking {
  id: string;
  code: string;
  routeId: string;
  operator: string;
  fromPort: string;
  toPort: string;
  date: string;
  departureTime: string;
  durationLabel: string;
  vehicleType: string;
  plateNumber: string;
  cabinType: string;
  mealIncluded: boolean;
  adrCargo: boolean;
  totalPriceEur: number;
  bookedAt: string;
  terminalCoords: LatLngPoint;
}

export interface RadioStation {
  id: string;
  name: string;
  country: string;
  genre: string;
  streamUrl: string;
  frequencyNote: string;
}

export interface TruckProfile {
  plateNumber: string;
  heightMeters: number;
  weightTons: number;
  lengthMeters: number;
  hasBroBizz: boolean;
  hasAutoPass: boolean;
  adrCertified: boolean;
  adrCargo: AdrCargoProfile;
}

export interface TachographState {
  status: 'driving' | 'break' | 'resting' | 'idle';
  continuousDriveSeconds: number;
  dailyDriveSeconds: number;
  weeklyDriveSeconds?: number;
  biweeklyDriveSeconds?: number;
  extendedDaysUsedThisWeek?: number;
  reducedRestsUsedThisWeek?: number;
  dailyDriveLimitHours?: 9 | 10;
  breakSeconds: number;
  restSeconds?: number;
  restTargetHours?: 9 | 11;
  autoStartOnMotion?: boolean;
  lastTickAt: number;
}

export interface CustomerDockEntry {
  id: string;
  name: string;
  country: string;
  address: string;
  coords?: LatLngPoint;
  gateCode: string;
  dockInfo: string;
  openingHours: string;
  note: string;
  totalWaitMinutes: number;
  waitLogCount: number;
  lastVisitedAt?: string;
}

export interface ActiveDockTimer {
  customerId: string;
  startedAt: number;
}

export interface ChecklistItem {
  id: string;
  country: DriverCountry;
  label: string;
  detail: string;
  checked: boolean;
}

export type DocumentCategory =
  | 'CMR Vrachtbrief'
  | 'Lading & Zekering'
  | 'Palletbon'
  | 'Schade / Dock'
  | 'Douane & Overig';

export interface DailyPhotoDocument {
  id: string;
  date: string;
  time: string;
  category: DocumentCategory;
  title: string;
  cmrNumber: string;
  country: DriverCountry;
  note: string;
  imageDataUrl: string;
}
