
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, BookOpen, RefreshCw } from "lucide-react";

import AddProblemModal from "@/components/problems/AddProblemModal";
import ProblemTable from "@/components/problems/ProblemTable";
import ProblemFilters from "@/components/problems/ProblemFilters";
import { getProblems } from "@/services/problemApi";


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


const Problems = () => {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [difficulty, setDifficulty] = useState("All");
  const [status, setStatus] = useState("All");
  const [topic, setTopic] = useState("All");

  const fetchProblems = useCallback(async () => {
    setError(false);

    try {
      const data = await getProblems();
      setProblems(data.problems ?? []);
    } catch (err) {
      console.error("Failed to fetch problems:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProblems();
  }, [fetchProblems]);

const topics = useMemo(() => {
  const uniqueTopics = new Map();

  problems.forEach((problem) => {
    getProblemTopics(problem).forEach((name) => {
      const key = name.toLowerCase();

      if (!uniqueTopics.has(key)) {
        uniqueTopics.set(key, name);
      }
    });
  });

  return [...uniqueTopics.values()].sort((a, b) =>
    a.localeCompare(b)
  );
}, [problems]);

  const filteredProblems = useMemo(() => {
  const query = searchTerm.trim().toLowerCase();

  return problems.filter((problem) => {
    const title = String(problem.title || "").toLowerCase();
    const number = String(problem.problemNumber ?? "");
    const problemTopics = getProblemTopics(problem);

    const matchesSearch =
      !query ||
      title.includes(query) ||
      number.includes(query) ||
      problemTopics.some((name) =>
        name.toLowerCase().includes(query)
      );

    const matchesDifficulty =
      difficulty === "All" || problem.difficulty === difficulty;

    const matchesStatus =
      status === "All" || problem.status === status;

    const matchesTopic =
      topic === "All" ||
      problemTopics.some(
        (name) => name.toLowerCase() === topic.toLowerCase()
      );

    return (
      matchesSearch &&
      matchesDifficulty &&
      matchesStatus &&
      matchesTopic
    );
  });
}, [problems, searchTerm, difficulty, status, topic]);

  const solvedCount = useMemo(
    () => problems.filter((problem) => problem.status === "Solved").length,
    [problems]
  );

  return (
    <div className="mx-auto w-full max-w-[1440px] pb-12">
      {/* Page introduction */}
      <header className="mb-10 border-b border-white/[0.09] pb-8">
        <div className="mb-5 flex items-center gap-2">
          <BookOpen size={13} className="text-[#c6f432]" />
          <span className="text-[10px] font-semibold tracking-[0.18em] text-[#c6f432]">
            YOUR KNOWLEDGE BASE
          </span>
        </div>

        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-semibold tracking-[-0.045em] text-white sm:text-4xl">
              Problem library<span className="text-[#c6f432]">.</span>
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-6 text-zinc-500">
              Every problem you solve becomes knowledge worth retaining.
              Keep your practice organised and your progress visible.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden border-r border-white/10 pr-5 text-right sm:block">
              <p className="font-mono text-2xl tabular-nums text-white">
                {problems.length}
              </p>
              <p className="text-[9px] tracking-[0.12em] text-zinc-600">
                TOTAL LOGGED
              </p>
            </div>

            <AddProblemModal onProblemAdded={fetchProblems} />
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
          <div>
            <span className="font-mono text-lg tabular-nums text-white">
              {problems.length}
            </span>
            <span className="ml-2 text-[11px] text-zinc-500">Problems</span>
          </div>

          <div>
            <span className="font-mono text-lg tabular-nums text-emerald-400">
              {solvedCount}
            </span>
            <span className="ml-2 text-[11px] text-zinc-500">Solved</span>
          </div>

          <div>
            <span className="font-mono text-lg tabular-nums text-amber-400">
              {problems.filter((problem) => problem.status === "Needs Revision").length}
            </span>
            <span className="ml-2 text-[11px] text-zinc-500">Needs revision</span>
          </div>
        </div>
      </header>

      {/* Search and filters */}
      <div className="mb-7">
        <ProblemFilters
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          difficulty={difficulty}
          setDifficulty={setDifficulty}
          status={status}
          setStatus={setStatus}
          topic={topic}
          setTopic={setTopic}
          topics={topics}
        />
      </div>

      {/* Error state */}
      {error ? (
        <div className="flex min-h-64 flex-col items-center justify-center border-y border-white/[0.08] text-center">
          <p className="text-sm font-medium text-white">
            Couldn't load your problem library.
          </p>

          <p className="mt-2 text-xs text-zinc-500">
            Check your connection and try again.
          </p>

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchProblems();
            }}
            className="mt-5 inline-flex items-center gap-2 bg-[#c6f432] px-4 py-2.5 text-xs font-semibold text-[#0b0b0c] transition hover:bg-[#d8ff63]"
          >
            <RefreshCw size={13} />
            Retry
          </button>
        </div>
      ) : (
        <ProblemTable
          problems={filteredProblems}
          loading={loading}
          onProblemUpdated={fetchProblems}
        />
      )}

      <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 text-[10px] text-zinc-600">
        <span>
          Showing {filteredProblems.length} of {problems.length} problems
        </span>
        <span className="tracking-[0.12em]">
          LADDR / PROBLEM INDEX
        </span>
      </footer>
    </div>
  );
};

export default Problems;
