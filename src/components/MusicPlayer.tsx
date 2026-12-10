import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FileAudio,
  Headphones,
  Music2,
  Pause,
  Play,
  Radio,
  Repeat,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Volume2,
  Waves,
  WifiOff,
} from 'lucide-react';
import {
  OFFLINE_AUDIO_PRESETS,
  RADIO_COUNTRIES,
  RADIO_STATIONS,
  type OfflineAudioPreset,
  type RadioCountry,
} from '../data/radio';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { DriverCountry } from '../types';

interface LocalTrack {
  id: string;
  name: string;
  url: string;
}

type PlayerMode = 'radio' | 'offline' | 'local';

interface MusicPlayerProps {
  activeCountry?: DriverCountry;
}

export const MusicPlayer: React.FC<MusicPlayerProps> = ({ activeCountry }) => {
  const isOnline = useOnlineStatus();
  const [mode, setMode] = useState<PlayerMode>(isOnline ? 'radio' : 'offline');
  const [selectedCountry, setSelectedCountry] = useState<RadioCountry>(
    (activeCountry as RadioCountry) || 'Nederland'
  );
  const [stationSearch, setStationSearch] = useState('');
  const [stationId, setStationId] = useState<string>(RADIO_STATIONS[0]?.id ?? '');

  const [offlineKindFilter, setOfflineKindFilter] = useState<'all' | 'music' | 'sound'>('all');
  const [offlineId, setOfflineId] = useState<string>(OFFLINE_AUDIO_PRESETS[0].id);
  const [autoMixNonStop, setAutoMixNonStop] = useState<boolean>(true);

  const [localTracks, setLocalTracks] = useState<LocalTrack[]>([]);
  const [localTrackIdx, setLocalTrackIdx] = useState<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.75);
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

  useEffect(() => {
    localTracksRef.current = localTracks;
  }, [localTracks]);

  useEffect(() => {
    if (activeCountry && RADIO_COUNTRIES.includes(activeCountry)) {
      setSelectedCountry(activeCountry);
    }
  }, [activeCountry]);

  const stationsByCountry = useMemo(() => {
    const map = new Map<RadioCountry, typeof RADIO_STATIONS>();
    RADIO_COUNTRIES.forEach((c) => map.set(c, []));
    RADIO_STATIONS.forEach((st) => {
      const key = st.country as RadioCountry;
      const list = map.get(key);
      if (list) list.push(st);
    });
    return map;
  }, []);

  const visibleStations = useMemo(() => {
    const q = stationSearch.trim().toLowerCase();
    const base = stationsByCountry.get(selectedCountry) ?? [];
    if (!q) return base;
    return base.filter(
      (s) =>
        s.name.toLowerCase().includes(q) || s.genre.toLowerCase().includes(q)
    );
  }, [stationsByCountry, selectedCountry, stationSearch]);

  const activeStation = useMemo(
    () =>
      RADIO_STATIONS.find((s) => s.id === stationId) ??
      visibleStations[0] ??
      RADIO_STATIONS[0],
    [stationId, visibleStations]
  );

  const activePreset = useMemo(
    () =>
      OFFLINE_AUDIO_PRESETS.find((p) => p.id === offlineId) ??
      OFFLINE_AUDIO_PRESETS[0],
    [offlineId]
  );

  const visiblePresets = useMemo(() => {
    if (offlineKindFilter === 'all') return OFFLINE_AUDIO_PRESETS;
    return OFFLINE_AUDIO_PRESETS.filter((p) => p.kind === offlineKindFilter);
  }, [offlineKindFilter]);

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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const masterGain = ctx.createGain();
      masterGain.gain.value = volume * 0.42;
      masterGain.connect(ctx.destination);
      masterGainRef.current = masterGain;

      // Ambient Noise Bed (Brown/Pink filtered for rain, sea, wind, sleep)
      if (preset.noiseLevel > 0) {
        const bufferSize = ctx.sampleRate * 3;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.025 * white) / 1.025;
          lastOut = data[i];
          data[i] *= 3.4;
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'lowpass';
        noiseFilter.frequency.value = preset.noiseFilterHz;

        const noiseGain = ctx.createGain();
        noiseGain.gain.value = preset.noiseLevel;

        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(masterGain);

        if (preset.waveLfoHz) {
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          lfo.type = 'sine';
          lfo.frequency.value = preset.waveLfoHz;
          lfoGain.gain.value = preset.noiseLevel * 0.55;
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
      const stepMs = Math.round((60 / preset.bpm / 2) * 1000); // 8th-note grid
      let step = 0;

      const triggerKick = (now: number) => {
        if (preset.kickLevel <= 0) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(115, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        gain.gain.setValueAtTime(preset.kickLevel, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.2);
      };

      const triggerHat = (now: number) => {
        if (preset.hatLevel <= 0) return;
        const len = Math.floor(ctx.sampleRate * 0.045);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 6500;
        const g = ctx.createGain();
        g.gain.setValueAtTime(preset.hatLevel, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        src.connect(hp);
        hp.connect(g);
        g.connect(masterGain);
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
          Math.max(180, cutoffHz * 0.45),
          now + durationSec
        );
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(amp, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        osc.start(now);
        osc.stop(now + durationSec + 0.03);
      };

      const triggerCrackle = (now: number) => {
        if (!preset.crackleLevel || Math.random() > 0.35) return;
        const len = Math.floor(ctx.sampleRate * 0.018);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2200 + Math.random() * 1400;
        const g = ctx.createGain();
        g.gain.value = preset.crackleLevel * (0.4 + Math.random() * 0.6);
        src.connect(bp);
        bp.connect(g);
        g.connect(masterGain);
        src.start(now);
      };

      const runStep = () => {
        const now = ctx.currentTime;
        const bar = Math.floor(step / 8);
        const beatInBar = step % 8;

        // Ambient soundscape pulse / fireplace
        if (preset.kind === 'sound') {
          if (beatInBar === 0 && preset.chords.length > 0) {
            const chord = preset.chords[bar % preset.chords.length];
            chord.forEach((f) =>
              triggerNote(f, now, (stepMs / 1000) * 8.5, 0.045, preset.waveform, 360)
            );
          }
          triggerCrackle(now);
          step++;
          return;
        }

        // Non-stop Music Sequencer
        const chord = preset.chords[bar % preset.chords.length];
        const bass = preset.bassNotes[bar % preset.bassNotes.length];

        // Warm chord pad on beat 1
        if (beatInBar === 0 && chord) {
          chord.forEach((f) =>
            triggerNote(
              f,
              now,
              (stepMs / 1000) * 7.6,
              0.055,
              preset.waveform === 'sawtooth' ? 'triangle' : preset.waveform,
              1100
            )
          );
        }

        // Pulsing or walking bassline
        if (bass && (beatInBar % 2 === 0 || preset.bpm >= 110)) {
          const bassAmp = beatInBar % 2 === 0 ? 0.14 : 0.085;
          triggerNote(
            beatInBar === 6 ? bass * 1.122 : bass,
            now,
            (stepMs / 1000) * 1.4,
            bassAmp,
            preset.waveform === 'sine' ? 'triangle' : preset.waveform,
            620
          );
        }

        // Evolving melodic lead from scale (subtle variation across bars)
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
              0.085,
              preset.waveform,
              2100
            );
          }
        }

        // Kick & Hat groove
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
    [stopSynth, volume]
  );

  // Sync volume slider immediately
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = volume * 0.42;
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

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      stopSynth();
      localTracksRef.current.forEach((t) => URL.revokeObjectURL(t.url));
    };
  }, [stopSynth]);

  const selectStation = useCallback(
    async (id: string, autoTryCount = 0) => {
      const station = RADIO_STATIONS.find((s) => s.id === id);
      if (!station) return;
      setStationId(station.id);
      setSelectedCountry(station.country as RadioCountry);
      setMode('radio');
      setStreamStatusMsg(null);
      stopSynth();

      if (!isOnline) {
        setMode('offline');
        setStreamStatusMsg(
          'Je bent offline. Overgeschakeld naar Non-Stop Offline Cabine-Muziek.'
        );
        await startSynthPreset(activePreset);
        setIsPlaying(true);
        return;
      }

      if (audioRef.current) {
        autoFailCountRef.current = autoTryCount;
        audioRef.current.src = station.streamUrl;
        audioRef.current.load();
        try {
          await audioRef.current.play();
          setIsPlaying(true);
          autoFailCountRef.current = 0;
        } catch {
          if (autoTryCount < 2) {
            const countryList =
              stationsByCountry.get(station.country as RadioCountry) ?? RADIO_STATIONS;
            const curIdx = countryList.findIndex((s) => s.id === station.id);
            const nextSt = countryList[(curIdx + 1) % countryList.length];
            if (nextSt && nextSt.id !== station.id) {
              setStreamStatusMsg(
                `${station.name} blokkeert of reageert niet — schakelt door naar ${nextSt.name}...`
              );
              void selectStation(nextSt.id, autoTryCount + 1);
              return;
            }
          }
          setStreamStatusMsg(
            `Kan ${station.name} nu niet openen op dit netwerk. Kies een andere zender of start Non-Stop Offline Muziek.`
          );
          setIsPlaying(false);
        }
      }
    },
    [activePreset, isOnline, startSynthPreset, stationsByCountry, stopSynth]
  );

  const selectOfflinePreset = useCallback(
    async (id: string) => {
      const preset =
        OFFLINE_AUDIO_PRESETS.find((p) => p.id === id) ?? OFFLINE_AUDIO_PRESETS[0];
      setOfflineId(preset.id);
      setMode('offline');
      setStreamStatusMsg(null);
      audioRef.current?.pause();
      await startSynthPreset(preset);
      setIsPlaying(true);
    },
    [startSynthPreset]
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
      stopSynth();
      if (audioRef.current) {
        audioRef.current.src = track.url;
        audioRef.current.load();
        try {
          await audioRef.current.play();
          setIsPlaying(true);
        } catch {
          setStreamStatusMsg(`Kon lokaal audiobestand "${track.name}" niet afspelen.`);
          setIsPlaying(false);
        }
      }
    },
    [stopSynth]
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
      if (!isOnline && mode === 'radio') setMode('offline');
      await startSynthPreset(activePreset);
      setIsPlaying(true);
      return;
    }

    if (mode === 'local') {
      await playLocalTrack(localTrackIdx);
      return;
    }

    await selectStation(activeStation.id);
  }, [
    activePreset,
    activeStation.id,
    isOnline,
    isPlaying,
    localTrackIdx,
    mode,
    playLocalTrack,
    selectStation,
    startSynthPreset,
    stopSynth,
  ]);

  const handleNext = useCallback(() => {
    if (mode === 'radio') {
      const list = visibleStations.length > 0 ? visibleStations : RADIO_STATIONS;
      const idx = list.findIndex((s) => s.id === activeStation.id);
      const next = list[(idx + 1) % list.length];
      if (next) void selectStation(next.id);
    } else if (mode === 'local' && localTracks.length > 0) {
      void playLocalTrack(localTrackIdx + 1);
    } else {
      const list = visiblePresets.length > 0 ? visiblePresets : OFFLINE_AUDIO_PRESETS;
      const idx = list.findIndex((p) => p.id === activePreset.id);
      const next = list[(idx + 1) % list.length];
      if (next) void selectOfflinePreset(next.id);
    }
  }, [
    activePreset.id,
    activeStation.id,
    localTrackIdx,
    localTracks.length,
    mode,
    playLocalTrack,
    selectOfflinePreset,
    selectStation,
    visiblePresets,
    visibleStations,
  ]);

  const handlePrev = useCallback(() => {
    if (mode === 'radio') {
      const list = visibleStations.length > 0 ? visibleStations : RADIO_STATIONS;
      const idx = list.findIndex((s) => s.id === activeStation.id);
      const prev = list[(idx - 1 + list.length) % list.length];
      if (prev) void selectStation(prev.id);
    } else if (mode === 'local' && localTracks.length > 0) {
      void playLocalTrack(localTrackIdx - 1);
    } else {
      const list = visiblePresets.length > 0 ? visiblePresets : OFFLINE_AUDIO_PRESETS;
      const idx = list.findIndex((p) => p.id === activePreset.id);
      const prev = list[(idx - 1 + list.length) % list.length];
      if (prev) void selectOfflinePreset(prev.id);
    }
  }, [
    activePreset.id,
    activeStation.id,
    localTrackIdx,
    localTracks.length,
    mode,
    playLocalTrack,
    selectOfflinePreset,
    selectStation,
    visiblePresets,
    visibleStations,
  ]);

  // Lock-screen & Truck Bluetooth steering-wheel controls (Media Session API)
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const title =
      mode === 'radio'
        ? activeStation.name
        : mode === 'local'
        ? localTracks[localTrackIdx]?.name ?? 'Eigen Offline Muziek'
        : activePreset.title;
    const artist =
      mode === 'radio'
        ? `${activeStation.country} · ${activeStation.genre}`
        : mode === 'local'
        ? 'Offline MP3 Afspeellijst'
        : 'NordicCab Non-Stop Offline Audio';

    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist,
      album: 'NordicCab Cabine Audio',
    });
    navigator.mediaSession.setActionHandler('play', () => void togglePlayback());
    navigator.mediaSession.setActionHandler('pause', () => void togglePlayback());
    navigator.mediaSession.setActionHandler('nexttrack', handleNext);
    navigator.mediaSession.setActionHandler('previoustrack', handlePrev);
  }, [
    activePreset.title,
    activeStation.country,
    activeStation.genre,
    activeStation.name,
    handleNext,
    handlePrev,
    localTrackIdx,
    localTracks,
    mode,
    togglePlayback,
  ]);

  const handleAddLocalFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    const added: LocalTrack[] = files.map((file) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
      name: file.name.replace(/\.[^.]+$/, ''),
      url: URL.createObjectURL(file),
    }));
    const startIdx = localTracks.length;
    setLocalTracks((prev) => [...prev, ...added]);
    setTimeout(() => {
      void playLocalTrack(startIdx);
    }, 30);
    e.target.value = '';
  };

  const handleRemoveLocalTrack = (id: string) => {
    setLocalTracks((prev) => {
      const target = prev.find((t) => t.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((t) => t.id !== id);
    });
  };

  const currentTitle =
    mode === 'radio'
      ? activeStation.name
      : mode === 'local'
      ? localTracks[localTrackIdx]?.name ?? 'Eigen Offline Muziek'
      : activePreset.title;

  const currentSubtitle =
    mode === 'radio'
      ? `${activeStation.country} · ${activeStation.genre}`
      : mode === 'local'
      ? `Track ${localTrackIdx + 1} van ${localTracks.length} · Non-stop herhalen`
      : activePreset.subtitle;

  return (
    <div className="space-y-6">
      <audio
        ref={audioRef}
        preload="none"
        onEnded={() => {
          if (mode === 'local' && localTracks.length > 0) {
            void playLocalTrack(localTrackIdx + 1);
          }
        }}
        onError={() => {
          if (mode === 'radio' && isPlaying && autoFailCountRef.current < 2) {
            const list =
              stationsByCountry.get(activeStation.country as RadioCountry) ??
              RADIO_STATIONS;
            const curIdx = list.findIndex((s) => s.id === activeStation.id);
            const nextSt = list[(curIdx + 1) % list.length];
            if (nextSt && nextSt.id !== activeStation.id) {
              void selectStation(nextSt.id, autoFailCountRef.current + 1);
            }
          }
        }}
      />

      {/* Big Truck-Cab Player Control Card */}
      <div className="rounded-2xl bg-slate-900 text-white border border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-800">
            <button
              type="button"
              onClick={() => {
                stopSynth();
                setMode('radio');
                setIsPlaying(false);
              }}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                mode === 'radio'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Webradio ({RADIO_STATIONS.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioRef.current?.pause();
                setMode('offline');
                setIsPlaying(false);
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
                stopSynth();
                setMode('local');
                setIsPlaying(false);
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
          <div>
            <div className="text-xs font-medium text-amber-400">
              {mode === 'radio'
                ? activeStation.frequencyNote
                : mode === 'local'
                ? '100% Offline vanaf telefoon · Non-Stop'
                : '100% Offline Non-Stop Engine · 0 MB data'}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold mt-1">{currentTitle}</h2>
            <p className="text-sm text-slate-400 mt-1">{currentSubtitle}</p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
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
              onClick={handleNext}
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
              Geen internetverbinding. Kies hieronder een Non-Stop Offline Muziek-kanaal of slaapgeluid om door te luisteren.
            </span>
          </div>
        )}
      </div>

      {/* Main Split: Country-Grouped Live Radio + Non-Stop Offline Music & Sounds */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Live Radio Stations Sorted by Country (>=20 verified per country) */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Geverifieerde Live Radiozenders per Land
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Alleen geteste HTTPS MP3/AAC-streams · Minimaal 22 werkende zenders per land
              </p>
            </div>
          </div>

          {/* Country Filter Pills */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {RADIO_COUNTRIES.map((country) => {
              const count = stationsByCountry.get(country)?.length ?? 0;
              const active = selectedCountry === country;
              return (
                <button
                  key={country}
                  type="button"
                  onClick={() => setSelectedCountry(country)}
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

          {/* Search inside selected country */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={stationSearch}
              onChange={(e) => setStationSearch(e.target.value)}
              placeholder={`Zoek zender of genre in ${selectedCountry}...`}
              className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>

          {/* Station List */}
          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {visibleStations.map((station) => {
              const active = mode === 'radio' && stationId === station.id;
              return (
                <button
                  key={station.id}
                  type="button"
                  onClick={() => void selectStation(station.id)}
                  className={`w-full min-h-[54px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    active
                      ? 'border-amber-500 bg-amber-500/10 dark:bg-amber-500/15'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                      {station.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {station.genre} · {station.frequencyNote}
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                    {active && isPlaying ? 'Speelt nu' : 'Luister'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Maximized Non-Stop Offline Music, Soundscapes & Local MP3 */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Non-Stop Offline Muziek & Geluiden</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Altijd beschikbaar zonder internet in tunnels, Bergen en op de boot.
                </p>
              </div>
            </div>

            {/* Kind Filter + AutoMix Switch */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Alles (12)' },
                    { id: 'music', label: 'Non-Stop Muziek (6)' },
                    { id: 'sound', label: 'Slapen & Geluid (6)' },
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

          {/* Local Offline MP3 Playlist */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileAudio className="w-4 h-4 text-amber-500" />
                  <span>Eigen MP3 & Offline Afspeellijst</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Laad nummers vanaf je telefoon — speelt non-stop achter elkaar door.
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
                        onClick={() => handleRemoveLocalTrack(t.id)}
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
