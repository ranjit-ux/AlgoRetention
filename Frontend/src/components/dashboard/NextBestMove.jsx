import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BrainCircuit, Check, RefreshCw, Target, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { recordBrainInteraction } from "@/services/brainApi";

const evidenceLabels = {
  strong: "Strong evidence",
  moderate: "Moderate evidence",
  limited: "Limited evidence",
  no_history: "No review history",
};

const actionLabels = {
  recover_forgotten_problem: "Recover problem",
  revise_problem: "Start revision",
  practice_weak_problem: "Practice problem",
  practice_weak_topic: "Explore topic",
  complete_first_review: "Start first review",
  add_first_problem: "Add a problem",
  practice_new_problem: "Choose a problem",
  practice_company_question: "Solve on LeetCode",
};

const confidenceMeta = {
  high: { bars: 3, color: "bg-[#c6f432]", text: "text-[#c6f432]" },
  medium: { bars: 2, color: "bg-amber-400", text: "text-amber-400" },
  low: { bars: 1, color: "bg-zinc-500", text: "text-zinc-400" },
};

const surface =
  "relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#16161a] to-[#0f0f11] ring-1 ring-white/[0.06]";

const Glow = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#c6f432]/[0.09] blur-3xl"
  />
);

const NextBestMove = ({ data, loading, error, onDismissed }) => {
  const navigate = useNavigate();
  const shownRef = useRef(null);
  const shownRequestRef = useRef(null);

  const [dismissing, setDismissing] = useState(false);
  const [dismissedId, setDismissedId] = useState(null);

  const recommendation = data?.recommendation;
  const recommendationId = data?.recommendationId;

  const payload = useMemo(() => {
    if (!recommendationId || !recommendation) return null;

    return {
      recommendationId,
      recommendation: {
        type: recommendation.type,
        problemNumber: recommendation.problemNumber,
        title: recommendation.title,
        topic: recommendation.topic,
        topics: recommendation.topics?.length
          ? recommendation.topics
          : recommendation.topic
            ? [recommendation.topic]
            : [],
        difficulty: recommendation.difficulty,
        companies: recommendation.companies ?? [],
      },
    };
  }, [recommendationId, recommendation]);

  useEffect(() => {
    if (loading || error || !payload || shownRef.current === recommendationId) return;

    shownRef.current = recommendationId;

    shownRequestRef.current = recordBrainInteraction({
      event: "shown",
      ...payload,
    }).catch((err) => {
      console.warn("Failed to record impression:", err);
    });
  }, [loading, error, payload, recommendationId]);

  useEffect(() => {
    setDismissedId(null);
    setDismissing(false);
  }, [recommendationId]);

  const handleAction = () => {
    if (!recommendation) return;

    if (payload) {
      (shownRequestRef.current ?? Promise.resolve())
        .then(() =>
          recordBrainInteraction({
            event: "accepted",
            ...payload,
          })
        )
        .catch((err) => console.warn("Acceptance recording failed:", err));
    }

    if (recommendation.type === "practice_company_question") {
      const url = recommendation.link;

      if (url && /^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/?$/i.test(url)) {
        window.open(url, "_blank", "noopener,noreferrer");
      } else {
        navigate("/problems");
      }
      return;
    }

    if (["add_first_problem", "practice_new_problem"].includes(recommendation.type)) {
      navigate("/problems");
      return;
    }

    if (recommendation.problemId) {
      navigate("/revisions", {
        state: {
          recommendedProblemId: recommendation.problemId,
          recommendationId: payload?.recommendationId,
          recommendation: payload?.recommendation,
        },
      });
      return;
    }

    navigate(recommendation.type === "practice_weak_topic" ? "/problems" : "/revisions");
  };

  const handleDismiss = async () => {
    if (!payload || dismissing || dismissedId === recommendationId) return;

    setDismissing(true);

    try {
      await (shownRequestRef.current ?? Promise.resolve());

      await recordBrainInteraction({
        event: "dismissed",
        ...payload,
      });

      setDismissedId(recommendationId);
      await onDismissed?.();
    } catch (err) {
      console.error("Dismissal failed:", err);
    } finally {
      setDismissing(false);
    }
  };

  /* ---------- Loading ---------- */
  if (loading) {
    return (
      <section className={`${surface} px-6 py-7 sm:px-8`} aria-busy="true">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 animate-pulse rounded-full bg-white/[0.07] motion-reduce:animate-none" />
          <div className="h-3 w-28 animate-pulse rounded-full bg-white/10 motion-reduce:animate-none" />
        </div>
        <div className="mt-6 h-6 w-72 max-w-full animate-pulse rounded-full bg-white/[0.08] motion-reduce:animate-none" />
        <div className="mt-3 h-3 w-56 max-w-full animate-pulse rounded-full bg-white/[0.05] motion-reduce:animate-none" />
      </section>
    );
  }

  /* ---------- Error / empty ---------- */
  if (error || !recommendation) {
    return (
      <section
        className={`${surface} flex items-center justify-between gap-4 px-6 py-5 sm:px-8`}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#c6f432]/10 text-[#c6f432]">
            <BrainCircuit size={16} />
          </span>
          <div>
            <p className="text-sm font-medium text-white">Laddr Brain</p>
            <p className="text-xs text-zinc-400">Recommendation temporarily unavailable.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismissed}
          className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] px-4 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6f432]/60"
        >
          <RefreshCw size={13} />
          Retry
        </button>
      </section>
    );
  }

  /* ---------- Main ---------- */
  const confidence = recommendation.recommendationConfidence;
  const evidence = recommendation.recommendationEvidence;
  const level = confidence?.level ?? "low";
  const meta = confidenceMeta[level] ?? confidenceMeta.low;
  const actionLabel = actionLabels[recommendation.type] ?? "View recommendation";
  const isRevision =
    recommendation.type === "revise_problem" ||
    recommendation.type === "recover_forgotten_problem";
  const isDismissed = dismissedId === recommendationId;
  const note = evidence?.reason || confidence?.meaning;
  const displayedTopics = Array.isArray(recommendation.topics)
  && recommendation.topics.length > 0
    ? [...new Map(
        recommendation.topics
          .filter(Boolean)
          .map((topic) => [topic.toLowerCase(), topic])
      ).values()]
    : recommendation.topic
      ? [recommendation.topic]
      : [];

  return (
    <section className={surface}>
      <Glow />

      <div className="relative flex flex-col gap-7 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        {/* Left: content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#c6f432]/10 text-[#c6f432] ring-1 ring-[#c6f432]/20">
              <BrainCircuit size={16} />
            </span>
            <p className="text-sm text-zinc-400">
              <span className="font-semibold text-[#c6f432]">Laddr Brain</span>
              <span className="mx-2 text-zinc-700">|</span>
              Your next best move
            </p>
          </div>

          <h3 className="mt-5 text-2xl font-semibold leading-tight tracking-tight text-white sm:text-[1.65rem]">
            {recommendation.title}
          </h3>

          {recommendation.reason && (
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">
              {recommendation.reason}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {displayedTopics.map((topic, index) => (
              <span
                key={topic}
                className={
                  index === 0
                    ? "rounded-full bg-[#c6f432]/10 px-3 py-1 text-xs font-medium text-[#c6f432]"
                    : "rounded-full bg-white/[0.06] px-3 py-1 text-xs text-zinc-300"
                }
              >
                {topic}
              </span>
            ))}

            {recommendation.difficulty && (
              <span className="rounded-full bg-white/[0.06] px-3 py-1 text-xs text-zinc-300">
                {recommendation.difficulty}
              </span>
            )}

            <span className="rounded-full bg-white/[0.06] px-3 py-1 text-xs text-zinc-400">
              {evidenceLabels[recommendation.evidence] ??
                recommendation.evidence ??
                "Evidence not specified"}
            </span>

            <span
              className={`inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 text-xs ${meta.text}`}
            >
              <span className="flex items-end gap-[3px]" aria-hidden="true">
                {[1, 2, 3].map((n) => (
                  <span
                    key={n}
                    className={`w-[3px] rounded-full ${
                      n <= meta.bars ? meta.color : "bg-white/15"
                    }`}
                    style={{ height: 4 + n * 3 }}
                  />
                ))}
              </span>
              {level.charAt(0).toUpperCase() + level.slice(1)} confidence
            </span>
          </div>

          {note && (
            <p className="mt-4 max-w-xl text-xs leading-relaxed text-zinc-500">{note}</p>
          )}
        </div>

        {/* Right: actions */}
        <div className="flex shrink-0 flex-row items-center gap-3 lg:flex-col lg:items-stretch lg:gap-2">
          <button
            type="button"
            onClick={handleAction}
            className="group inline-flex min-h-11 items-center justify-center gap-2.5 rounded-full bg-[#c6f432] px-6 text-sm font-semibold text-[#0b0b0c] shadow-[0_8px_30px_-8px_rgba(198,244,50,0.55)] transition hover:bg-[#d8ff63] hover:shadow-[0_10px_36px_-8px_rgba(198,244,50,0.7)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6f432]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111113]"
          >
            {isRevision ? <RefreshCw size={15} /> : <Target size={15} />}
            {actionLabel}
            <ArrowRight
              size={15}
              className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            disabled={dismissing || isDismissed}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-xs text-zinc-500 transition hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-zinc-500"
          >
            {dismissing ? (
              <RefreshCw size={12} className="animate-spin motion-reduce:animate-none" />
            ) : isDismissed ? (
              <Check size={12} />
            ) : (
              <X size={12} />
            )}
            {dismissing ? "Updating" : isDismissed ? "Dismissed" : "Not now"}
          </button>
        </div>
      </div>
    </section>
  );
};

export default NextBestMove;