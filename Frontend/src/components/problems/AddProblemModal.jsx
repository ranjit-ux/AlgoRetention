import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";

import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Badge } from "../ui/badge";

import {
  createProblem,
  getCatalogQuestion,
} from "@/services/problemApi";

import { toast } from "sonner";
import { ArrowUpRight, CheckCircle2, LoaderCircle } from "lucide-react";

const EMPTY_FORM = {
  problemNumber: "",
  timeComplexity: "",
  spaceComplexity: "",
  notes: "",
};

const AddProblemModal = ({ onProblemAdded }) => {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ ...EMPTY_FORM });

  const [loading, setLoading] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [catalogQuestion, setCatalogQuestion] = useState(null);
  const [lookupStatus, setLookupStatus] = useState("");

  const lookupRequestId = useRef(0);

  useEffect(() => {
    return () => {
      lookupRequestId.current += 1;
    };
  }, []);

  const resetForm = () => {
    lookupRequestId.current += 1;
    setFormData({ ...EMPTY_FORM });
    setCatalogQuestion(null);
    setLookupStatus("");
    setLookingUp(false);
  };

  const handleOpenChange = (nextOpen) => {
    setOpen(nextOpen);

    if (!nextOpen) {
      resetForm();
    }
  };

  const handleNumberChange = (event) => {
    const value = event.target.value;

    lookupRequestId.current += 1;

    setFormData((previous) => ({
      ...previous,
      problemNumber: value,
    }));

    setCatalogQuestion(null);
    setLookupStatus("");
    setLookingUp(false);
  };

  const handleOptionalChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleLookup = async () => {
    const number = formData.problemNumber.trim();

    if (!/^[1-9]\d*$/.test(number)) {
      toast.error("Enter a valid LeetCode question number.");
      return;
    }

    const requestId = ++lookupRequestId.current;

    setLookingUp(true);
    setCatalogQuestion(null);
    setLookupStatus("Fetching question details...");

    try {
      const response = await getCatalogQuestion(number);

      if (requestId !== lookupRequestId.current) return;

      const question = response?.question;

      if (!response?.success || !question) {
        throw new Error("Question metadata was not returned.");
      }

      setCatalogQuestion(question);
      setLookupStatus("Question details loaded successfully.");

      toast.success("Question details loaded.");
    } catch (error) {
      if (requestId !== lookupRequestId.current) return;

      setCatalogQuestion(null);
      setLookupStatus(
        error.response?.status === 404
          ? "Question not found in the catalogue."
          : "Could not fetch question details."
      );

      toast.error(
        error.response?.data?.message ||
        "Failed to fetch question details."
      );
    } finally {
      if (requestId === lookupRequestId.current) {
        setLookingUp(false);
      }
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!catalogQuestion) {
      toast.error("Fetch a valid question before saving.");
      return;
    }

    try {
      setLoading(true);

      await createProblem({
        problemNumber: Number(formData.problemNumber),

        // Catalogue-owned fields
        title: catalogQuestion.title,
        difficulty: catalogQuestion.difficulty,
        topic:
          catalogQuestion.topic ||
          catalogQuestion.topicTags?.[0]?.name ||
          "",
        link: catalogQuestion.link,

        // User-owned optional fields
        timeComplexity: formData.timeComplexity.trim(),
        spaceComplexity: formData.spaceComplexity.trim(),
        notes: formData.notes.trim(),
      });

      toast.success("Problem added successfully.");

      handleOpenChange(false);
      onProblemAdded?.();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Failed to add problem."
      );

      console.error("Failed to add problem:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>+ Add Problem</Button>
      </DialogTrigger>

      <DialogContent className="max-w-md rounded-2xl border border-white/10 bg-[#111113] text-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold tracking-tight">
            Add a problem
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-3 space-y-5">

          {/* Question number */}
          <div className="space-y-2">
            <label
              htmlFor="problemNumber"
              className="text-sm font-medium text-zinc-300"
            >
              LeetCode question number
            </label>

            <div className="flex gap-2">
              <Input
                id="problemNumber"
                type="number"
                min="1"
                step="1"
                placeholder="e.g. 1"
                value={formData.problemNumber}
                onChange={handleNumberChange}
                className="h-11 border-white/10 bg-white/[0.035]"
                required
              />

              <Button
                type="button"
                onClick={handleLookup}
                disabled={lookingUp || !formData.problemNumber.trim()}
                className="h-11 shrink-0 bg-[#c6f432] text-[#0b0b0c] hover:bg-[#d4ff4b]"
              >
                {lookingUp ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  "Fetch"
                )}
              </Button>
            </div>

            <p className="text-xs text-zinc-500">
              Enter the question number to retrieve its details.
            </p>

            {lookupStatus && (
              <div
                role="status"
                className={`flex items-center gap-2 text-xs ${
                  catalogQuestion
                    ? "text-emerald-400"
                    : "text-zinc-400"
                }`}
              >
                {catalogQuestion && <CheckCircle2 size={14} />}
                {lookupStatus}
              </div>
            )}
          </div>

          {/* Fetched metadata */}
          {catalogQuestion && (
            <div className="space-y-3 border-y border-white/[0.08] py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                    Problem
                  </p>

                  <h3 className="mt-1 text-base font-semibold text-white">
                    {catalogQuestion.title}
                  </h3>
                </div>

                <Badge
                  className={`shrink-0 ${
                    catalogQuestion.difficulty === "Easy"
                      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                      : catalogQuestion.difficulty === "Medium"
                      ? "border-amber-500/20 bg-amber-500/10 text-amber-400"
                      : "border-red-500/20 bg-red-500/10 text-red-400"
                  }`}
                >
                  {catalogQuestion.difficulty}
                </Badge>
              </div>

              <div>
                <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                  Topics
                </p>

                <div className="flex flex-wrap gap-2">
                  {(catalogQuestion.topicTags || []).map((tag) => (
                    <Badge
                      key={tag.slug || tag.name}
                      variant="outline"
                      className="border-white/10 bg-white/[0.035] text-zinc-300"
                    >
                      {tag.name}
                    </Badge>
                  ))}

                  {catalogQuestion.topicTags?.length === 0 && (
                    <span className="text-xs text-zinc-500">
                      {catalogQuestion.topic || "No topic available"}
                    </span>
                  )}
                </div>
              </div>

              {catalogQuestion.link && (
                <a
                  href={catalogQuestion.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[#c6f432] hover:underline"
                >
                  Open LeetCode question
                  <ArrowUpRight size={13} />
                </a>
              )}

              <p className="text-[10px] text-zinc-600">
                Metadata is retrieved from the Laddr question catalogue.
              </p>
            </div>
          )}

          {/* Optional fields */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="timeComplexity"
                className="text-xs font-medium text-zinc-400"
              >
                Time complexity
                <span className="ml-1 text-zinc-600">(optional)</span>
              </label>

              <Input
                id="timeComplexity"
                name="timeComplexity"
                placeholder="e.g. O(n log n)"
                value={formData.timeComplexity}
                onChange={handleOptionalChange}
                className="border-white/10 bg-white/[0.035]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="spaceComplexity"
                className="text-xs font-medium text-zinc-400"
              >
                Space complexity
                <span className="ml-1 text-zinc-600">(optional)</span>
              </label>

              <Input
                id="spaceComplexity"
                name="spaceComplexity"
                placeholder="e.g. O(n)"
                value={formData.spaceComplexity}
                onChange={handleOptionalChange}
                className="border-white/10 bg-white/[0.035]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="notes"
                className="text-xs font-medium text-zinc-400"
              >
                Personal notes
                <span className="ml-1 text-zinc-600">(optional)</span>
              </label>

              <Textarea
                id="notes"
                name="notes"
                placeholder="Approach, key insight or things to remember..."
                value={formData.notes}
                onChange={handleOptionalChange}
                rows={3}
                className="resize-y border-white/10 bg-white/[0.035]"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading || lookingUp || !catalogQuestion}
            className="h-11 w-full bg-[#c6f432] font-semibold text-[#0b0b0c] hover:bg-[#d4ff4b] disabled:opacity-40"
          >
            {loading ? "Saving problem..." : "Save problem"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddProblemModal;
