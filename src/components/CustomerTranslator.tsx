import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Globe,
  Languages,
  Mic,
  MicOff,
  Send,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { COUNTRY_TO_TRANSLATOR_LANG } from '../data/countryRules';
import {
  OFFLINE_TRUCK_PHRASES,
  SUPPORTED_LANGUAGES,
  type OfflinePhrase,
} from '../data/phrases';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { DriverCountry } from '../types';

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

interface CustomerTranslatorProps {
  activeCountry?: DriverCountry;
}

export const CustomerTranslator: React.FC<CustomerTranslatorProps> = ({
  activeCountry,
}) => {
  const isOnline = useOnlineStatus();

  const [selectedLangCode, setSelectedLangCode] = useState<string>(
    activeCountry ? COUNTRY_TO_TRANSLATOR_LANG[activeCountry] : 'sv'
  );
  const [customGlobalLang, setCustomGlobalLang] = useState<string>('');

  useEffect(() => {
    if (activeCountry) {
      setSelectedLangCode(COUNTRY_TO_TRANSLATOR_LANG[activeCountry]);
      setCustomGlobalLang('');
    }
  }, [activeCountry]);
  const [direction, setDirection] = useState<'nl-to-client' | 'client-to-nl'>(
    'nl-to-client'
  );
  const [inputText, setInputText] = useState<string>('');
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [translationResult, setTranslationResult] = useState<{
    translatedText: string;
    detectedSourceLanguage: string;
    phoneticHint: string;
    backTranslationNl: string;
  } | null>(null);

  const [isListening, setIsListening] = useState<boolean>(false);
  const [phraseCategory, setPhraseCategory] = useState<
    OfflinePhrase['category'] | 'all'
  >('all');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const activeLang =
    SUPPORTED_LANGUAGES.find((l) => l.code === selectedLangCode) ??
    SUPPORTED_LANGUAGES[0];

  const targetLanguageLabel =
    customGlobalLang.trim() || activeLang.nameNl;

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = (text: string, bcp47Lang: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTranslateError('Voorlezen wordt niet ondersteund door deze browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = bcp47Lang;
    utterance.rate = 0.94;
    const voices = window.speechSynthesis.getVoices();
    const prefix = bcp47Lang.split('-')[0].toLowerCase();
    const matchedVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(prefix)
    );
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
    window.speechSynthesis.speak(utterance);
  };

  const runTranslate = async (textToTranslate: string) => {
    const clean = textToTranslate.trim();
    if (!clean) return;
    if (!isOnline) {
      setTranslateError(
        'Je bent offline. Gebruik het Offline Chauffeurs-Zakboekje hieronder (werkt altijd zonder internet).'
      );
      return;
    }

    setIsTranslating(true);
    setTranslateError(null);

    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: clean,
          sourceLang:
            direction === 'nl-to-client'
              ? 'Nederlands'
              : customGlobalLang.trim() || activeLang.nameNl,
          targetLang:
            direction === 'nl-to-client'
              ? targetLanguageLabel
              : 'Nederlands',
        }),
      });

      const data = (await res.json()) as {
        translatedText?: string;
        detectedSourceLanguage?: string;
        phoneticHint?: string;
        backTranslationNl?: string;
        error?: string;
      };

      if (!res.ok || !data.translatedText) {
        throw new Error(data.error || 'Kon tekst nu niet vertalen.');
      }

      setTranslationResult({
        translatedText: data.translatedText,
        detectedSourceLanguage: data.detectedSourceLanguage ?? '',
        phoneticHint: data.phoneticHint ?? '',
        backTranslationNl: data.backTranslationNl ?? '',
      });
    } catch (err) {
      setTranslateError(
        err instanceof Error
          ? err.message
          : 'Vertalen is tijdelijk niet gelukt.'
      );
    } finally {
      setIsTranslating(false);
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setTranslateError(
        'Spraakherkenning via microfoon wordt niet ondersteund op deze browser. Typ je bericht of gebruik het offline zakboekje.'
      );
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang =
      direction === 'nl-to-client' ? 'nl-NL' : activeLang.bcp47;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setInputText(transcript);
        void runTranslate(transcript);
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
      setTranslateError(
        'Microfoon kon niets verstaan. Probeer opnieuw of typ je zin.'
      );
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setTranslateError(null);
    setIsListening(true);
    recognition.start();
  };

  const visiblePhrases =
    phraseCategory === 'all'
      ? OFFLINE_TRUCK_PHRASES
      : OFFLINE_TRUCK_PHRASES.filter((p) => p.category === phraseCategory);

  return (
    <div className="space-y-6">
      {/* Header + Language Bar */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Languages className="w-5 h-5 text-amber-500" />
              <span>Klantenspraak & Wereldwijde Chauffeurstolk</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Spreek of typ in het Nederlands en laat het direct voorlezen aan klanten in Zweden, Denemarken, Duitsland, België of waar ook ter wereld.
            </p>
          </div>
        </div>

        {/* Country/Language Quick Buttons */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {SUPPORTED_LANGUAGES.map((lang) => {
            const active =
              selectedLangCode === lang.code && !customGlobalLang.trim();
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  setSelectedLangCode(lang.code);
                  setCustomGlobalLang('');
                }}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  active
                    ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {lang.nameNl} · {lang.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Worldwide free language input */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400 shrink-0">
            <Globe className="w-4 h-4 text-amber-500" />
            <span>Andere taal wereldwijd:</span>
          </div>
          <input
            type="text"
            value={customGlobalLang}
            onChange={(e) => setCustomGlobalLang(e.target.value)}
            placeholder="Typ bijv. Fins, Litouws, Italiaans, Portugees, Turks..."
            className="w-full sm:max-w-sm min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Live Two-Way Voice & Text Translator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {direction === 'nl-to-client'
                ? `Jij spreekt Nederlands → ${targetLanguageLabel}`
                : `Klant spreekt (${targetLanguageLabel}) → Nederlands`}
            </div>
            <button
              type="button"
              onClick={() =>
                setDirection((d) =>
                  d === 'nl-to-client' ? 'client-to-nl' : 'nl-to-client'
                )
              }
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-amber-500" />
              <span>Wissel richting</span>
            </button>
          </div>

          <textarea
            rows={3}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              direction === 'nl-to-client'
                ? 'Typ of spreek in, bijv: "Ik sta bij poort 4 met 24 pallets diepvries voor jullie."'
                : `Laat de klant typen of inspreken in het ${targetLanguageLabel}...`
            }
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleMic}
              className={`min-h-[48px] px-4 rounded-xl font-semibold text-sm flex items-center gap-2 cursor-pointer transition-colors ${
                isListening
                  ? 'bg-red-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="w-4 h-4" />
                  <span>Stop opnemen</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4 text-amber-500" />
                  <span>Spreek in</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isTranslating || !inputText.trim()}
              onClick={() => void runTranslate(inputText)}
              className="min-h-[48px] flex-1 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{isTranslating ? 'Vertalen...' : 'Vertaal direct'}</span>
            </button>
          </div>

          {!isOnline && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>
                Vrije vertaling vereist mobiel internet. Gebruik hieronder het offline zakboekje met voorleesfunctie.
              </span>
            </div>
          )}

          {translateError && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-3 text-xs text-red-700 dark:text-red-300">
              {translateError}
            </div>
          )}
        </div>

        {/* Translation Display Card (Large readable for customer) */}
        <div className="lg:col-span-6 rounded-2xl bg-slate-900 text-white border border-slate-800 p-5 flex flex-col justify-between min-h-[220px]">
          {translationResult ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs text-amber-400">
                <span>
                  {direction === 'nl-to-client'
                    ? `Laat dit zien of lees voor (${targetLanguageLabel})`
                    : `Vertaald naar Nederlands (${translationResult.detectedSourceLanguage})`}
                </span>
              </div>

              <div className="text-xl sm:text-2xl font-bold leading-snug text-white">
                {translationResult.translatedText}
              </div>

              {translationResult.phoneticHint && (
                <div className="text-xs text-slate-300">
                  Uitspraak: <span className="font-mono">{translationResult.phoneticHint}</span>
                </div>
              )}

              {translationResult.backTranslationNl && (
                <div className="text-xs text-slate-400 border-t border-slate-800 pt-2.5">
                  Controle: {translationResult.backTranslationNl}
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  speakText(
                    translationResult.translatedText,
                    direction === 'nl-to-client' ? activeLang.bcp47 : 'nl-NL'
                  )
                }
                className="min-h-[48px] w-full sm:w-auto px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Volume2 className="w-4 h-4" />
                <span>Spreek hardop uit voor klant</span>
              </button>
            </div>
          ) : (
            <div className="my-auto text-center py-6 space-y-2">
              <Volume2 className="w-8 h-8 text-amber-500 mx-auto" />
              <div className="font-semibold text-base text-white">
                Klaar om te vertalen
              </div>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Spreek in of typ een bericht. De vertaling verschijnt hier groot in beeld zodat je hem direct kunt voorlezen of laten zien bij de klant.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Offline Phrasebook */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Offline Chauffeurs-Zakboekje ({activeLang.nameNl})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Werkt 100% zonder internet bij docks, magazijnen en douane in heel Europa.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'Alles' },
                { id: 'laden', label: 'Laden/Lossen' },
                { id: 'papieren', label: 'CMR & Pallets' },
                { id: 'rust', label: 'Rust & Boot' },
                { id: 'probleem', label: 'Schade' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setPhraseCategory(cat.id)}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                  phraseCategory === cat.id
                    ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visiblePhrases.map((phrase) => {
            const translated =
              phrase.translations[selectedLangCode] ?? phrase.translations.en;
            return (
              <div
                key={phrase.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {phrase.nl}
                  </div>
                  <div className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {translated}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => speakText(translated, activeLang.bcp47)}
                  className="min-h-[42px] w-full sm:w-auto self-start px-3.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Spreek uit ({activeLang.nameNl})</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
