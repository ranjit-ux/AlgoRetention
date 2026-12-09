
import { useState } from "react";
import {
  ArrowUpRight,
  BrainCircuit,
  Building2,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  Layers3,
  RefreshCw,
  Target,
} from "lucide-react";

const features = [
  {
    id: "library",
    number: "01",
    label: "Problem library",
    eyebrow: "ORGANISE",
    title: "Every problem has a place.",
    description:
      "Build a personal library of solved problems. Keep track of the problems you have worked on and organise the knowledge you want to retain.",
    icon: Layers3,
    tags: ["Topics", "Difficulty", "Personal notes"],
  },
  {
    id: "repetition",
    number: "02",
    label: "Spaced repetition",
    eyebrow: "RETAIN",
    title: "Make recall part of your routine.",
    description:
      "Use spaced repetition to revisit problems over time. Your review feedback helps the scheduling system adjust future revision intervals.",
    icon: RefreshCw,
    tags: ["SM-2 scheduling", "Recall feedback", "Review intervals"],
  },
  {
    id: "queue",
    number: "03",
    label: "Revision queue",
    eyebrow: "STAY CONSISTENT",
    title: "Know what to work on next.",
    description:
      "Your revision queue brings scheduled problems into focus, helping you spend less time deciding what to practise next.",
    icon: CalendarDays,
    tags: ["Due problems", "Scheduled reviews", "Daily practice"],
  },
  {
    id: "intelligence",
    number: "04",
    label: "Learning intelligence",
    eyebrow: "UNDERSTAND",
    title: "See beyond solved counts.",
    description:
      "Explore your preparation through analytics. Understand patterns in your progress and identify areas that deserve more attention.",
    icon: ChartNoAxesCombined,
    tags: ["Progress analytics", "Topic insights", "Activity"],
  },
  {
    id: "companies",
    number: "05",
    label: "Company preparation",
    eyebrow: "PREPARE",
    title: "Connect practice with your goals.",
    description:
      "Explore company-wise question mappings and connect your problem-solving practice with the organisations you are preparing for.",
    icon: Building2,
    tags: ["Company mappings", "Question discovery", "Interview focus"],
  },
];

const LibraryPreview = () => (
  <div className="space-y-4">
    <div className="flex items-center justify-between border-b border-white/10 pb-3">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-white/35">
          Problem library
        </p>
        <p className="mt-1 text-sm font-medium">Your solved problems</p>
      </div>
      <Layers3 size={18} className="text-[#c6f432]" />
    </div>

    <div className="flex flex-wrap gap-2 text-[9px] text-white/40">
      <span className="border border-[#c6f432]/30 bg-[#c6f432]/10 px-2.5 py-1 text-[#c6f432]">
        All problems
      </span>
      <span className="border border-white/10 px-2.5 py-1">Arrays</span>
      <span className="border border-white/10 px-2.5 py-1">DP</span>
      <span className="border border-white/10 px-2.5 py-1">Graphs</span>
    </div>

    {[
      ["Two Sum", "Array · Hash Table", "Easy"],
      ["Merge Intervals", "Array · Sorting", "Medium"],
      ["Coin Change", "Dynamic Programming", "Medium"],
    ].map(([name, topic, difficulty], index) => (
      <div
        key={name}
        className="flex items-center justify-between gap-3 border-b border-white/[0.07] py-3"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="text-[10px] text-white/20">0{index + 1}</span>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-white/80">{name}</p>
            <p className="mt-1 truncate text-[10px] text-white/35">{topic}</p>
          </div>
        </div>
        <span className="shrink-0 text-[10px] text-white/40">{difficulty}</span>
      </div>
    ))}
    <p className="text-[9px] text-white/25">Illustrative product preview</p>
  </div>
);

const RepetitionPreview = () => (
  <div className="space-y-5">
    <div className="flex items-center justify-between border-b border-white/10 pb-3">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-white/35">
          Recall feedback
        </p>
        <p className="mt-1 text-sm font-medium">How well did you remember?</p>
      </div>
      <RefreshCw size={18} className="text-[#c6f432]" />
    </div>

    <div className="grid grid-cols-4 gap-2">
      {[
        ["Again", "text-red-300", "bg-red-400/10"],
        ["Hard", "text-orange-300", "bg-orange-400/10"],
        ["Good", "text-[#c6f432]", "bg-[#c6f432]/10"],
        ["Easy", "text-sky-300", "bg-sky-400/10"],
      ].map(([label, color, bg]) => (
        <div
          key={label}
          className={`flex min-h-[76px] flex-col items-center justify-center gap-2 border border-white/[0.08] ${bg} transition-transform duration-300 hover:-translate-y-1`}
        >
          <Check size={14} className={color} />
          <span className={`text-[11px] font-medium ${color}`}>{label}</span>
        </div>
      ))}
    </div>

    <div className="border-l-2 border-[#c6f432]/60 pl-3">
      <p className="text-[11px] text-white/65">
        Your feedback informs future revision intervals.
      </p>
      <p className="mt-1 text-[9px] text-white/30">
        Spaced repetition · SM-2 scheduling
      </p>
    </div>
  </div>
);

