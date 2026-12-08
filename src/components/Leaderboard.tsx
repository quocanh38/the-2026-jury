import { Flame, HeartHandshake, Sparkles, Trophy, ArrowUpRight } from "lucide-react";
import type { JudgeKey, LeaderboardResponse, ReviewRecord } from "../types";

interface LeaderboardProps {
  data: LeaderboardResponse | null;
  loading: boolean;
  onOpenReview: (review: ReviewRecord) => void;
}

const JUDGE_STYLE: Record<
  JudgeKey,
  { bar: string; badge: string; icon: typeof Flame }
> = {
  claude: {
    bar: "bg-amber-400",
    badge: "text-amber-300 bg-amber-400/10 border-amber-400/25",
    icon: HeartHandshake,
  },
  openai: {
    bar: "bg-rose-400",
    badge: "text-rose-300 bg-rose-500/10 border-rose-500/25",
    icon: Flame,
  },
  gemini: {
    bar: "bg-sky-400",
    badge: "text-sky-300 bg-sky-500/10 border-sky-500/25",
    icon: Sparkles,
  },
};

export function Leaderboard({ data, loading, onOpenReview }: LeaderboardProps) {
  if (loading && !data) {
    return (
      <div className="rounded-3xl border border-zinc-800/80 bg-zinc-900/30 p-8 animate-pulse">
        <div className="h-5 w-48 bg-zinc-800 rounded" />
        <div className="mt-6 grid sm:grid-cols-3 gap-4">
          <div className="h-24 bg-zinc-800/70 rounded-2xl" />
          <div className="h-24 bg-zinc-800/70 rounded-2xl" />
          <div className="h-24 bg-zinc-800/70 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <section className="space-y-8">
      {/* Global Judge Standings */}
      <div className="rounded-3xl border border-zinc-800/90 bg-zinc-950/70 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 font-mono-code text-xs uppercase tracking-wider text-amber-300">
              <Trophy className="w-3.5 h-3.5" />
              <span>Community Judge Leaderboard</span>
            </div>
            <h2 className="mt-1 text-xl sm:text-2xl font-bold text-zinc-100">
              Which AI nails 2026 best?
            </h2>
          </div>
          <div className="font-mono-code text-xs text-zinc-400 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-full">
            {data.totals.reviews} reviews · {data.totals.votes} votes in Postgres
          </div>
        </div>

        <div className="mt-6 grid sm:grid-cols-3 gap-4">
          {data.judgeStandings.map((item, idx) => {
            const style = JUDGE_STYLE[item.judge];
            const Icon = style.icon;
            return (
              <div
                key={item.judge}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold ${style.badge}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.name}
                  </span>
                  <span className="font-mono-code text-xs text-zinc-500">#{idx + 1}</span>
                </div>
                <div className="mt-3 text-xs text-zinc-400">{item.role}</div>
                <div className="mt-4">
                  <div className="flex items-baseline justify-between font-mono-code">
                    <span className="text-2xl font-bold text-zinc-100">{item.percentage}%</span>
                    <span className="text-xs text-zinc-400">{item.votes} votes</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Community Reviews */}
      {data.recent.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-mono-code text-xs uppercase tracking-widest text-zinc-400">
              Recent Verdicts from Builders
            </h3>
          </div>
          <div className="grid sm:grid-cols-2 gap-3.5">
            {data.recent.map((r) => (
              <button
                key={r.slug}
                onClick={() => onOpenReview(r)}
                className="group text-left rounded-2xl border border-zinc-800/80 bg-zinc-900/40 hover:bg-zinc-900/80 hover:border-zinc-700 p-4 transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-zinc-400">
                      {r.displayName} {r.handle || ""}
                    </div>
                    <div className="mt-0.5 font-serif-display text-2xl text-zinc-100 group-hover:text-amber-200 transition-colors">
                      {r.archetype}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono-code text-sm font-semibold text-amber-300">
                    <span>{r.overallScore}</span>
                    <ArrowUpRight className="w-4 h-4 text-zinc-500 group-hover:text-amber-300 transition-colors" />
                  </div>
                </div>
                <p className="mt-2 text-xs text-zinc-400 line-clamp-2">{r.tagline}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
