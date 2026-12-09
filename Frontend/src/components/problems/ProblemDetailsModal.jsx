
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import {
  X,
  Pencil,
  Trash2,
  ExternalLink,
  CalendarDays,
  Layers3,
  Clock3,
  RotateCcw,
  Building2,
  FileText,
} from "lucide-react";
import { deleteProblem } from "@/services/problemApi";
import EditProblemModal from "./EditProblemModal";
import { toast } from "sonner";

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const DetailItem = ({ label, value, icon: Icon }) => (
  <div className="min-w-0">
    <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
      {Icon && <Icon size={13} />}
      {label}
    </div>
    <p className="break-words text-sm font-medium text-zinc-200">
      {value || "—"}
    </p>
  </div>
);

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

const ProblemDetailsModal = ({
  open,
  setOpen,
  problem,
  onProblemUpdated,
}) => {
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!problem) return null;

  const handleEdit = () => {
    setOpen(false);
    setEditOpen(true);
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      "Delete this problem permanently? This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      setDeleting(true);

      await deleteProblem(problem._id);

      toast.success("Problem deleted successfully");
      setOpen(false);
      onProblemUpdated?.();
    } catch (error) {
      toast.error("Failed to delete problem");
      console.error(error);
    } finally {
      setDeleting(false);
    }
  };

const companies = problem.companies || [];
const topics = getProblemTopics(problem);

const primaryTopic =
  topics.find(
    (topic) =>
      topic.toLowerCase() ===
      String(problem.topic || "").trim().toLowerCase()
  ) || topics[0] || "Uncategorised";


  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="
            w-[calc(100%-24px)] max-w-[560px]
            max-h-[88vh] overflow-y-auto
            border border-white/[0.09]
            bg-[#111113] p-0 text-white
            shadow-2xl shadow-black/60
            sm:rounded-2xl
          "
        >
          <div className="p-6 sm:p-7">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
              <div className="min-w-0">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c6f432]">
                  Problem details
                </p>

                <DialogTitle className="text-xl font-semibold tracking-tight text-white">
                  {problem.title}
                </DialogTitle>

                <p className="mt-1 text-xs text-zinc-500">
                    {primaryTopic}
                    {problem.problemNumber
                        ? ` · #${problem.problemNumber}`
                        : ""}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleEdit}
                  className="h-9 border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/10 hover:text-white"
                >
                  <Pencil size={14} className="mr-2" />
                  Edit
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setOpen(false)}
                  className="h-9 w-9 text-zinc-500 hover:bg-white/[0.06] hover:text-white"
                  aria-label="Close details"
                >
                  <X size={18} />
                </Button>
              </div>
            </div>

            {/* Topics */}
            <section className="border-b border-white/[0.07] py-5">
            <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                <Layers3 size={13} />
                Topics
            </div>

            <div className="mb-3">
                <p className="mb-2 text-[10px] text-zinc-600">
                PRIMARY TOPIC
                </p>

                <span className="inline-flex border border-[#c6f432]/25 bg-[#c6f432]/[0.07] px-2.5 py-1.5 text-xs font-medium text-[#c6f432]">
                {primaryTopic}
                </span>
            </div>

            <div>
                <p className="mb-2 text-[10px] text-zinc-600">
                ALL TOPICS · {topics.length}
                </p>

                <div className="flex flex-wrap gap-2">
                {topics.length > 0 ? (
                    topics.map((topic) => (
                    <span
                        key={topic.toLowerCase()}
                        className={`border px-2.5 py-1.5 text-xs ${
                        topic.toLowerCase() === primaryTopic.toLowerCase()
                            ? "border-[#c6f432]/25 bg-[#c6f432]/[0.07] text-[#c6f432]"
                            : "border-white/[0.08] bg-white/[0.035] text-zinc-300"
                        }`}
                    >
                        {topic}
                    </span>
                    ))
                ) : (
                    <span className="text-xs text-zinc-600">
                    No topics available
                    </span>
                )}
                </div>
            </div>
            </section>

            {/* Complexity */}
            <section className="grid grid-cols-2 gap-6 border-b border-white/[0.07] py-5">
              <DetailItem
                label="Time complexity"
                value={problem.timeComplexity}
                icon={Clock3}
              />

              <DetailItem
                label="Space complexity"
                value={problem.spaceComplexity}
                icon={Layers3}
              />
            </section>

            {/* Revision information */}
            <section className="grid grid-cols-3 gap-4 border-b border-white/[0.07] py-5">
              <DetailItem
                label="Revisions"
                value={problem.revisionCount ?? 0}
                icon={RotateCcw}
              />

              <DetailItem
                label="Last revision"
                value={formatDate(problem.lastRevisionDate)}
                icon={CalendarDays}
              />

              <DetailItem
                label="Next revision"
                value={formatDate(problem.nextRevisionDate)}
                icon={CalendarDays}
              />
            </section>

            {/* Notes */}
            <section className="border-b border-white/[0.07] py-5">
              <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                <FileText size={13} />
                Personal notes
              </div>

              <div className="rounded-lg bg-white/[0.035] p-4 text-sm leading-6 text-zinc-300">
                {problem.notes?.trim() || (
                  <span className="text-zinc-600">
                    No notes added yet.
                  </span>
                )}
              </div>
            </section>

            {/* Companies */}
            <section className="pt-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  <Building2 size={13} />
                  Company appearances
                </div>

                <span className="text-xs tabular-nums text-zinc-500">
                  {companies.length} companies
                </span>
              </div>

              {companies.length > 0 ? (
                <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto pr-1">
                  {companies.map((company, index) => (
                    <span
                      key={company.company || index}
                      className="rounded-md border border-white/[0.08] bg-white/[0.035] px-2.5 py-1.5 text-xs text-zinc-300"
                    >
                      {company.company}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-600">
                  No company mappings available.
                </p>
              )}
            </section>

            {/* Footer */}
            <div className="mt-7 flex items-center justify-between border-t border-white/[0.07] pt-5">
              <span className="text-[10px] tracking-[0.12em] text-zinc-600">
                LADDR / PROBLEM RECORD
              </span>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={deleting}
                onClick={handleDelete}
                className="text-red-400 hover:bg-red-400/10 hover:text-red-300"
              >
                <Trash2 size={14} className="mr-2" />
                {deleting ? "Deleting..." : "Delete problem"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <EditProblemModal
        open={editOpen}
        setOpen={setEditOpen}
        problem={problem}
        onSuccess={onProblemUpdated}
      />
    </>
  );
};

export default ProblemDetailsModal;
