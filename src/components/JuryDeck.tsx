import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  Copy,
  Download,
  Flame,
  HeartHandshake,
  Home,
  Scale,
  Share2,
  Sparkles,
  Trophy,
  Vote,
  Zap,
} from "lucide-react";
import type { JudgeKey, ReviewRecord, VoteTally } from "../types";

interface JuryDeckProps {
  review: ReviewRecord;
  onBackHome: () => void;
  onVotesUpdated?: (slug: string, votes: VoteTally) => void;
}

const SLIDE_LABELS = [
  "Cover",
  "Claude",
  "GPT",
  "Gemini",
  "Verdict",
  "Share",
];

function getOrCreateVoterId(): string {
  const key = "jury_2026_voter_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    localStorage.setItem(key, id);
  }
  return id;
}

export function JuryDeck({ review, onBackHome, onVotesUpdated }: JuryDeckProps) {
  const [slide, setSlide] = useState(0);
  const [votes, setVotes] = useState<VoteTally>(review.votes);
  const [votedFor, setVotedFor] = useState<JudgeKey | null>(() => {
    const saved = localStorage.getItem(`jury_vote_${review.slug}`);
    return saved === "claude" || saved === "openai" || saved === "gemini" ? saved : null;
  });
  const [voting, setVoting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const shareCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSlide(0);
    const saved = localStorage.getItem(`jury_vote_${review.slug}`);
    setVotedFor(saved === "claude" || saved === "openai" || saved === "gemini" ? saved : null);
  }, [review.slug]);

  useEffect(() => {
    setVotes(review.votes);
  }, [review.votes]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setSlide((s) => Math.min(SLIDE_LABELS.length - 1, s + 1));
      if (e.key === "ArrowLeft") setSlide((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const handleVote = async (judgeKey: JudgeKey) => {
    if (voting) return;
    setVoting(true);
    try {
      const res = await fetch("/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: review.slug,
          judgeKey,
          voterId: getOrCreateVoterId(),
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { votes: VoteTally };
        setVotes(data.votes);
        setVotedFor(judgeKey);
        localStorage.setItem(`jury_vote_${review.slug}`, judgeKey);
        onVotesUpdated?.(review.slug, data.votes);
      }
    } finally {
      setVoting(false);
    }
  };

  const shareUrl = `${window.location.origin}/r/${review.slug}`;

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadCard = async () => {
    if (!shareCardRef.current || downloading) return;
    setDownloading(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      let dataUrl: string;
      try {
        dataUrl = await toPng(shareCardRef.current, {
          cacheBust: true,
          pixelRatio: 2,
          backgroundColor: "#09090b",
        });
      } catch {
        dataUrl = await toPng(shareCardRef.current, {
          cacheBust: true,
          pixelRatio: 2,
          backgroundColor: "#09090b",
          skipFonts: true,
        });
      }
      const link = document.createElement("a");
      link.download = `2026-jury-${review.slug}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  const { claude, openai, gemini } = review.verdicts;

  const pct = (n: number) => (votes.total > 0 ? Math.round((n / votes.total) * 100) : 0);

  const sortedByScore = [claude, openai, gemini].sort((a, b) => b.score - a.score);
  const highestJudge = sortedByScore[0];
  const lowestJudge = sortedByScore[sortedByScore.length - 1];
  const scoreSpread = highestJudge.score - lowestJudge.score;

  const formatLatency = (ms?: number) =>
    typeof ms === "number" && ms > 0 ? `${(ms / 1000).toFixed(1)}s via AI Gateway` : "via Netlify AI Gateway";

  const xShareHref = `https://x.com/intent/tweet?text=${encodeURIComponent(
    `The 2026 Jury crowned me "${review.archetype}" (${review.overallScore}/100) — Claude mentored me, GPT roasted me, and Gemini predicted my 2027.\n\nVote which AI nailed it:`
  )}&url=${encodeURIComponent(shareUrl)}&hashtags=NetlifyUnwrapped`;

  const hasStatsPills =
    typeof review.inputStats.repos === "number" ||
    typeof review.inputStats.deploys === "number" ||
    Boolean(review.inputStats.topLanguages?.length);

  return (
    <div className="min-h-screen flex flex-col justify-between px-4 py-6 sm:px-8 max-w-4xl mx-auto">
      {/* Top Bar + Story Progress */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onBackHome}
            className="shrink-0 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span className="hidden sm:inline">The 2026 Jury</span>
          </button>
          <div className="truncate font-mono-code text-xs text-zinc-400 text-center">
            {review.displayName} {review.handle ? `· ${review.handle}` : ""}
          </div>
          <button
            onClick={handleCopyLink}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs text-zinc-200 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Copied" : "Share"}</span>
          </button>
        </div>

        {/* 6 Story Progress Bars */}
        <div role="tablist" aria-label="Review slides" className="grid grid-cols-6 gap-2">
          {SLIDE_LABELS.map((label, idx) => (
            <button
              key={label}
              role="tab"
              aria-selected={idx === slide}
              onClick={() => setSlide(idx)}
              className="group text-left cursor-pointer"
            >
              <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    idx < slide
                      ? "w-full bg-amber-400"
                      : idx === slide
                        ? "w-full bg-gradient-to-r from-amber-300 via-rose-400 to-sky-400"
                        : "w-0"
                  }`}
                />
              </div>
              <span
                className={`mt-1.5 block font-mono-code text-[10px] uppercase tracking-wider transition-colors ${
                  idx === slide ? "text-zinc-100" : "text-zinc-500 group-hover:text-zinc-300"
                }`}
              >
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Slide Canvas */}
      <div className="my-6 flex-1 flex items-center">
        {/* SLIDE 0: COVER */}
        {slide === 0 && (
          <div
            key="slide-0"
            className="animate-slide-in w-full relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 via-zinc-900/90 to-amber-950/30 p-8 sm:p-12 shadow-2xl"
          >
            <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-300 font-mono-code text-xs uppercase tracking-wider">
              <Award className="w-3.5 h-3.5" />
              <span>2026 Jury Dossier</span>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div>
                <p className="text-zinc-400 text-sm uppercase tracking-widest font-mono-code">
                  {review.displayName} {review.handle && <span className="text-zinc-500">{review.handle}</span>}
                </p>
                <h1 className="mt-2 font-serif-display text-5xl sm:text-7xl leading-[0.95] text-zinc-50">
                  {review.archetype}
                </h1>
              </div>

              <div className="shrink-0 rounded-2xl bg-zinc-950/80 border border-amber-400/30 px-6 py-4 text-center">
                <div className="font-mono-code text-[11px] uppercase tracking-widest text-amber-300/80">
                  Jury Score
                </div>
                <div className="mt-1 font-mono-code text-4xl font-bold text-amber-300">
                  {review.overallScore}
                  <span className="text-lg text-zinc-500">/100</span>
                </div>
              </div>
            </div>

            <p className="mt-6 text-lg sm:text-xl text-zinc-300 leading-relaxed max-w-2xl">
              “{review.tagline}”
            </p>

            {hasStatsPills && (
              <div className="mt-8 pt-6 border-t border-zinc-800/80 flex flex-wrap gap-2">
                {typeof review.inputStats.repos === "number" && (
                  <span className="px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 font-mono-code text-xs text-zinc-300">
                    {review.inputStats.repos} active in 2026
                  </span>
                )}
                {typeof review.inputStats.deploys === "number" && (
                  <span className="px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 font-mono-code text-xs text-zinc-300">
                    {review.inputStats.deploys} Netlify sites
                  </span>
                )}
                {review.inputStats.topLanguages?.map((lang) => (
                  <span
                    key={lang}
                    className="px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/20 font-mono-code text-xs text-amber-200"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SLIDE 1: CLAUDE */}
        {slide === 1 && (
          <div
            key="slide-1"
            className="animate-slide-in w-full relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-br from-zinc-950 via-amber-950/20 to-zinc-950 p-8 sm:p-12 shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-amber-200">Judge 01 · Claude</div>
                  <div className="text-xs text-zinc-400">{claude.role}</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 font-mono-code text-[11px] text-zinc-400">
                  <Zap className="w-3 h-3 text-amber-400" />
                  {claude.model} · {formatLatency(claude.latencyMs)}
                </span>
                <span className="px-3 py-1 rounded-md bg-amber-400/15 border border-amber-400/30 font-mono-code text-sm font-semibold text-amber-300">
                  {claude.score}/100
                </span>
              </div>
            </div>

            <h2 className="mt-8 font-serif-display text-4xl sm:text-5xl text-amber-50 leading-tight">
              “{claude.headline}”
            </h2>
            <p className="mt-5 text-base sm:text-lg text-zinc-300 leading-relaxed">{claude.verdict}</p>

            <div className="mt-8 grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4">
                <div className="font-mono-code text-[11px] uppercase tracking-wider text-amber-300">
                  Underrated Win
                </div>
                <p className="mt-1.5 text-sm text-zinc-200 leading-relaxed">{claude.highlight}</p>
              </div>
              {claude.advice && (
                <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4">
                  <div className="font-mono-code text-[11px] uppercase tracking-wider text-amber-300">
                    2027 Counsel
                  </div>
                  <p className="mt-1.5 text-sm text-zinc-200 leading-relaxed">{claude.advice}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SLIDE 2: GPT */}
        {slide === 2 && (
          <div
            key="slide-2"
            className="animate-slide-in w-full relative overflow-hidden rounded-3xl border border-rose-500/30 bg-gradient-to-br from-zinc-950 via-rose-950/20 to-zinc-950 p-8 sm:p-12 shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-rose-200">Judge 02 · GPT</div>
                  <div className="text-xs text-zinc-400">{openai.role}</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 font-mono-code text-[11px] text-zinc-400">
                  <Zap className="w-3 h-3 text-rose-400" />
                  {openai.model} · {formatLatency(openai.latencyMs)}
                </span>
                <span className="px-3 py-1 rounded-md bg-rose-500/15 border border-rose-500/30 font-mono-code text-sm font-semibold text-rose-300">
                  {openai.score}/100
                </span>
              </div>
            </div>

            <h2 className="mt-8 font-serif-display text-4xl sm:text-5xl text-rose-50 leading-tight">
              “{openai.headline}”
            </h2>
            <p className="mt-5 text-base sm:text-lg text-zinc-300 leading-relaxed">{openai.verdict}</p>

            <div className="mt-8 grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-zinc-900/70 border border-rose-500/20 p-4">
                <div className="font-mono-code text-[11px] uppercase tracking-wider text-rose-400">
                  Direct Hit
                </div>
                <p className="mt-1.5 text-sm text-zinc-200 leading-relaxed">{openai.highlight}</p>
              </div>
              {openai.advice && (
                <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4">
                  <div className="font-mono-code text-[11px] uppercase tracking-wider text-rose-300">
                    Tough Love for 2027
                  </div>
                  <p className="mt-1.5 text-sm text-zinc-200 leading-relaxed">{openai.advice}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SLIDE 3: GEMINI */}
        {slide === 3 && (
          <div
            key="slide-3"
            className="animate-slide-in w-full relative overflow-hidden rounded-3xl border border-sky-500/30 bg-gradient-to-br from-zinc-950 via-sky-950/20 to-indigo-950/20 p-8 sm:p-12 shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-sky-200">Judge 03 · Gemini</div>
                  <div className="text-xs text-zinc-400">{gemini.role}</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 font-mono-code text-[11px] text-zinc-400">
                  <Zap className="w-3 h-3 text-sky-400" />
                  {gemini.model} · {formatLatency(gemini.latencyMs)}
                </span>
                <span className="px-3 py-1 rounded-md bg-sky-500/15 border border-sky-400/30 font-mono-code text-sm font-semibold text-sky-300">
                  {gemini.score}/100
                </span>
              </div>
            </div>

            <h2 className="mt-8 font-serif-display text-4xl sm:text-5xl text-sky-50 leading-tight">
              “{gemini.headline}”
            </h2>
            <p className="mt-4 text-base text-zinc-300 leading-relaxed">{gemini.verdict}</p>

            {gemini.predictions && gemini.predictions.length > 0 && (
              <div className="mt-6 space-y-2.5">
                <div className="font-mono-code text-[11px] uppercase tracking-wider text-sky-300">
                  3 Predictions for 2027
                </div>
                {gemini.predictions.map((pred, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 rounded-xl bg-zinc-900/75 border border-zinc-800 px-4 py-3"
                  >
                    <span className="font-mono-code text-xs text-sky-400 mt-0.5">0{idx + 1}</span>
                    <span className="text-sm text-zinc-200">{pred}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SLIDE 4: VERDICT & LIVE VOTE */}
        {slide === 4 && (
          <div
            key="slide-4"
            className="animate-slide-in w-full rounded-3xl border border-zinc-800 bg-zinc-950/90 p-7 sm:p-10 shadow-2xl space-y-6"
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="inline-flex items-center gap-2 text-amber-300 font-mono-code text-xs uppercase tracking-wider">
                <Vote className="w-4 h-4" />
                <span>The Deliberation · Cast Your Vote</span>
              </div>
              <span className="font-mono-code text-xs text-zinc-400">
                {votes.total} {votes.total === 1 ? "vote" : "votes"} in Netlify DB
              </span>
            </div>

            <p className="font-serif-display text-3xl sm:text-4xl text-zinc-100 leading-snug">
              {review.debateLine}
            </p>

            <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900/80 border border-zinc-800 font-mono-code text-xs text-zinc-300">
              <Scale className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {scoreSpread >= 6 ? "Biggest Jury Split:" : "Jury Consensus:"}{" "}
                <strong className="text-zinc-100">
                  {highestJudge.name} {highestJudge.score}
                </strong>{" "}
                vs{" "}
                <strong className="text-zinc-100">
                  {lowestJudge.name} {lowestJudge.score}
                </strong>{" "}
                ({scoreSpread === 0 ? "unanimous" : `${scoreSpread}-pt spread`})
              </span>
            </div>

            <div className="grid sm:grid-cols-3 gap-3.5">
              {(
                [
                  {
                    key: "claude" as JudgeKey,
                    v: claude,
                    accent: "border-amber-400/40 bg-amber-400/10 text-amber-200",
                    bar: "bg-amber-400",
                  },
                  {
                    key: "openai" as JudgeKey,
                    v: openai,
                    accent: "border-rose-400/40 bg-rose-500/10 text-rose-200",
                    bar: "bg-rose-400",
                  },
                  {
                    key: "gemini" as JudgeKey,
                    v: gemini,
                    accent: "border-sky-400/40 bg-sky-500/10 text-sky-200",
                    bar: "bg-sky-400",
                  },
                ] as const
              ).map(({ key, v, accent, bar }) => {
                const selected = votedFor === key;
                const voteCount = votes[key];
                const percentage = pct(voteCount);
                return (
                  <button
                    key={key}
                    onClick={() => handleVote(key)}
                    disabled={voting}
                    className={`text-left rounded-2xl p-5 border transition-all cursor-pointer ${
                      selected
                        ? `${accent} ring-2 ring-white/30 scale-[1.01]`
                        : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-base text-zinc-100">{v.name}</span>
                      <span className="font-mono-code text-sm text-zinc-300">{v.score}/100</span>
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">{v.role}</div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between font-mono-code text-xs mb-1.5">
                        <span className="text-zinc-300">
                          {selected ? "Your pick ✓" : "Vote most accurate"}
                        </span>
                        <span className="text-zinc-200">{percentage}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${bar}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <div className="mt-1 font-mono-code text-[11px] text-zinc-500">
                        {voteCount} {voteCount === 1 ? "vote" : "votes"}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SLIDE 5: SHAREABLE AWARDS CARD */}
        {slide === 5 && (
          <div key="slide-5" className="animate-slide-in w-full space-y-5">
            <div
              ref={shareCardRef}
              className="rounded-3xl border border-amber-400/30 bg-gradient-to-br from-[#0e0e12] via-[#13121a] to-[#1a140d] p-6 sm:p-10 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono-code text-amber-300/90 uppercase tracking-widest">
                <span className="inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 shrink-0" />
                  The 2026 Jury
                </span>
                <span>Netlify Unwrapped</span>
              </div>

              <div className="mt-6 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm text-zinc-400">
                    {review.displayName} {review.handle || ""}
                  </div>
                  <div className="mt-1.5 font-serif-display text-3xl sm:text-5xl leading-[1.15] text-zinc-50">
                    {review.archetype}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono-code text-[10px] uppercase text-zinc-400">Overall</div>
                  <div className="font-mono-code text-3xl sm:text-4xl font-bold text-amber-300 leading-none mt-1">
                    {review.overallScore}
                  </div>
                </div>
              </div>

              <p className="mt-5 text-sm sm:text-base text-zinc-300 leading-relaxed">
                “{review.tagline}”
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-black/40 border border-amber-400/20 p-3.5">
                  <div className="font-mono-code text-[10px] text-amber-300">CLAUDE · {claude.score}</div>
                  <div className="mt-1.5 text-xs text-zinc-200 leading-relaxed line-clamp-3">
                    “{claude.headline}”
                  </div>
                </div>
                <div className="rounded-xl bg-black/40 border border-rose-400/20 p-3.5">
                  <div className="font-mono-code text-[10px] text-rose-300">GPT · {openai.score}</div>
                  <div className="mt-1.5 text-xs text-zinc-200 leading-relaxed line-clamp-3">
                    “{openai.headline}”
                  </div>
                </div>
                <div className="rounded-xl bg-black/40 border border-sky-400/20 p-3.5">
                  <div className="font-mono-code text-[10px] text-sky-300">GEMINI · {gemini.score}</div>
                  <div className="mt-1.5 text-xs text-zinc-200 leading-relaxed line-clamp-3">
                    “{gemini.headline}”
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-code text-zinc-400">
                <span>Powered by Netlify AI Gateway + Netlify Database</span>
                <span>/r/{review.slug}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={handleDownloadCard}
                disabled={downloading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{downloading ? "Rendering PNG..." : "Download Share Card"}</span>
              </button>
              <button
                onClick={handleCopyLink}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 font-medium text-sm transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? "Link Copied!" : "Copy Share Link"}</span>
              </button>
              <a
                href={xShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-sm transition-colors"
              >
                <Share2 className="w-4 h-4" />
                <span>Post to X</span>
              </a>
              <button
                onClick={onBackHome}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-300 text-sm transition-colors cursor-pointer"
              >
                <span>Judge Another 2026</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center justify-between gap-2 pt-2">
        <button
          onClick={() => setSlide((s) => Math.max(0, s - 1))}
          disabled={slide === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-900 border border-zinc-800 text-sm text-zinc-200 hover:border-zinc-700 disabled:opacity-35 disabled:hover:border-zinc-800 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <span className="font-mono-code text-xs text-zinc-500 text-center">
          Slide {slide + 1} / {SLIDE_LABELS.length}
          <span className="hidden sm:inline"> · Use ← → keys</span>
        </span>

        <button
          onClick={() => setSlide((s) => Math.min(SLIDE_LABELS.length - 1, s + 1))}
          disabled={slide === SLIDE_LABELS.length - 1}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-sm disabled:opacity-35 disabled:hover:bg-zinc-100 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <span>{slide === 4 ? "Share Card" : "Next"}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
