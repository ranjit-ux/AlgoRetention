
import { useState } from "react";
import {
  ArrowUpRight,
  Building2,
  Check,
  Plus,
  Target,
  BrainCircuit,
  Layers3,
} from "lucide-react";

const companies = [
  "Google",
  "Amazon",
  "Microsoft",
  "Meta",
  "Apple",
  "NVIDIA",
  "Adobe",
  "Uber",
  "Atlassian",
  "Flipkart",
  "Bloomberg",
  "Goldman Sachs",
  "Oracle",
  "Salesforce",
  "Qualcomm",
  "Stripe",
  "Razorpay",
  "Databricks",
];

const stages = [
  {
    number: "01",
    title: "Choose your direction",
    description:
      "Build a shortlist of companies you want to prepare for. Add your own targets, too.",
    icon: Target,
  },
  {
    number: "02",
    title: "Connect preparation to your goals",
    description:
      "Laddr Brain uses your preferences to prioritize relevant questions and recommendations.",
    icon: BrainCircuit,
  },
  {
    number: "03",
    title: "See your coverage",
    description:
      "Understand how much of a company's mapped question catalog is already in your library.",
    icon: Layers3,
  },
];

export default function CompaniesShowcase() {
  const [selected, setSelected] = useState([
    "Google",
    "Amazon",
    "NVIDIA",
  ]);

  const toggleCompany = (company) => {
    setSelected((current) =>
      current.includes(company)
        ? current.filter((item) => item !== company)
        : current.length < 20
          ? [...current, company]
          : current
    );
  };

  return (
    <section
      id="companies"
      className="relative overflow-hidden border-y border-white/[0.07] bg-[#0e0e10] px-5 py-24 sm:px-8 sm:py-32"
    >
      <div className="mx-auto max-w-7xl">
        {/* Intro */}
        <div className="grid gap-12 lg:grid-cols-[1fr_0.85fr] lg:items-end">
          <div>
            <div className="mb-6 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c6f432]">
              <Building2 size={14} />
              Preparation with direction
            </div>

            <h2 className="max-w-3xl text-4xl font-semibold leading-[1.08] tracking-[-0.055em] text-white sm:text-5xl lg:text-6xl">
              Don't prepare
              <br />
              <span className="text-white/35">without a destination.</span>
            </h2>
          </div>

          <p className="max-w-lg text-sm leading-7 text-zinc-400 lg:justify-self-end">
            Every company has a different interview landscape. Tell Laddr
            where you want to go, and make your preparation more intentional.
          </p>
        </div>

        {/* Interactive company selection visual */}
        <div className="mt-16 grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <div className="min-w-0">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white">
                  Your target list
                </p>
                <p className="mt-1 text-xs text-zinc-600">
                  An interactive preview
                </p>
              </div>

              <span className="font-mono text-sm tabular-nums text-[#c6f432]">
                {String(selected.length).padStart(2, "0")} / 20
              </span>
            </div>

            <div className="border-y border-white/[0.09]">
              <div className="flex flex-wrap gap-2 py-5">
                {selected.length ? (
                  selected.map((company) => (
                    <span
                      key={company}
                      className="inline-flex items-center gap-2 border border-[#c6f432]/25 bg-[#c6f432]/[0.07] px-3 py-2 text-xs text-white"
                    >
                      <Check size={12} className="text-[#c6f432]" />
                      {company}
                    </span>
                  ))
                ) : (
                  <p className="py-2 text-xs text-zinc-600">
                    Select companies below to build your shortlist.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-8">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-xs font-medium text-zinc-400">
                  Explore companies
                </p>
                <p className="text-[10px] text-zinc-600">
                  Select to add or remove
                </p>
              </div>

              <div className="grid grid-cols-2 gap-x-5 sm:grid-cols-3">
                {companies.map((company) => {
                  const active = selected.includes(company);
                  const disabled = !active && selected.length >= 20;

                  return (
                    <button
                      key={company}
                      type="button"
                      onClick={() => toggleCompany(company)}
                      disabled={disabled}
                      aria-pressed={active}
                      className="group flex min-w-0 items-center justify-between gap-2 border-b border-white/[0.07] py-4 text-left transition-colors hover:border-[#c6f432]/40 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <span
                        className={`truncate text-xs transition-colors ${
                          active
                            ? "text-[#c6f432]"
                            : "text-zinc-400 group-hover:text-white"
                        }`}
                      >
                        {company}
                      </span>

                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center border transition-colors ${
                          active
                            ? "border-[#c6f432] bg-[#c6f432] text-[#0b0b0c]"
                            : "border-white/15 text-zinc-600 group-hover:border-[#c6f432]/50"
                        }`}
                      >
                        {active ? <Check size={11} /> : <Plus size={11} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="mt-5 text-[10px] leading-5 text-zinc-600">
              Preview only. Your actual company preferences are saved from
              the Target Companies page.
            </p>
          </div>

          {/* Brain explanation */}
          <div className="relative flex flex-col justify-between border-l border-white/[0.09] pl-6 sm:pl-9">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center border border-[#c6f432]/20 bg-[#c6f432]/[0.07] text-[#c6f432]">
                  <BrainCircuit size={18} />
                </span>
                <div>
                  <p className="text-sm font-medium text-white">
                    Laddr Brain
                  </p>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-600">
                    Company-aware preparation
                  </p>
                </div>
              </div>

              <h3 className="mt-10 max-w-sm text-3xl font-semibold leading-tight tracking-[-0.04em] text-white sm:text-4xl">
                Your goals should influence what you practise next.
              </h3>

              <p className="mt-5 max-w-sm text-sm leading-7 text-zinc-500">
                Your target companies become preparation context. Laddr Brain
                uses that context alongside your problem library and learning
                activity to guide recommendations.
              </p>
            </div>

            <div className="mt-14 border-t border-white/[0.09] pt-7">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="text-2xl font-semibold text-white">01</p>
                  <p className="mt-1 text-[10px] text-zinc-600">Your goals</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold text-white">02</p>
                  <p className="mt-1 text-[10px] text-zinc-600">Your library</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold text-[#c6f432]">03</p>
                  <p className="mt-1 text-[10px] text-zinc-600">Next actions</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Three-stage explanation */}
        <div className="mt-24 border-t border-white/[0.09] pt-10">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <h3 className="text-2xl font-semibold tracking-tight text-white">
              From ambition to preparation.
            </h3>
            <span className="text-[10px] uppercase tracking-[0.16em] text-zinc-600">
              How company preparation works
            </span>
          </div>

          <div className="grid gap-9 md:grid-cols-3 md:gap-8">
            {stages.map((stage) => {
              const Icon = stage.icon;

              return (
                <div
                  key={stage.number}
                  className="group border-t border-white/[0.12] pt-6 transition-colors hover:border-[#c6f432]/50"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#c6f432]">
                      {stage.number}
                    </span>
                    <Icon
                      size={17}
                      className="text-zinc-600 transition-colors group-hover:text-[#c6f432]"
                    />
                  </div>

                  <h4 className="mt-8 text-lg font-medium text-white">
                    {stage.title}
                  </h4>

                  <p className="mt-3 max-w-sm text-sm leading-6 text-zinc-500">
                    {stage.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Closing statement */}
        <div className="mt-20 flex flex-col justify-between gap-6 border-t border-white/[0.09] pt-8 sm:flex-row sm:items-center">
          <p className="max-w-xl text-sm leading-6 text-zinc-400">
            A target company is more than a name on a list. It is context for
            the work you choose to do.
          </p>

          <a
            href="#get-started"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-[#c6f432] transition-colors hover:text-white"
          >
            Start preparing with Laddr
            <ArrowUpRight
              size={16}
              className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </a>
        </div>
      </div>
    </section>
  );
}
