
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Plus, RefreshCw, ChartNoAxesCombined } from "lucide-react";

const actions = [
  {
    icon: Plus,
    label: "Log a problem",
    description: "Add a solved question",
    path: "/problems",
  },
  {
    icon: RefreshCw,
    label: "Start revision",
    description: "Strengthen retention",
    path: "/revisions",
  },
  {
    icon: ChartNoAxesCombined,
    label: "View intelligence",
    description: "Explore your learning data",
    path: "/analytics",
  },
];

const QuickActions = () => {
  const navigate = useNavigate();

  return (
    <section className="mb-8">
      <div className="mb-3 border-b border-white/[0.08] pb-3">
        <p className="text-[10px] font-semibold tracking-[0.14em] text-[#c6f432]">
          SHORTCUTS
        </p>
        <h2 className="mt-1 text-sm font-semibold text-white">
          Move faster
        </h2>
      </div>

      <div>
        {actions.map(({ icon: Icon, label, description, path }) => (
          <button
            key={label}
            type="button"
            onClick={() => navigate(path)}
            className="group flex w-full items-center gap-3 border-b border-white/[0.055] py-3 text-left transition hover:bg-white/[0.025]"
          >
            <Icon
              size={15}
              strokeWidth={1.7}
              className="shrink-0 text-zinc-500 transition group-hover:text-[#c6f432]"
            />

            <span className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-zinc-300 transition group-hover:text-white">
                {label}
              </span>
              <span className="mt-1 block text-[10px] text-zinc-600">
                {description}
              </span>
            </span>

            <ArrowUpRight
              size={13}
              className="shrink-0 text-zinc-700 transition group-hover:text-[#c6f432]"
            />
          </button>
        ))}
      </div>
    </section>
  );
};

export default QuickActions;
