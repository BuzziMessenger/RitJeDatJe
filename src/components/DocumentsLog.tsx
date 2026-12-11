import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Camera,
  Check,
  Copy,
  Download,
  FileText,
  ImagePlus,
  Mail,
  Share2,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import { DRIVER_COUNTRIES } from '../data/countryRules';
import type {
  DailyPhotoDocument,
  DocumentCategory,
  DriverCountry,
} from '../types';
import {
  compressImageFile,
  deleteDocument,
  getAllDocuments,
  saveDocument,
} from '../utils/documentsDb';

interface DocumentsLogProps {
  activeCountry: DriverCountry;
}

const CATEGORIES: DocumentCategory[] = [
  'CMR Vrachtbrief',
  'Lading & Zekering',
  'Palletbon',
  'Schade / Dock',
  'Douane & Overig',
];

function getTodayIso(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().split('T')[0];
}

function getYesterdayIso(): string {
  const now = new Date(Date.now() - 86400000);
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().split('T')[0];
}

export const DocumentsLog: React.FC<DocumentsLogProps> = ({ activeCountry }) => {
  const [docs, setDocs] = useState<DailyPhotoDocument[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso);
  const [category, setCategory] = useState<DocumentCategory>('CMR Vrachtbrief');
  const [title, setTitle] = useState<string>('');
  const [cmrNumber, setCmrNumber] = useState<string>('');
  const [country, setCountry] = useState<DriverCountry>(activeCountry);
  const [note, setNote] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [previewDoc, setPreviewDoc] = useState<DailyPhotoDocument | null>(null);
  const [bundleNotice, setBundleNotice] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  useEffect(() => {
    setCountry(activeCountry);
  }, [activeCountry]);

  useEffect(() => {
    void getAllDocuments().then(setDocs);
  }, []);

  const datesWithCounts = useMemo(() => {
    const map = new Map<string, number>();
    docs.forEach((d) => {
      map.set(d.date, (map.get(d.date) ?? 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [docs]);

  const docsForSelectedDate = useMemo(
    () => docs.filter((d) => d.date === selectedDate),
    [docs, selectedDate]
  );

  const handleFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setIsSaving(true);
    try {
      const nowTime = new Date().toLocaleTimeString('nl-NL', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const created: DailyPhotoDocument[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const dataUrl = await compressImageFile(file);
        const doc: DailyPhotoDocument = {
          id: `doc-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          date: selectedDate,
          time: nowTime,
          category,
          title:
            title.trim() ||
            `${category}${files.length > 1 ? ` (${i + 1})` : ''}`,
          cmrNumber: cmrNumber.trim().toUpperCase(),
          country,
          note: note.trim(),
          imageDataUrl: dataUrl,
        };
        await saveDocument(doc);
        created.push(doc);
      }

      setDocs((prev) => [...created, ...prev]);
      setTitle('');
      setCmrNumber('');
      setNote('');
    } finally {
      setIsSaving(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    await deleteDocument(id);
    setDocs((prev) => prev.filter((d) => d.id !== id));
    if (previewDoc?.id === id) setPreviewDoc(null);
  };

  const daySummaryText = useMemo(() => {
    if (docsForSelectedDate.length === 0) return '';
    const lines = [
      `NordicCab Ritdocumenten & CMR Dagbundel — ${selectedDate}`,
      `Aantal documenten: ${docsForSelectedDate.length}`,
      '',
      ...docsForSelectedDate.map(
        (d, idx) =>
          `${idx + 1}. [${d.time}] ${d.category} (${d.country}) — ${d.title}${
            d.cmrNumber ? ` · Ref: ${d.cmrNumber}` : ''
          }${d.note ? ` · Notitie: ${d.note}` : ''}`
      ),
    ];
    return lines.join('\n');
  }, [docsForSelectedDate, selectedDate]);

  const handleDownloadDayBundle = () => {
    if (docsForSelectedDate.length === 0) return;
    const esc = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const html = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8" />
<title>CMR Dagbundel ${esc(selectedDate)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 24px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  p.meta { color: #475569; font-size: 13px; margin: 0 0 20px; }
  .card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; margin-bottom: 18px; page-break-inside: avoid; }
  .title { font-weight: 700; font-size: 15px; }
  .sub { font-family: monospace; font-size: 12px; color: #475569; margin: 4px 0 10px; }
  img { max-width: 100%; max-height: 560px; border-radius: 6px; border: 1px solid #e2e8f0; }
  @media print { .no-print { display: none; } }
</style>
</head>
<body>
  <div class="no-print" style="margin-bottom:16px;">
    <button onclick="window.print()" style="padding:8px 14px;background:#f59e0b;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Afdrukken / Opslaan als PDF</button>
  </div>
  <h1>CMR & Ritfoto Dagbundel (${esc(selectedDate)})</h1>
  <p class="meta">Totaal documenten: ${docsForSelectedDate.length}</p>
  ${docsForSelectedDate
    .map(
      (d) => `<div class="card">
    <div class="title">${esc(d.title)}</div>
    <div class="sub">${esc(d.category)} · ${esc(d.country)} · ${esc(d.time)}${
        d.cmrNumber ? ` · Ref: ${esc(d.cmrNumber)}` : ''
      }</div>
    ${d.note ? `<p style="font-size:13px;margin:0 0 10px;">Notitie: ${esc(d.note)}</p>` : ''}
    <img src="${d.imageDataUrl}" alt="${esc(d.title)}" />
  </div>`
    )
    .join('\n')}
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CMR-Dagbundel-${selectedDate}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setBundleNotice(
      `Dagbundel (${docsForSelectedDate.length} foto's) gedownload als CMR-Dagbundel-${selectedDate}.html.`
    );
  };

  const handleShareDayBundle = async () => {
    if (docsForSelectedDate.length === 0) return;
    if (!('share' in navigator)) {
      handleDownloadDayBundle();
      return;
    }

    try {
      const files: File[] = await Promise.all(
        docsForSelectedDate.slice(0, 10).map(async (d, idx) => {
          const res = await fetch(d.imageDataUrl);
          const blob = await res.blob();
          return new File(
            [blob],
            `${d.date}-${d.cmrNumber || `doc-${idx + 1}`}.jpg`,
            { type: blob.type || 'image/jpeg' }
          );
        })
      );

      if (navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({
          title: `CMR Dagbundel ${selectedDate}`,
          text: daySummaryText,
          files,
        });
        setBundleNotice('Dagbundel gedeeld met geselecteerde app.');
        return;
      }

      await navigator.share({
        title: `CMR Dagbundel ${selectedDate}`,
        text: daySummaryText,
      });
      setBundleNotice('Dagoverzicht gedeeld.');
    } catch {
      // User cancelled or share unsupported; fall back silently or offer download
      handleDownloadDayBundle();
    }
  };

  const handleCopySummary = async () => {
    if (!daySummaryText) return;
    try {
      await navigator.clipboard.writeText(daySummaryText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      setBundleNotice('Kopiëren niet toegestaan in deze browser; gebruik Download dagbundel.');
    }
  };

  const planningMailtoHref = `mailto:?subject=${encodeURIComponent(
    `CMR & Ritdocumenten ${selectedDate} (${docsForSelectedDate.length} stuks)`
  )}&body=${encodeURIComponent(
    `${daySummaryText}\n\nTip: Voeg de gedownloade CMR-Dagbundel-${selectedDate}.html of losse foto's als bijlage toe.`
  )}`;

  const today = getTodayIso();
  const yesterday = getYesterdayIso();

  return (
    <div className="space-y-6">
      {/* Header & Date Filter */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-500" />
              <span>Dagelijkse Vrachtbrieven (CMR) & Ritfoto’s</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Bewaar per dag foto’s van CMR-vrachtbrieven, palletbonnen, ladingzekering en dockschade — 100% offline op je telefoon.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            Totaal opgeslagen: {docs.length}
          </div>
        </div>

        {/* Date Picker Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate(today)}
            className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer border transition-colors ${
              selectedDate === today
                ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            Vandaag ({docs.filter((d) => d.date === today).length})
          </button>

          <button
            type="button"
            onClick={() => setSelectedDate(yesterday)}
            className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer border transition-colors ${
              selectedDate === yesterday
                ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            Gisteren ({docs.filter((d) => d.date === yesterday).length})
          </button>

          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Quick history dates */}
        {datesWithCounts.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {datesWithCounts.map(([d, count]) => (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDate(d)}
                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-mono whitespace-nowrap shrink-0 cursor-pointer border ${
                  selectedDate === d
                    ? 'border-amber-500 text-amber-700 dark:text-amber-300 bg-amber-500/10'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {d} · {count}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Grid: Add Photo/CMR + Daily Gallery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload / Camera Card */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Toevoegen voor {selectedDate}
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              Type document / foto
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold cursor-pointer border transition-colors ${
                    category === cat
                      ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Klant / Omschrijving
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="bijv. ICA Magazijn Malmö"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                CMR / Referentienummer
              </label>
              <input
                type="text"
                value={cmrNumber}
                onChange={(e) => setCmrNumber(e.target.value)}
                placeholder="bijv. CMR-884120"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono uppercase text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Land
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value as DriverCountry)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
              >
                {DRIVER_COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Opmerking (pallets / schade)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="bijv. 33 europallets geruild"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <label className="min-h-[50px] px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors">
              <Camera className="w-4 h-4 shrink-0" />
              <span>{isSaving ? 'Opslaan...' : 'Maak foto (Camera)'}</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => void handleFilesSelected(e)}
                className="hidden"
              />
            </label>

            <label className="min-h-[50px] px-4 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer border border-slate-700 transition-colors">
              <ImagePlus className="w-4 h-4 shrink-0 text-amber-400" />
              <span>Kies uit galerij</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => void handleFilesSelected(e)}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Daily Documents & Photos Grid */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Foto’s & Vrachtbrieven op {selectedDate} ({docsForSelectedDate.length})
            </h2>

            {docsForSelectedDate.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleShareDayBundle()}
                  className="min-h-[36px] px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Deel foto’s</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadDayBundle}
                  className="min-h-[36px] px-3 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 border border-slate-700 cursor-pointer hover:opacity-90"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>Dagbundel (Print/HTML)</span>
                </button>

                <a
                  href={planningMailtoHref}
                  className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-amber-500" />
                  <span>Mail planning</span>
                </a>

                <button
                  type="button"
                  onClick={() => void handleCopySummary()}
                  className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Gekopieerd</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Kopieer log</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {bundleNotice && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
              <span>{bundleNotice}</span>
              <button
                type="button"
                onClick={() => setBundleNotice(null)}
                className="text-emerald-700 dark:text-emerald-300 cursor-pointer"
                aria-label="Sluit melding"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {docsForSelectedDate.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl px-4">
              Nog geen CMR-vrachtbrieven of foto’s opgeslagen voor {selectedDate}. Gebruik de camera- of galerijknop om je eerste document vast te leggen.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {docsForSelectedDate.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className="relative h-44 w-full bg-slate-950 overflow-hidden group cursor-pointer"
                  >
                    <img
                      src={doc.imageDataUrl}
                      alt={doc.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute bottom-2 right-2 rounded-lg bg-slate-950/80 text-white px-2.5 py-1 text-[11px] font-medium flex items-center gap-1">
                      <ZoomIn className="w-3.5 h-3.5 text-amber-400" />
                      <span>Vergroot</span>
                    </div>
                  </button>

                  <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
                        {doc.category} · {doc.country} · {doc.time}
                      </div>
                      <div className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                        {doc.title}
                      </div>
                      {doc.cmrNumber && (
                        <div className="text-xs font-mono text-slate-600 dark:text-slate-300 mt-0.5">
                          Ref: {doc.cmrNumber}
                        </div>
                      )}
                      {doc.note && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {doc.note}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700/70">
                      <a
                        href={doc.imageDataUrl}
                        download={`${doc.date}-${doc.cmrNumber || doc.category}.jpg`}
                        className="min-h-[36px] px-3 rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => void handleDelete(doc.id)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-500 cursor-pointer"
                        aria-label="Verwijder foto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Full-Screen Zoom Lightbox */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm p-4 flex flex-col items-center justify-center"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="max-w-4xl w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3 text-white">
              <div>
                <div className="font-bold text-sm">{previewDoc.title}</div>
                <div className="text-xs text-slate-400 font-mono">
                  {previewDoc.date} · {previewDoc.time} · {previewDoc.cmrNumber || previewDoc.category}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 overflow-auto flex items-center justify-center bg-black">
              <img
                src={previewDoc.imageDataUrl}
                alt={previewDoc.title}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
