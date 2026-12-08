
const TopicBreakdown = ({ problems = [] }) => {
  const topicMap = {};

  problems.forEach((problem) => {
    if (!problem.topic) return;

    const topic = problem.topic.trim();
    if (!topic) return;

    topicMap[topic] = (topicMap[topic] || 0) + 1;
  });

  const totalProblems = problems.length;

  const topics = Object.entries(topicMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const maxCount = topics[0]?.[1] || 1;

  return (
    <section className="mb-8 min-w-0">
      <div className="mb-4 border-b border-white/[0.08] pb-3">
        <p className="text-[10px] font-semibold tracking-[0.14em] text-[#c6f432]">
          KNOWLEDGE DISTRIBUTION
        </p>
        <div className="mt-1 flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold text-white">
            Topics practiced
          </h2>
          <span className="text-[10px] text-zinc-600">
            {totalProblems} problems logged
          </span>
        </div>
      </div>

      {topics.length === 0 ? (
        <p className="py-6 text-xs text-zinc-600">
          Topic distribution will appear as you log problems with topics.
        </p>
      ) : (
        <div>
          {topics.map(([topic, count], index) => {
            const percentage =
              totalProblems > 0
                ? Math.round((count / totalProblems) * 100)
                : 0;

            return (
              <div
                key={topic}
                className="grid grid-cols-[minmax(0,1fr)_44px] items-center gap-4 border-b border-white/[0.055] py-3"
              >
                <div className="min-w-0">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <span className="truncate text-xs text-zinc-300">
                      <span className="mr-2 text-[10px] text-zinc-700">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      {topic}
                    </span>
                    <span className="shrink-0 text-[10px] tabular-nums text-zinc-600">
                      {count}
                    </span>
                  </div>

                  <div className="h-[3px] w-full overflow-hidden bg-white/[0.07]">
                    <div
                      className="h-full bg-[#c6f432] transition-all duration-700"
                      style={{
                        width: `${(count / maxCount) * 100}%`,
                        opacity: 1 - index * 0.1,
                      }}
                    />
                  </div>
                </div>

                <span className="text-right text-[11px] tabular-nums text-zinc-500">
                  {percentage}%
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default TopicBreakdown;
