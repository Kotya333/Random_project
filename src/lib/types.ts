export type Verdict =
  | "OK"
  | "PARTIAL"
  | "WA"
  | "TLE"
  | "MLE"
  | "RE"
  | "CE"
  | "FAIL";

export type ProblemRow = {
  id: string;
  user_id: string;
  source: "codeforces" | "manual";
  contest_id: number | null;
  problem_index: string | null;
  name: string;
  rating: number | null;
  tags: string[];
  verdict: string;
  url: string | null;
  solved_at: string;
  note: string | null;
  imported: boolean;
  created_at: string;
};

export type EventKind = "tour" | "demke" | "olympiad" | "team" | "vsh5";

export type EventRow = {
  id: string;
  user_id: string;
  kind: EventKind;
  title: string;
  date: string;
  duration_min: number | null;
  place: string | null;
  score: number | null;
  max_score: number | null;
  rating_delta: number | null;
  url: string | null;
  note: string | null;
  is_active: boolean;
  started_at: string | null;
  ends_at: string | null;
  created_at: string;
};

export type ProfileRow = {
  id: string;
  nickname: string;
  cf_handle: string | null;
  goal: number;
  created_at: string;
};

export const EVENT_KIND_LABELS: Record<EventKind, string> = {
  tour: "Тур",
  demke: "Демка",
  olympiad: "Олимпиада",
  team: "Командная",
  vsh5: "ВсОШ · 5 ч",
};

export const VERDICTS: Verdict[] = [
  "OK",
  "PARTIAL",
  "WA",
  "TLE",
  "MLE",
  "RE",
  "CE",
  "FAIL",
];
