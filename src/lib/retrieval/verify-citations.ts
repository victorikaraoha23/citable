export interface CitationEvidence {
  id: string;
  text: string;
  sourceId: string;
  sourceTitle: string;
  anchor: string | null;
}

export interface CitationCandidate {
  chunkId: string;
  quote: string;
}

export function verifyCitations(candidates: CitationCandidate[], evidence: CitationEvidence[]) {
  const chunksById = new Map(evidence.map((chunk) => [chunk.id, chunk]));
  return candidates.flatMap((candidate) => {
    const chunk = chunksById.get(candidate.chunkId);
    if (!chunk || typeof candidate.quote !== "string" || !candidate.quote.trim()) return [];
    const quote = candidate.quote.trim();
    if (!chunk.text.includes(quote)) return [];
    return [{
      chunkId: chunk.id,
      sourceId: chunk.sourceId,
      sourceTitle: chunk.sourceTitle,
      anchor: chunk.anchor,
      quote,
    }];
  });
}
