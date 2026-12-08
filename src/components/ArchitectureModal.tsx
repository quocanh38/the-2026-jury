import { useEffect } from "react";
import { Cpu, Database, Globe, Layers, X } from "lucide-react";

interface ArchitectureModalProps {
  open: boolean;
  onClose: () => void;
}

export function ArchitectureModal({ open, onClose }: ArchitectureModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="arch-modal-title"
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 shadow-2xl space-y-6 animate-slide-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono-code text-[11px] uppercase tracking-widest text-amber-300">
              <Layers className="w-3.5 h-3.5" />
              <span>Under the Hood · Netlify Unwrapped</span>
            </div>
            <h2
              id="arch-modal-title"
              className="mt-1 font-serif-display text-3xl sm:text-4xl text-zinc-50"
            >
              How The 2026 Jury uses Netlify Primitives
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="shrink-0 p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3.5">
          <div className="rounded-2xl border border-amber-400/25 bg-amber-400/5 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-200">
              <Cpu className="w-4 h-4 shrink-0" />
              <span>1. Netlify AI Gateway (Multi-Provider Parallel Jury)</span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              <code className="font-mono-code text-amber-200">/api/review</code> instantiates the
              official <code className="font-mono-code">@anthropic-ai/sdk</code>,{" "}
              <code className="font-mono-code">openai</code>, and{" "}
              <code className="font-mono-code">@google/genai</code> SDKs with{" "}
              <strong>zero manual API keys</strong>. All three models (
              <code className="font-mono-code">claude-sonnet-5-5</code>,{" "}
              <code className="font-mono-code">gpt-6-luna</code>,{" "}
              <code className="font-mono-code">gemini-3.8-flash</code>) deliberate in parallel via{" "}
              <code className="font-mono-code">Promise.allSettled</code>.
            </p>
          </div>

          <div className="rounded-2xl border border-sky-400/25 bg-sky-500/5 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-200">
              <Database className="w-4 h-4 shrink-0" />
              <span>2. Netlify Database (Managed Postgres + Migrations)</span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Powered by <code className="font-mono-code">@netlify/database</code> with SQL
              migrations in <code className="font-mono-code">netlify/database/migrations/</code>{" "}
              applied automatically on deploy. Stores every shareable dossier (
              <code className="font-mono-code">reviews</code>), deduplicated friend votes (
              <code className="font-mono-code">votes</code>), 24h GitHub result caching &amp; daily
              rate-cap protection, seeded instant demos, and the live Community Judge
              Leaderboard—plus isolated database branches for Deploy Previews.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
              <Globe className="w-4 h-4 shrink-0 text-emerald-300" />
              <span>3. Netlify Edge Functions (Dynamic OG Meta)</span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              <code className="font-mono-code">netlify/edge-functions/og-meta.ts</code> intercepts{" "}
              <code className="font-mono-code">/r/*</code> at the edge to inject each builder’s
              Archetype, score, and tagline into Open Graph &amp; X card metadata so shared links
              preview cleanly everywhere.
            </p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-full bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-xs cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
