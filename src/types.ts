export type JudgeKey = "claude" | "openai" | "gemini";

export interface JudgeVerdict {
  judge: JudgeKey;
  name: string;
  role: string;
  model: string;
  score: number;
  headline: string;
  verdict: string;
  highlight: string;
  advice?: string;
  predictions?: string[];
  latencyMs?: number;
  fallback?: boolean;
}

export interface InputStats {
  repos?: number;
  deploys?: number;
  topLanguages?: string[];
  highlights?: string[];
}

export interface VoteTally {
  claude: number;
  openai: number;
  gemini: number;
  total: number;
}

export interface ReviewRecord {
  id: number;
  slug: string;
  displayName: string;
  handle: string | null;
  sourceType: "github" | "netlify" | "manual" | "demo";
  archetype: string;
  tagline: string;
  overallScore: number;
  inputStats: InputStats;
  verdicts: {
    claude: JudgeVerdict;
    openai: JudgeVerdict;
    gemini: JudgeVerdict;
  };
  debateLine: string;
  isFeatured: boolean;
  createdAt: string;
  votes: VoteTally;
}

export interface LeaderboardResponse {
  totals: {
    reviews: number;
    votes: number;
  };
  judgeStandings: Array<{
    judge: JudgeKey;
    name: string;
    role: string;
    votes: number;
    percentage: number;
  }>;
  featured: ReviewRecord[];
  recent: ReviewRecord[];
}
