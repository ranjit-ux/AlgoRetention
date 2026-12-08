import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ExternalLink,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  getDailyPlan,
  getDailyPlanActivity,
  completeDailyPlanTask,
} from "@/services/dailyPlanApi";

const VALID_QUALITIES = [
  { value: 5, label: "Easy", hover: "hover:bg-[#c6f432]/15 hover:text-[#c6f432]" },
  { value: 4, label: "Medium", hover: "hover:bg-[#c6f432]/15 hover:text-[#c6f432]" },
  { value: 3, label: "Hard", hover: "hover:bg-amber-400/15 hover:text-amber-400" },
  { value: 0, label: "Forgot", hover: "hover:bg-red-400/15 hover:text-red-400" },
];

const surface =
  "relative rounded-3xl bg-gradient-to-br from-[#16161a] to-[#0f0f11] ring-1 ring-white/[0.06]";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6f432]/60";

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMonthRange(date) {
  const year = date.getFullYear();
  const month = date.getMonth();

  return {
    startDate: getDateKey(new Date(year, month, 1)),
    endDate: getDateKey(new Date(year, month + 1, 0)),
  };
}

function formatDate(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getCalendarCells(date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingDays = (firstDay.getDay() + 6) % 7;

  return [
    ...Array(leadingDays).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
}

const ProgressRing = ({ value, label }) => {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative h-14 w-14 shrink-0" role="img" aria-label={label}>
      <svg viewBox="0 0 48 48" className="h-full w-full -rotate-90">
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          strokeWidth="4"
          className="stroke-white/[0.08]"
        />
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          className="stroke-[#c6f432] transition-all duration-700 motion-reduce:transition-none"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value / 100)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold tabular-nums text-white">
        {value}%
      </span>
    </div>
  );
};

