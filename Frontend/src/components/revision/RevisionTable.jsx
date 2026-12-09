
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  ExternalLink,
  RotateCcw,
} from "lucide-react";

import RevisionModal from "./RevisionModal";

const difficultyStyles = {
  Easy: "text-emerald-400",
  Medium: "text-amber-400",
  Hard: "text-rose-400",
};

const getDueInfo = (date) => {
  if (!date) {
    return { label: "Not scheduled", tone: "text-zinc-500" };
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return { label: "Not scheduled", tone: "text-zinc-500" };
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const due = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate()
  );

  const days = Math.round((due - today) / 86400000);

  if (days < 0) {
    return {
      label: `${Math.abs(days)}d overdue`,
      tone: "text-rose-400",
    };
  }

  if (days === 0) {
    return { label: "Due today", tone: "text-[#c6f432]" };
  }

  return {
    label: `Due in ${days}d`,
    tone: "text-zinc-400",
  };
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
};

const RevisionTable = ({
  problems = [],
  loading,
  fetchRevisions,
  recommendedProblemId,
  recommendedProblem,
  recommendationId,
  recommendation,
}) => {
  const [selectProblem, setSelectProblem] = useState(null);
  const [open, setOpen] = useState(false);

  const autoOpenedProblemId = useRef(null);

  const completionContext =
    recommendationId &&
    recommendation &&
    recommendedProblemId &&
    selectProblem &&
    String(selectProblem._id ?? selectProblem.id) ===
      String(recommendedProblemId)
      ? { recommendationId, recommendation }
      : null;

  useEffect(() => {
    if (loading || !recommendedProblemId) return;

    const id = String(recommendedProblemId);

    if (autoOpenedProblemId.current === id) return;

    const problemFromQueue = problems.find(
      (problem) => String(problem._id ?? problem.id) === id
    );

    const problemToOpen =
      problemFromQueue ??
      (recommendedProblem &&
      String(recommendedProblem._id ?? recommendedProblem.id) === id
        ? recommendedProblem
        : null);

    if (!problemToOpen) return;

    autoOpenedProblemId.current = id;
    setSelectProblem(problemToOpen);
    setOpen(true);
  }, [
    loading,
    problems,
    recommendedProblemId,
    recommendedProblem,
  ]);

  const openRevision = (problem) => {
    setSelectProblem(problem);
    setOpen(true);
  };

  if (loading) {
    return (
      <div className="divide-y divide-white/[0.06] border-y border-white/[0.08]">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="flex h-[78px] animate-pulse items-center gap-5 px-4 motion-reduce:animate-none"
          >
            <div className="h-3 w-5 bg-white/[0.06]" />
            <div className="h-3 flex-1 bg-white/[0.06]" />
            <div className="h-3 w-16 bg-white/[0.06]" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      {problems.length === 0 ? (
        <div className="border-y border-white/[0.09] py-16 text-center">
          <CheckCircle2
            size={27}
            className="mx-auto mb-5 text-[#c6f432]"
            strokeWidth={1.5}
          />

          <h3 className="text-xl font-semibold tracking-tight text-white">
            Nothing waiting for you.
          </h3>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-zinc-500">
            Your revision queue is clear. Keep solving and Laddr will help
            you remember what you've learned.
          </p>
        </div>
      ) : (
        <div className="min-w-0">
          {/* Queue header */}
          <div className="hidden grid-cols-[42px_minmax(0,1fr)_100px_120px_110px] gap-4 border-y border-white/[0.09] bg-white/[0.015] px-5 py-3 text-[9px] font-semibold tracking-[0.15em] text-zinc-600 sm:grid">
            <span>#</span>
            <span>PROBLEM</span>
            <span>DIFFICULTY</span>
            <span>NEXT REVIEW</span>
            <span className="text-right">ACTION</span>
          </div>

          {/* Problem rows */}
          <div className="divide-y divide-white/[0.065]">
            {problems.map((problem, index) => {
              const id = problem._id ?? problem.id;

              const isRecommended =
                recommendedProblemId &&
                String(id) === String(recommendedProblemId);

              const dueInfo = getDueInfo(problem.nextRevisionDate);

              return (
                <div
                  key={id}
                  className={`group relative grid grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-3 px-3 py-5 transition-colors hover:bg-white/[0.025] sm:grid-cols-[42px_minmax(0,1fr)_100px_120px_110px] sm:gap-4 sm:px-5 ${
                    isRecommended
                      ? "bg-[#c6f432]/[0.035]"
                      : ""
                  }`}
                >
                  {isRecommended && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 top-0 w-[2px] bg-[#c6f432]"
                    />
                  )}

                  <span className="font-mono text-[10px] tabular-nums text-zinc-600">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openRevision(problem)}
                        className="max-w-full truncate text-left text-[13px] font-medium text-zinc-200 transition hover:text-[#c6f432]"
                      >
                        {problem.title || "Untitled problem"}
                      </button>

                      {isRecommended && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-[#c6f432]">
                          <BrainCircuit size={11} />
                          Brain pick
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 text-[11px] text-zinc-600">
                      <span className="truncate">
                        {problem.topic || "Uncategorised"}
                      </span>

                      {problem.problemNumber != null && (
                        <>
                          <span className="text-zinc-700">/</span>
                          <span>#{problem.problemNumber}</span>
                        </>
                      )}

                      {problem.link && (
                        <a
                          href={problem.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${problem.title} externally`}
                          className="inline-flex items-center text-zinc-600 transition hover:text-[#c6f432]"
                        >
                          <ExternalLink size={11} />
                        </a>
                      )}
                    </div>

                    <div className="mt-2 flex items-center gap-1.5 sm:hidden">
                      <Clock3 size={11} className="text-zinc-600" />
                      <span className={`text-[10px] ${dueInfo.tone}`}>
                        {dueInfo.label}
                      </span>
                      <span className="text-zinc-700">·</span>
                      <span
                        className={`text-[10px] ${
                          difficultyStyles[problem.difficulty] ||
                          "text-zinc-500"
                        }`}
                      >
                        {problem.difficulty || "—"}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`hidden text-[11px] font-medium sm:block ${
                      difficultyStyles[problem.difficulty] ||
                      "text-zinc-500"
                    }`}
                  >
                    {problem.difficulty || "—"}
                  </span>

                  <div className="hidden sm:block">
                    <p className={`text-[11px] font-medium ${dueInfo.tone}`}>
                      {dueInfo.label}
                    </p>
                    <p className="mt-1 text-[10px] text-zinc-600">
                      {formatDate(problem.nextRevisionDate)}
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => openRevision(problem)}
                      className={`inline-flex min-h-9 items-center gap-2 px-3 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6f432] ${
                        isRecommended
                          ? "bg-[#c6f432] text-[#0b0b0c] hover:bg-[#d8ff63]"
                          : "border border-white/[0.12] text-zinc-300 hover:border-[#c6f432]/50 hover:text-[#c6f432]"
                      }`}
                    >
                      <RotateCcw size={12} />
                      <span className="hidden sm:inline">Revise</span>
                      <ArrowUpRight size={12} className="sm:hidden" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <RevisionModal
        open={open}
        setOpen={setOpen}
        problem={selectProblem}
        onRevisionComplete={fetchRevisions}
        completionContext={completionContext}
      />
    </>
  );
};

export default RevisionTable;
