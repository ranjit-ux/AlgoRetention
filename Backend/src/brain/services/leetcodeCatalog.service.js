const LEETCODE_GRAPHQL_URL = "https://leetcode.com/graphql";

const QUESTION_QUERY = `
  query questionData($titleSlug: String!) {
    question(titleSlug: $titleSlug) {
      questionId
      questionFrontendId
      title
      titleSlug
      difficulty
      isPaidOnly
      topicTags {
        name
        slug
      }
    }
  }
`;

export async function searchLeetCodeQuestion(problemNumber) {
  const number = Number(problemNumber);

  if (!Number.isSafeInteger(number) || number < 1) {
    const error = new Error("Enter a valid LeetCode question number.");
    error.statusCode = 400;
    throw error;
  }

  const response = await fetch(LEETCODE_GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Referer": "https://leetcode.com/",
      "User-Agent": "Mozilla/5.0",
    },
    body: JSON.stringify({
      query: `
        query problemsetQuestionList(
          $categorySlug: String,
          $limit: Int,
          $skip: Int,
          $filters: QuestionListFilterInput
        ) {
          problemsetQuestionList(
            categorySlug: $categorySlug,
            limit: $limit,
            skip: $skip,
            filters: $filters
          ) {
            questions: data {
              title
              titleSlug
              questionFrontendId
              difficulty
              topicTags {
                name
                slug
              }
            }
          }
        }
      `,
      variables: {
        categorySlug: "",
        skip: 0,
        limit: 1,
        filters: {
          searchKeywords: String(number),
        },
      },
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const error = new Error("LeetCode metadata lookup failed.");
    error.statusCode = 502;
    throw error;
  }

  const result = await response.json();

  if (result.errors?.length) {
    const error = new Error("LeetCode could not return question metadata.");
    error.statusCode = 502;
    throw error;
  }

  const questions =
    result.data?.problemsetQuestionList?.questions ?? [];

  // Search results are not guaranteed to be an exact ID match.
  const match = questions.find(
    (question) =>
      Number(question.questionFrontendId) === number
  );

  if (!match) {
    const error = new Error(
      `LeetCode question #${number} was not found.`
    );
    error.statusCode = 404;
    throw error;
  }

  return {
    problemNumber: Number(match.questionFrontendId),
    title: match.title,
    link: `https://leetcode.com/problems/${match.titleSlug}/`,
    difficulty: match.difficulty,
    topicTags: match.topicTags ?? [],
    topic: match.topicTags?.[0]?.name ?? "",
    isPaidOnly: Boolean(match.isPaidOnly),
    source: "leetcode",
  };
}