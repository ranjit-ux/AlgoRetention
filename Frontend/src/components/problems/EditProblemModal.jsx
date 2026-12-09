import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Button } from "../ui/button";
import {updateProblem,getCatalogQuestion} from "@/services/problemApi";import { toast } from "sonner";
import { Pencil, LoaderCircle, X } from "lucide-react";

const inputClass = `
  mt-1.5 h-10 w-full
  border-white/[0.09]
  bg-white/[0.035]
  text-sm text-white
  placeholder:text-zinc-600
  focus-visible:border-[#c6f432]/60
  focus-visible:ring-[#c6f432]/20
`;

const labelClass = "text-[12px] font-medium text-zinc-300";

const OptionalLabel = ({ children }) => (
  <label className={labelClass}>
    {children}
    <span className="ml-1 font-normal text-zinc-600">
      optional
    </span>
  </label>
);

const getTopics = (problem) => {
  if (Array.isArray(problem.topics)) {
    return problem.topics
      .map((item) =>
        typeof item === "string"
          ? item
          : item?.name || item?.topic || ""
      )
      .filter(Boolean);
  }

  return problem.topic ? [problem.topic] : [];
};

const normalizeTopics = (topics = []) => {
  const unique = new Map();

  for (const item of topics) {
    const name =
      typeof item === "string"
        ? item
        : item?.name || item?.topic || "";

    const value = String(name).trim();

    if (value && !unique.has(value.toLowerCase())) {
      unique.set(value.toLowerCase(), value);
    }
  }

  return [...unique.values()];
};

const getDifficultyClass = (difficulty) => {
  const value = String(difficulty || "").toLowerCase();

  if (value === "easy")
    return "border-emerald-400/20 bg-emerald-400/10 text-emerald-400";

  if (value === "medium")
    return "border-amber-400/20 bg-amber-400/10 text-amber-400";

  if (value === "hard")
    return "border-red-400/20 bg-red-400/10 text-red-400";

  return "border-white/10 bg-white/5 text-zinc-400";
};

