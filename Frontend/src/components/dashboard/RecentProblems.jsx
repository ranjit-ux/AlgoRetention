
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, BookOpen } from "lucide-react";

const difficultyColors = {
  Easy: "text-emerald-400",
  Medium: "text-amber-400",
  Hard: "text-rose-400",
};

const RecentProblems = ({ problems = [] }) => {
  const navigate = useNavigate();
  const rows = Array.isArray(problems) ? problems.slice(0, 5) : [];

  return (
    <section className="mb-9 min-w-0">
      <div className="mb-4 flex items-end justify-between gap-3 border-b border-white/[0.08] pb-3">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.14em] text-[#c6f432]">
            YOUR PRACTICE
          </p>
          <h2 className="mt-1 text-sm font-semibold text-white">
            Recent problems
          </h2>
        </div>

        <button
          type="button"
          onClick={() => navigate("/problems")}
          className="text-[11px] text-zinc-500 transition hover:text-[#c6f432]"
        >
          View library ↗
        </button>
      </div>

      {rows.length === 0 ? (
        <div className="flex items-center gap-3 py-7">
          <BookOpen size={19} className="shrink-0 text-zinc-600" />
          <div>
            <p className="text-xs font-medium text-zinc-300">
              Your journey starts here
            </p>
            <p className="mt-1 text-[11px] text-zinc-600">
              Add problems you've solved to track your progress.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/problems")}
            className="ml-auto shrink-0 text-[11px] text-[#c6f432]"
          >
            Add problem →
          </button>
        </div>
      ) : (
        <div>
          {rows.map((problem, index) => (
            <button
              key={problem._id || problem.id || `${problem.title}-${index}`}
              type="button"
              onClick={() => navigate("/problems")}
              className="group flex w-full min-w-0 items-center gap-3 border-b border-white/[0.055] py-3 text-left transition hover:bg-white/[0.025]"
            >
              <span className="w-5 shrink-0 text-[10px] tabular-nums text-zinc-700">
                {String(index + 1).padStart(2, "0")}
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-zinc-300 transition group-hover:text-white">
                  {problem.title || "Untitled problem"}
                </span>
                <span className="mt-1 block truncate text-[10px] text-zinc-600">
                  {problem.topic || "Uncategorized"}
                </span>
              </span>

              <span
                className={`shrink-0 text-[10px] font-medium ${
                  difficultyColors[problem.difficulty] || "text-zinc-500"
                }`}
              >
                {problem.difficulty || "Unknown"}
              </span>

              <ArrowUpRight
                size={13}
                className="shrink-0 text-zinc-700 transition group-hover:text-[#c6f432]"
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
};

export default RecentProblems;
