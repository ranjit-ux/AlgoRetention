
import {
  ArrowRight,
  Check,
  Minus,
  X,
} from "lucide-react";

const workflows = [
  {
    title: "Without a revision system",
    subtitle: "Practice without a process",
    items: [
      "Problems are scattered across platforms and lists.",
      "You decide what to revise from memory.",
      "Previously solved patterns become harder to recall.",
      "Progress is difficult to evaluate over time.",
    ],
  },
  {
    title: "With Laddr",
    subtitle: "Practice with a repeatable workflow",
    items: [
      "Keep solved problems organised in one library.",
      "Use a scheduled revision queue to guide your sessions.",
      "Revisit solutions and reinforce problem-solving patterns.",
      "Use analytics to understand your preparation.",
    ],
  },
];

const Comparison = () => {
  return (
    <section
      id="comparison"
      className="relative overflow-hidden bg-[#0e0e10] px-5 py-24 text-white md:px-10 md:py-32 lg:px-16"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="grid gap-8 border-b border-white/[0.09] pb-12 md:grid-cols-2 md:items-end">
          <div>
            <div className="mb-5 flex items-center gap-3">
              <span className="h-[2px] w-7 bg-[#c6f432]" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c6f432]">
                The difference
              </span>
            </div>

            <h2 className="max-w-[650px] text-[clamp(2.5rem,5.2vw,4.8rem)] font-semibold leading-[1.03] tracking-[-0.065em]">
              Solving is the start.
              <br />
              <span className="text-white/35">Remembering is the work.</span>
            </h2>
          </div>

          <p className="max-w-[420px] text-[14px] leading-[1.9] text-white/40 md:justify-self-end">
            The challenge isn't only learning a solution. It's keeping the
            important ideas accessible when you need them again.
          </p>
        </div>

        <div className="mt-14 grid gap-12 md:grid-cols-2 md:gap-16">
          {workflows.map((workflow, index) => {
            const isLaddr = index === 1;

            return (
              <div key={workflow.title}>
                <div className="flex items-start justify-between gap-4 border-b border-white/[0.10] pb-6">
                  <div>
                    <p className={`mb-3 text-[9px] font-semibold uppercase tracking-[0.18em] ${
                      isLaddr ? "text-[#c6f432]" : "text-white/30"
                    }`}>
                      {isLaddr ? "A connected approach" : "A common challenge"}
                    </p>

                    <h3 className="text-[21px] font-semibold tracking-[-0.045em]">
                      {workflow.title}
                    </h3>

                    <p className="mt-2 text-[11px] text-white/35">
                      {workflow.subtitle}
                    </p>
                  </div>

                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center ${
                    isLaddr
                      ? "bg-[#c6f432]/10 text-[#c6f432]"
                      : "bg-white/[0.05] text-white/30"
                  }`}>
                    {isLaddr ? <Check size={17} /> : <Minus size={17} />}
                  </span>
                </div>

                <div className="mt-5 space-y-0">
                  {workflow.items.map((item, itemIndex) => (
                    <div
                      key={item}
                      className="flex items-start gap-4 border-b border-white/[0.06] py-5"
                    >
                      <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center ${
                        isLaddr ? "text-[#c6f432]" : "text-white/20"
                      }`}>
                        {isLaddr ? <Check size={14} /> : <X size={13} />}
                      </span>

                      <p className="text-[12px] leading-[1.8] text-white/55">
                        {item}
                      </p>

                      <span className="ml-auto hidden text-[9px] text-white/20 sm:block">
                        0{itemIndex + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-14 flex flex-col gap-5 border-t border-white/[0.09] pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-[520px] text-[13px] leading-7 text-white/40">
            Build a process that gives the problems you solve a reason to
            stay with you.
          </p>

          <a
            href="#get-started"
            className="group inline-flex items-center gap-2 text-[12px] font-semibold text-[#c6f432] transition-all hover:gap-3"
          >
            Build your revision system
            <ArrowRight size={15} />
          </a>
        </div>
      </div>
    </section>
  );
};

export default Comparison;