const ProblemMetadata = ({
  problem,
  topics,
  topicsLoading,
}) => {
  return (
    <section className="border-b border-white/[0.08] pb-3">
      <div className="mb-2">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Problem
          </span>

          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${getDifficultyClass(problem.difficulty)}`}
          >
            {problem.difficulty || "Unknown"}
          </span>
        </div>

        <h3 className="text-[16px] font-semibold leading-snug tracking-tight text-white">
          {problem.title}
        </h3>
      </div>

      <div>
        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
          Topics
          {!topicsLoading && topics.length > 0 && (
            <span className="ml-2 text-zinc-600">
              {topics.length}
            </span>
          )}
        </p>

        <div className="flex flex-wrap gap-1.5">
          {topicsLoading ? (
            <span className="text-xs text-zinc-500">
              Loading topics...
            </span>
          ) : topics.length > 0 ? (
            topics.map((topic) => (
              <span
                key={topic}
                className="rounded-full border border-white/[0.09] bg-white/[0.045] px-2.5 py-1 text-[11px] font-medium text-zinc-300"
              >
                {topic}
              </span>
            ))
          ) : (
            <span className="text-xs text-zinc-600">
              No catalog topics available
            </span>
          )}
        </div>
      </div>
    </section>
  );
};

const EditProblemModal = ({
  open,
  setOpen,
  problem,
  onSuccess,
}) => {
  const [formData, setFormData] = useState({
    timeComplexity: "",
    spaceComplexity: "",
    notes: "",
  });

  const [saving, setSaving] = useState(false);
  const [catalogTopics, setCatalogTopics] = useState([]);
  const [topicsLoading, setTopicsLoading] = useState(false);

  useEffect(() => {
    if (!problem || !open) return;

    setFormData({
      timeComplexity: problem.timeComplexity || "",
      spaceComplexity: problem.spaceComplexity || "",
      notes: problem.notes || "",
    });
  }, [problem, open]);

  useEffect(() => {
    if (!open || !problem?.problemNumber) {
        setCatalogTopics([]);
        setTopicsLoading(false);
        return;
    }

    let cancelled = false;

    const fetchTopics = async () => {
        try {
        setTopicsLoading(true);

        const response = await getCatalogQuestion(
            problem.problemNumber
        );

        const topics = normalizeTopics(
            response?.question?.topicTags || []
        );

        if (!cancelled) {
            setCatalogTopics(topics);
        }
        } catch (error) {
        console.error("Failed to fetch catalog topics:", error);

        if (!cancelled) {
            setCatalogTopics([]);
        }
        } finally {
        if (!cancelled) {
            setTopicsLoading(false);
        }
        }
    };

    fetchTopics();

    return () => {
        cancelled = true;
    };
    }, [open, problem?.problemNumber]);

  const updateField = (field, value) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!problem?._id || saving) return;

    try {
      setSaving(true);

      const payload = {
        timeComplexity: formData.timeComplexity.trim(),
        spaceComplexity: formData.spaceComplexity.trim(),
        notes: formData.notes.trim(),
      };

      await updateProblem(problem._id, payload);

      toast.success("Problem updated successfully");
      setOpen(false);
      onSuccess?.();
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Failed to update problem"
      );
      console.error("Problem update failed:", error);
    } finally {
      setSaving(false);
    }
  };

  if (!problem) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="
          flex max-h-[85vh] w-[calc(100%-24px)]
          max-w-[420px] flex-col gap-0
          overflow-hidden
          border border-white/[0.09]
          bg-[#111113]
          p-5
          text-white
          shadow-2xl shadow-black/60
          sm:rounded-2xl
        "
      >
        <DialogHeader className="mb-4 shrink-0 border-b border-white/[0.08] pb-3 text-left">
          <div className="mb-1.5 flex items-center gap-2 text-[#c6f432]">
            <Pencil size={13} />

            <span className="text-[10px] font-semibold uppercase tracking-[0.16em]">
              Problem library
            </span>
          </div>

          <DialogTitle className="text-lg font-semibold tracking-tight text-white">
            Edit problem
          </DialogTitle>

          <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
            Update your solution complexity and personal notes.
          </p>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 space-y-3.5 overflow-y-auto pr-1"
        >
          <ProblemMetadata
                problem={problem}
                topics={
                    catalogTopics.length > 0
                    ? catalogTopics
                    : normalizeTopics(getTopics(problem))
                }
                topicsLoading={topicsLoading}
            />

          <div>
            <OptionalLabel>Time complexity</OptionalLabel>

            <Input
              value={formData.timeComplexity}
              onChange={(event) =>
                updateField("timeComplexity", event.target.value)
              }
              className={inputClass}
              placeholder="e.g. O(n log n)"
              autoComplete="off"
            />
          </div>

          <div>
            <OptionalLabel>Space complexity</OptionalLabel>

            <Input
              value={formData.spaceComplexity}
              onChange={(event) =>
                updateField("spaceComplexity", event.target.value)
              }
              className={inputClass}
              placeholder="e.g. O(n)"
              autoComplete="off"
            />
          </div>

          <div>
            <OptionalLabel>Personal notes</OptionalLabel>

            <Textarea
              value={formData.notes}
              onChange={(event) =>
                updateField("notes", event.target.value)
              }
              className="
                mt-1.5 min-h-[76px] w-full resize-y
                border-white/[0.09]
                bg-white/[0.035]
                text-sm leading-5 text-white
                placeholder:text-zinc-600
                focus-visible:border-[#c6f432]/60
                focus-visible:ring-[#c6f432]/20
              "
              placeholder="Approach, key insight or things to remember..."
            />
          </div>

          <div className="sticky bottom-0 flex gap-2.5 border-t border-white/[0.08] bg-[#111113] pt-3 pb-0.5">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => setOpen(false)}
              className="
                h-10 flex-1 border-white/10
                bg-transparent text-xs text-zinc-300
                hover:bg-white/[0.06] hover:text-white
              "
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={saving}
              className="
                h-10 flex-[1.5]
                bg-[#c6f432] text-xs font-semibold
                text-[#0b0b0c]
                hover:bg-[#d4ff4b]
                disabled:opacity-60
              "
            >
              {saving ? (
                <>
                  <LoaderCircle
                    size={15}
                    className="mr-2 animate-spin"
                  />
                  Saving...
                </>
              ) : (
                "Save changes"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditProblemModal;
