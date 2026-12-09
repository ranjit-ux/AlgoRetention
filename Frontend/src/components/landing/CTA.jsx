
import { ArrowUpRight, Sparkles } from "lucide-react";

const CTA = () => {
  return (
    <section className="bg-[#0b0b0c] px-5 pb-24 pt-8 text-white md:px-10 md:pb-32 lg:px-16">
      <div className="relative mx-auto max-w-[1440px] overflow-hidden border border-white/[0.10] bg-[#111113] px-6 py-20 text-center md:px-12 md:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.08] blur-[120px]"
          style={{ background: "#c6f432" }}
        />

        <div className="relative mx-auto max-w-[750px]">
          <div className="mb-7 inline-flex items-center gap-2 border border-[#c6f432]/20 bg-[#c6f432]/[0.06] px-4 py-2">
            <Sparkles size={13} className="text-[#c6f432]" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#c6f432]">
              Make your practice count
            </span>
          </div>

          <h2 className="text-[clamp(2.7rem,6vw,5.5rem)] font-semibold leading-[1.02] tracking-[-0.07em]">
            Your hard work
            <br />
            deserves to <span className="text-[#c6f432]">stay.</span>
          </h2>

          <p className="mx-auto mt-7 max-w-[470px] text-[13px] leading-[1.9] text-white/40 md:text-[14px]">
            Give every problem you solve a place in a system built around
            remembering, revising and improving.
          </p>

          <a
            href="#get-started"
            className="group mt-9 inline-flex items-center gap-3 bg-[#c6f432] px-7 py-4 text-[13px] font-semibold text-[#0b0b0c] transition-all duration-300 hover:bg-[#d4ff4b] hover:shadow-[0_0_35px_rgba(198,244,50,0.18)]"
          >
            Start with Laddr
            <ArrowUpRight
              size={16}
              className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </a>

          <p className="mt-5 text-[10px] text-white/25">
            Free to use. Built for consistent preparation.
          </p>
        </div>
      </div>
    </section>
  );
};

export default CTA;