const QueuePreview = () => (
  <div className="space-y-4">
    <div className="flex items-center justify-between border-b border-white/10 pb-3">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-white/35">
          Revision queue
        </p>
        <p className="mt-1 text-sm font-medium">Your review workflow</p>
      </div>
      <CalendarDays size={18} className="text-[#c6f432]" />
    </div>

    {[
      ["01", "Review scheduled problems", "Work through what is due"],
      ["02", "Revisit older solutions", "Refresh your understanding"],
      ["03", "Record recall feedback", "Update future scheduling"],
    ].map(([number, title, desc], index) => (
      <div key={number} className="flex items-center gap-3 py-2">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center border text-[10px] ${
            index === 0
              ? "border-[#c6f432]/40 bg-[#c6f432]/10 text-[#c6f432]"
              : "border-white/10 text-white/35"
          }`}
        >
          {number}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-white/75">{title}</p>
          <p className="mt-1 text-[10px] text-white/35">{desc}</p>
        </div>
        {index === 0 && (
          <span className="text-[9px] text-[#c6f432]">Next</span>
        )}
      </div>
    ))}
  </div>
);

const IntelligencePreview = () => (
  <div className="space-y-5">
    <div className="flex items-center justify-between border-b border-white/10 pb-3">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-white/35">
          Learning intelligence
        </p>
        <p className="mt-1 text-sm font-medium">Understand your activity</p>
      </div>
      <BrainCircuit size={18} className="text-[#c6f432]" />
    </div>

    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[10px] text-white/40">Illustrative activity</span>
        <span className="text-[10px] text-[#c6f432]">Recent sessions</span>
      </div>

      <div className="flex h-[145px] items-end gap-2 border-b border-white/10 pb-1">
        {[32, 49, 39, 65, 52, 77, 58, 88, 69, 96, 76, 100].map(
          (height, index) => (
            <span
              key={index}
              className="activity-bar flex-1 origin-bottom bg-[#c6f432]/60 transition-colors duration-300 hover:bg-[#c6f432]"
              style={{
                height: `${height}%`,
                animationDelay: `${index * 65}ms`,
              }}
            />
          )
        )}
      </div>
      <div className="mt-2 flex justify-between text-[9px] text-white/25">
        <span>Earlier</span>
        <span>Recent</span>
      </div>
    </div>

    <p className="text-[10px] text-white/35">
      Explore patterns in your preparation and identify areas that need
      attention.
    </p>
  </div>
);

const CompaniesPreview = () => (
  <div className="space-y-4">
    <div className="flex items-center justify-between border-b border-white/10 pb-3">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-white/35">
          Company preparation
        </p>
        <p className="mt-1 text-sm font-medium">Explore question mappings</p>
      </div>
      <Target size={18} className="text-[#c6f432]" />
    </div>

    {[
      ["Google", "Company question mapping"],
      ["Amazon", "Company question mapping"],
      ["Microsoft", "Company question mapping"],
    ].map(([company, detail], index) => (
      <div
        key={company}
        className="flex items-center gap-3 border-b border-white/[0.07] py-3"
      >
        <span className="flex h-9 w-9 items-center justify-center border border-white/10 text-xs font-semibold text-white/65">
          {company[0]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-white/80">{company}</p>
          <p className="mt-1 text-[9px] text-white/35">{detail}</p>
        </div>
        <ArrowUpRight size={14} className="text-white/30" />
      </div>
    ))}
    <p className="text-[9px] text-white/25">Illustrative company examples</p>
  </div>
);

const previews = {
  library: LibraryPreview,
  repetition: RepetitionPreview,
  queue: QueuePreview,
  intelligence: IntelligencePreview,
  companies: CompaniesPreview,
};

const Features = () => {
  const [activeId, setActiveId] = useState("library");
  const activeFeature =
    features.find((feature) => feature.id === activeId) || features[0];

  const Preview = previews[activeFeature.id];

  return (
    <section
      id="features"
      className="relative overflow-hidden bg-[#0b0b0c] px-5 py-16 text-white sm:px-8 md:py-20 lg:px-16"
    >
      <style>{`
        @keyframes feature-enter {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes activity-rise {
          from { transform: scaleY(.15); opacity: .3; }
          to { transform: scaleY(1); opacity: 1; }
        }

        .feature-enter {
          animation: feature-enter 420ms cubic-bezier(.2,.7,.2,1) both;
        }

        .activity-bar {
          animation: activity-rise 750ms cubic-bezier(.2,.7,.2,1) both;
        }

        @media (prefers-reduced-motion: reduce) {
          .feature-enter,
          .activity-bar {
            animation: none !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-[1240px]">
        <div className="mb-9 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-[2px] w-6 bg-[#c6f432]" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c6f432]">
                Inside Laddr
              </span>
            </div>
            <h2 className="text-[clamp(2rem,4vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.065em]">
              One system.
              <span className="text-white/35"> Five capabilities.</span>
            </h2>
          </div>
          <p className="max-w-[330px] text-[12px] leading-6 text-white/40">
            Everything you need to organise practice, strengthen recall and
            understand your preparation.
          </p>
        </div>

        <div className="grid overflow-hidden border border-white/[0.09] bg-[#101012] md:grid-cols-[0.75fr_1.25fr]">
          <div className="border-b border-white/[0.09] p-3 md:border-b-0 md:border-r md:p-5">
            <p className="mb-3 px-3 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/30">
              Explore capabilities
            </p>

            <div className="space-y-1">
              {features.map((feature) => {
                const Icon = feature.icon;
                const isActive = activeId === feature.id;

                return (
                  <button
                    key={feature.id}
                    type="button"
                    onClick={() => setActiveId(feature.id)}
                    aria-pressed={isActive}
                    className={`group flex w-full items-center gap-3 px-3 py-3.5 text-left transition-all duration-200 ${
                      isActive
                        ? "bg-[#c6f432]/[0.09] text-white"
                        : "text-white/45 hover:bg-white/[0.035] hover:text-white/80"
                    }`}
                  >
                    <span
                      className={`text-[9px] tabular-nums ${
                        isActive ? "text-[#c6f432]" : "text-white/25"
                      }`}
                    >
                      {feature.number}
                    </span>

                    <Icon
                      size={16}
                      strokeWidth={1.7}
                      className={
                        isActive ? "text-[#c6f432]" : "text-white/40"
                      }
                    />

                    <span className="flex-1 text-[12px] font-medium">
                      {feature.label}
                    </span>

                    <ArrowUpRight
                      size={13}
                      className={`transition-all duration-200 ${
                        isActive
                          ? "translate-x-0 text-[#c6f432] opacity-100"
                          : "-translate-x-1 text-white/20 opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="mt-5 border-t border-white/[0.08] px-3 pt-4">
              <p className="text-[10px] leading-5 text-white/30">
                Built around the complete problem-solving and revision
                workflow.
              </p>
            </div>
          </div>

          <div className="flex min-w-0 flex-col justify-between p-5 sm:p-7 md:p-9">
            <div key={activeFeature.id} className="feature-enter">
              <div className="mb-4 flex items-center gap-2">
                <span className="h-[2px] w-5 bg-[#c6f432]" />
                <span className="text-[9px] font-semibold tracking-[0.17em] text-[#c6f432]">
                  {activeFeature.eyebrow}
                </span>
              </div>

              <h3 className="max-w-[440px] text-[clamp(1.6rem,3vw,2.5rem)] font-semibold leading-[1.1] tracking-[-0.055em]">
                {activeFeature.title}
              </h3>

              <p className="mt-3 max-w-[470px] text-[12px] leading-[1.8] text-white/45">
                {activeFeature.description}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {activeFeature.tags.map((tag) => (
                  <span
                    key={tag}
                    className="border border-white/[0.09] px-2.5 py-1.5 text-[9px] text-white/45"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div
              key={`preview-${activeFeature.id}`}
              className="feature-enter mt-8 border border-white/[0.09] bg-[#0b0b0d] p-4 sm:p-6"
            >
              <Preview />
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="text-[10px] text-white/30">
            Select a capability to explore its workflow.
          </p>
          <a
            href="#get-started"
            className="group inline-flex shrink-0 items-center gap-2 text-[11px] font-semibold text-[#c6f432]"
          >
            Get started
            <ArrowUpRight
              size={14}
              className="transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1"
            />
          </a>
        </div>
      </div>
    </section>
  );
};

export default Features;
