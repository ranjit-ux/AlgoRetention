
import { CalendarDays } from "lucide-react";

const DashboardHero = ({ stats }) => {
  const now = new Date();
  const hour = now.getHours();

  const greeting =
    hour < 12
      ? "Good morning."
      : hour < 17
        ? "Good afternoon."
        : "Good evening.";

  const dueToday = stats?.dueToday ?? 0;

  const dateLabel = now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <section className="mb-7 flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end">
      <div>
        <p className="mb-3 text-[10px] font-semibold tracking-[0.16em] text-[#c6f432]">
          YOUR DAILY BRIEFING
        </p>

        <h1 className="text-2xl font-semibold tracking-[-0.045em] text-white sm:text-3xl">
          {greeting}
        </h1>

        <p className="mt-2 text-xs leading-6 text-zinc-500 sm:text-sm">
          {dueToday === 0
            ? "Your revision queue is clear. Keep strengthening what you've learned."
            : `${dueToday} ${dueToday === 1 ? "revision" : "revisions"} waiting. Make today count, one problem at a time.`}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2 text-[11px] text-zinc-500">
        <CalendarDays size={14} className="text-[#c6f432]" />
        {dateLabel}
      </div>
    </section>
  );
};

export default DashboardHero;
