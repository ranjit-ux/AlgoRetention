import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Clock3,
  RefreshCw,
} from "lucide-react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { getAnalytics } from "@/services/analyticsApi";

/* ───────────────────────── constants & helpers ───────────────────────── */

const LIME = "#c6f432";
const LIME_DEEP = "#8eae32";
const AMBER = "#fbbf24";
const RED = "#f87171";
const ZINC = "#71717a";

const PERIODS = [
  { label: "All time", value: "all" },
  { label: "30 days", value: "30" },
  { label: "90 days", value: "90" },
];

const TRENDS = [
  { label: "Daily", value: "daily" },
  { label: "Weekly", value: "weekly" },
  { label: "Monthly", value: "monthly" },
];

const NAV = [
  { id: "overview", label: "Overview" },
  { id: "timeline", label: "Timeline" },
  { id: "topics", label: "Topics" },
  { id: "difficulty", label: "Difficulty" },
  { id: "revision", label: "Revision" },
  { id: "patterns", label: "Patterns" },
  { id: "companies", label: "Companies" },
  { id: "brain", label: "Brain" },
  { id: "insights", label: "Insights" },
];

const number = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
const percent = (value) => `${number(value).toFixed(1)}%`;
const formatNumber = (value) => new Intl.NumberFormat().format(number(value));
const rate = (part, whole) => (number(whole) > 0 ? (number(part) / number(whole)) * 100 : null);

const dateLabel = (value, options = {}) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", ...options });
};

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6f432]/60";

/* ───────────────────────── motion primitives ───────────────────────── */

function useInView() {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, inView];
}

function Reveal({ children, delay = 0, className = "" }) {
  const [ref, inView] = useInView();

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out motion-reduce:!translate-y-0 motion-reduce:!opacity-100 motion-reduce:transition-none ${
        inView ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

function CountUp({ value, decimals = 0, suffix = "", className = "" }) {
  const target = number(value);
  const [ref, inView] = useInView();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return undefined;

    if (prefersReducedMotion()) {
      setDisplay(target);
      return undefined;
    }

    let frame;
    const start = performance.now();
    const duration = 1100;

    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setDisplay(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, target]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {new Intl.NumberFormat(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }).format(display)}
      {suffix}
    </span>
  );
}

function Bar({ value, color = LIME, className = "h-2", glow = false }) {
  const [ref, inView] = useInView();
  const width = Math.max(0, Math.min(100, number(value)));

  return (
    <div
      ref={ref}
      className={`w-full overflow-hidden rounded-full bg-white/[0.07] ${className}`}
    >
      <div
        className="h-full rounded-full transition-[width] duration-1000 ease-out motion-reduce:transition-none"
        style={{
          width: inView ? `${width}%` : "0%",
          background: color,
          boxShadow: glow ? `0 0 14px ${color}88` : undefined,
        }}
      />
    </div>
  );
}

