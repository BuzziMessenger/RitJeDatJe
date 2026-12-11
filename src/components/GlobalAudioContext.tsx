import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  OFFLINE_AUDIO_PRESETS,
  RADIO_COUNTRIES,
  RADIO_STATIONS,
  type OfflineAudioPreset,
  type RadioCountry,
} from '../data/radio';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { RadioStation } from '../types';

export type PlayerMode = 'radio' | 'offline' | 'local' | 'chart';

export interface LocalTrack {
  id: string;
  name: string;
  artist?: string;
  durationLabel?: string;
  sourceKey?: string;
  url: string;
}

export interface ChartPlayableTrack {
  id: string;
  title: string;
  artist: string;
  streamUrl: string;
  downloadUrl: string;
  durationLabel: string;
  sourceLabel: string;
}

interface StoredTrackRecord {
  id: string;
  name: string;
  artist?: string;
  durationLabel?: string;
  sourceKey?: string;
  blob: Blob;
  addedAt: number;
}

const DB_NAME = 'nordiccab_audio_db';
const STORE_NAME = 'tracks';

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB niet ondersteund'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbLoadTracks(): Promise<StoredTrackRecord[]> {
  try {
    const db = await openAudioDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () =>
        resolve(Array.isArray(req.result) ? (req.result as StoredTrackRecord[]) : []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function idbSaveTrack(rec: StoredTrackRecord): Promise<void> {
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(rec);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore storage limits
  }
}

async function idbDeleteTrack(id: string): Promise<void> {
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface GlobalAudioContextValue {
  mode: PlayerMode;
  setMode: (mode: PlayerMode) => void;
  selectedCountry: RadioCountry;
  setSelectedCountry: (c: RadioCountry) => void;
  stationId: string;
  offlineId: string;
  localTracks: LocalTrack[];
  localTrackIdx: number;
  isPlaying: boolean;
  hasStartedOnce: boolean;
  volume: number;
  setVolume: (v: number) => void;
  autoMixNonStop: boolean;
  setAutoMixNonStop: React.Dispatch<React.SetStateAction<boolean>>;
  sleepMinutes: number | null;
  setSleepMinutes: (min: number | null) => void;
  streamStatusMsg: string | null;
  setStreamStatusMsg: (msg: string | null) => void;
  allStations: RadioStation[];
  favoriteIds: string[];
  customStations: RadioStation[];
  activeStation: RadioStation;
  activePreset: OfflineAudioPreset;
  activeChartTrack: ChartPlayableTrack | null;
  currentTitle: string;
  currentSubtitle: string;
  selectStation: (id: string, autoTryCount?: number) => Promise<void>;
  selectOfflinePreset: (id: string) => Promise<void>;
  playLocalTrack: (idx: number) => Promise<void>;
  playChartTrack: (track: ChartPlayableTrack, queue?: ChartPlayableTrack[]) => Promise<void>;
  saveRemoteTrackOffline: (track: ChartPlayableTrack & { autoPlay?: boolean }) => Promise<boolean>;
  togglePlayback: () => Promise<void>;
  stopAllAudio: () => void;
  handleNext: (candidateStations?: RadioStation[], candidatePresets?: OfflineAudioPreset[]) => void;
  handlePrev: (candidateStations?: RadioStation[], candidatePresets?: OfflineAudioPreset[]) => void;
  toggleFavorite: (id: string) => void;
  addCustomStation: (input: {
    name: string;
    country: RadioCountry;
    genre: string;
    streamUrl: string;
  }) => RadioStation | null;
  removeCustomStation: (id: string) => void;
  addLocalFiles: (files: File[]) => void;
  removeLocalTrack: (id: string) => void;
}

const GlobalAudioContext = createContext<GlobalAudioContextValue | null>(null);

export const GlobalAudioProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const isOnline = useOnlineStatus();

  const [customStations, setCustomStations] = useState<RadioStation[]>(() => {
    const raw = readJsonStorage<RadioStation[]>('nordiccab_custom_stations', []);
    return Array.isArray(raw) ? raw : [];
  });

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    const raw = readJsonStorage<string[]>('nordiccab_radio_favorites', []);
    return Array.isArray(raw) ? raw : [];
  });

  const allStations = useMemo(
    () => [...customStations, ...RADIO_STATIONS],
    [customStations]
  );

  const [mode, setMode] = useState<PlayerMode>(() => {
    const saved = readJsonStorage<string>('nordiccab_audio_mode', '');
    if (saved === 'offline' || saved === 'local' || saved === 'radio') {
      if (!isOnline && saved === 'radio') return 'offline';
      return saved;
    }
    return isOnline ? 'radio' : 'offline';
  });
  const [selectedCountry, setSelectedCountry] = useState<RadioCountry>(() => {
    const saved = readJsonStorage<string>('nordiccab_radio_country', '');
    return RADIO_COUNTRIES.includes(saved as RadioCountry)
      ? (saved as RadioCountry)
      : 'Nederland';
  });
  const [stationId, setStationId] = useState<string>(
    () => readJsonStorage<string>('nordiccab_last_station', RADIO_STATIONS[0]?.id ?? '')
  );
  const [offlineId, setOfflineId] = useState<string>(() =>
    readJsonStorage<string>('nordiccab_offline_preset', OFFLINE_AUDIO_PRESETS[0].id)
  );
  const [autoMixNonStop, setAutoMixNonStop] = useState<boolean>(() =>
    readJsonStorage<boolean>('nordiccab_audio_automix', true)
  );
  const [localTracks, setLocalTracks] = useState<LocalTrack[]>([]);
  const [localTrackIdx, setLocalTrackIdx] = useState<number>(() =>
    readJsonStorage<number>('nordiccab_local_track_idx', 0)
  );
  const [activeChartTrack, setActiveChartTrack] = useState<ChartPlayableTrack | null>(null);
  const [chartQueue, setChartQueue] = useState<ChartPlayableTrack[]>([]);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hasStartedOnce, setHasStartedOnce] = useState<boolean>(() =>
    readJsonStorage<boolean>('nordiccab_audio_started', false)
  );
  const [volume, setVolume] = useState<number>(() =>
    readJsonStorage<number>('nordiccab_audio_volume', 0.8)
  );
  const [streamStatusMsg, setStreamStatusMsg] = useState<string | null>(null);
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const stepTimerRef = useRef<number | null>(null);
  const activeNodesRef = useRef<AudioNode[]>([]);
  const noiseSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const lfoOscRef = useRef<OscillatorNode | null>(null);
  const autoFailCountRef = useRef<number>(0);
  const localTracksRef = useRef<LocalTrack[]>([]);
  const chartQueueRef = useRef<ChartPlayableTrack[]>([]);

  useEffect(() => {
    chartQueueRef.current = chartQueue;
  }, [chartQueue]);

  useEffect(() => {
    localTracksRef.current = localTracks;
  }, [localTracks]);

  // Persist favorites, custom stations, last station, country, mode, offline preset & volume
  useEffect(() => {
    localStorage.setItem('nordiccab_radio_favorites', JSON.stringify(favoriteIds));
  }, [favoriteIds]);

  useEffect(() => {
    localStorage.setItem('nordiccab_custom_stations', JSON.stringify(customStations));
  }, [customStations]);

  useEffect(() => {
    localStorage.setItem('nordiccab_last_station', JSON.stringify(stationId));
  }, [stationId]);

  useEffect(() => {
    localStorage.setItem('nordiccab_radio_country', JSON.stringify(selectedCountry));
  }, [selectedCountry]);

  useEffect(() => {
    localStorage.setItem('nordiccab_audio_mode', JSON.stringify(mode));
  }, [mode]);

  useEffect(() => {
    localStorage.setItem('nordiccab_offline_preset', JSON.stringify(offlineId));
  }, [offlineId]);

  useEffect(() => {
    localStorage.setItem('nordiccab_audio_automix', JSON.stringify(autoMixNonStop));
  }, [autoMixNonStop]);

  useEffect(() => {
    localStorage.setItem('nordiccab_local_track_idx', JSON.stringify(localTrackIdx));
  }, [localTrackIdx]);

  useEffect(() => {
    localStorage.setItem('nordiccab_audio_started', JSON.stringify(hasStartedOnce));
  }, [hasStartedOnce]);

  useEffect(() => {
    localStorage.setItem('nordiccab_audio_volume', JSON.stringify(volume));
  }, [volume]);

  // Load saved offline MP3/audio tracks from IndexedDB on mount
  useEffect(() => {
    let active = true;
    void idbLoadTracks().then((records) => {
      if (!active || records.length === 0) return;
      const loaded: LocalTrack[] = records
        .sort((a, b) => a.addedAt - b.addedAt)
        .map((r) => ({
          id: r.id,
          name: r.name,
          artist: r.artist,
          durationLabel: r.durationLabel,
          sourceKey: r.sourceKey,
          url: URL.createObjectURL(r.blob),
        }));
      setLocalTracks(loaded);
    });
    return () => {
      active = false;
      localTracksRef.current.forEach((t) => URL.revokeObjectURL(t.url));
    };
  }, []);

  const stationsByCountry = useMemo(() => {
    const map = new Map<RadioCountry, RadioStation[]>();
    RADIO_COUNTRIES.forEach((c) => map.set(c, []));
    allStations.forEach((st) => {
      const key = st.country as RadioCountry;
      const list = map.get(key);
      if (list) list.push(st);
    });
    return map;
  }, [allStations]);

  const activeStation = useMemo(
    () => allStations.find((s) => s.id === stationId) ?? allStations[0],
    [allStations, stationId]
  );

  const activePreset = useMemo(
    () =>
      OFFLINE_AUDIO_PRESETS.find((p) => p.id === offlineId) ??
      OFFLINE_AUDIO_PRESETS[0],
    [offlineId]
  );

  const ensureAudioContext = useCallback(() => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  }, []);

  const stopSynth = useCallback(() => {
    if (stepTimerRef.current !== null) {
      window.clearInterval(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    if (noiseSourceRef.current) {
      try {
        noiseSourceRef.current.stop();
        noiseSourceRef.current.disconnect();
      } catch {
        // ignore
      }
      noiseSourceRef.current = null;
    }
    if (lfoOscRef.current) {
      try {
        lfoOscRef.current.stop();
        lfoOscRef.current.disconnect();
      } catch {
        // ignore
      }
      lfoOscRef.current = null;
    }
    activeNodesRef.current.forEach((n) => {
      try {
        n.disconnect();
      } catch {
        // ignore
      }
    });
    activeNodesRef.current = [];
  }, []);

  const startSynthPreset = useCallback(
    async (preset: OfflineAudioPreset) => {
      stopSynth();
      const ctx = ensureAudioContext();
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(14, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.005, ctx.currentTime);
      compressor.release.setValueAtTime(0.2, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(Math.max(0.05, volume * 0.82), ctx.currentTime);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);
      masterGainRef.current = masterGain;
      activeNodesRef.current.push(compressor);

      // Ambient Noise Bed (rain, sea, wind, sleep)
      if (preset.noiseLevel > 0) {
        const bufferSize = ctx.sampleRate * 3;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.03 * white) / 1.03;
          lastOut = data[i];
          data[i] *= 3.8;
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'lowpass';
        noiseFilter.frequency.setValueAtTime(preset.noiseFilterHz, ctx.currentTime);

        const noiseGain = ctx.createGain();
        const boostedNoise =
          preset.kind === 'sound'
            ? Math.min(0.65, preset.noiseLevel * 2.2)
            : Math.min(0.25, preset.noiseLevel * 1.4);
        noiseGain.gain.setValueAtTime(boostedNoise, ctx.currentTime);

        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(compressor);

        if (preset.waveLfoHz) {
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(preset.waveLfoHz, ctx.currentTime);
          lfoGain.gain.setValueAtTime(boostedNoise * 0.55, ctx.currentTime);
          lfo.connect(lfoGain);
          lfoGain.connect(noiseGain.gain);
          lfo.start();
          lfoOscRef.current = lfo;
          activeNodesRef.current.push(lfoGain);
        }

        noise.start();
        noiseSourceRef.current = noise;
        activeNodesRef.current.push(noiseFilter, noiseGain);
      }

      // Continuous Non-Stop Melodic & Rhythmic Engine
      const stepMs = Math.round((60 / preset.bpm / 2) * 1000);
      let step = 0;

      const triggerKick = (now: number) => {
        if (preset.kickLevel <= 0) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(125, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
        gain.gain.setValueAtTime(Math.min(0.55, preset.kickLevel * 1.5), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(gain);
        gain.connect(compressor);
        osc.start(now);
        osc.stop(now + 0.22);
      };

      const triggerHat = (now: number) => {
        if (preset.hatLevel <= 0) return;
        const len = Math.floor(ctx.sampleRate * 0.05);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(6200, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(Math.min(0.24, preset.hatLevel * 1.7), now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        src.connect(hp);
        hp.connect(g);
        g.connect(compressor);
        src.start(now);
      };

      const triggerNote = (
        freq: number,
        now: number,
        durationSec: number,
        amp: number,
        type: OscillatorType,
        cutoffHz: number
      ) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(cutoffHz, now);
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(200, cutoffHz * 0.45),
          now + durationSec
        );
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(amp, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(compressor);
        osc.start(now);
        osc.stop(now + durationSec + 0.04);
      };

      const triggerCrackle = (now: number) => {
        if (!preset.crackleLevel || Math.random() > 0.35) return;
        const len = Math.floor(ctx.sampleRate * 0.02);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2200 + Math.random() * 1400, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(
          Math.min(0.4, preset.crackleLevel * 1.8) * (0.4 + Math.random() * 0.6),
          now
        );
        src.connect(bp);
        bp.connect(g);
        g.connect(compressor);
        src.start(now);
      };

      const runStep = () => {
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
        const now = ctx.currentTime;
        const bar = Math.floor(step / 8);
        const beatInBar = step % 8;

        if (preset.kind === 'sound') {
          if (beatInBar === 0 && preset.chords.length > 0) {
            const chord = preset.chords[bar % preset.chords.length];
            chord.forEach((f) =>
              triggerNote(f, now, (stepMs / 1000) * 8.5, 0.09, preset.waveform, 420)
            );
          }
          triggerCrackle(now);
          step++;
          return;
        }

        const chord = preset.chords[bar % preset.chords.length];
        const bass = preset.bassNotes[bar % preset.bassNotes.length];

        if (beatInBar === 0 && chord) {
          chord.forEach((f) =>
            triggerNote(
              f,
              now,
              (stepMs / 1000) * 7.6,
              0.12,
              preset.waveform === 'sawtooth' ? 'triangle' : preset.waveform,
              1300
            )
          );
        }

        if (bass && (beatInBar % 2 === 0 || preset.bpm >= 110)) {
          const bassAmp = beatInBar % 2 === 0 ? 0.25 : 0.16;
          triggerNote(
            beatInBar === 6 ? bass * 1.122 : bass,
            now,
            (stepMs / 1000) * 1.4,
            bassAmp,
            preset.waveform === 'sine' ? 'triangle' : preset.waveform,
            720
          );
        }

        if (preset.leadScale.length > 0) {
          const patternMask = bar % 4 === 3 ? [0, 2, 3, 5, 7] : [0, 2, 4, 6];
          if (patternMask.includes(beatInBar)) {
            const noteIdx =
              (bar * 3 + beatInBar * 2 + (bar % 2)) % preset.leadScale.length;
            const leadFreq = preset.leadScale[noteIdx];
            triggerNote(
              leadFreq,
              now,
              (stepMs / 1000) * 2.2,
              0.17,
              preset.waveform,
              2400
            );
          }
        }

        if (preset.bpm >= 115) {
          if (beatInBar % 2 === 0) triggerKick(now);
          if (beatInBar % 2 === 1) triggerHat(now);
        } else {
          if (beatInBar === 0 || beatInBar === 4) triggerKick(now);
          if (beatInBar % 2 === 1) triggerHat(now);
        }

        step++;
      };

      runStep();
      stepTimerRef.current = window.setInterval(runStep, stepMs);
    },
    [ensureAudioContext, stopSynth, volume]
  );

  // Sync volume immediately
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        Math.max(0.02, volume * 0.82),
        audioCtxRef.current.currentTime,
        0.04
      );
    }
  }, [volume]);

  // Auto-Mix Non-Stop offline music channels every 3 minutes
  useEffect(() => {
    if (
      !isPlaying ||
      mode !== 'offline' ||
      !autoMixNonStop ||
      activePreset.kind !== 'music'
    ) {
      return;
    }
    const musicChannels = OFFLINE_AUDIO_PRESETS.filter((p) => p.kind === 'music');
    const timer = window.setTimeout(() => {
      const idx = musicChannels.findIndex((p) => p.id === activePreset.id);
      const next = musicChannels[(idx + 1) % musicChannels.length];
      if (next) {
        setOfflineId(next.id);
        void startSynthPreset(next);
      }
    }, 180_000);
    return () => window.clearTimeout(timer);
  }, [isPlaying, mode, autoMixNonStop, activePreset, startSynthPreset]);

  // Sleep timer
  useEffect(() => {
    if (sleepMinutes === null || !isPlaying) return;
    const timer = window.setTimeout(() => {
      setIsPlaying(false);
      audioRef.current?.pause();
      stopSynth();
      setSleepMinutes(null);
    }, sleepMinutes * 60 * 1000);
    return () => window.clearTimeout(timer);
  }, [sleepMinutes, isPlaying, stopSynth]);

  // Cleanup only when entire app unmounts
  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      stopSynth();
    };
  }, [stopSynth]);

  const selectOfflinePreset = useCallback(
    async (id: string) => {
      ensureAudioContext();
      const preset =
        OFFLINE_AUDIO_PRESETS.find((p) => p.id === id) ?? OFFLINE_AUDIO_PRESETS[0];
      setOfflineId(preset.id);
      setMode('offline');
      setStreamStatusMsg(null);
      setHasStartedOnce(true);
      audioRef.current?.pause();
      await startSynthPreset(preset);
      setIsPlaying(true);
    },
    [ensureAudioContext, startSynthPreset]
  );

  const selectStation = useCallback(
    async (id: string, autoTryCount = 0) => {
      const station = allStations.find((s) => s.id === id);
      if (!station) return;
      setStationId(station.id);
      setSelectedCountry(station.country as RadioCountry);
      setMode('radio');
      setStreamStatusMsg(null);
      setHasStartedOnce(true);
      stopSynth();

      if (!isOnline) {
        setMode('offline');
        setStreamStatusMsg(
          'Geen internetverbinding. Automatisch overgeschakeld naar Non-Stop Offline Cabine-Muziek.'
        );
        await startSynthPreset(activePreset);
        setIsPlaying(true);
        return;
      }

      if (audioRef.current) {
        autoFailCountRef.current = autoTryCount;
        audioRef.current.src = station.streamUrl;
        audioRef.current.volume = volume;
        audioRef.current.load();
        try {
          await audioRef.current.play();
          setIsPlaying(true);
          autoFailCountRef.current = 0;
        } catch {
          if (autoTryCount < 2) {
            const countryList =
              stationsByCountry.get(station.country as RadioCountry) ?? allStations;
            const curIdx = countryList.findIndex((s) => s.id === station.id);
            const nextSt = countryList[(curIdx + 1) % countryList.length];
            if (nextSt && nextSt.id !== station.id) {
              setStreamStatusMsg(
                `${station.name} reageert niet — schakelt door naar ${nextSt.name}...`
              );
              void selectStation(nextSt.id, autoTryCount + 1);
              return;
            }
          }
          setStreamStatusMsg(
            `Kan ${station.name} nu niet openen. Kies een andere zender of start Non-Stop Offline Muziek.`
          );
          setIsPlaying(false);
        }
      }
    },
    [
      activePreset,
      allStations,
      isOnline,
      startSynthPreset,
      stationsByCountry,
      stopSynth,
      volume,
    ]
  );

  const playLocalTrack = useCallback(
    async (idx: number) => {
      const tracks = localTracksRef.current;
      if (tracks.length === 0) return;
      const safeIdx = ((idx % tracks.length) + tracks.length) % tracks.length;
      const track = tracks[safeIdx];
      setLocalTrackIdx(safeIdx);
      setMode('local');
      setStreamStatusMsg(null);
      setHasStartedOnce(true);
      stopSynth();
      if (audioRef.current) {
        audioRef.current.src = track.url;
        audioRef.current.volume = volume;
        audioRef.current.load();
        try {
          await audioRef.current.play();
          setIsPlaying(true);
        } catch {
          setStreamStatusMsg(`Kon offline nummer "${track.name}" niet afspelen.`);
          setIsPlaying(false);
        }
      }
    },
    [stopSynth, volume]
  );

  const playChartTrack = useCallback(
    async (track: ChartPlayableTrack, queue?: ChartPlayableTrack[]) => {
      if (queue && queue.length > 0) {
        setChartQueue(queue);
      }
      setActiveChartTrack(track);
      setMode('chart');
      setStreamStatusMsg(null);
      setHasStartedOnce(true);
      stopSynth();
      if (audioRef.current) {
        audioRef.current.src = track.streamUrl;
        audioRef.current.volume = volume;
        audioRef.current.load();
        try {
          await audioRef.current.play();
          setIsPlaying(true);
        } catch {
          setStreamStatusMsg(`Kon "${track.title}" nu niet streamen. Sla op voor offline of kies een ander nummer.`);
          setIsPlaying(false);
        }
      }
    },
    [stopSynth, volume]
  );

  const saveRemoteTrackOffline = useCallback(
    async (track: ChartPlayableTrack & { autoPlay?: boolean }): Promise<boolean> => {
      const existingIdx = localTracksRef.current.findIndex(
        (t) => t.sourceKey === track.id
      );
      if (existingIdx !== -1) {
        if (track.autoPlay) {
          await playLocalTrack(existingIdx);
        }
        return true;
      }

      try {
        const resp = await fetch(track.downloadUrl);
        if (!resp.ok) return false;
        const blob = await resp.blob();
        if (blob.size < 2048) return false;

        const id = `chart-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const displayName = `${track.title} — ${track.artist}`;
        await idbSaveTrack({
          id,
          name: displayName,
          artist: track.artist,
          durationLabel: track.durationLabel,
          sourceKey: track.id,
          blob,
          addedAt: Date.now(),
        });

        const nextTrack: LocalTrack = {
          id,
          name: displayName,
          artist: track.artist,
          durationLabel: track.durationLabel,
          sourceKey: track.id,
          url: URL.createObjectURL(blob),
        };

        const targetIdx = localTracksRef.current.length;
        setLocalTracks((prev) => {
          const next = [...prev, nextTrack];
          localTracksRef.current = next;
          return next;
        });

        if (track.autoPlay) {
          window.setTimeout(() => {
            void playLocalTrack(targetIdx);
          }, 40);
        }
        return true;
      } catch {
        return false;
      }
    },
    [playLocalTrack]
  );

  const togglePlayback = useCallback(async () => {
    setStreamStatusMsg(null);
    if (isPlaying) {
      audioRef.current?.pause();
      stopSynth();
      setIsPlaying(false);
      return;
    }

    if (mode === 'offline' || (!isOnline && mode === 'radio')) {
      ensureAudioContext();
      if (!isOnline && mode === 'radio') setMode('offline');
      setHasStartedOnce(true);
      await startSynthPreset(activePreset);
      setIsPlaying(true);
      return;
    }

    if (mode === 'local') {
      await playLocalTrack(localTrackIdx);
      return;
    }

    if (mode === 'chart' && activeChartTrack) {
      await playChartTrack(activeChartTrack);
      return;
    }

    await selectStation(activeStation.id);
  }, [
    activeChartTrack,
    activePreset,
    activeStation.id,
    ensureAudioContext,
    isOnline,
    isPlaying,
    localTrackIdx,
    mode,
    playChartTrack,
    playLocalTrack,
    selectStation,
    startSynthPreset,
    stopSynth,
  ]);

  const stopAllAudio = useCallback(() => {
    audioRef.current?.pause();
    stopSynth();
    setIsPlaying(false);
  }, [stopSynth]);

  const handleNext = useCallback(
    (
      candidateStations?: RadioStation[],
      candidatePresets?: OfflineAudioPreset[]
    ) => {
      if (mode === 'radio') {
        const list =
          candidateStations && candidateStations.length > 0
            ? candidateStations
            : allStations;
        const idx = list.findIndex((s) => s.id === activeStation.id);
        const next = list[(idx + 1) % list.length];
        if (next) void selectStation(next.id);
      } else if (mode === 'chart' && chartQueueRef.current.length > 0) {
        const q = chartQueueRef.current;
        const idx = activeChartTrack
          ? q.findIndex((t) => t.id === activeChartTrack.id)
          : -1;
        const next = q[(idx + 1) % q.length];
        if (next) void playChartTrack(next);
      } else if (mode === 'local' && localTracks.length > 0) {
        void playLocalTrack(localTrackIdx + 1);
      } else {
        const list =
          candidatePresets && candidatePresets.length > 0
            ? candidatePresets
            : OFFLINE_AUDIO_PRESETS;
        const idx = list.findIndex((p) => p.id === activePreset.id);
        const next = list[(idx + 1) % list.length];
        if (next) void selectOfflinePreset(next.id);
      }
    },
    [
      activeChartTrack,
      activePreset.id,
      activeStation.id,
      allStations,
      localTrackIdx,
      localTracks.length,
      mode,
      playChartTrack,
      playLocalTrack,
      selectOfflinePreset,
      selectStation,
    ]
  );

  const handlePrev = useCallback(
    (
      candidateStations?: RadioStation[],
      candidatePresets?: OfflineAudioPreset[]
    ) => {
      if (mode === 'radio') {
        const list =
          candidateStations && candidateStations.length > 0
            ? candidateStations
            : allStations;
        const idx = list.findIndex((s) => s.id === activeStation.id);
        const prev = list[(idx - 1 + list.length) % list.length];
        if (prev) void selectStation(prev.id);
      } else if (mode === 'chart' && chartQueueRef.current.length > 0) {
        const q = chartQueueRef.current;
        const idx = activeChartTrack
          ? q.findIndex((t) => t.id === activeChartTrack.id)
          : 0;
        const prev = q[(idx - 1 + q.length) % q.length];
        if (prev) void playChartTrack(prev);
      } else if (mode === 'local' && localTracks.length > 0) {
        void playLocalTrack(localTrackIdx - 1);
      } else {
        const list =
          candidatePresets && candidatePresets.length > 0
            ? candidatePresets
            : OFFLINE_AUDIO_PRESETS;
        const idx = list.findIndex((p) => p.id === activePreset.id);
        const prev = list[(idx - 1 + list.length) % list.length];
        if (prev) void selectOfflinePreset(prev.id);
      }
    },
    [
      activeChartTrack,
      activePreset.id,
      activeStation.id,
      allStations,
      localTrackIdx,
      localTracks.length,
      mode,
      playChartTrack,
      playLocalTrack,
      selectOfflinePreset,
      selectStation,
    ]
  );

  const toggleFavorite = useCallback((id: string) => {
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]
    );
  }, []);

  const addCustomStation = useCallback(
    (input: {
      name: string;
      country: RadioCountry;
      genre: string;
      streamUrl: string;
    }): RadioStation | null => {
      const cleanName = input.name.trim();
      const cleanUrl = input.streamUrl.trim();
      if (!cleanName || !/^https?:\/\/.+/i.test(cleanUrl)) return null;
      const created: RadioStation = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        country: input.country,
        genre: input.genre.trim() || 'Eigen Radiozender',
        streamUrl: cleanUrl,
        frequencyNote: 'Eigen stream · Favoriet',
      };
      setCustomStations((prev) => [created, ...prev]);
      setFavoriteIds((prev) => [created.id, ...prev]);
      return created;
    },
    []
  );

  const removeCustomStation = useCallback((id: string) => {
    setCustomStations((prev) => prev.filter((s) => s.id !== id));
    setFavoriteIds((prev) => prev.filter((fid) => fid !== id));
  }, []);

  const addLocalFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0) return;
      const startIdx = localTracksRef.current.length;
      const added: LocalTrack[] = files.map((file) => {
        const id = `mp3-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const name = file.name.replace(/\.[^.]+$/, '');
        void idbSaveTrack({ id, name, blob: file, addedAt: Date.now() });
        return {
          id,
          name,
          url: URL.createObjectURL(file),
        };
      });
      setLocalTracks((prev) => [...prev, ...added]);
      window.setTimeout(() => {
        void playLocalTrack(startIdx);
      }, 40);
    },
    [playLocalTrack]
  );

  const removeLocalTrack = useCallback((id: string) => {
    void idbDeleteTrack(id);
    setLocalTracks((prev) => {
      const target = prev.find((t) => t.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((t) => t.id !== id);
    });
  }, []);

  const currentTitle =
    mode === 'radio'
      ? activeStation.name
      : mode === 'chart'
      ? activeChartTrack?.title ?? 'Top 40 Hitlijst'
      : mode === 'local'
      ? localTracks[localTrackIdx]?.name ?? 'Eigen Offline Muziek'
      : activePreset.title;

  const currentSubtitle =
    mode === 'radio'
      ? `${activeStation.country} · ${activeStation.genre}`
      : mode === 'chart'
      ? `${activeChartTrack?.artist ?? ''} · ${activeChartTrack?.sourceLabel ?? 'Hitlijst'}`
      : mode === 'local'
      ? `Track ${localTrackIdx + 1} van ${localTracks.length}${
          localTracks[localTrackIdx]?.durationLabel
            ? ` · ${localTracks[localTrackIdx]?.durationLabel}`
            : ''
        } · 100% Offline opgeslagen`
      : activePreset.subtitle;

  // Lock-screen & Truck Bluetooth steering-wheel controls (Media Session API)
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTitle,
      artist:
        mode === 'radio'
          ? currentSubtitle
          : mode === 'chart'
          ? activeChartTrack?.artist ?? 'Top 40 Hitlijst'
          : mode === 'local'
          ? 'Offline Nummers Afspeellijst'
          : 'NordicCab Non-Stop Offline Audio',
      album: 'NordicCab Cabine Audio',
    });
    navigator.mediaSession.setActionHandler('play', () => void togglePlayback());
    navigator.mediaSession.setActionHandler('pause', () => void togglePlayback());
    navigator.mediaSession.setActionHandler('nexttrack', () => handleNext());
    navigator.mediaSession.setActionHandler('previoustrack', () => handlePrev());
  }, [
    activeChartTrack?.artist,
    currentTitle,
    currentSubtitle,
    handleNext,
    handlePrev,
    mode,
    togglePlayback,
  ]);

  return (
    <GlobalAudioContext.Provider
      value={{
        mode,
        setMode,
        selectedCountry,
        setSelectedCountry,
        stationId,
        offlineId,
        localTracks,
        localTrackIdx,
        isPlaying,
        hasStartedOnce,
        volume,
        setVolume,
        autoMixNonStop,
        setAutoMixNonStop,
        sleepMinutes,
        setSleepMinutes,
        streamStatusMsg,
        setStreamStatusMsg,
        allStations,
        favoriteIds,
        customStations,
        activeStation,
        activePreset,
        activeChartTrack,
        currentTitle,
        currentSubtitle,
        selectStation,
        selectOfflinePreset,
        playLocalTrack,
        playChartTrack,
        saveRemoteTrackOffline,
        togglePlayback,
        stopAllAudio,
        handleNext,
        handlePrev,
        toggleFavorite,
        addCustomStation,
        removeCustomStation,
        addLocalFiles,
        removeLocalTrack,
      }}
    >
      {/* Persistent Audio Element mounted permanently across all tabs */}
      <audio
        ref={audioRef}
        preload="none"
        onEnded={() => {
          if (mode === 'local' && localTracks.length > 0) {
            void playLocalTrack(localTrackIdx + 1);
          } else if (mode === 'chart' && chartQueueRef.current.length > 0) {
            const q = chartQueueRef.current;
            const idx = activeChartTrack
              ? q.findIndex((t) => t.id === activeChartTrack.id)
              : -1;
            const next = q[(idx + 1) % q.length];
            if (next) void playChartTrack(next);
          }
        }}
        onError={() => {
          if (mode === 'radio' && isPlaying && autoFailCountRef.current < 2) {
            const list =
              stationsByCountry.get(activeStation.country as RadioCountry) ??
              allStations;
            const curIdx = list.findIndex((s) => s.id === activeStation.id);
            const nextSt = list[(curIdx + 1) % list.length];
            if (nextSt && nextSt.id !== activeStation.id) {
              void selectStation(nextSt.id, autoFailCountRef.current + 1);
            }
          }
        }}
      />
      {children}
    </GlobalAudioContext.Provider>
  );
};

export function useGlobalAudio(): GlobalAudioContextValue {
  const ctx = useContext(GlobalAudioContext);
  if (!ctx) {
    throw new Error('useGlobalAudio must be used inside GlobalAudioProvider');
  }
  return ctx;
}
