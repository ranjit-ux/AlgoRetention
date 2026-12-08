
import { Search, SlidersHorizontal, X } from "lucide-react";

const selectClass =
  "h-10 min-w-0 appearance-none border border-white/[0.09] bg-[#111113] px-3 text-xs text-zinc-300 outline-none transition hover:border-white/20 focus:border-[#c6f432]/60";

const ProblemFilters = ({
  searchTerm,
  setSearchTerm,
  difficulty,
  setDifficulty,
  status,
  setStatus,
  topic,
  setTopic,
  topics,
}) => {
  const hasFilters =
    searchTerm || difficulty !== "All" || status !== "All" || topic !== "All";

  const clearFilters = () => {
    setSearchTerm("");
    setDifficulty("All");
    setStatus("All");
    setTopic("All");
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
          />

          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search problems, topics or problem number..."
            aria-label="Search problems"
            className="h-11 w-full border border-white/[0.09] bg-white/[0.025] pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-zinc-600 hover:border-white/20 focus:border-[#c6f432]/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 pr-1 text-zinc-500">
            <SlidersHorizontal size={14} />
            <span className="text-[10px] font-semibold tracking-[0.14em]">
              FILTER
            </span>
          </div>

          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value)}
            className={selectClass}
          >
            <option value="All">All difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className={selectClass}
          >
            <option value="All">All statuses</option>
            <option value="Solved">Solved</option>
            <option value="Needs Revision">Needs Revision</option>
            <option value="Forgotten">Forgotten</option>
            <option value="New">New (legacy)</option>
          </select>

          <select
            aria-label="Filter by topic"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            className={`${selectClass} max-w-[180px]`}
          >
            <option value="All">All topics</option>
            {topics.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-10 items-center gap-1.5 px-2 text-xs text-zinc-500 transition hover:text-[#c6f432]"
            >
              <X size={13} />
              Clear
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProblemFilters;