function Ring({ value, size = 160, stroke = 12, children }) {
  const gradientId = `ring-${useId().replace(/:/g, "")}`;
  const [ref, inView] = useInView();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, number(value)));

  return (
    <div ref={ref} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={LIME} />
            <stop offset="100%" stopColor={LIME_DEEP} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={inView ? circumference * (1 - pct / 100) : circumference}
          className="transition-[stroke-dashoffset] duration-[1400ms] ease-out motion-reduce:transition-none"
          style={{ filter: "drop-shadow(0 0 10px rgba(198,244,50,0.35))" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

/* ───────────────────────── layout primitives ───────────────────────── */

function Card({ children, className = "" }) {
  return (
    <div
      className={`relative rounded-3xl bg-gradient-to-br from-[#16161a] to-[#0f0f11] ring-1 ring-white/[0.06] transition-shadow duration-300 hover:ring-white/[0.1] ${className}`}
    >
      {children}
    </div>
  );
}

function Section({ id, title, description, action, children }) {
  return (
    <section id={id} className="mb-16 scroll-mt-24">
      <Reveal>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-2xl font-semibold tracking-tight text-white">{title}</h2>
            {description && (
              <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">{description}</p>
            )}
          </div>
          {action}
        </div>
      </Reveal>
      {children}
    </section>
  );
}

function Segmented({ options, value, onChange, label, soft = false }) {
  const index = Math.max(0, options.findIndex((option) => option.value === value));

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="relative grid rounded-full bg-white/[0.05] p-1 ring-1 ring-white/[0.06]"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className={`absolute bottom-1 top-1 rounded-full transition-transform duration-300 ease-out motion-reduce:transition-none ${
          soft ? "bg-white/[0.09]" : "bg-[#c6f432] shadow-[0_6px_20px_-6px_rgba(198,244,50,0.6)]"
        }`}
        style={{
          left: 4,
          width: `calc((100% - 8px) / ${options.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={`relative z-10 rounded-full px-4 py-2 text-xs transition-colors ${focusRing} ${
              active
                ? soft
                  ? "font-semibold text-[#c6f432]"
                  : "font-semibold text-[#0b0b0c]"
                : "font-medium text-zinc-400 hover:text-white"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function Chip({ children, tone = "neutral" }) {
  const tones = {
    neutral: "bg-white/[0.06] text-zinc-400",
    lime: "bg-[#c6f432]/10 text-[#c6f432]",
    amber: "bg-amber-400/10 text-amber-400",
    red: "bg-red-400/10 text-red-400",
  };

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

function Metric({ label, value, suffix, detail, icon: Icon, accent = "lime" }) {
  const accents = {
    lime: "bg-[#c6f432]/10 text-[#c6f432]",
    amber: "bg-amber-400/10 text-amber-400",
  };

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-zinc-400">{label}</span>
        <span className={`flex h-9 w-9 items-center justify-center rounded-full ${accents[accent]}`}>
          <Icon size={16} />
        </span>
      </div>
      <p className="mt-5 text-4xl font-semibold tracking-tight text-white">
        <CountUp value={value} suffix={suffix} />
      </p>
      {detail && <p className="mt-2 text-xs text-zinc-500">{detail}</p>}
    </Card>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-2xl bg-[#111113]/90 px-4 py-3 shadow-2xl ring-1 ring-white/10 backdrop-blur-md">
      <p className="mb-2 text-xs text-zinc-500">{label}</p>
      {payload.map((item) => (
        <div key={item.dataKey} className="flex items-center justify-between gap-6 py-0.5">
          <span className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
            {item.name}
          </span>
          <span className="text-sm font-semibold text-white">{formatNumber(item.value)}</span>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center gap-3 rounded-2xl bg-white/[0.025] px-6 py-10 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.05] text-zinc-500">
        <Activity size={17} />
      </span>
      <p className="max-w-sm text-sm leading-6 text-zinc-500">{message}</p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="animate-pulse space-y-6 motion-reduce:animate-none" aria-busy="true">
      <div className="h-40 rounded-3xl bg-white/[0.04]" />
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="h-72 rounded-3xl bg-white/[0.04] lg:col-span-5" />
        <div className="grid grid-cols-2 gap-4 lg:col-span-7">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-32 rounded-3xl bg-white/[0.04]" />
          ))}
        </div>
      </div>
      <div className="h-80 rounded-3xl bg-white/[0.04]" />
    </div>
  );
}

const Ambient = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[520px] overflow-hidden">
    <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-[#c6f432]/[0.07] blur-3xl" />
    <div className="absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[#c6f432]/[0.04] blur-3xl" />
  </div>
);

/* ───────────────────────── knowledge map + insights pieces ───────────────────────── */

const SEVERITY = {
  high: { label: "High", icon: "bg-red-400/10 text-red-400", tone: "red", color: RED },
  medium: { label: "Medium", icon: "bg-amber-400/10 text-amber-400", tone: "amber", color: AMBER },
  low: { label: "Low", icon: "bg-[#c6f432]/10 text-[#c6f432]", tone: "lime", color: LIME },
};

const SEVERITY_FALLBACK = {
  label: "Note",
  icon: "bg-white/[0.06] text-zinc-400",
  tone: "neutral",
  color: ZINC,
};

/* A topic as a tile: size = question count, lime "liquid" level = revised share */
function TopicTile({ topic, index }) {
  const [ref, inView] = useInView();
  const count = number(topic.questions);
  const reviewed = number(topic.reviews?.reviewedQuestions);
  const due = number(topic.dueNow);
  const coverage = count ? Math.min(100, (reviewed / count) * 100) : 0;
  const noHistory = topic.evidence === "no_review_history";

  const featured = index === 0;
  const wide = index === 1;
  const span = featured ? "col-span-2 row-span-2" : wide ? "col-span-2" : "";

  return (
    <div
      ref={ref}
      tabIndex={0}
      aria-label={`${topic.topic}: ${formatNumber(count)} questions, ${Math.round(coverage)}% revised, ${formatNumber(due)} due`}
      style={{ transitionDelay: `${index * 60}ms` }}
      className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#16161a] to-[#0f0f11] ring-1 ring-white/[0.06] transition-all duration-500 hover:-translate-y-0.5 hover:ring-[#c6f432]/30 motion-reduce:!opacity-100 motion-reduce:transition-none ${focusRing} ${
        inView ? "opacity-100" : "opacity-0"
      } ${span}`}
    >
      {/* liquid fill */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#c6f432]/[0.28] via-[#c6f432]/[0.10] to-transparent transition-[height] duration-[1300ms] ease-out motion-reduce:transition-none"
        style={{ height: inView ? `${coverage}%` : "0%", transitionDelay: `${index * 60}ms` }}
      />
      {coverage > 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-[#c6f432]/60 to-transparent transition-[bottom] duration-[1300ms] ease-out motion-reduce:transition-none"
          style={{ bottom: inView ? `${coverage}%` : "0%", transitionDelay: `${index * 60}ms` }}
        />
      )}

      <div className="relative flex h-full flex-col justify-between p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <p
            className={`min-w-0 break-words font-medium text-white ${
              featured
                ? "text-xl"
                : "text-sm [-webkit-box-orient:vertical] [-webkit-line-clamp:2] [display:-webkit-box] overflow-hidden"
            }`}
          >
            {topic.topic}
          </p>

          {due > 0 && (
            <span className="shrink-0 rounded-full bg-[#c6f432] px-2.5 py-0.5 text-[10px] font-semibold text-[#0b0b0c] shadow-[0_0_16px_rgba(198,244,50,0.45)]">
              {formatNumber(due)} due
            </span>
          )}
        </div>

        <div>
          <p className={`font-semibold tracking-tight text-white ${featured ? "text-6xl" : "text-3xl"}`}>
            <CountUp value={count} />
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            questions
            <span className="mx-1.5 text-zinc-700">·</span>
            {noHistory ? (
              <span className="text-zinc-500">not revised yet</span>
            ) : (
              <span className="text-[#c6f432]">{Math.round(coverage)}% revised</span>
            )}
          </p>
          {(featured || wide) && (
            <p className="mt-0.5 text-[11px] text-zinc-500">
              {formatNumber(topic.reviews?.total)} review events
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* Compact, expandable insight (grid-rows trick = smooth height animation, no library) */
function InsightRow({ insight, expanded, onToggle }) {
  const style = SEVERITY[insight.severity] ?? SEVERITY_FALLBACK;
  const panelId = `insight-panel-${insight.id}`;

  return (
    <div
      className={`rounded-3xl bg-gradient-to-br from-[#16161a] to-[#0f0f11] ring-1 transition-all duration-300 ${
        expanded ? "ring-white/[0.12]" : "ring-white/[0.06] hover:ring-white/[0.1]"
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className={`flex w-full items-center gap-3.5 rounded-3xl p-4 text-left ${focusRing}`}
      >
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${style.icon}`}>
          <AlertTriangle size={15} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-zinc-100">{insight.title}</span>
          <span className="mt-0.5 block text-[11px]" style={{ color: style.color }}>
            {style.label} priority
          </span>
        </span>

        <ChevronDown
          size={16}
          className={`shrink-0 text-zinc-500 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
        />
      </button>

      <div
        id={panelId}
        aria-hidden={!expanded}
        className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
          expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-3 px-4 pb-4 pl-[4.1rem]">
            <p className="text-sm leading-6 text-zinc-400">{insight.description}</p>

            {insight.recommendation && (
              <div className="flex items-start gap-2 rounded-2xl bg-[#c6f432]/[0.06] px-3.5 py-3 text-sm text-[#c6f432]">
                <ChevronRight size={15} className="mt-0.5 shrink-0" />
                <span>{insight.recommendation}</span>
              </div>
            )}

            {insight.affected?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {insight.affected.slice(0, 8).map((item) => (
                  <Chip key={item}>{item}</Chip>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── page ───────────────────────── */

function Analytics() {
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState("all");
  const [trendType, setTrendType] = useState("weekly");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAllTopics, setShowAllTopics] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");
  const [insightFilter, setInsightFilter] = useState("all");
  const [expandedInsight, setExpandedInsight] = useState(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const now = new Date();
      const days = period === "all" ? null : Number(period);

      const startDate = days
        ? new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString()
        : undefined;

      const result = await getAnalytics({
        startDate,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      });

      setData(result);
    } catch (err) {
      console.error("Analytics loading failed:", err);
      setError(
        err.response?.data?.message || "Unable to load your analytics. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  /* scroll-spy for the section nav */
  const hasData = Boolean(data);

  useEffect(() => {
    if (!hasData || typeof IntersectionObserver === "undefined") return undefined;

    const elements = NAV.map((item) => document.getElementById(item.id)).filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [hasData]);

  const jumpTo = (id) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  };

  const inventory = data?.inventory ?? {};
  const reviews = data?.reviews ?? {};
  const learning = data?.learningPatterns ?? {};
  const revision = data?.revisionIntelligence ?? {};
  const historical = data?.historicalTrends ?? {};

  const trends = useMemo(() => {
    const entries = historical[trendType] ?? [];

    return entries.slice(trendType === "daily" ? -30 : -16).map((item) => ({
      ...item,
      label: trendType === "monthly" ? item.period : dateLabel(item.period),
    }));
  }, [historical, trendType]);

  const statusData = [
    { name: "Solved", value: number(inventory.recordedStatus?.solved), color: LIME },
    { name: "Needs revision", value: number(inventory.recordedStatus?.needsRevision), color: AMBER },
    { name: "Forgotten", value: number(inventory.recordedStatus?.forgotten), color: RED },
  ].filter((item) => item.value > 0);

  const statusTotal = statusData.reduce((sum, item) => sum + item.value, 0);

  const difficulties = data?.difficultyIntelligence?.difficulties ?? [];
  const topics = data?.topicIntelligence?.topics ?? [];
  const companies = data?.companyPreparation?.companies ?? [];
  const insights = data?.insights ?? [];
  const dueBuckets = revision.dueBuckets ?? {};

  const overdue = number(revision.totals?.overdue);
  const upcoming = number(revision.totals?.upcomingWithin30Days);

  const consistency = learning.consistency ?? {};
  const activityPercentage = number(consistency.activeDayPercentage);
  const recentReviewCount = number(learning.concentration?.totalRecentReviews);

  const successfulReviews = number(reviews.successful);
  const forgottenReviews = number(reviews.forgotten);
  const totalReviews = number(reviews.total);
  const successPercentage = totalReviews ? (successfulReviews / totalReviews) * 100 : null;

  const trendHasData = trends.some((item) => number(item.additions) + number(item.reviews) > 0);

  const topTiles = topics.slice(0, 8);
  const extraTopics = topics.slice(8, 12);

  const sevCounts = insights.reduce((acc, item) => {
    acc[item.severity] = (acc[item.severity] ?? 0) + 1;
    return acc;
  }, {});

  const filterOptions = [
    { label: `All · ${insights.length}`, value: "all" },
    ...["high", "medium", "low"]
      .filter((key) => sevCounts[key])
      .map((key) => ({ label: `${SEVERITY[key].label} · ${sevCounts[key]}`, value: key })),
  ];

  const activeFilter = filterOptions.some((option) => option.value === insightFilter)
    ? insightFilter
    : "all";

  const filteredInsights =
    activeFilter === "all" ? insights : insights.filter((item) => item.severity === activeFilter);

  const [spotlight, ...restInsights] = filteredInsights;
  const spotStyle = spotlight ? SEVERITY[spotlight.severity] ?? SEVERITY_FALLBACK : SEVERITY_FALLBACK;

  const difficultyTotal = difficulties.reduce((sum, item) => sum + number(item.questions), 0);

  const scheduleRows = [
    ["Overdue 1–7 days", dueBuckets.overdue1To7Days, RED],
    ["Overdue 8–30 days", dueBuckets.overdue8To30Days, RED],
    ["Overdue 30+ days", dueBuckets.overdueOver30Days, RED],
    ["Due today", dueBuckets.dueToday, LIME],
    ["Next 7 days", dueBuckets.dueNext7Days, LIME_DEEP],
    ["Next 30 days", dueBuckets.dueNext30Days, LIME_DEEP],
    ["Beyond 30 days", dueBuckets.scheduledBeyond30Days, "#52525b"],
    ["Unscheduled", dueBuckets.unscheduled, "#3f3f46"],
  ];
  const scheduleMax = Math.max(1, ...scheduleRows.map(([, value]) => number(value)));

  const plannedTasks = number(revision.scheduledWorkload?.revisionTasks);
  const completedPlanned = number(revision.scheduledWorkload?.completedRevisionTasks);
  const plannedPct = plannedTasks ? (completedPlanned / plannedTasks) * 100 : 0;

  const engagement = data?.engagement?.totals ?? {};
  const shown = number(engagement.shown);
  const funnel = [
    { label: "Shown", value: engagement.shown, color: ZINC, note: null },
    {
      label: "Accepted",
      value: engagement.accepted,
      color: LIME_DEEP,
      note: rate(engagement.accepted, shown),
    },
    {
      label: "Completed",
      value: engagement.completed,
      color: LIME,
      note: rate(engagement.completed, shown),
    },
    {
      label: "Dismissed",
      value: engagement.dismissed,
      color: RED,
      note: rate(engagement.dismissed, shown),
    },
  ];
  const funnelMax = Math.max(1, ...funnel.map((item) => number(item.value)));


  const difficultyColors = { Easy: LIME, Medium: AMBER, Hard: RED, Unknown: ZINC };

  /* ---------- first load / hard error ---------- */
  if (loading && !data) {
    return (
      <main className="min-h-screen bg-[#0b0b0c] px-5 py-8 text-white sm:px-8 lg:px-10">
        <div className="mx-auto max-w-[1400px]">
          <LoadingState />
        </div>
      </main>
    );
  }

  if (error && !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0b0b0c] px-5 py-10 text-white">
        <div className="max-w-md text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#c6f432]/10 text-[#c6f432] ring-1 ring-[#c6f432]/20">
            <BrainCircuit size={22} />
          </span>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">Analytics unavailable</h1>
          <p className="mt-3 text-sm leading-6 text-zinc-500">{error}</p>
          <button
            type="button"
            onClick={loadAnalytics}
            className={`mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#c6f432] px-6 text-sm font-semibold text-[#0b0b0c] shadow-[0_8px_30px_-8px_rgba(198,244,50,0.55)] transition hover:bg-[#d8ff63] ${focusRing}`}
          >
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      </main>
    );
  }

  /* ---------- main ---------- */
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0b0b0c] px-5 py-8 text-white sm:px-8 lg:px-10">
      <Ambient />

      <div
        className={`relative mx-auto max-w-[1400px] transition-opacity duration-300 ${
          loading ? "opacity-60" : "opacity-100"
        }`}
      >
        {/* Header */}
        <header className="mb-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#c6f432]/10 px-3.5 py-1.5 text-xs font-medium text-[#c6f432] ring-1 ring-[#c6f432]/20">
                <BrainCircuit size={14} />
                Laddr Intelligence
              </span>

              <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
                Understand your{" "}
                <span className="bg-gradient-to-r from-[#c6f432] to-[#8eae32] bg-clip-text text-transparent">
                  progress.
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-6 text-zinc-500">
                Evidence from your revision history, learning activity and problem
                inventory. Use it to decide what deserves your attention next.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {loading && (
                <span className="inline-flex items-center gap-2 text-xs text-zinc-500">
                  <RefreshCw size={12} className="animate-spin motion-reduce:animate-none" />
                  Updating
                </span>
              )}
              <Segmented
                label="Time period"
                options={PERIODS}
                value={period}
                onChange={setPeriod}
              />
            </div>
          </div>

          {error && <p className="mt-5 text-xs text-red-400">Refresh failed: {error}</p>}
        </header>

        {/* Section nav */}
        <nav
          aria-label="Analytics sections"
          className="sticky top-3 z-30 mb-12 w-fit max-w-full overflow-x-auto rounded-full bg-[#0b0b0c]/70 p-1.5 ring-1 ring-white/[0.07] backdrop-blur-xl [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <ul className="flex items-center gap-1">
            {NAV.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => jumpTo(item.id)}
                  aria-current={activeSection === item.id ? "true" : undefined}
                  className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-medium transition-colors ${focusRing} ${
                    activeSection === item.id
                      ? "bg-[#c6f432]/10 text-[#c6f432]"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Overview */}
        <section id="overview" className="mb-16 scroll-mt-24">
          <div className="grid gap-4 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <Card className="h-full overflow-hidden p-6 sm:p-7">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#c6f432]/[0.08] blur-3xl"
                />

                <div className="relative">
                  <p className="text-sm text-zinc-400">Recall strength</p>
                  <p className="mt-1 text-xs text-zinc-600">Share of review events you recalled</p>

                  <div className="mt-6 flex flex-wrap items-center gap-7">
                    <Ring value={successPercentage ?? 0} size={168} stroke={12}>
                      {successPercentage === null ? (
                        <span className="text-3xl font-semibold text-zinc-600">—</span>
                      ) : (
                        <>
                          <span className="text-4xl font-semibold tracking-tight text-white">
                            <CountUp value={successPercentage} suffix="%" />
                          </span>
                          <span className="mt-1 text-xs text-zinc-500">successful</span>
                        </>
                      )}
                    </Ring>

                    <dl className="min-w-[140px] flex-1 space-y-4">
                      <div>
                        <dt className="text-xs text-zinc-500">Successful events</dt>
                        <dd className="mt-1 text-2xl font-semibold text-[#c6f432]">
                          <CountUp value={successfulReviews} />
                          <span className="ml-1.5 text-sm font-normal text-zinc-600">
                            of {formatNumber(totalReviews)}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-zinc-500">Forgotten events</dt>
                        <dd className="mt-1 text-2xl font-semibold text-red-400">
                          <CountUp value={forgottenReviews} />
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-zinc-500">Unique questions reviewed</dt>
                        <dd className="mt-1 text-2xl font-semibold text-white">
                          <CountUp value={reviews.uniqueQuestions} />
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {successPercentage === null && (
                    <p className="mt-5 text-xs text-zinc-500">
                      No revision outcomes recorded in this period.
                    </p>
                  )}
                </div>
              </Card>
            </Reveal>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              <Reveal delay={80}>
                <Metric
                  label="Saved questions"
                  value={inventory.total}
                  detail="Current problem inventory"
                  icon={BookOpen}
                />
              </Reveal>
              <Reveal delay={160}>
                <Metric
                  label="Revision events"
                  value={reviews.total}
                  detail={`${formatNumber(reviews.uniqueQuestions)} unique questions reviewed`}
                  icon={RefreshCw}
                />
              </Reveal>
              <Reveal delay={240}>
                <Metric
                  label="Active days"
                  value={consistency.activeDays}
                  suffix={` / ${formatNumber(consistency.daysInWindow)}`}
                  detail="Rolling 90-day window"
                  icon={CalendarDays}
                />
              </Reveal>
              <Reveal delay={320}>
                <Metric
                  label="Due now"
                  value={inventory.dueNow}
                  detail={`${formatNumber(overdue)} overdue`}
                  icon={Clock3}
                  accent="amber"
                />
              </Reveal>
            </div>
          </div>
        </section>

        {/* Timeline */}
        <Section
          id="timeline"
          title="Your learning timeline"
          description="Track questions added and revision events over time."
          action={
            <Segmented
              soft
              label="Timeline granularity"
              options={TRENDS}
              value={trendType}
              onChange={setTrendType}
            />
          }
        >
          <Reveal>
            <Card className="p-5 sm:p-6">
              {trendHasData ? (
                <>
                  <div className="mb-4 flex flex-wrap gap-2">
                    <Chip tone="lime">
                      <span className="mr-2 h-1.5 w-1.5 rounded-full bg-[#c6f432]" />
                      Revision events
                    </Chip>
                    <Chip>
                      <span className="mr-2 h-1.5 w-1.5 rounded-full bg-zinc-400" />
                      Questions added
                    </Chip>
                  </div>

                  <div className="h-[300px] w-full sm:h-[340px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trends} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="reviewFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={LIME} stopOpacity={0.35} />
                            <stop offset="100%" stopColor={LIME} stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="addFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#a1a1aa" stopOpacity={0.18} />
                            <stop offset="100%" stopColor="#a1a1aa" stopOpacity={0} />
                          </linearGradient>
                        </defs>

                        <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis
                          dataKey="label"
                          stroke={ZINC}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fontSize: 11 }}
                          tickMargin={10}
                        />
                        <YAxis
                          stroke={ZINC}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fontSize: 11 }}
                          allowDecimals={false}
                        />
                        <Tooltip
                          content={<ChartTooltip />}
                          cursor={{ stroke: "rgba(255,255,255,0.12)", strokeDasharray: "4 4" }}
                        />

                        <Area
                          type="monotone"
                          dataKey="additions"
                          name="Questions added"
                          stroke="#a1a1aa"
                          strokeWidth={1.5}
                          strokeDasharray="5 4"
                          fill="url(#addFill)"
                        />
                        <Area
                          type="monotone"
                          dataKey="reviews"
                          name="Revisions"
                          stroke={LIME}
                          strokeWidth={2.5}
                          fill="url(#reviewFill)"
                          activeDot={{ r: 5, strokeWidth: 0, fill: LIME }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </>
              ) : (
                <EmptyState message="No activity is available for this view yet. Record revisions or add questions to build your learning timeline." />
              )}
            </Card>
          </Reveal>
        </Section>

        {/* Topics + status */}
        <Section
          id="topics"
          title="Knowledge map"
          description="Bigger tile, more questions. The lime fill rises with how much of that topic you have actually revised."
        >
          <div className="grid gap-4 lg:grid-cols-12">
            <Reveal className="h-full lg:col-span-4">
              <Card className="h-full p-6">
                <p className="text-sm text-zinc-400">Library status</p>

                {statusData.length ? (
                  <>
                    <div className="relative mx-auto mt-4 h-[210px] w-[210px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={statusData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={72}
                            outerRadius={98}
                            paddingAngle={4}
                            cornerRadius={10}
                            stroke="none"
                          >
                            {statusData.map((item) => (
                              <Cell key={item.name} fill={item.color} />
                            ))}
                          </Pie>
                          <Tooltip content={<ChartTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>

                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-3xl font-semibold text-white">
                          <CountUp value={statusTotal} />
                        </span>
                        <span className="text-xs text-zinc-500">recorded</span>
                      </div>
                    </div>

                    <ul className="mt-5 space-y-2.5">
                      {statusData.map((item) => (
                        <li key={item.name} className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2.5 text-zinc-400">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
                            {item.name}
                          </span>
                          <span className="font-medium text-white">
                            {formatNumber(item.value)}
                            <span className="ml-2 text-xs font-normal text-zinc-600">
                              {Math.round((item.value / statusTotal) * 100)}%
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <div className="mt-4">
                    <EmptyState message="No problem statuses recorded yet." />
                  </div>
                )}
              </Card>
            </Reveal>

            <div className="lg:col-span-8">
              {topics.length ? (
                <>
                  <div className="grid auto-rows-[128px] grid-cols-2 gap-3 sm:grid-cols-4">
                    {topTiles.map((topic, index) => (
                      <TopicTile key={topic.topic} topic={topic} index={index} />
                    ))}
                  </div>

                  {extraTopics.length > 0 && (
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => setShowAllTopics((current) => !current)}
                        aria-expanded={showAllTopics}
                        className={`inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] px-4 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.09] hover:text-white ${focusRing}`}
                      >
                        {showAllTopics ? "Show fewer" : `${extraTopics.length} more topics`}
                        <ChevronDown
                          size={13}
                          className={`transition-transform ${showAllTopics ? "rotate-180" : ""}`}
                        />
                      </button>

                      {showAllTopics && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {extraTopics.map((topic) => (
                            <span
                              key={topic.topic}
                              className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] px-4 py-2 text-xs text-zinc-300 ring-1 ring-white/[0.06]"
                            >
                              {topic.topic}
                              <span className="text-zinc-500">{formatNumber(topic.questions)}</span>
                              {number(topic.dueNow) > 0 && (
                                <span className="rounded-full bg-[#c6f432]/10 px-2 py-0.5 text-[#c6f432]">
                                  {formatNumber(topic.dueNow)} due
                                </span>
                              )}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <EmptyState message="Add questions with topic labels to start building your topic intelligence." />
              )}
            </div>
          </div>
        </Section>

        {/* Difficulty */}
        <Section
          id="difficulty"
          title="Difficulty breakdown"
          description="Compare your saved inventory and revision history across difficulty levels."
        >
          {difficulties.length ? (
            <>
              {difficultyTotal > 0 && (
                <Reveal>
                  <div className="mb-4 flex h-3 w-full gap-1 overflow-hidden rounded-full">
                    {difficulties.map((item) => {
                      const width = (number(item.questions) / difficultyTotal) * 100;
                      if (width <= 0) return null;
                      return (
                        <div
                          key={item.difficulty}
                          title={`${item.difficulty}: ${formatNumber(item.questions)}`}
                          className="h-full rounded-full"
                          style={{
                            width: `${width}%`,
                            background: difficultyColors[item.difficulty] ?? ZINC,
                          }}
                        />
                      );
                    })}
                  </div>
                </Reveal>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {difficulties.map((item, index) => {
                  const color = difficultyColors[item.difficulty] ?? ZINC;
                  const success = rate(item.reviews?.successful, item.reviews?.total);

                  return (
                    <Reveal key={item.difficulty} delay={index * 80} className="h-full">
                      <Card className="h-full overflow-hidden p-5">
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-3xl"
                          style={{ background: `${color}22` }}
                        />

                        <div className="relative">
                          <div className="flex items-center gap-2.5">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                            <span className="text-sm font-medium text-white">{item.difficulty}</span>
                          </div>

                          <p className="mt-5 text-4xl font-semibold tracking-tight text-white">
                            <CountUp value={item.questions} />
                          </p>
                          <p className="mt-1 text-xs text-zinc-500">questions saved</p>

                          <dl className="mt-5 space-y-2.5 text-xs">
                            <div className="flex justify-between">
                              <dt className="text-zinc-500">Review events</dt>
                              <dd className="font-medium text-zinc-200">{formatNumber(item.reviews?.total)}</dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-zinc-500">Successful</dt>
                              <dd className="font-medium text-zinc-200">
                                {formatNumber(item.reviews?.successful)}
                                {success !== null && (
                                  <span className="ml-1.5 text-zinc-600">{Math.round(success)}%</span>
                                )}
                              </dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-zinc-500">Due now</dt>
                              <dd className="font-medium" style={{ color: number(item.dueNow) ? color : "#a1a1aa" }}>
                                {formatNumber(item.dueNow)}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      </Card>
                    </Reveal>
                  );
                })}
              </div>
            </>
          ) : (
            <EmptyState message="Difficulty insights appear once you add questions." />
          )}
        </Section>

        {/* Revision intelligence */}
        <Section
          id="revision"
          title="Revision intelligence"
          description="Your current revision schedule, overdue workload and upcoming work."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <Reveal className="h-full">
              <Card className="h-full p-6">
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-sm text-zinc-400">Revision schedule</span>
                  <span className="text-xs text-zinc-600">Current inventory</span>
                </div>

                <ul className="space-y-4">
                  {scheduleRows.map(([label, value, color]) => (
                    <li key={label}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="text-zinc-400">{label}</span>
                        <span className="font-medium tabular-nums text-white">{formatNumber(value)}</span>
                      </div>
                      <Bar value={(number(value) / scheduleMax) * 100} color={color} className="h-1.5" />
                    </li>
                  ))}
                </ul>
              </Card>
            </Reveal>

            <Reveal delay={100} className="h-full">
              <Card className="h-full p-6">
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-sm text-zinc-400">Workload summary</span>
                  <span className="text-xs text-zinc-600">Saved plans</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-red-400/[0.07] p-4">
                    <p className="text-xs text-zinc-500">Overdue questions</p>
                    <p className="mt-2 text-4xl font-semibold text-red-400">
                      <CountUp value={overdue} />
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#c6f432]/[0.07] p-4">
                    <p className="text-xs text-zinc-500">Upcoming in 30 days</p>
                    <p className="mt-2 text-4xl font-semibold text-[#c6f432]">
                      <CountUp value={upcoming} />
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Planned revisions completed</span>
                    <span className="tabular-nums text-zinc-300">
                      {formatNumber(completedPlanned)} / {formatNumber(plannedTasks)}
                    </span>
                  </div>
                  <Bar value={plannedPct} className="h-2" glow />
                </div>

                <dl className="mt-6 space-y-3 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-zinc-500">Pending planned revisions</dt>
                    <dd className="text-zinc-200">
                      {formatNumber(revision.scheduledWorkload?.pendingRevisionTasks)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-zinc-500">Average current interval</dt>
                    <dd className="text-zinc-200">
                      {revision.intervals?.averageCurrentProblemIntervalDays == null
                        ? "—"
                        : `${number(revision.intervals.averageCurrentProblemIntervalDays).toFixed(1)} days`}
                    </dd>
                  </div>
                </dl>

                <p className="mt-6 text-[11px] leading-5 text-zinc-600">
                  Scheduled tasks and actual revision events cannot currently be reconciled
                  exactly by local calendar day because the account does not store a timezone.
                </p>
              </Card>
            </Reveal>
          </div>
        </Section>

        {/* Learning patterns */}
        <Section
          id="patterns"
          title="Learning patterns"
          description="Recent activity and the gaps between your recorded learning sessions."
        >
          <div className="grid gap-4 lg:grid-cols-3">
            <Reveal className="h-full">
              <Card className="flex h-full items-center gap-6 p-6">
                <Ring value={activityPercentage} size={112} stroke={10}>
                  <span className="text-xl font-semibold text-white">
                    <CountUp value={activityPercentage} decimals={0} suffix="%" />
                  </span>
                </Ring>
                <div>
                  <p className="text-sm text-zinc-400">Active days · 90 days</p>
                  <p className="mt-2 text-3xl font-semibold text-white">
                    {formatNumber(consistency.activeDays)}
                    <span className="text-lg text-zinc-600"> / {formatNumber(consistency.daysInWindow)}</span>
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">days with recorded activity</p>
                </div>
              </Card>
            </Reveal>

            <Reveal delay={80} className="h-full">
              <Card className="h-full p-6">
                <p className="text-sm text-zinc-400">Last recorded activity</p>
                <p className="mt-4 text-3xl font-semibold text-white">
                  {learning.inactivity?.daysSinceLastActivity == null
                    ? "No activity"
                    : `${learning.inactivity.daysSinceLastActivity} days ago`}
                </p>
                <p className="mt-2 text-xs text-zinc-500">
                  {learning.inactivity?.lastActivityAt
                    ? dateLabel(learning.inactivity.lastActivityAt, { year: "numeric" })
                    : "No recorded additions or revisions"}
                </p>
              </Card>
            </Reveal>

            <Reveal delay={160} className="h-full">
              <Card className="h-full p-6">
                <p className="text-sm text-zinc-400">Recent review events</p>
                <p className="mt-4 text-5xl font-semibold text-[#c6f432]">
                  <CountUp value={recentReviewCount} />
                </p>
                <p className="mt-2 text-xs text-zinc-500">Across the rolling 90-day window</p>
                <p className="mt-4 text-xs text-zinc-500">
                  Longest observed inactive gap:{" "}
                  <span className="text-zinc-300">
                    {formatNumber(learning.reviewGaps?.longestObservedGapDays)} days
                  </span>
                </p>
              </Card>
            </Reveal>
          </div>

          {learning.neglectedTopics?.length > 0 && (
            <Reveal>
              <div className="mt-6">
                <p className="mb-3 text-sm text-zinc-400">Topics needing attention</p>
                <div className="flex flex-wrap gap-2">
                  {learning.neglectedTopics.map((item) => (
                    <span
                      key={item.topic}
                      className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] px-4 py-2 text-xs text-zinc-300 ring-1 ring-white/[0.06]"
                    >
                      {item.topic}
                      <span className="rounded-full bg-[#c6f432]/10 px-2 py-0.5 text-[#c6f432]">
                        {item.dueNow} due
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          )}
        </Section>

        {/* Company coverage */}
        <Section
          id="companies"
          title="Company coverage"
          description="How much of each target company's mapped question catalog is saved in your library."
        >
          {companies.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {companies.map((company, index) => {
                const coverage = company.coverage ?? {};
                const value = number(coverage.percentage);

                return (
                  <Reveal key={company.company} delay={(index % 3) * 80} className="h-full">
                    <Card className="h-full p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="min-w-0 truncate text-base font-medium text-white">
                          {company.company}
                        </h3>
                        <span className="text-2xl font-semibold text-[#c6f432]">
                          {coverage.percentage == null ? "—" : <CountUp value={value} suffix="%" decimals={0} />}
                        </span>
                      </div>

                      <div className="mt-4">
                        <Bar value={value} className="h-2" glow />
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <Chip tone="lime">{formatNumber(coverage.savedQuestions)} saved</Chip>
                        <Chip>{formatNumber(coverage.notSavedQuestions)} uncovered</Chip>
                        <Chip>{formatNumber(coverage.totalCatalogQuestions)} mapped</Chip>
                      </div>
                    </Card>
                  </Reveal>
                );
              })}
            </div>
          ) : (
            <EmptyState message="Choose target companies in your workspace to see mapped question coverage here." />
          )}

          <p className="mt-5 text-[11px] leading-5 text-zinc-600">
            Coverage means a question is saved in your inventory. It does not mean the question
            is mastered, independently solved or interview-ready.
          </p>
        </Section>

        {/* Brain engagement */}
        <Section
          id="brain"
          title="Recommendation engagement"
          description="How you interact with Laddr Brain's recommendations over the last 90 days."
        >
          <Reveal>
            <Card className="p-6">
              <ul className="space-y-5">
                {funnel.map((item) => (
                  <li key={item.label}>
                    <div className="mb-2 flex items-baseline justify-between gap-3">
                      <span className="text-sm text-zinc-300">{item.label}</span>
                      <span className="text-sm">
                        <span className="text-xl font-semibold text-white tabular-nums">
                          {formatNumber(item.value)}
                        </span>
                        {item.note !== null && (
                          <span className="ml-2 text-xs text-zinc-500">
                            {Math.round(item.note)}% of shown
                          </span>
                        )}
                      </span>
                    </div>
                    <Bar value={(number(item.value) / funnelMax) * 100} color={item.color} className="h-2" />
                  </li>
                ))}
              </ul>

              <p className="mt-6 text-[11px] leading-5 text-zinc-600">
                Recommendation interactions describe recorded behavior, not demonstrated learning
                ability. Completion is not treated as a verified solve.
              </p>
            </Card>
          </Reveal>
        </Section>

        {/* Insights */}
        <Section
          id="insights"
          title="Insights for your next session"
          description="Findings generated from your actual inventory, revision history and learning activity."
          action={
            insights.length > 1 && filterOptions.length > 2 ? (
              <Segmented
                soft
                label="Filter insights by priority"
                options={filterOptions}
                value={activeFilter}
                onChange={(value) => {
                  setInsightFilter(value);
                  setExpandedInsight(null);
                }}
              />
            ) : null
          }
        >
          {spotlight ? (
            <>
              <Reveal>
                <Card className="overflow-hidden p-6 sm:p-8">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full blur-3xl"
                    style={{ background: `${spotStyle.color}1f` }}
                  />

                  <div className="relative">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#c6f432] px-3 py-1 text-[11px] font-semibold text-[#0b0b0c]">
                        <BrainCircuit size={12} />
                        {activeFilter === "all" ? "Start here" : "Top priority"}
                      </span>
                      <Chip tone={spotStyle.tone}>{spotStyle.label} priority</Chip>
                    </div>

                    <h3 className="mt-5 max-w-3xl text-2xl font-semibold tracking-tight text-white">
                      {spotlight.title}
                    </h3>

                    <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400">
                      {spotlight.description}
                    </p>

                    {spotlight.recommendation && (
                      <div className="mt-6 flex max-w-3xl items-start gap-3 rounded-2xl bg-[#c6f432]/[0.07] p-4 ring-1 ring-[#c6f432]/15">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#c6f432] text-[#0b0b0c]">
                          <ChevronRight size={16} />
                        </span>
                        <div>
                          <p className="text-xs text-zinc-500">Do this next</p>
                          <p className="mt-0.5 text-sm leading-6 text-[#c6f432]">
                            {spotlight.recommendation}
                          </p>
                        </div>
                      </div>
                    )}

                    {spotlight.affected?.length > 0 && (
                      <div className="mt-5 flex flex-wrap gap-1.5">
                        {spotlight.affected.slice(0, 8).map((item) => (
                          <Chip key={item}>{item}</Chip>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>
              </Reveal>

              {restInsights.length > 0 && (
                <div className="mt-4 grid gap-3 md:grid-cols-2 md:items-start">
                  {restInsights.map((insight, index) => (
                    <Reveal key={insight.id} delay={(index % 2) * 70}>
                      <InsightRow
                        insight={insight}
                        expanded={expandedInsight === insight.id}
                        onToggle={() =>
                          setExpandedInsight((current) => (current === insight.id ? null : insight.id))
                        }
                      />
                    </Reveal>
                  ))}
                </div>
              )}
            </>
          ) : (
            <EmptyState message="There are no generated insights at the moment. As you record more learning activity, Laddr will have more evidence to analyze." />
          )}
        </Section>

        {/* About */}
        <Reveal>
          <Card className="mb-10 p-6">
            <div className="flex items-start gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#c6f432]/10 text-[#c6f432]">
                <Activity size={17} />
              </span>

              <div className="min-w-0">
                <h3 className="text-sm font-medium text-white">About your analytics</h3>
                <p className="mt-2 max-w-3xl text-xs leading-6 text-zinc-500">
                  Analytics are based on persisted problem records, revision events, daily plans
                  and recommendation interactions. Historical topic and difficulty
                  classifications use current problem metadata. Time spent solving questions and
                  independent solve verification are not recorded.
                </p>

                {data?.dataQuality?.limitations?.length > 0 && (
                  <details className="group mt-4">
                    <summary
                      className={`inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full bg-white/[0.05] px-4 py-2 text-xs text-zinc-300 transition hover:bg-white/[0.09] hover:text-white ${focusRing}`}
                    >
                      View data limitations
                      <ChevronDown size={13} className="transition-transform group-open:rotate-180" />
                    </summary>

                    <ul className="mt-4 space-y-2 pl-4 text-xs leading-5 text-zinc-500">
                      {data.dataQuality.limitations.map((item, index) => (
                        <li key={index} className="list-disc">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            </div>
          </Card>
        </Reveal>

        <footer className="flex flex-wrap items-center justify-between gap-3 pb-6 text-xs text-zinc-600">
          <span>Laddr Intelligence · Evidence-based analytics</span>

          <button
            type="button"
            onClick={loadAnalytics}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-zinc-400 transition hover:bg-white/[0.05] hover:text-[#c6f432] ${focusRing}`}
          >
            <RefreshCw size={12} className={loading ? "animate-spin motion-reduce:animate-none" : ""} />
            Refresh data
          </button>
        </footer>
      </div>
    </main>
  );
}

export default Analytics;