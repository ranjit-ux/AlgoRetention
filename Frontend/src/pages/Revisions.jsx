
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  ArrowRight,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import RevisionTable from "@/components/revision/RevisionTable";
import {
  getDueRevisions,
  getProblemById,
} from "@/services/problemApi";

const REVISION_PATH = "/revision";

const formatDate = (date) =>
  new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);

const Metric = ({ label, value, detail, accent = false }) => (
  <div className="min-w-0 border-l border-white/[0.09] pl-5 first:border-0 first:pl-0">
    <p className="text-xs text-zinc-500">{label}</p>
    <p
      className={`mt-2 text-3xl font-semibold tracking-tight tabular-nums ${
        accent ? "text-[#c6f432]" : "text-white"
      }`}
    >
      {value}
    </p>
    <p className="mt-1 text-xs text-zinc-600">{detail}</p>
  </div>
);

const Revisions = () => {
  const location = useLocation();

  const recommendedProblemId =
    location.state?.recommendedProblemId ?? null;
  const recommendationId = location.state?.recommendationId ?? null;
  const recommendation = location.state?.recommendation ?? null;

  const [problems, setProblems] = useState([]);
  const [recommendedProblem, setRecommendedProblem] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [recommendedProblemError, setRecommendedProblemError] =
    useState(false);

  const fetchRevisions = useCallback(async () => {
    setError(false);

    try {
      const data = await getDueRevisions();
      setProblems(Array.isArray(data.problems) ? data.problems : []);
    } catch (err) {
      console.error("Failed to fetch revisions:", err);
      setError(true);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadPage = async () => {
      setLoading(true);
      setError(false);
      setRecommendedProblemError(false);
      setRecommendedProblem(null);

      try {
        const data = await getDueRevisions();

        if (cancelled) return;

        const dueProblems = Array.isArray(data.problems)
          ? data.problems
          : [];

        setProblems(dueProblems);

        if (!recommendedProblemId) return;

        const alreadyInQueue = dueProblems.find(
          (problem) =>
            String(problem._id ?? problem.id) ===
            String(recommendedProblemId)
        );

        if (alreadyInQueue) {
          setRecommendedProblem(alreadyInQueue);
          return;
        }

        try {
          const result = await getProblemById(recommendedProblemId);

          if (cancelled) return;

          if (result?.problem) {
            setRecommendedProblem(result.problem);
          } else {
            setRecommendedProblemError(true);
          }
        } catch (err) {
          if (cancelled) return;

          console.error("Failed to fetch recommended problem:", err);
          setRecommendedProblemError(true);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load revisions:", err);
          setError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPage();

    return () => {
      cancelled = true;
    };
  }, [recommendedProblemId]);

  const stats = useMemo(() => {
    const easy = problems.filter((p) => p.difficulty === "Easy").length;
    const medium = problems.filter((p) => p.difficulty === "Medium").length;
    const hard = problems.filter((p) => p.difficulty === "Hard").length;

    return { total: problems.length, easy, medium, hard };
  }, [problems]);

  const handleRetry = () => {
    setLoading(true);
    fetchRevisions().finally(() => setLoading(false));
  };

  return (
    <main className="mx-auto w-full max-w-[1240px] space-y-12 pb-16">
      {/* Page introduction */}
      <header className="border-b border-white/[0.09] pb-9">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-600">
          <span>Laddr</span>
          <span>/</span>
          <span>Workspace</span>
          <span>/</span>
          <span className="text-[#c6f432]">Revision queue</span>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
          <div>
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#c6f432]">
              Your memory, strengthened
            </p>

            <h1 className="text-4xl font-semibold tracking-[-0.045em] text-white sm:text-5xl">
              Revision queue<span className="text-[#c6f432]">.</span>
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-7 text-zinc-500">
              Revisit what you've learned. Strengthen recall, one problem
              at a time.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-zinc-500">
            <CalendarDays size={15} className="text-[#c6f432]" />
            <span>{formatDate(new Date())}</span>
          </div>
        </div>
      </header>

      {/* Queue summary */}
      <section aria-label="Revision queue summary">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              Your current workload
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              {loading
                ? "Preparing your revision queue..."
                : stats.total === 0
                  ? "Your revision queue is clear."
                  : `${stats.total} problems are waiting for another review.`}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-600">
            <span className="h-2 w-2 rounded-full bg-[#c6f432]" />
            Live queue
          </div>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-y-7 border-y border-white/[0.09] py-6 sm:grid-cols-4">
          <Metric
            label="Waiting"
            value={loading ? "—" : stats.total}
            detail="Problems to revisit"
            accent
          />
          <Metric
            label="Easy"
            value={loading ? "—" : stats.easy}
            detail="Foundational recall"
          />
          <Metric
            label="Medium"
            value={loading ? "—" : stats.medium}
            detail="Applied understanding"
          />
          <Metric
            label="Hard"
            value={loading ? "—" : stats.hard}
            detail="Deeper problem solving"
          />
        </div>
      </section>

      {/* Brain recommendation status */}
      {recommendedProblemId && recommendedProblemError && !loading && (
        <div
          role="status"
          className="flex gap-3 border-l-2 border-amber-400 px-4 py-3 text-sm text-amber-300"
        >
          <CircleAlert size={18} className="shrink-0" />
          <p>
            The recommended problem couldn't be opened. Your revision
            queue is still available below.
          </p>
        </div>
      )}

      {/* Main queue */}
      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#c6f432]">
              <Sparkles size={13} />
              Execution
            </div>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-white">
              What needs your attention
            </h2>
          </div>

          <span className="text-xs tabular-nums text-zinc-600">
            {loading ? "Loading..." : `${stats.total} problems`}
          </span>
        </div>

        {error && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-y border-red-400/20 py-5">
            <div className="flex items-center gap-3 text-sm text-red-300">
              <CircleAlert size={17} />
              Unable to load your revision queue.
            </div>

            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 text-xs font-semibold text-white transition hover:text-[#c6f432]"
            >
              <RefreshCw size={14} />
              Try again
            </button>
          </div>
        )}

        <RevisionTable
          problems={problems}
          loading={loading}
          fetchRevisions={fetchRevisions}
          recommendedProblemId={recommendedProblemId}
          recommendedProblem={recommendedProblem}
          recommendationId={recommendationId}
          recommendation={recommendation}
        />
      </section>

      {/* Closing note */}
      {!loading && !error && problems.length === 0 && (
        <div className="flex items-center gap-2 border-t border-white/[0.07] pt-5 text-xs text-zinc-600">
          <CheckCircle2 size={14} className="text-[#c6f432]" />
          Consistency beats cramming. Keep building your memory.
        </div>
      )}
    </main>
  );
};

export default Revisions;
