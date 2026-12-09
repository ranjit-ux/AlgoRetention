
import { BrainCircuit } from "lucide-react";

const ProductCard = () => {
  return (
    <section className="flex flex-col justify-between gap-8 border-b border-white/10 py-10 sm:flex-row sm:items-center">
      <div className="flex items-start gap-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#c6f432]/10 text-[#c6f432]">
          <BrainCircuit size={25} />
        </div>

        <div>
          <p className="text-2xl font-semibold tracking-tight text-white">
            Laddr<span className="text-[#c6f432]">.</span>
          </p>

          <p className="mt-2 max-w-xl text-sm leading-6 text-white/50">
            Built to help programmers remember what they solve,
            strengthen retention through spaced repetition, and
            prepare with greater confidence.
          </p>
        </div>
      </div>

      <div className="shrink-0">
        <span className="text-xs font-medium uppercase tracking-[0.16em] text-white/35">
          Think. Retain. Perform.
        </span>
      </div>
    </section>
  );
};

export default ProductCard;
