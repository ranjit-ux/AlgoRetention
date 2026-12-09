
import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Menu, Flame, RefreshCw } from "lucide-react";

import { getDashboardData } from "@/services/dashboardApi";

const pageInformation = {
  "/dashboard": {
    title: "Overview",
    description: "Your preparation, in perspective.",
  },
  "/problems": {
    title: "Problem Library",
    description: "Your personal archive of solved problems.",
  },
  "/revisions": {
    title: "Revision Queue",
    description: "Strengthen what you have already learned.",
  },
  "/analytics": {
    title: "Intelligence",
    description: "Understand your learning patterns.",
  },
  "/target-companies": {
    title: "Companies",
    description: "Prepare with direction and intent.",
  },
  "/support": {
    title: "Help & Support",
    description: "We're here to help you move forward.",
  },
};

const Navbar = ({ onMenuClick }) => {
  const location = useLocation();

  const [stats, setStats] = useState({
    dueToday: 0,
    currentStreak: 0,
  });

  const page =
    pageInformation[location.pathname] || {
      title: "Workspace",
      description: "Your preparation workspace.",
    };

  useEffect(() => {
    let mounted = true;

    const fetchStats = async () => {
      try {
        const data = await getDashboardData();

        if (mounted && data?.stats) {
          setStats({
            dueToday: data.stats.dueToday ?? 0,
            currentStreak: data.stats.currentStreak ?? 0,
          });
        }
      } catch (error) {
        console.error("Unable to fetch workspace statistics:", error);
      }
    };

    fetchStats();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 flex min-h-[84px] items-center justify-between border-b border-white/[0.07] bg-[#0b0b0c]/90 px-5 backdrop-blur-xl sm:px-8 lg:px-10 xl:px-12">
      <div className="flex min-w-0 items-center gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-lg border border-white/[0.09] p-2 text-zinc-400 transition hover:bg-white/[0.05] hover:text-white lg:hidden"
        >
          <Menu size={19} />
        </button>

        <div className="min-w-0">
          <div className="mb-1 hidden text-[9px] font-semibold tracking-[0.17em] text-zinc-600 sm:block">
            LADDR <span className="mx-1 text-zinc-800">/</span> WORKSPACE
          </div>

          <h1 className="truncate text-[18px] font-semibold tracking-[-0.04em] text-white sm:text-[20px]">
            {page.title}
          </h1>

          <p className="hidden text-[11px] text-zinc-500 sm:block">
            {page.description}
          </p>
        </div>
      </div>

      <div className="ml-3 flex shrink-0 items-center gap-4 sm:gap-6">
        <div className="flex items-center gap-2.5">
          <RefreshCw
            size={15}
            strokeWidth={1.8}
            className="text-[#c6f432]"
          />
          <div>
            <div className="text-[14px] font-semibold tabular-nums text-white">
              {stats.dueToday}
            </div>
            <div className="hidden text-[9px] tracking-wide text-zinc-600 sm:block">
              DUE TODAY
            </div>
          </div>
        </div>

        <div className="h-7 w-px bg-white/[0.09]" />

        <div className="flex items-center gap-2.5">
          <Flame
            size={16}
            strokeWidth={1.8}
            className="text-[#c6f432]"
          />
          <div>
            <div className="text-[14px] font-semibold tabular-nums text-white">
              {stats.currentStreak}
            </div>
            <div className="hidden text-[9px] tracking-wide text-zinc-600 sm:block">
              DAY STREAK
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
