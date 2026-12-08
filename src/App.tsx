import { useEffect, useState } from "react";
import {
  ArrowRight,
  Cpu,
  Database,
  Flame,
  GitBranch,
  Globe,
  HeartHandshake,
  Info,
  NotebookPen,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import { ArchitectureModal } from "./components/ArchitectureModal";
import { JuryDeck } from "./components/JuryDeck";
import { Leaderboard } from "./components/Leaderboard";
import type { LeaderboardResponse, ReviewRecord, VoteTally } from "./types";

type InputMode = "github" | "netlify" | "manual";

const SAMPLE_MANUAL_NOTES = `Shipped 3 production apps on Netlify (one hit 2,400 users in a weekend)
Learned Postgres migrations & database branching the hard way
Read 14 books including Designing Data-Intensive Applications
Started 9 side-project repos at midnight and finished 4 of them
Spoke at a local JS meetup about AI agents`;

export default function App() {
  const [activeReview, setActiveReview] = useState<ReviewRecord | null>(null);
  const [loadingSlug, setLoadingSlug] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null);
  const [loadingBoard, setLoadingBoard] = useState(true);

  const [mode, setMode] = useState<InputMode>("github");
  const [username, setUsername] = useState("");
  const [netlifyToken, setNetlifyToken] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [statusStep, setStatusStep] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [showArch, setShowArch] = useState(false);

  const fetchLeaderboard = async () => {
    try {
      const res = await fetch("/api/leaderboard");
      if (res.ok) {
        setLeaderboard((await res.json()) as LeaderboardResponse);
      }
    } finally {
      setLoadingBoard(false);
    }
  };

  const loadReviewBySlug = async (slug: string) => {
    setLoadingSlug(true);
    setPageError(null);
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(slug)}`);
      if (res.ok) {
        setActiveReview((await res.json()) as ReviewRecord);
      } else {
        setPageError(`Dossier "/r/${slug}" was not found. Pick a demo below or summon the jury for your own 2026.`);
        window.history.replaceState({}, "", "/");
      }
    } finally {
      setLoadingSlug(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
    const match = window.location.pathname.match(/^\/r\/([a-zA-Z0-9_-]+)/);
    if (match) {
      loadReviewBySlug(match[1]);
    }

    const onPopState = () => {
      const m = window.location.pathname.match(/^\/r\/([a-zA-Z0-9_-]+)/);
      if (m) {
        loadReviewBySlug(m[1]);
      } else {
        setActiveReview(null);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const openReview = (review: ReviewRecord) => {
    setActiveReview(review);
    window.history.pushState({}, "", `/r/${review.slug}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackHome = () => {
    setActiveReview(null);
    window.history.pushState({}, "", "/");
    fetchLeaderboard();
  };

  const handleVotesUpdated = (slug: string, votes: VoteTally) => {
    setActiveReview((prev) => (prev && prev.slug === slug ? { ...prev, votes } : prev));
    fetchLeaderboard();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      setStatusStep("Gathering your 2026 highlights...");
      const ingestRes = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          username,
          netlifyToken,
          displayName,
          notes,
        }),
      });

      const ingestData = await ingestRes.json();
      if (!ingestRes.ok) {
        throw new Error(ingestData.error || "Could not read your 2026 data.");
      }

      setStatusStep("Summoning Claude, GPT, and Gemini in parallel via Netlify AI Gateway...");
      const reviewRes = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ingestData),
      });

      const reviewData = await reviewRes.json();
      if (!reviewRes.ok) {
        throw new Error(reviewData.error || "The AI jury could not reach a verdict.");
      }

      // Clear form so returning home starts fresh
      setUsername("");
      setNetlifyToken("");
      setDisplayName("");
      setNotes("");
      setError(null);
      setPageError(null);

      openReview(reviewData as ReviewRecord);
      fetchLeaderboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
      setStatusStep("");
    }
  };

  if (loadingSlug) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 mx-auto rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
          <p className="font-mono-code text-xs text-zinc-400">Opening 2026 Jury dossier...</p>
        </div>
      </div>
    );
  }

  if (activeReview) {
    return (
      <JuryDeck
        review={activeReview}
        onBackHome={handleBackHome}
        onVotesUpdated={handleVotesUpdated}
      />
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Subtle Ambient Aura */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 w-[520px] h-[520px] rounded-full bg-amber-500/8 blur-[120px]" />
        <div className="absolute top-1/3 -right-32 w-[460px] h-[460px] rounded-full bg-rose-500/7 blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[440px] h-[440px] rounded-full bg-sky-500/7 blur-[120px]" />
      </div>

      <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-8 py-10 sm:py-16 space-y-14">
        {/* Top Nav Badge */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-300 via-rose-400 to-sky-400 flex items-center justify-center text-zinc-950 font-extrabold text-sm">
              26
            </div>
            <span className="font-semibold tracking-tight text-zinc-100">The 2026 Jury</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono-code text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900/90 border border-zinc-800">
              <Cpu className="w-3 h-3 text-amber-300" />
              Netlify AI Gateway
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900/90 border border-zinc-800">
              <Database className="w-3 h-3 text-sky-300" />
              Netlify Database
            </span>
            <button
              type="button"
              onClick={() => setShowArch(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 text-amber-200 transition-colors cursor-pointer"
            >
              <Info className="w-3 h-3" />
              Under the Hood
            </button>
          </div>
        </header>

        {/* Top 404 / Route Banner */}
        {pageError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-100"
          >
            <span>{pageError}</span>
            <button
              type="button"
              onClick={() => setPageError(null)}
              aria-label="Dismiss notice"
              className="shrink-0 p-1 rounded-lg hover:bg-rose-500/20 text-rose-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Hero */}
        <section className="text-center max-w-3xl mx-auto space-y-5">
          <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-amber-300/90">
            Netlify Unwrapped · Year in Review
          </p>
          <h1 className="font-serif-display text-5xl sm:text-7xl leading-[0.95] text-zinc-50">
            Three AI Judges. <span className="italic text-amber-200">One brutally honest</span>{" "}
            2026 review.
          </h1>
          <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-2xl mx-auto">
            Feed in your GitHub, Netlify deploys, or 2026 highlights.{" "}
            <span className="text-amber-200">Claude</span> mentors you,{" "}
            <span className="text-rose-300">GPT</span> roasts you, and{" "}
            <span className="text-sky-300">Gemini</span> predicts your 2027—all running in parallel
            through Netlify AI Gateway and saved to Netlify Database for friends to vote on.
          </p>

          {/* The 3 Judges Strip */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-200">
              <HeartHandshake className="w-3.5 h-3.5" /> Claude · Empathetic Mentor
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-200">
              <Flame className="w-3.5 h-3.5" /> GPT · Brutal Roast Critic
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-200">
              <Sparkles className="w-3.5 h-3.5" /> Gemini · 2027 Oracle
            </span>
          </div>
        </section>

        {/* Instant Demo Strip (0-friction for judges!) */}
        {loadingBoard && !leaderboard ? (
          <section className="space-y-3 animate-pulse">
            <div className="h-4 w-64 bg-zinc-800/80 rounded" />
            <div className="grid sm:grid-cols-3 gap-3.5">
              <div className="h-32 rounded-2xl bg-zinc-900/60 border border-zinc-800/70" />
              <div className="h-32 rounded-2xl bg-zinc-900/60 border border-zinc-800/70" />
              <div className="h-32 rounded-2xl bg-zinc-900/60 border border-zinc-800/70" />
            </div>
          </section>
        ) : leaderboard && leaderboard.featured.length > 0 ? (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono-code text-xs uppercase tracking-widest text-zinc-400">
                Instant Demos — Click to open a full 6-slide verdict
              </span>
            </div>
            <div className="grid sm:grid-cols-3 gap-3.5">
              {leaderboard.featured.map((demo) => (
                <button
                  key={demo.slug}
                  onClick={() => openReview(demo)}
                  className="group text-left rounded-2xl border border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900 hover:border-amber-400/40 p-4 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-code text-[11px] text-amber-300/90 inline-flex items-center gap-1">
                      <Play className="w-3 h-3 fill-current" /> DEMO
                    </span>
                    <span className="font-mono-code text-xs font-bold text-zinc-200">
                      {demo.overallScore}/100
                    </span>
                  </div>
                  <div className="mt-2 font-serif-display text-2xl text-zinc-50 group-hover:text-amber-200 transition-colors">
                    {demo.archetype}
                  </div>
                  <div className="text-xs text-zinc-400">
                    {demo.displayName} · {demo.handle}
                  </div>
                  <p className="mt-2 text-xs text-zinc-400 line-clamp-2">{demo.tagline}</p>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* Main Generator Card */}
        <section className="rounded-3xl border border-zinc-800 bg-zinc-950/85 p-6 sm:p-9 shadow-2xl">
          {submitting ? (
            <div className="py-12 text-center space-y-6">
              <div className="flex items-center justify-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300 animate-pulse-glow">
                  <HeartHandshake className="w-6 h-6" />
                </div>
                <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-300 animate-pulse-glow">
                  <Flame className="w-6 h-6" />
                </div>
                <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-300 animate-pulse-glow">
                  <Sparkles className="w-6 h-6" />
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="font-serif-display text-3xl sm:text-4xl text-zinc-100">
                  The Jury is Deliberating…
                </h2>
                <p className="font-mono-code text-xs text-zinc-400">{statusStep}</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-zinc-100">Summon the Jury for Your 2026</h2>
                {/* Mode Tabs */}
                <div
                  role="tablist"
                  aria-label="Input source"
                  className="inline-flex rounded-xl bg-zinc-900 p-1 border border-zinc-800"
                >
                  {(
                    [
                      { id: "github", label: "GitHub", icon: GitBranch },
                      { id: "netlify", label: "Netlify Deploys", icon: Globe },
                      { id: "manual", label: "Paste Highlights", icon: NotebookPen },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === id}
                      key={id}
                      onClick={() => {
                        setMode(id);
                        setError(null);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        mode === id
                          ? "bg-zinc-100 text-zinc-950"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {mode === "github" && (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      GitHub Username
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. torvalds or your-handle"
                      className="w-full rounded-xl bg-zinc-900 border border-zinc-800 focus:border-amber-400/60 focus:outline-none px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Extra 2026 context <span className="text-zinc-500">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Books read, talks given, big wins..."
                      className="w-full rounded-xl bg-zinc-900 border border-zinc-800 focus:border-amber-400/60 focus:outline-none px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600"
                    />
                  </div>
                </div>
              )}

              {mode === "netlify" && (
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                        Your Name
                      </label>
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Alex Rivera"
                        className="w-full rounded-xl bg-zinc-900 border border-zinc-800 focus:border-amber-400/60 focus:outline-none px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                        Netlify Access Token
                      </label>
                      <input
                        type="password"
                        required
                        value={netlifyToken}
                        onChange={(e) => setNetlifyToken(e.target.value)}
                        placeholder="nfp_..."
                        className="w-full rounded-xl bg-zinc-900 border border-zinc-800 focus:border-amber-400/60 focus:outline-none px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 font-mono-code"
                      />
                      <p className="mt-1 text-[11px] text-zinc-500">
                        Read-only Personal Access Token · never stored
                      </p>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Extra 2026 notes <span className="text-zinc-500">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Favorite deploy, lessons learned, books read..."
                      className="w-full rounded-xl bg-zinc-900 border border-zinc-800 focus:border-amber-400/60 focus:outline-none px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600"
                    />
                  </div>
                </div>
              )}

              {mode === "manual" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                        Your Name
                      </label>
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Jordan Kim"
                        className="w-full rounded-xl bg-zinc-900 border border-zinc-800 focus:border-amber-400/60 focus:outline-none px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-zinc-300">
                        What did you ship, read, and learn in 2026?
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (!displayName) setDisplayName("Jordan Kim");
                          setNotes(SAMPLE_MANUAL_NOTES);
                        }}
                        className="font-mono-code text-[11px] text-amber-300 hover:text-amber-200 cursor-pointer"
                      >
                        Fill sample highlights
                      </button>
                    </div>
                    <textarea
                      required
                      rows={5}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="- Shipped my first SaaS&#10;- Read 12 books&#10;- Learned Postgres & AI agents..."
                      className="w-full rounded-xl bg-zinc-900 border border-zinc-800 focus:border-amber-400/60 focus:outline-none px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600"
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-200">
                  {error}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <p className="text-xs text-zinc-500">
                  Runs Anthropic, OpenAI & Google Gemini in parallel (~8s) · Saves a shareable link.
                </p>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-sm transition-colors cursor-pointer"
                >
                  <span>Face the 2026 Jury</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Live Leaderboard */}
        <Leaderboard data={leaderboard} loading={loadingBoard} onOpenReview={openReview} />

        {/* Footer */}
        <footer className="pt-6 border-t border-zinc-900 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500 font-mono-code">
          <span>The 2026 Jury · Built for Netlify Unwrapped Week 2</span>
          <button
            type="button"
            onClick={() => setShowArch(true)}
            className="hover:text-zinc-300 transition-colors cursor-pointer"
          >
            Netlify AI Gateway · Netlify Database · Edge OG
          </button>
        </footer>
      </main>
      <ArchitectureModal open={showArch} onClose={() => setShowArch(false)} />
    </div>
  );
}
