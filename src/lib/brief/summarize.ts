export interface BriefGap {
  status: string;
}

export interface BriefSource {
  status: string;
}

export function summarizeWeeklyBrief(gaps: BriefGap[], questions: string[], sources: BriefSource[]) {
  const questionCounts = new Map<string, number>();
  for (const rawQuestion of questions) {
    const question = rawQuestion.trim();
    if (question) questionCounts.set(question, (questionCounts.get(question) || 0) + 1);
  }

  return {
    // Every gap created during the reporting period counts as opened, even if
    // its draft was generated or it was approved and closed later in the week.
    gapsOpened: gaps.length,
    gapsClosed: gaps.filter((gap) => gap.status === "closed").length,
    topQuestions: Array.from(questionCounts, ([question, count]) => ({ question, count }))
      .sort((a, b) => b.count - a.count || a.question.localeCompare(b.question))
      .slice(0, 5),
    // Failed or still-processing imports are not part of the usable knowledge base.
    newDocs: sources.filter((source) => source.status === "ready").length,
  };
}
