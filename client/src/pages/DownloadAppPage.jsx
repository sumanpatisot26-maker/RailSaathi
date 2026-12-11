import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Laptop,
  Share2,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { usePwaInstall } from '../hooks/usePwaInstall';

export function DownloadAppPage() {
  const {
    canPromptInstall,
    isInstalled,
    installOutcome,
    platform,
    promptInstall,
  } = usePwaInstall();

  const [copied, setCopied] = useState(false);
  const currentUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/` : '/';

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if unsupported
    }
  }

  async function handleShareUrl() {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'RailSaathi — Indian Train Companion',
          text: 'Open RailSaathi on mobile or desktop and install it as an app:',
          url: currentUrl,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    handleCopyUrl();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-amber-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 text-xs font-extrabold text-cyan-200">
          <Sparkles className="h-3.5 w-3.5" />
          macOS &amp; Android App
        </span>
      </div>

      <section className="glass-colorful rounded-2xl border border-indigo-400/35 p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <img
              src="/icons/icon-192.png"
              alt="RailSaathi App Icon"
              className="h-14 w-14 shrink-0 rounded-2xl border border-amber-400/50 shadow-lg"
            />
            <div>
              <h1 className="text-xl font-extrabold text-gradient-aurora sm:text-2xl">
                Download &amp; Install RailSaathi App
              </h1>
              <p className="mt-1 text-sm text-slate-200">
                Install RailSaathi directly onto your{' '}
                <strong className="text-amber-300">Android Mobile</strong> or{' '}
                <strong className="text-cyan-300">macOS MacBook / iMac</strong> —
                opens full-screen without browser bars and caches assets for fast launch.
              </p>
            </div>
          </div>

          {canPromptInstall && !isInstalled && (
            <button
              type="button"
              onClick={promptInstall}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-pink-500 to-cyan-400 px-5 text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-110"
            >
              <Download className="h-4 w-4" />
              Install App Now
            </button>
          )}
        </div>

        {(isInstalled || installOutcome === 'accepted') && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-200">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
            <span>
              RailSaathi is installed! You can launch it directly from your Android
              Home Screen / App Drawer or macOS Applications / Dock.
            </span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0B1120]/80 p-3">
          <span className="text-xs font-bold text-slate-400">App Link:</span>
          <code className="min-w-0 flex-1 truncate text-xs font-semibold text-cyan-300">
            {currentUrl}
          </code>
          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-bold text-slate-100 hover:border-amber-400"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
          <button
            type="button"
            onClick={handleShareUrl}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
          >
            <Share2 className="h-3.5 w-3.5" />
            Send to Phone
          </button>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Android Mobile Card */}
        <section
          className={`rounded-2xl border p-5 ${
            platform === 'android'
              ? 'border-emerald-400/60 bg-emerald-950/20'
              : 'border-slate-800 bg-[#131C31]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-50">
              <Smartphone className="h-5 w-5 text-emerald-400" />
              Android Mobile App
            </h2>
            {platform === 'android' && (
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                Your Device
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-300">
            Installs directly from Chrome or Edge onto your Android Home Screen &amp;
            App Drawer as a standalone full-screen app (no Play Store APK needed).
          </p>

          <div className="mt-4 space-y-2.5 text-xs text-slate-200">
            <div className="rounded-xl border border-slate-800 bg-[#0B1120]/70 p-3">
              <p className="font-bold text-emerald-300">Step 1 — Open link in Android Chrome</p>
              <p className="mt-0.5 text-slate-400">
                Tap &ldquo;Send to Phone&rdquo; above or open <code className="text-cyan-300">{currentUrl}</code> in Google Chrome on Android.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0B1120]/70 p-3">
              <p className="font-bold text-emerald-300">Step 2 — Tap Install App</p>
              <p className="mt-0.5 text-slate-400">
                Tap the <strong className="text-slate-100">Install App Now</strong> button above, or Chrome menu <strong className="text-slate-100">⋮ → Add to Home screen → Install app</strong>.
              </p>
            </div>
          </div>

          {canPromptInstall ? (
            <button
              type="button"
              onClick={promptInstall}
              className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              <Download className="h-4 w-4" />
              Install on Android Now
            </button>
          ) : (
            <button
              type="button"
              onClick={handleShareUrl}
              className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-4 text-sm font-bold text-emerald-200 hover:bg-emerald-500/25"
            >
              <Share2 className="h-4 w-4" />
              Send Install Link to Android Phone
            </button>
          )}
        </section>

        {/* macOS Card */}
        <section
          className={`rounded-2xl border p-5 ${
            platform === 'macos'
              ? 'border-amber-400/60 bg-amber-950/15'
              : 'border-slate-800 bg-[#131C31]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-50">
              <Laptop className="h-5 w-5 text-amber-400" />
              macOS Desktop App
            </h2>
            {platform === 'macos' && (
              <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                Your Mac
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-300">
            Download the standalone <strong className="text-amber-300">RailSaathi.app</strong>{' '}
            macOS launcher bundle OR install directly into macOS Applications / Dock from Chrome or Safari.
          </p>

          <div className="mt-4 space-y-2.5 text-xs text-slate-200">
            <div className="rounded-xl border border-slate-800 bg-[#0B1120]/70 p-3">
              <p className="font-bold text-amber-300">Option A — Download RailSaathi-macOS.zip (.app)</p>
              <p className="mt-0.5 text-slate-400">
                Unzip and drag <strong className="text-slate-100">RailSaathi.app</strong> into your Mac&apos;s Applications folder or Dock.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0B1120]/70 p-3">
              <p className="font-bold text-amber-300">Option B — Install via Chrome / Safari</p>
              <p className="mt-0.5 text-slate-400">
                In Chrome, click the Install icon in the address bar. In Safari, click <strong className="text-slate-100">File → Add to Dock</strong>.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <a
              href="/downloads/RailSaathi-macOS.zip"
              download="RailSaathi-macOS.zip"
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-extrabold text-slate-950 hover:bg-amber-400"
            >
              <Download className="h-4 w-4" />
              Download RailSaathi-macOS.zip
            </a>
            {canPromptInstall && (
              <button
                type="button"
                onClick={promptInstall}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 text-sm font-bold text-amber-200 hover:bg-amber-500/25"
              >
                Chrome Install
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
