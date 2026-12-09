
import { useState } from "react";
import { ArrowUpRight, ExternalLink, Layers3 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import ProblemDetailsModal from "./ProblemDetailsModal";

const difficultyStyles = {
  Easy: "text-emerald-400",
  Medium: "text-amber-400",
  Hard: "text-rose-400",
};

const statusStyles = {
  Solved: "bg-emerald-400",
  "Needs Revision": "bg-amber-400",
  Forgotten: "bg-rose-400",
  New: "bg-zinc-500",
};

const formatDate = (date) => {
  if (!date) return "Not scheduled";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not scheduled";

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getProblemTopics = (problem) => {
  const sourceTopics =
    Array.isArray(problem.topics) && problem.topics.length > 0
      ? problem.topics
      : [problem.topic];

  const uniqueTopics = new Map();

  sourceTopics.forEach((value) => {
    const name = String(value || "").trim();

    if (name && !uniqueTopics.has(name.toLowerCase())) {
      uniqueTopics.set(name.toLowerCase(), name);
    }
  });

  return [...uniqueTopics.values()];
};

export default function ProblemTable({
  problems = [],
  loading = false,
  onProblemUpdated,
}) {
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [companyDialogOpen, setCompanyDialogOpen] = useState(false);

  const openDetails = (problem) => {
    setSelectedProblem(problem);
    setDetailsOpen(true);
  };

  const openCompanies = (problem) => {
    setSelectedProblem(problem);
    setCompanyDialogOpen(true);
  };

  const ProblemRow = ({ problem, index }) => {
  const companies = problem.companies ?? [];
  const status = problem.status || "New";
  const topics = getProblemTopics(problem);

    return (
      <div
        className="group grid grid-cols-[38px_minmax(0,1fr)_76px_100px] items-center gap-3 border-b border-white/[0.065] px-4 py-4 transition-colors hover:bg-white/[0.025] sm:grid-cols-[42px_minmax(180px,1.7fr)_90px_minmax(110px,1fr)_120px_28px] sm:gap-4 sm:px-5"
      >
        <span className="font-mono text-[10px] tabular-nums text-zinc-600">
          {String(index + 1).padStart(2, "0")}
        </span>

        <button
          type="button"
          onClick={() => openDetails(problem)}
          className="min-w-0 text-left"
        >
          <span className="block truncate text-[13px] font-medium text-zinc-200 transition group-hover:text-[#c6f432]">
            {problem.title || "Untitled problem"}
          </span>

          <span className="mt-1 block text-[10px] text-zinc-600">
            {problem.problemNumber != null
              ? `#${problem.problemNumber}`
              : "Custom problem"}
          </span>

          <span className="mt-2 flex flex-wrap gap-1.5">
            {topics.length > 0 ? (
              topics.map((topic) => (
                <span
                  key={topic.toLowerCase()}
                  className="border border-white/[0.08] bg-white/[0.025] px-1.5 py-0.5 text-[9px] leading-4 text-zinc-400"
                >
                  {topic}
                </span>
              ))
            ) : (
              <span className="text-[10px] text-zinc-600">
                Uncategorised
              </span>
            )}
          </span>
        </button>

        <span
          className={`text-[11px] font-medium ${
            difficultyStyles[problem.difficulty] || "text-zinc-400"
          }`}
        >
          {problem.difficulty || "—"}
        </span>

        <div className="hidden min-w-0 items-center gap-2 sm:flex">
          {companies.length > 0 ? (
            <>
              <span className="truncate text-[11px] text-zinc-400">
                {companies
                  .slice(0, 2)
                  .map((company) => company.company || company)
                  .join(", ")}
              </span>

              {companies.length > 2 && (
                <button
                  type="button"
                  onClick={() => openCompanies(problem)}
                  className="shrink-0 text-[10px] text-[#c6f432] hover:underline"
                  aria-label={`View all ${companies.length} companies`}
                >
                  +{companies.length - 2}
                </button>
              )}
            </>
          ) : (
            <span className="text-[11px] text-zinc-700">—</span>
          )}
        </div>

        <div className="hidden min-w-0 sm:block">
          <span className="block truncate text-[11px] text-zinc-400">
            {formatDate(problem.nextRevisionDate)}
          </span>
          <span className="mt-1 flex items-center gap-1.5 text-[10px] text-zinc-600">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                statusStyles[status] || "bg-zinc-500"
              }`}
            />
            {status}
          </span>
        </div>

        <div className="flex items-center justify-end gap-3">
          <span className="text-[10px] text-zinc-500 sm:hidden">
            {problem.difficulty}
          </span>

          {problem.link ? (
            <a
              href={problem.link}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => event.stopPropagation()}
              aria-label={`Open ${problem.title} externally`}
              className="text-zinc-600 transition hover:text-[#c6f432]"
            >
              <ExternalLink size={15} />
            </a>
          ) : (
            <span className="text-zinc-700">
              <ArrowUpRight size={15} />
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <section className="min-w-0">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers3 size={14} className="text-[#c6f432]" />
            <span className="text-[10px] font-semibold tracking-[0.16em] text-zinc-400">
              PROBLEM INDEX
            </span>
          </div>

          <span className="font-mono text-[11px] tabular-nums text-zinc-600">
            {problems.length.toLocaleString("en-IN")} RESULTS
          </span>
        </div>

        <div className="grid grid-cols-[38px_minmax(0,1fr)_76px_100px] gap-3 border-y border-white/[0.09] bg-white/[0.015] px-4 py-3 text-[9px] font-semibold tracking-[0.13em] text-zinc-600 sm:grid-cols-[42px_minmax(180px,1.7fr)_90px_minmax(110px,1fr)_120px_28px] sm:gap-4 sm:px-5">
          <span>#</span>
          <span>PROBLEM</span>
          <span>LEVEL</span>
          <span className="hidden sm:block">COMPANIES</span>
          <span className="hidden sm:block">NEXT REVIEW</span>
          <span />
        </div>

        {loading ? (
          <div className="space-y-0">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex h-[65px] animate-pulse items-center gap-5 border-b border-white/[0.06] px-5 motion-reduce:animate-none"
              >
                <div className="h-3 w-5 bg-white/[0.06]" />
                <div className="h-3 max-w-sm flex-1 bg-white/[0.06]" />
                <div className="h-3 w-12 bg-white/[0.06]" />
              </div>
            ))}
          </div>
        ) : problems.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center border-b border-white/[0.08] px-5 text-center">
            <Layers3 size={24} className="mb-4 text-zinc-600" />

            <p className="text-sm font-medium text-zinc-300">
              No matching problems
            </p>

            <p className="mt-2 max-w-xs text-xs leading-5 text-zinc-600">
              Try changing your search or filters, or add a problem to start
              building your library.
            </p>
          </div>
        ) : (
          problems.map((problem, index) => (
            <ProblemRow
              key={problem._id}
              problem={problem}
              index={index}
            />
          ))
        )}
      </section>

      <ProblemDetailsModal
        open={detailsOpen}
        setOpen={setDetailsOpen}
        problem={selectedProblem}
        onProblemUpdated={onProblemUpdated}
      />

      <Dialog
        open={companyDialogOpen}
        onOpenChange={setCompanyDialogOpen}
      >
        <DialogContent className="max-h-[80vh] overflow-y-auto border-white/10 bg-[#111113] text-white sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-lg text-white">
              Companies asking this question
            </DialogTitle>
          </DialogHeader>

          <p className="text-sm text-zinc-500">
            {selectedProblem?.title}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {selectedProblem?.companies?.map((company, index) => (
              <span
                key={company.company || company || index}
                className="border border-white/10 bg-white/[0.035] px-3 py-2 text-xs text-zinc-300"
              >
                {company.company || company}
              </span>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
