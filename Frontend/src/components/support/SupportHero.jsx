
import { Headphones } from "lucide-react";

const SupportHero = () => {
  return (
    <section className="relative overflow-hidden border-b border-white/10 py-12 sm:py-16">
      <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 rounded-full bg-[#c6f432]/[0.06] blur-3xl" />

      <div className="relative">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#c6f432]">
          <Headphones size={15} />
          Support center
        </div>

        <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-[1.12] tracking-tight text-white sm:text-6xl">
          We're here to help you{" "}
          <span className="text-[#c6f432]">move forward.</span>
        </h1>

        <p className="mt-5 max-w-2xl text-sm leading-7 text-white/50 sm:text-base">
          Found a bug, have a suggestion, or need help using Laddr?
          Get in touch. Your feedback helps us make the product better.
        </p>
      </div>
    </section>
  );
};

export default SupportHero;
