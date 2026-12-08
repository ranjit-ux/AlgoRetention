
import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, RefreshCw } from "lucide-react";

const difficultyColors = {
  Easy: "text-emerald-400",
  Medium: "text-amber-400",
  Hard: "text-rose-400",
};

const DueTodayList = ({ problems = [] }) => {
  const navigate = useNavigate();
  const visibleProblems = problems.slice(0, 5);

  return (
    <section className="mb-9 min-w-0">
      <div className="mb-4 flex items-end justify-between gap-3 border-b border-white/[0.08] pb-3">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.14em] text-[#c6f432]">
            RETENTION QUEUE
          </p>
          <h2 className="mt-1 text-sm font-semibold text-white">
            Due for revision
          </h2>
          <p className="mt-1 text-[10px] text-zinc-600">
            {problems.length} {problems.length === 1 ? "problem" : "problems"} waiting
          </p>
        </div>

        {problems.length > 0 && (
          <button
            type="button"
            onClick={() => navigate("/revisions")}
            className="inline-flex shrink-0 items-center gap-1 text-[11px] text-zinc-500 transition hover:text-[#c6f432]"
          >
            Open queue <ArrowRight size={12} />
          </button>
        )}
      </div>

      {problems.length === 0 ? (
        <div className="flex items-center gap-3 py-7">
          <CheckCircle2 size={20} className="shrink-0 text-[#c6f432]" />
          <div>
            <p className="text-xs font-medium text-zinc-300">
              All caught up
            </p>
            <p className="mt-1 text-[11px] text-zinc-600">
              Your revision queue is clear.
            </p>
          </div>
        </div>
      ) : (
        <div>
          {visibleProblems.map((problem, index) => (
            <button
              key={problem._id || problem.id || `${problem.title}-${index}`}
              type="button"
              onClick={() => navigate("/revisions")}
              className="group flex w-full min-w-0 items-center gap-3 border-b border-white/[0.055] py-3 text-left transition hover:bg-white/[0.025]"
            >
              <span className="w-5 shrink-0 text-[10px] tabular-nums text-zinc-700">
                {String(index + 1).padStart(2, "0")}
              </span>

              <span className="min-w-0 flex-1 truncate text-xs font-medium text-zinc-300 transition group-hover:text-white">
                {problem.title || "Untitled problem"}
              </span>

              <span
                className={`shrink-0 text-[10px] ${
                  difficultyColors[problem.difficulty] || "text-zinc-500"
                }`}
              >
                {problem.difficulty || "Unknown"}
              </span>

              <ArrowRight
                size={12}
                className="shrink-0 text-zinc-700 transition group-hover:text-[#c6f432]"
              />
            </button>
          ))}

          {problems.length > 5 && (
            <button
              type="button"
              onClick={() => navigate("/revisions")}
              className="mt-3 text-[11px] text-zinc-500 transition hover:text-[#c6f432]"
            >
              +{problems.length - 5} more revisions →
            </button>
          )}
        </div>
      )}
    </section>
  );
};

export default DueTodayList;