const DailyPlanSection = () => {
  const today = useMemo(() => new Date(), []);
  const todayKey = getDateKey(today);

  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );

  const [plan, setPlan] = useState(null);
  const [activity, setActivity] = useState([]);

  const [planLoading, setPlanLoading] = useState(true);
  const [activityLoading, setActivityLoading] = useState(true);
  const [completingTaskId, setCompletingTaskId] = useState(null);

  const [planError, setPlanError] = useState("");
  const [actionError, setActionError] = useState("");

  const loadPlan = useCallback(async (date) => {
    setPlanLoading(true);
    setPlanError("");

    try {
      const response = await getDailyPlan(date);
      setPlan(response.plan ?? null);
    } catch (error) {
      console.error("Failed to load daily plan:", error);
      setPlan(null);
      setPlanError(
        error.response?.data?.message ||
          "Couldn't load this day's plan. Please try again."
      );
    } finally {
      setPlanLoading(false);
    }
  }, []);

  const loadActivity = useCallback(async () => {
    const { startDate, endDate } = getMonthRange(visibleMonth);

    setActivityLoading(true);

    try {
      const response = await getDailyPlanActivity(startDate, endDate);
      setActivity(response.activity ?? []);
    } catch (error) {
      console.error("Failed to load daily plan activity:", error);
      setActivity([]);
    } finally {
      setActivityLoading(false);
    }
  }, [visibleMonth]);

  useEffect(() => {
    loadPlan(selectedDate);
  }, [selectedDate, loadPlan]);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const activityByDate = useMemo(
    () => new Map(activity.map((item) => [item.date, item])),
    [activity]
  );

  const tasks = plan?.tasks ?? [];

  const completedCount = tasks.filter((task) => task.status === "completed").length;

  const progress = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;

  const handleComplete = async (task, quality) => {
    if (completingTaskId) return;

    setCompletingTaskId(String(task._id));
    setActionError("");

    try {
      await completeDailyPlanTask(task._id, quality, selectedDate);

      await Promise.all([loadPlan(selectedDate), loadActivity()]);
    } catch (error) {
      console.error("Failed to complete daily plan task:", error);

      setActionError(
        error.response?.data?.message ||
          "Couldn't complete this task. Please try again."
      );
    } finally {
      setCompletingTaskId(null);
    }
  };

  const changeMonth = (offset) => {
    setVisibleMonth(
      (current) => new Date(current.getFullYear(), current.getMonth() + offset, 1)
    );
  };

  const selectToday = () => {
    setSelectedDate(todayKey);
    setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  };

  const calendarCells = useMemo(() => getCalendarCells(visibleMonth), [visibleMonth]);

  const isToday = selectedDate === todayKey;

  return (
    <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
      {/* ---------- PLAN ---------- */}
      <div className={`${surface} min-w-0 p-4 sm:p-6`}>
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-1 sm:px-2">
          <div className="min-w-0">
            <h3 className="text-xl font-semibold tracking-tight text-white">
              {isToday ? "Today’s focus" : formatDate(selectedDate)}
            </h3>
            <p className="mt-1 text-sm text-zinc-500">
              One question at a time. Keep moving forward.
            </p>
          </div>

          <div className="flex items-center gap-4">
            {!isToday && (
              <button
                type="button"
                onClick={selectToday}
                className={`inline-flex items-center gap-1.5 rounded-full bg-[#c6f432]/10 px-4 py-2 text-xs font-medium text-[#c6f432] transition hover:bg-[#c6f432]/20 ${focusRing}`}
              >
                Back to today
                <ArrowRight size={12} />
              </button>
            )}

            {plan && tasks.length > 0 && !planLoading && (
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-lg font-semibold tabular-nums leading-none text-white">
                    {completedCount}
                    <span className="text-sm font-normal text-zinc-500"> / {tasks.length}</span>
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">done</p>
                </div>
                <ProgressRing
                  value={progress}
                  label={`${completedCount} of ${tasks.length} tasks completed`}
                />
              </div>
            )}
          </div>
        </div>

        <div className="mt-5">
          {/* Loading */}
          {planLoading && (
            <div
              className="flex min-h-48 items-center justify-center gap-3 text-zinc-500"
              aria-busy="true"
            >
              <LoaderCircle
                size={17}
                className="animate-spin text-[#c6f432] motion-reduce:animate-none"
              />
              <span className="text-sm">Loading your plan…</span>
            </div>
          )}

          {/* Error */}
          {!planLoading && planError && (
            <div className="flex min-h-40 flex-col items-center justify-center text-center">
              <p className="text-sm text-red-400">{planError}</p>
              <button
                type="button"
                onClick={() => loadPlan(selectedDate)}
                className={`mt-4 inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-4 py-2 text-xs font-medium text-[#c6f432] transition hover:bg-white/[0.1] ${focusRing}`}
              >
                <RefreshCw size={12} />
                Try again
              </button>
            </div>
          )}

          {/* Empty */}
          {!planLoading && !planError && (!plan || tasks.length === 0) && (
            <div className="flex min-h-48 flex-col items-center justify-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.05] text-zinc-500">
                <CalendarDays size={20} />
              </span>
              <h4 className="mt-4 text-sm font-medium text-white">
                No saved plan for this date
              </h4>
              <p className="mt-1.5 max-w-sm text-xs leading-5 text-zinc-500">
                {isToday
                  ? "Your daily plan is empty. Try refreshing the page."
                  : "There isn’t a saved plan for this date."}
              </p>
            </div>
          )}

          {/* Tasks */}
          {!planLoading && !planError && tasks.length > 0 && (
            <ul className="space-y-1">
              {tasks.map((task) => {
                const completed = task.status === "completed";
                const isCompleting = completingTaskId === String(task._id);
                const busy = Boolean(completingTaskId);

                return (
                  <li
                    key={task._id}
                    className="group flex flex-col gap-3 rounded-2xl px-3 py-3.5 transition-colors hover:bg-white/[0.035] sm:px-4 md:flex-row md:items-center md:gap-5"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-4">
                      {/* Marker */}
                      <span
                        className={[
                          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors",
                          completed
                            ? "bg-[#c6f432] text-[#0b0b0c] shadow-[0_0_18px_-2px_rgba(198,244,50,0.5)]"
                            : "bg-white/[0.06] text-zinc-600 ring-1 ring-white/10 group-hover:ring-[#c6f432]/40",
                        ].join(" ")}
                      >
                        {completed ? (
                          <Check size={14} strokeWidth={2.8} />
                        ) : (
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        )}
                      </span>

                      {/* Info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <h4
                            className={[
                              "break-words text-sm font-medium",
                              completed ? "text-zinc-500" : "text-zinc-100",
                            ].join(" ")}
                          >
                            {task.title}
                          </h4>

                          {task.link && (
                            <a
                              href={task.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open question: ${task.title}`}
                              title="Open question"
                              className={`rounded-full p-1 text-zinc-600 transition hover:bg-white/[0.08] hover:text-[#c6f432] ${focusRing}`}
                            >
                              <ExternalLink size={13} />
                            </a>
                          )}
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px]">
                          <span
                            className={[
                              "rounded-full px-2.5 py-0.5 font-medium",
                              task.type === "revision"
                                ? "bg-[#c6f432]/10 text-[#c6f432]"
                                : "bg-sky-400/10 text-sky-400",
                            ].join(" ")}
                          >
                            {task.type === "revision" ? "Revision" : "New problem"}
                          </span>

                          {task.difficulty && (
                            <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-zinc-400">
                              {task.difficulty}
                            </span>
                          )}

                          {task.topic && <span className="text-zinc-600">{task.topic}</span>}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    {!completed && (
                      <div className="flex shrink-0 items-center gap-2 pl-11 md:pl-0">
                        {task.type === "revision" &&
                          (isCompleting ? (
                            <span className="inline-flex items-center gap-2 px-3 py-1.5 text-xs text-zinc-500">
                              <LoaderCircle
                                size={12}
                                className="animate-spin motion-reduce:animate-none"
                              />
                              Saving…
                            </span>
                          ) : (
                            <div
                              role="group"
                              aria-label="How did it go?"
                              className="flex items-center gap-1 rounded-full bg-white/[0.04] p-1"
                            >
                              {VALID_QUALITIES.map((outcome) => (
                                <button
                                  key={outcome.value}
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleComplete(task, outcome.value)}
                                  className={`rounded-full px-3 py-1.5 text-xs font-medium text-zinc-400 transition disabled:opacity-40 ${outcome.hover} ${focusRing}`}
                                >
                                  {outcome.label}
                                </button>
                              ))}
                            </div>
                          ))}

                        {task.type === "new" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleComplete(task)}
                            className={`inline-flex items-center gap-1.5 rounded-full bg-[#c6f432]/10 px-4 py-2 text-xs font-semibold text-[#c6f432] transition hover:bg-[#c6f432] hover:text-[#0b0b0c] disabled:opacity-40 ${focusRing}`}
                          >
                            {isCompleting ? (
                              <LoaderCircle
                                size={12}
                                className="animate-spin motion-reduce:animate-none"
                              />
                            ) : (
                              <Check size={12} />
                            )}
                            Mark complete
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {actionError && (
            <div
              role="alert"
              className="mt-4 rounded-2xl bg-red-400/10 px-4 py-3 text-xs text-red-400"
            >
              {actionError}
            </div>
          )}
        </div>
      </div>

      {/* ---------- ACTIVITY ---------- */}
      <aside className={`${surface} min-w-0 p-5 xl:sticky xl:top-6`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500">Activity</p>
            <h3 className="mt-0.5 text-sm font-semibold text-white">
              {visibleMonth.toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric",
              })}
            </h3>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              aria-label="Previous month"
              className={`rounded-full p-2 text-zinc-500 transition hover:bg-white/[0.07] hover:text-white ${focusRing}`}
            >
              <ArrowLeft size={14} />
            </button>

            <button
              type="button"
              onClick={() => changeMonth(1)}
              aria-label="Next month"
              className={`rounded-full p-2 text-zinc-500 transition hover:bg-white/[0.07] hover:text-white ${focusRing}`}
            >
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-y-1 text-center">
          {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
            <span
              key={`${day}-${index}`}
              className="py-1.5 text-[10px] font-medium text-zinc-600"
            >
              {day}
            </span>
          ))}

          {calendarCells.map((day, index) => {
            if (day === null) {
              return <div key={`empty-${index}`} className="aspect-square" />;
            }

            const dateKey = getDateKey(
              new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day)
            );

            const dayActivity = activityByDate.get(dateKey);
            const hasActivity = Boolean(dayActivity);
            const isSelected = dateKey === selectedDate;
            const isTodayCell = dateKey === todayKey;

            const isComplete =
              hasActivity &&
              dayActivity.totalTasks > 0 &&
              dayActivity.completedTasks === dayActivity.totalTasks;

            const intensity =
              hasActivity && dayActivity.totalTasks > 0
                ? dayActivity.completedTasks / dayActivity.totalTasks
                : 0;

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => setSelectedDate(dateKey)}
                aria-label={`${formatDate(dateKey)}${
                  hasActivity
                    ? `, ${dayActivity.completedTasks} of ${dayActivity.totalTasks} tasks completed`
                    : ""
                }`}
                aria-pressed={isSelected}
                title={
                  hasActivity
                    ? `${dayActivity.completedTasks}/${dayActivity.totalTasks} completed`
                    : "No saved plan"
                }
                className={[
                  "relative mx-auto flex aspect-square w-full max-w-9 items-center justify-center rounded-full text-xs transition",
                  focusRing,
                  isSelected
                    ? "bg-[#c6f432] font-semibold text-[#0b0b0c] shadow-[0_0_18px_-4px_rgba(198,244,50,0.6)]"
                    : isTodayCell
                      ? "bg-[#c6f432]/10 font-medium text-[#c6f432]"
                      : "text-zinc-400 hover:bg-white/[0.07] hover:text-white",
                ].join(" ")}
              >
                {day}

                {hasActivity && (
                  <span
                    className={[
                      "absolute bottom-1 h-1 w-1 rounded-full",
                      isSelected
                        ? "bg-[#0b0b0c]"
                        : isComplete
                          ? "bg-[#c6f432]"
                          : intensity > 0
                            ? "bg-[#8eae32]"
                            : "bg-zinc-600",
                    ].join(" ")}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 pt-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#c6f432]" />
              All done
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8eae32]" />
              In progress
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              loadPlan(selectedDate);
              loadActivity();
            }}
            aria-label="Refresh activity"
            title="Refresh activity"
            className={`rounded-full p-2 text-zinc-500 transition hover:bg-white/[0.07] hover:text-[#c6f432] ${focusRing}`}
          >
            <RefreshCw
              size={13}
              className={activityLoading ? "animate-spin motion-reduce:animate-none" : ""}
            />
          </button>
        </div>
      </aside>
    </section>
  );
};

export default DailyPlanSection;