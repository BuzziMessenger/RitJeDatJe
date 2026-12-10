import React, { useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  ImagePlus,
  Mail,
  Navigation,
  QrCode,
  Ship,
  Trash2,
  X,
} from 'lucide-react';
import { ADR_CLASSES } from '../data/countryRules';
import { FERRY_ROUTES } from '../data/ferries';
import type {
  FerryCheckinPass,
  LatLngPoint,
  TruckProfile,
} from '../types';

interface FerryBookingProps {
  passes: FerryCheckinPass[];
  truckProfile: TruckProfile;
  onAddPass: (pass: FerryCheckinPass) => void;
  onDeletePass: (id: string) => void;
  onNavigateToTerminal: (label: string, coords: LatLngPoint) => void;
}

const OPERATOR_EMAILS: Record<string, string> = {
  'TT-Line': 'freightbooking@ttline.com',
  'Stena Line / TT-Line': 'freightbooking.se@stenaline.com',
  'Stena Line': 'freightbooking.se@stenaline.com',
  Scandlines: 'freight@scandlines.com',
  'Color Line': 'cargo@colorline.no',
  Finnlines: 'freight.booking@finnlines.com',
};

export const FerryBooking: React.FC<FerryBookingProps> = ({
  passes,
  truckProfile,
  onAddPass,
  onDeletePass,
  onNavigateToTerminal,
}) => {
  const [section, setSection] = useState<'qr' | 'email'>('qr');
  const [selectedRouteId, setSelectedRouteId] = useState<string>(FERRY_ROUTES[0].id);

  // QR Check-in form
  const [bookingRef, setBookingRef] = useState<string>('');
  const [operatorInput, setOperatorInput] = useState<string>('TT-Line');
  const [qrDate, setQrDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [qrDeparture, setQrDeparture] = useState<string>('22:00');
  const [plateNumber, setPlateNumber] = useState<string>(truckProfile.plateNumber);
  const [uploadedQrDataUrl, setUploadedQrDataUrl] = useState<string>('');
  const [activeZoomPass, setActiveZoomPass] = useState<FerryCheckinPass | null>(null);

  // Ready-to-send Booking Email form
  const [mailOperator, setMailOperator] = useState<string>('TT-Line');
  const [mailDate, setMailDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [mailDeparture, setMailDeparture] = useState<string>(
    FERRY_ROUTES[0].departures[0]
  );
  const [mailCabin, setMailCabin] = useState<string>('1x Chauffeurshut + maaltijd');
  const [mailCompany, setMailCompany] = useState<string>('');
  const [mailExtraNote, setMailExtraNote] = useState<string>('');
  const [copiedMail, setCopiedMail] = useState<boolean>(false);

  const selectedRoute =
    FERRY_ROUTES.find((r) => r.id === selectedRouteId) ?? FERRY_ROUTES[0];

  const adrSpec = ADR_CLASSES.find(
    (a) => a.id === truckProfile.adrCargo.adrClass
  );
  const isAdr = truckProfile.adrCargo.adrClass !== 'none';

  const handleUploadQrImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedQrDataUrl(String(reader.result ?? ''));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCreatePass = async (e: React.FormEvent) => {
    e.preventDefault();
    const refCode =
      bookingRef.trim().toUpperCase() ||
      `CHK-${Math.floor(100000 + Math.random() * 900000)}`;
    const payload = `${operatorInput}|${refCode}|${plateNumber.toUpperCase()}|${selectedRoute.fromPort}->${selectedRoute.toPort}|${qrDate} ${qrDeparture}`;

    let generatedQrUrl = uploadedQrDataUrl;
    if (!generatedQrUrl) {
      generatedQrUrl = await QRCode.toDataURL(payload, {
        width: 480,
        margin: 2,
        color: { dark: '#090D16', light: '#FFFFFF' },
      });
    }

    const newPass: FerryCheckinPass = {
      id: `pass-${Date.now()}`,
      bookingRef: refCode,
      operator: operatorInput,
      fromPort: selectedRoute.fromPort,
      toPort: selectedRoute.toPort,
      date: qrDate,
      departureTime: qrDeparture,
      plateNumber: plateNumber.trim().toUpperCase() || truckProfile.plateNumber,
      qrPayload: payload,
      uploadedQrDataUrl: generatedQrUrl,
      adrNote: isAdr
        ? `${adrSpec?.shortLabel ?? 'ADR'} ${
            truckProfile.adrCargo.unNumber || ''
          }`.trim()
        : undefined,
      terminalCoords: selectedRoute.terminalCoords,
      createdAt: new Date().toLocaleTimeString('nl-NL', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    onAddPass(newPass);
    setBookingRef('');
    setUploadedQrDataUrl('');
    setActiveZoomPass(newPass);
  };

  const targetEmail =
    OPERATOR_EMAILS[mailOperator] ?? 'freightbooking@ttline.com';

  const mailSubject = `Freight Booking Request: ${selectedRoute.fromPort} - ${selectedRoute.toPort} (${mailDate} ${mailDeparture}) | ${truckProfile.plateNumber}`;

  const mailBody = useMemo(() => {
    const adrLine = isAdr
      ? `Dangerous Goods (ADR): YES — ${adrSpec?.label ?? 'ADR'}${
          truckProfile.adrCargo.unNumber
            ? ` | ${truckProfile.adrCargo.unNumber}`
            : ''
        } | Tunnel Cat: ${truckProfile.adrCargo.tunnelCode}`
      : 'Dangerous Goods (ADR): NO';

    return [
      `Dear ${mailOperator} Freight Team,`,
      '',
      'Please book a freight crossing with the following truck details:',
      '',
      `Route: ${selectedRoute.fromPort} -> ${selectedRoute.toPort}`,
      `Date & Departure: ${mailDate} at ${mailDeparture}`,
      `Truck Plate: ${truckProfile.plateNumber}`,
      `Dimensions / Weight: ${truckProfile.lengthMeters}m length x ${truckProfile.heightMeters.toFixed(
        2
      )}m height | ${truckProfile.weightTons} tons`,
      `Driver Cabin / Meal: ${mailCabin}`,
      adrLine,
      mailCompany.trim() ? `Transport Company: ${mailCompany.trim()}` : null,
      mailExtraNote.trim() ? `Remarks: ${mailExtraNote.trim()}` : null,
      '',
      'Please send the booking confirmation and check-in QR / reference code to this email address.',
      '',
      'Kind regards,',
      mailCompany.trim() || `Driver (${truckProfile.plateNumber})`,
    ]
      .filter(Boolean)
      .join('\n');
  }, [
    adrSpec?.label,
    isAdr,
    mailCabin,
    mailCompany,
    mailDate,
    mailDeparture,
    mailExtraNote,
    mailOperator,
    selectedRoute.fromPort,
    selectedRoute.toPort,
    truckProfile.adrCargo.tunnelCode,
    truckProfile.adrCargo.unNumber,
    truckProfile.heightMeters,
    truckProfile.lengthMeters,
    truckProfile.plateNumber,
    truckProfile.weightTons,
  ]);

  const mailtoHref = `mailto:${encodeURIComponent(
    targetEmail
  )}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(
    mailBody
  )}`;

  const handleCopyMail = async () => {
    try {
      await navigator.clipboard.writeText(
        `Aan: ${targetEmail}\nOnderwerp: ${mailSubject}\n\n${mailBody}`
      );
      setCopiedMail(true);
      window.setTimeout(() => setCopiedMail(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 h-44 sm:h-52">
        <img
          src="/src/assets/images/nordic_ferry_crossing_1796915539164.jpg"
          alt="Veerboot terminal voor vrachtwagens"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-slate-950/20" />
        <div className="absolute inset-0 p-5 sm:p-6 flex flex-col justify-end">
          <div className="text-xs font-medium text-amber-300">
            Haven Incheck-Kluis & Directe Mailboeking
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1 tracking-tight">
            Boot QR-Code Inchecken & Boekingsmail
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 max-w-2xl mt-1">
            Bewaar je incheck-QR of boekingscode offline voor de slagboom in de haven, of stuur direct een kant-en-klare boekingsmail met je vrachtwagen- en ADR-gegevens.
          </p>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1.5 max-w-lg">
        <button
          type="button"
          onClick={() => setSection('qr')}
          className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            section === 'qr'
              ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <QrCode className="w-4 h-4 shrink-0" />
          <span>Incheck QR-Codes ({passes.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('email')}
          className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            section === 'email'
              ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Mail className="w-4 h-4 shrink-0" />
          <span>Boot Boeken per Mail</span>
        </button>
      </div>

      {section === 'qr' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add QR / Check-in Form */}
          <form
            onSubmit={(e) => void handleCreatePass(e)}
            className="lg:col-span-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <QrCode className="w-4 h-4 text-amber-500" />
              <span>QR-Code of Boekingscode Toevoegen</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Boekingscode / QR-tekst
                </label>
                <input
                  type="text"
                  value={bookingRef}
                  onChange={(e) => setBookingRef(e.target.value)}
                  placeholder="bijv. TT-948201"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono uppercase text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Rederij
                </label>
                <select
                  value={operatorInput}
                  onChange={(e) => setOperatorInput(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                >
                  {Object.keys(OPERATOR_EMAILS).map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Haven / Overtocht
              </label>
              <select
                value={selectedRouteId}
                onChange={(e) => setSelectedRouteId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
              >
                {FERRY_ROUTES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fromPort} → {r.toPort} ({r.operator})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Datum
                </label>
                <input
                  type="date"
                  value={qrDate}
                  onChange={(e) => setQrDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Afvaart
                </label>
                <input
                  type="time"
                  value={qrDeparture}
                  onChange={(e) => setQrDeparture(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Kenteken
                </label>
                <input
                  type="text"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono uppercase text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600 dark:text-slate-400">
                {uploadedQrDataUrl
                  ? 'Eigen QR-afbeelding geladen!'
                  : 'Optioneel: upload een screenshot/foto van je eigen rederij-QR, anders maken we er een scanbare QR van.'}
              </div>
              <label className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer">
                <ImagePlus className="w-4 h-4 text-amber-500" />
                <span>QR-foto kiezen</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadQrImage}
                  className="hidden"
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <QrCode className="w-4 h-4" />
              <span>Bewaar Incheck-QR (Offline Kluis)</span>
            </button>
          </form>

          {/* Saved QR Passes */}
          <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Mijn Incheck-QR Kluis ({passes.length})
            </h2>

            {passes.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl px-4">
                Nog geen incheck-QR opgeslagen. Vul links je boekingscode in of upload je ticket-screenshot voor directe toegang bij de havenpoort.
              </div>
            ) : (
              <div className="space-y-3">
                {passes.map((pass) => (
                  <div
                    key={pass.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5">
                      {pass.uploadedQrDataUrl && (
                        <button
                          type="button"
                          onClick={() => setActiveZoomPass(pass)}
                          className="w-20 h-20 rounded-xl bg-white p-1.5 border border-slate-200 shrink-0 cursor-pointer"
                          title="Tik om QR groot te tonen bij scanner"
                        >
                          <img
                            src={pass.uploadedQrDataUrl}
                            alt={`QR ${pass.bookingRef}`}
                            className="w-full h-full object-contain"
                          />
                        </button>
                      )}
                      <div>
                        <div className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                          {pass.bookingRef} · {pass.operator}
                        </div>
                        <div className="font-bold text-base text-slate-900 dark:text-white">
                          {pass.fromPort} → {pass.toPort}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                          {pass.date} · {pass.departureTime} · {pass.plateNumber}
                        </div>
                        {pass.adrNote && (
                          <div className="text-xs font-semibold text-red-600 dark:text-red-400 mt-0.5">
                            {pass.adrNote}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveZoomPass(pass)}
                        className="min-h-[40px] px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        Scanbare QR
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateToTerminal(pass.fromPort, pass.terminalCoords)
                        }
                        className="min-h-[40px] px-3 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5 text-amber-400" />
                        <span>Haven</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePass(pass.id)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-500 cursor-pointer"
                        aria-label="Verwijder QR"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Ready-to-Send Ferry Booking Email Builder */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Ship className="w-4 h-4 text-amber-500" />
              <span>Gegevens voor Kant-en-Klare Boekingsmail</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Rederij / Mailadres
                </label>
                <select
                  value={mailOperator}
                  onChange={(e) => setMailOperator(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                >
                  {Object.entries(OPERATOR_EMAILS).map(([op, email]) => (
                    <option key={op} value={op}>
                      {op} ({email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Overtocht
                </label>
                <select
                  value={selectedRouteId}
                  onChange={(e) => {
                    const r = FERRY_ROUTES.find((x) => x.id === e.target.value);
                    setSelectedRouteId(e.target.value);
                    if (r) {
                      setMailDeparture(r.departures[0]);
                      setMailOperator(r.operator);
                    }
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                >
                  {FERRY_ROUTES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.fromPort} → {r.toPort}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Datum
                </label>
                <input
                  type="date"
                  value={mailDate}
                  onChange={(e) => setMailDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Gewenste afvaart
                </label>
                <input
                  type="text"
                  value={mailDeparture}
                  onChange={(e) => setMailDeparture(e.target.value)}
                  placeholder="bijv. 22:00"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Hut / Maaltijd
                </label>
                <select
                  value={mailCabin}
                  onChange={(e) => setMailCabin(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-white"
                >
                  <option value="1x Chauffeurshut + maaltijd">
                    Chauffeurshut + maaltijd
                  </option>
                  <option value="Alleen overtocht + chauffeurslounge">
                    Alleen dek / lounge
                  </option>
                  <option value="Open deck (ADR verplicht)">
                    Open deck (ADR)
                  </option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Transportbedrijf (optioneel)
                </label>
                <input
                  type="text"
                  value={mailCompany}
                  onChange={(e) => setMailCompany(e.target.value)}
                  placeholder="Naam vervoerder / klantnummer"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Opmerking (bijv. koelstroom 380V)
                </label>
                <input
                  type="text"
                  value={mailExtraNote}
                  onChange={(e) => setMailExtraNote(e.target.value)}
                  placeholder="bijv. Reefer plug-in needed"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-xs text-slate-600 dark:text-slate-300">
              Automatisch uit Mijn Vrachtwagen ingevuld: <span className="font-mono font-semibold">{truckProfile.plateNumber}</span> · {truckProfile.lengthMeters}m · {truckProfile.heightMeters.toFixed(2)}m · {truckProfile.weightTons}t{isAdr ? ` · ${adrSpec?.shortLabel}` : ''}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl bg-slate-900 text-white border border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-mono text-amber-400">
                Aan: {targetEmail}
              </div>
            </div>
            <div className="text-sm font-bold">{mailSubject}</div>
            <pre className="whitespace-pre-wrap font-sans text-xs text-slate-200 bg-slate-950/60 border border-slate-800 rounded-xl p-4 leading-relaxed">
              {mailBody}
            </pre>

            <div className="flex flex-wrap gap-3">
              <a
                href={mailtoHref}
                className="min-h-[48px] flex-1 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>Open kant-en-klare mail</span>
              </a>

              <button
                type="button"
                onClick={() => void handleCopyMail()}
                className="min-h-[48px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {copiedMail ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Gekopieerd</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-amber-400" />
                    <span>Kopieer tekst</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bright High-Contrast QR Code Modal for Port Terminal Scanners */}
      {activeZoomPass && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm p-4 flex items-center justify-center"
          onClick={() => setActiveZoomPass(null)}
        >
          <div
            className="max-w-sm w-full bg-white text-slate-950 rounded-2xl p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-mono font-bold text-amber-600">
                  {activeZoomPass.operator} · {activeZoomPass.bookingRef}
                </div>
                <div className="font-bold text-base">
                  {activeZoomPass.fromPort} → {activeZoomPass.toPort}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveZoomPass(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeZoomPass.uploadedQrDataUrl && (
              <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-center">
                <img
                  src={activeZoomPass.uploadedQrDataUrl}
                  alt={`QR ${activeZoomPass.bookingRef}`}
                  className="w-64 h-64 object-contain"
                />
              </div>
            )}

            <div className="text-xs text-slate-600 font-mono text-center">
              {activeZoomPass.date} · {activeZoomPass.departureTime} ·{' '}
              {activeZoomPass.plateNumber}
              {activeZoomPass.adrNote ? ` · ${activeZoomPass.adrNote}` : ''}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
