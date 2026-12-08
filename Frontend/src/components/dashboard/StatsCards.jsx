
import { ArrowUpRight, CheckCircle2, Flame, RefreshCw } from "lucide-react";

const metrics = [
  {
    title: "Problems mastered",
    key: "totalProblems",
    icon: CheckCircle2,
    note: "Total problems logged",
  },
  {
    title: "Learning streak",
    key: "currentStreak",
    icon: Flame,
    note: "Consecutive active days",
  },
  {
    title: "Due for revision",
    key: "dueToday",
    icon: RefreshCw,
    note: "Scheduled for today",
  },
];

const StatsCards = ({ stats }) => {
  return (
    <section
      aria-label="Preparation statistics"
      className="mb-12 grid grid-cols-1 border-y border-white/[0.09] sm:grid-cols-3"
    >
      {metrics.map((metric, index) => {
        const Icon = metric.icon;
        const value = stats?.[metric.key] ?? 0;

        return (
          <div
            key={metric.key}
            className={[
              "group relative flex min-h-[142px] flex-col justify-between py-6 sm:px-6 lg:py-7",
              index === 0 ? "sm:pl-0" : "",
              index > 0 ? "border-t border-white/[0.09] sm:border-l sm:border-t-0" : "",
            ].join(" ")}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-medium tracking-[0.04em] text-zinc-500">
                {metric.title}
              </span>

              <Icon
                size={16}
                strokeWidth={1.7}
                className="text-[#c6f432]/80 transition-transform duration-300 group-hover:-translate-y-0.5"
              />
            </div>

            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-[2.7rem] font-medium leading-none tracking-[-0.075em] tabular-nums text-white sm:text-[3.1rem]">
                  {value.toLocaleString("en-IN")}
                </div>
                <p className="mt-2 text-[10px] tracking-wide text-zinc-600">
                  {metric.note}
                </p>
              </div>

              <ArrowUpRight
                size={15}
                className="mb-1 text-zinc-700 transition-colors group-hover:text-[#c6f432]"
              />
            </div>
          </div>
        );
      })}
    </section>
  );
};

export default StatsCards;
