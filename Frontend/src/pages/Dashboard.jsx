import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getDashboardData } from "@/services/dashboardApi";
import { getNextAction } from "@/services/brainApi";
import DashboardHero from "@/components/dashboard/DashboardHero";
import StatsCards from "@/components/dashboard/StatsCards";

import DueTodayList from "@/components/dashboard/DueTodayList";
import RecentProblems from "@/components/dashboard/RecentProblems";
import TopicBreakdown from "@/components/dashboard/TopicBreakdown";
import NextBestMove from "@/components/dashboard/NextBestMove";
import DailyPlanSection from "@/components/dashboard/DailyPlanSection";

import { RefreshCw } from "lucide-react";


// Open sections: separated by space and one hairline, no boxes.
const Section = ({ className = "", children }) => (
  <div
    className={`min-w-0 border-t border-white/[0.09] pt-8 [&>*]:!m-0 ${className}`}
  >
    {children}
  </div>
);

const SkeletonBlock = ({ className = "" }) => (
  <div
    className={`animate-pulse rounded-xl border border-white/[0.06] bg-white/[0.03] motion-reduce:animate-none ${className}`}
  />
);

// Mirrors the real grid, so content does not jump when data arrives.
const DashboardSkeleton = () => (
  <div
    className="mx-auto flex w-full max-w-[1240px] flex-col gap-5"
    role="status"
    aria-busy="true"
  >
    <span className="sr-only">Preparing your workspace...</span>

    <SkeletonBlock className="h-96" />

    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      <SkeletonBlock className="h-80 xl:col-span-8" />
      <SkeletonBlock className="h-80 xl:col-span-4" />
    </div>

  </div>
);


const SectionHeading = ({ title, hint }) => (
  <div className="mb-6 flex items-center gap-4">
    <span
      aria-hidden="true"
      className="h-2 w-2 rounded-full bg-[#c6f432] shadow-[0_0_14px_2px_rgba(198,244,50,0.55)]"
    />
    <div className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-3">
      <h2 className="text-base font-semibold tracking-tight text-white">{title}</h2>
      {hint && <p className="text-xs text-zinc-500">{hint}</p>}
    </div>
    <span
      aria-hidden="true"
      className="h-px flex-1 bg-gradient-to-r from-white/[0.12] to-transparent"
    />
  </div>
);



const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [dueProblems, setDueProblems] = useState([]);
  const [recentProblems, setRecentProblems] = useState([]);
  const [brainData, setBrainData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState(false);
  const [brainLoading, setBrainLoading] = useState(true);
  const [brainError, setBrainError] = useState(false);

  const refreshBrainRecommendation = useCallback(async () => {
    setBrainLoading(true);
    setBrainError(false);

    try {
      const data = await getNextAction();
      setBrainData(data);
      return true;
    } catch (error) {
      console.error("Failed to refresh Brain recommendation:", error);
      setBrainError(true);
      return false;
    } finally {
      setBrainLoading(false);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    setDashboardError(false);

    try {
      const data = await getDashboardData();

      setStats(data.stats ?? null);
      setDueProblems(data.todayQueue ?? []);
      setRecentProblems(data.recentProblems ?? []);
    } catch (error) {
      console.error("Failed to load dashboard:", error);
      setDashboardError(true);
    } finally {
      setLoading(false);
    }
  }, []);



  useEffect(() => {
    loadDashboard();
    refreshBrainRecommendation();
  }, [loadDashboard, refreshBrainRecommendation]);

  const handleRetry = () => {
    setLoading(true);
    loadDashboard();
    refreshBrainRecommendation();
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (dashboardError) {
    return (
      <div className="flex min-h-[45vh] flex-col items-center justify-center text-center">
        <p className="text-lg font-semibold text-white">
          Your dashboard couldn't load.
        </p>

        <p className="mt-2 text-sm text-zinc-500">
          Check your connection and try again.
        </p>

        <button
          type="button"
          onClick={handleRetry}
          className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#c6f432] px-5 text-xs font-semibold text-[#0b0b0c] transition hover:bg-[#d8ff63]"
        >
          <RefreshCw size={14} />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-14 pb-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[60%] -translate-x-1/2 rounded-full bg-[#c6f432]/[0.05] blur-3xl"
      />
      <DashboardHero stats={stats} />
      <StatsCards stats={stats} />

      <div className="grid grid-cols-1 gap-x-14 gap-y-12 xl:grid-cols-12">
        <Section className="xl:col-span-7">
          <NextBestMove
            data={brainData}
            loading={brainLoading}
            error={brainError}
            onDismissed={refreshBrainRecommendation}
          />
        </Section>

        <Section className="xl:col-span-5">
          <DueTodayList problems={dueProblems} />
        </Section>
      </div>

      <Section>
        <DailyPlanSection />
      </Section>

      <div className="grid grid-cols-1 gap-x-14 gap-y-12 xl:grid-cols-12">
        <Section className="xl:col-span-7">
          <RecentProblems problems={recentProblems} />
        </Section>

        <Section className="xl:col-span-5">
          <TopicBreakdown problems={recentProblems} />
        </Section>
      </div>
    </div>
  );
};

export default Dashboard;