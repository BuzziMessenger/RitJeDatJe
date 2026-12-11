import React, { useEffect, useMemo, useState } from 'react';
import {
  FileAudio,
  Headphones,
  Music2,
  Pause,
  Play,
  Plus,
  Radio,
  Repeat,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Star,
  Trash2,
  Volume2,
  Waves,
  WifiOff,
} from 'lucide-react';
import {
  OFFLINE_AUDIO_PRESETS,
  RADIO_COUNTRIES,
  type RadioCountry,
} from '../data/radio';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { DriverCountry } from '../types';
import { useGlobalAudio } from './GlobalAudioContext';

interface MusicPlayerProps {
  activeCountry?: DriverCountry;
}

export const MusicPlayer: React.FC<MusicPlayerProps> = ({ activeCountry }) => {
  const isOnline = useOnlineStatus();
  const {
    mode,
    setMode,
    selectedCountry,
    setSelectedCountry,
    stationId,
    offlineId,
    localTracks,
    localTrackIdx,
    isPlaying,
    volume,
    setVolume,
    autoMixNonStop,
    setAutoMixNonStop,
    sleepMinutes,
    setSleepMinutes,
    streamStatusMsg,
    allStations,
    favoriteIds,
    customStations,
    activeStation,
    activePreset,
    currentTitle,
    currentSubtitle,
    selectStation,
    selectOfflinePreset,
    playLocalTrack,
    togglePlayback,
    stopAllAudio,
    handleNext,
    handlePrev,
    toggleFavorite,
    addCustomStation,
    removeCustomStation,
    addLocalFiles,
    removeLocalTrack,
  } = useGlobalAudio();

  const [stationSearch, setStationSearch] = useState('');
  const [genreFilter, setGenreFilter] = useState<'all' | 'metal' | 'hits' | 'calm'>(() => {
    const saved = localStorage.getItem('nordiccab_radio_genre');
    return saved === 'metal' || saved === 'hits' || saved === 'calm' ? saved : 'all';
  });
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(() => {
    return localStorage.getItem('nordiccab_radio_show_favs') === 'true';
  });

  // Custom stream form
  const [showAddForm, setShowAddForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customGenre, setCustomGenre] = useState('Eigen Stream');
  const [customFormError, setCustomFormError] = useState<string | null>(null);

  const [offlineKindFilter, setOfflineKindFilter] = useState<'all' | 'music' | 'sound'>(() => {
    const saved = localStorage.getItem('nordiccab_offline_kind');
    return saved === 'music' || saved === 'sound' ? saved : 'all';
  });

  useEffect(() => {
    localStorage.setItem('nordiccab_radio_genre', genreFilter);
  }, [genreFilter]);

  useEffect(() => {
    localStorage.setItem('nordiccab_radio_show_favs', String(showFavoritesOnly));
  }, [showFavoritesOnly]);

  useEffect(() => {
    localStorage.setItem('nordiccab_offline_kind', offlineKindFilter);
  }, [offlineKindFilter]);

  useEffect(() => {
    const hasSavedRadioCountry = Boolean(localStorage.getItem('nordiccab_radio_country'));
    if (
      !hasSavedRadioCountry &&
      activeCountry &&
      RADIO_COUNTRIES.includes(activeCountry) &&
      !showFavoritesOnly
    ) {
      setSelectedCountry(activeCountry);
    }
  }, [activeCountry, setSelectedCountry, showFavoritesOnly]);

  const stationsByCountry = useMemo(() => {
    const map = new Map<RadioCountry, typeof allStations>();
    RADIO_COUNTRIES.forEach((c) => map.set(c, []));
    allStations.forEach((st) => {
      const key = st.country as RadioCountry;
      const list = map.get(key);
      if (list) list.push(st);
    });
    return map;
  }, [allStations]);

  const favoriteStations = useMemo(
    () => allStations.filter((s) => favoriteIds.includes(s.id)),
    [allStations, favoriteIds]
  );

  const visibleStations = useMemo(() => {
    const q = stationSearch.trim().toLowerCase();
    let base = showFavoritesOnly
      ? favoriteStations
      : stationsByCountry.get(selectedCountry) ?? [];

    if (genreFilter === 'metal') {
      base = base.filter((s) =>
        /metal|rock|distortion|bruut|hell|metallica|wacken|hair|gothic|punk|blues rock|prog/i.test(
          `${s.name} ${s.genre}`
        )
      );
    } else if (genreFilter === 'hits') {
      base = base.filter((s) =>
        /pop|hits|dance|80|90|00|disco|club|top 40|non-stop/i.test(
          `${s.name} ${s.genre}`
        )
      );
    } else if (genreFilter === 'calm') {
      base = base.filter((s) =>
        /news|nieuws|classical|klassiek|jazz|chill|lounge|relax|ambient|information|talk|soft|easy/i.test(
          `${s.name} ${s.genre}`
        )
      );
    }

    if (!q) return base;
    return base.filter(
      (s) =>
        s.name.toLowerCase().includes(q) || s.genre.toLowerCase().includes(q)
    );
  }, [
    showFavoritesOnly,
    favoriteStations,
    stationsByCountry,
    selectedCountry,
    genreFilter,
    stationSearch,
  ]);

  const visiblePresets = useMemo(() => {
    if (offlineKindFilter === 'all') return OFFLINE_AUDIO_PRESETS;
    return OFFLINE_AUDIO_PRESETS.filter((p) => p.kind === offlineKindFilter);
  }, [offlineKindFilter]);

  const handleAddLocalFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    addLocalFiles(files);
    e.target.value = '';
  };

  const handleCreateCustomStation = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomFormError(null);
    const created = addCustomStation({
      name: customName,
      country: selectedCountry,
      genre: customGenre,
      streamUrl: customUrl,
    });
    if (!created) {
      setCustomFormError('Vul een naam en een geldige https:// stream-URL in.');
      return;
    }
    setCustomName('');
    setCustomUrl('');
    setShowAddForm(false);
    setShowFavoritesOnly(true);
    void selectStation(created.id);
  };

  const activeIsFavorite =
    mode === 'radio' && favoriteIds.includes(activeStation.id);

  return (
    <div className="space-y-6">
      {/* Big Truck-Cab Player Control Card */}
      <div className="rounded-2xl bg-slate-900 text-white border border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-800">
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                setMode('radio');
              }}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                mode === 'radio'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Webradio ({allStations.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                setMode('offline');
              }}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                mode === 'offline'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>Non-Stop Offline ({OFFLINE_AUDIO_PRESETS.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                setMode('local');
              }}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                mode === 'local'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <FileAudio className="w-3.5 h-3.5" />
              <span>Eigen MP3 ({localTracks.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Slaaptimer:</span>
            {[15, 30, 60].map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => setSleepMinutes(sleepMinutes === min ? null : min)}
                className={`min-h-[36px] px-2.5 rounded-lg font-mono cursor-pointer border ${
                  sleepMinutes === min
                    ? 'border-amber-500 text-amber-400 bg-amber-500/10'
                    : 'border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                {min}m
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="min-w-0">
            <div className="text-xs font-medium text-amber-400 flex items-center gap-2">
              <span>
                {mode === 'radio'
                  ? activeStation.frequencyNote
                  : mode === 'local'
                  ? '100% Offline opgeslagen · Blijft spelen bij wisselen tabblad'
                  : '100% Offline Non-Stop Engine · 0 MB data'}
              </span>
            </div>
            <div className="flex items-center gap-2.5 mt-1">
              <h2 className="text-2xl sm:text-3xl font-bold truncate">
                {currentTitle}
              </h2>
              {mode === 'radio' && (
                <button
                  type="button"
                  onClick={() => toggleFavorite(activeStation.id)}
                  className={`min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                    activeIsFavorite
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-slate-800 text-slate-400 hover:text-amber-300'
                  }`}
                  title={
                    activeIsFavorite
                      ? 'Verwijder uit favorieten'
                      : 'Opslaan als favoriete zender'
                  }
                >
                  <Star
                    className={`w-4 h-4 ${activeIsFavorite ? 'fill-amber-400' : ''}`}
                  />
                </button>
              )}
            </div>
            <p className="text-sm text-slate-400 mt-1">{currentSubtitle}</p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handlePrev(visibleStations, visiblePresets)}
              className="min-h-[52px] min-w-[52px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Vorige"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => void togglePlayback()}
              className="min-h-[60px] min-w-[60px] rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center justify-center cursor-pointer transition-colors shadow-lg"
              aria-label={isPlaying ? 'Pauzeren' : 'Afspelen'}
            >
              {isPlaying ? <Pause className="w-7 h-7" /> : <Play className="w-7 h-7 ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={() => handleNext(visibleStations, visiblePresets)}
              className="min-h-[52px] min-w-[52px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Volgende"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-800 flex items-center gap-3">
          <Volume2 className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Volume"
            className="w-full accent-amber-500 cursor-pointer"
          />
          <span className="font-mono text-xs text-slate-400 w-10 text-right tabular-nums">
            {Math.round(volume * 100)}%
          </span>
        </div>

        {streamStatusMsg && (
          <div className="mt-4 rounded-xl bg-amber-500/15 border border-amber-500/30 p-3 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>{streamStatusMsg}</span>
            <button
              type="button"
              onClick={() => void selectOfflinePreset(activePreset.id)}
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold cursor-pointer"
            >
              Start Non-Stop Offline Muziek
            </button>
          </div>
        )}

        {!isOnline && mode === 'radio' && (
          <div className="mt-4 rounded-xl bg-slate-800 p-3 text-xs text-amber-300 flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>
              Geen internetverbinding. Kies hieronder een Non-Stop Offline Muziek-kanaal of jouw opgeslagen MP3-bestanden om door te luisteren.
            </span>
          </div>
        )}
      </div>

      {/* Main Split: Country & Favorites Radio + Non-Stop Offline Music & Sounds */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Live Radio Stations + Favorites + Custom URL */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Radiozenders & Favorieten
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Blijft doorspelen als je naar Navigatie of andere tabbladen gaat
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-amber-500" />
              <span>Eigen zender</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleCreateCustomStation}
              className="rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/70 dark:bg-amber-950/20 p-3.5 space-y-2.5"
            >
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Eigen radio-stream toevoegen aan favorieten
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Naam (bijv. Tukker FM)"
                  className="min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
                  required
                />
                <input
                  type="url"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://... (MP3/AAC stream URL)"
                  className="min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white sm:col-span-2"
                  required
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={customGenre}
                  onChange={(e) => setCustomGenre(e.target.value)}
                  placeholder="Genre (bijv. Piraten / Rock)"
                  className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-4 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Opslaan & Afspelen
                </button>
              </div>
              {customFormError && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {customFormError}
                </p>
              )}
            </form>
          )}

          {/* Favorites + Country Filter Row */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setShowFavoritesOnly(true)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border flex items-center gap-1.5 transition-colors ${
                showFavoritesOnly
                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                  : 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  showFavoritesOnly ? 'fill-slate-950' : 'fill-amber-500 text-amber-500'
                }`}
              />
              <span>Favorieten ({favoriteStations.length})</span>
            </button>

            {RADIO_COUNTRIES.map((country) => {
              const count = stationsByCountry.get(country)?.length ?? 0;
              const active = !showFavoritesOnly && selectedCountry === country;
              return (
                <button
                  key={country}
                  type="button"
                  onClick={() => {
                    setShowFavoritesOnly(false);
                    setSelectedCountry(country);
                  }}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                    active
                      ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                      : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {country} ({count})
                </button>
              );
            })}
          </div>

          {/* Genre Filter Row + Search */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'Alle genres' },
                  { id: 'metal', label: 'Metal & Rock' },
                  { id: 'hits', label: 'Hits & Pop' },
                  { id: 'calm', label: 'Nieuws & Rustig' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGenreFilter(g.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                    genreFilter === g.id
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={stationSearch}
                onChange={(e) => setStationSearch(e.target.value)}
                placeholder={
                  showFavoritesOnly
                    ? 'Zoek in jouw favoriete zenders...'
                    : `Zoek zender of genre in ${selectedCountry} (bijv. Sky Radio, NPO Radio 2, KINK, Metal)...`
                }
                className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Station List */}
          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {visibleStations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {showFavoritesOnly
                  ? 'Nog geen favoriete radiozenders gekozen. Tik op het sterretje naast een zender om hem op te slaan.'
                  : 'Geen radiozenders gevonden voor deze filter of zoekterm.'}
              </div>
            ) : (
              visibleStations.map((station) => {
                const active = mode === 'radio' && stationId === station.id;
                const isFav = favoriteIds.includes(station.id);
                const isCustom = customStations.some((c) => c.id === station.id);
                return (
                  <div
                    key={station.id}
                    className={`w-full min-h-[56px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'border-amber-500 bg-amber-500/10 dark:bg-amber-500/15'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleFavorite(station.id)}
                      className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-400 hover:text-amber-500 cursor-pointer shrink-0"
                      aria-label={
                        isFav ? 'Verwijder uit favorieten' : 'Voeg toe aan favorieten'
                      }
                    >
                      <Star
                        className={`w-4 h-4 ${
                          isFav ? 'fill-amber-500 text-amber-500' : ''
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => void selectStation(station.id)}
                      className="flex-1 min-w-0 text-left flex items-center justify-between gap-3 cursor-pointer py-0.5"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                          {station.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {showFavoritesOnly ? `${station.country} · ` : ''}
                          {station.genre} · {station.frequencyNote}
                        </div>
                      </div>
                      <span className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                        {active && isPlaying ? 'Speelt nu' : 'Luister'}
                      </span>
                    </button>

                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => removeCustomStation(station.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
                        aria-label="Verwijder eigen zender"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Non-Stop Offline Music, Soundscapes & Persistent Offline MP3 */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Non-Stop Offline Muziek & Geluiden</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Werkt altijd zonder internet (ook in tunnels, Noorwegen & op de boot).
                </p>
              </div>
            </div>

            {/* Kind Filter + AutoMix Switch */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Alles (12)' },
                    { id: 'music', label: 'Muziek (6)' },
                    { id: 'sound', label: 'Slapen (6)' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setOfflineKindFilter(f.id)}
                    className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                      offlineKindFilter === f.id
                        ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setAutoMixNonStop((v) => !v)}
                className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer border ${
                  autoMixNonStop
                    ? 'border-emerald-500 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
                title="Wisselt bij muziek automatisch door naar het volgende kanaal"
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>Auto-Mix</span>
              </button>
            </div>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {visiblePresets.map((preset) => {
                const active = mode === 'offline' && offlineId === preset.id;
                const Icon = preset.kind === 'music' ? Music2 : Waves;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => void selectOfflinePreset(preset.id)}
                    className={`w-full min-h-[58px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      active
                        ? 'border-amber-500 bg-amber-500/10 dark:bg-amber-500/15'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                          {preset.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {preset.subtitle}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                      {active && isPlaying ? 'Speelt' : 'Start'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Persistent Offline MP3 Playlist stored in IndexedDB */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileAudio className="w-4 h-4 text-amber-500" />
                  <span>Eigen MP3 & Offline Afspeellijst</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Worden blijvend offline opgeslagen op dit toestel (ook na sluiten).
                </p>
              </div>
              <label className="min-h-[40px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                <span>Kies MP3-bestanden</span>
                <input
                  type="file"
                  accept="audio/*"
                  multiple
                  onChange={handleAddLocalFiles}
                  className="hidden"
                />
              </label>
            </div>

            {localTracks.length > 0 && (
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {localTracks.map((t, idx) => {
                  const active = mode === 'local' && localTrackIdx === idx;
                  return (
                    <div
                      key={t.id}
                      className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${
                        active
                          ? 'border-amber-500 bg-amber-500/10'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void playLocalTrack(idx)}
                        className="text-left text-xs font-medium text-slate-800 dark:text-slate-200 truncate flex-1 cursor-pointer"
                      >
                        {idx + 1}. {t.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeLocalTrack(t.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                        aria-label="Verwijder nummer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
