import { Link } from 'react-router-dom';
import { Crown, Globe2, Sparkles, Square, Volume2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  VOICE_LANGUAGES,
  buildTrainAnnouncement,
} from '../../utils/trainVoiceOver';

export function TrainVoiceOverBar({
  voice,
  trains = [],
  locationLabel = 'All-India Trains',
}) {
  const { user } = useAuth();
  const {
    langCode,
    speed,
    setSpeed,
    isActive,
    liveScript,
    fallbackLangUsed,
    changeLang,
    toggleSpeakAll,
  } = voice;

  const selectedLangObj =
    VOICE_LANGUAGES.find((l) => l.code === langCode) || VOICE_LANGUAGES[0];

  const displayScript =
    liveScript ||
    (trains[0] ? buildTrainAnnouncement(trains[0], langCode) : '');

  return (
    <div className="rounded-2xl border border-cyan-400/35 bg-gradient-to-r from-indigo-950/90 via-fuchsia-950/75 to-cyan-950/85 p-3.5 sm:p-4 shadow-lg shadow-indigo-950/35 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 via-pink-500 to-cyan-400 text-slate-950 shadow">
            <Volume2 className="h-4 w-4" />
          </div>
          <div>
            <p className="flex flex-wrap items-center gap-1.5 text-sm font-extrabold text-gradient-aurora">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>AI Train Voice-Over · All Languages</span>
              {user?.isPro ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-300 to-pink-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                  <Crown className="h-2.5 w-2.5" />
                  PRO
                </span>
              ) : (
                <Link
                  to="/account?tab=plans"
                  className="inline-flex items-center gap-1 rounded-full border border-amber-300/50 bg-amber-400/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-200 hover:bg-amber-400/30"
                >
                  <Crown className="h-2.5 w-2.5" />
                  Go Pro ₹49
                </Link>
              )}
            </p>
            <p className="text-[11px] text-slate-200/90">
              Speak found trains in {selectedLangObj.label} or tap Listen on any train
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-[#0d1130]/90 px-2.5 py-1.5 text-xs font-bold text-cyan-200">
            <Globe2 className="h-3.5 w-3.5 text-cyan-300" />
            <span className="sr-only">Voice-Over Language</span>
            <select
              value={langCode}
              onChange={(e) => changeLang(e.target.value)}
              aria-label="Select AI Voice-Over Language"
              className="bg-transparent text-xs font-bold text-slate-100 focus:outline-none"
            >
              {VOICE_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-[#121036] text-slate-100">
                  {lang.label}
                </option>
              ))}
            </select>
          </label>

          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            aria-label="Voice speed"
            className="min-h-[34px] rounded-xl border border-indigo-400/40 bg-[#0d1130]/90 px-2.5 py-1 text-xs font-bold text-amber-200 focus:outline-none tabular-nums"
          >
            <option value={0.9} className="bg-[#121036]">0.9x</option>
            <option value={1} className="bg-[#121036]">1.0x</option>
            <option value={1.15} className="bg-[#121036]">1.15x</option>
          </select>

          <button
            type="button"
            disabled={trains.length === 0}
            onClick={() => toggleSpeakAll(trains, locationLabel)}
            className={`inline-flex min-h-[36px] items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
              isActive
                ? 'border border-rose-400 bg-rose-500/30 text-rose-100'
                : 'bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 text-slate-950 shadow-sm hover:brightness-110 disabled:opacity-50'
            }`}
          >
            {isActive ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop Voice
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                Speak Found Trains ({Math.min(trains.length, 5)})
              </>
            )}
          </button>
        </div>
      </div>

      {displayScript && (
        <div className="rounded-xl border border-white/15 bg-black/35 px-3 py-2.5 text-xs">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {isActive && (
                <span className="inline-flex h-3 items-end gap-0.5" aria-hidden="true">
                  <span className="voice-bar h-3 w-1 rounded-full bg-amber-300" />
                  <span
                    className="voice-bar h-2 w-1 rounded-full bg-pink-400"
                    style={{ animationDelay: '0.15s' }}
                  />
                  <span
                    className="voice-bar h-3 w-1 rounded-full bg-cyan-300"
                    style={{ animationDelay: '0.3s' }}
                  />
                </span>
              )}
              <span className="font-bold uppercase tracking-wider text-[10px] text-cyan-300">
                {isActive
                  ? `Speaking (${selectedLangObj.short})`
                  : `AI Voice Script Preview (${selectedLangObj.short})`}
              </span>
            </div>
            {fallbackLangUsed && (
              <span className="text-[10px] text-amber-300/90">
                OS using {fallbackLangUsed} voice engine
              </span>
            )}
          </div>
          <p className="leading-relaxed text-slate-100">{displayScript}</p>
        </div>
      )}
    </div>
  );
}
