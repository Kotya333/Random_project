import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import type { ProblemRow } from "@/lib/types";
import { ratingClass, verdictClass, verdictLabel } from "@/lib/cf-colors";

function formatDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
  });
}

/** Строка дневника: лёгкая панель, без стекла — списки должны быть быстрыми. */
export function ProblemRowItem({ problem }: { problem: ProblemRow }) {
  const external = problem.url && problem.source === "codeforces";

  return (
    <li className="group flex items-center gap-3 px-4 py-3">
      <span
        aria-hidden
        className={[
          "grid h-9 w-14 shrink-0 place-items-center rounded-lg text-[13px] font-bold tabular-nums",
          problem.rating
            ? ratingClass(problem.rating) + " bg-black/[0.04] dark:bg-white/[0.08]"
            : "text-neutral-400 bg-black/[0.04] dark:bg-white/[0.08]",
        ].join(" ")}
      >
        {problem.rating ?? "—"}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold">
            {external ? (
              <a
                href={problem.url!}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                {problem.name}
              </a>
            ) : (
              problem.name
            )}
          </span>
          <span
            className={[
              "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold",
              verdictClass(problem.verdict),
            ].join(" ")}
          >
            {verdictLabel(problem.verdict)}
          </span>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          {problem.contest_id != null && problem.problem_index && (
            <span className="muted font-mono text-[11px]">
              {problem.contest_id}
              {problem.problem_index}
            </span>
          )}
          {problem.tags.slice(0, 3).map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
          {problem.tags.length > 3 && (
            <span className="muted text-[11px]">+{problem.tags.length - 3}</span>
          )}
        </div>
      </div>

      <span className="muted shrink-0 text-xs tabular-nums">
        {formatDate(problem.solved_at)}
      </span>
      {external && (
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          className="size-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5"
        />
      )}
    </li>
  );
}
