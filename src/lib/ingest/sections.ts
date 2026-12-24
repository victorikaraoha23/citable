export type NormalizedSection = {
  ordinal: number;
  title: string | null;
  headingPath: string[];
  content: string;
};

const MAX_SECTIONS = 250;
const MAX_SECTION_CHARS = 40_000;

/**
 * Preserve Markdown heading hierarchy where present. For formats without headings,
 * keep one bounded section; chunking happens later and does not destroy provenance.
 */
export function normalizeSections(text: string): NormalizedSection[] {
  const normalized = text.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return [];

  const lines = normalized.split("\n");
  const sections: NormalizedSection[] = [];
  const headingStack: string[] = [];
  let currentTitle: string | null = null;
  let currentLines: string[] = [];

  const flush = () => {
    const content = currentLines.join("\n").trim();
    if (!content) return;
    for (let offset = 0; offset < content.length; offset += MAX_SECTION_CHARS) {
      sections.push({
        ordinal: sections.length,
        title: currentTitle,
        headingPath: [...headingStack],
        content: content.slice(offset, offset + MAX_SECTION_CHARS).trim(),
      });
      if (sections.length > MAX_SECTIONS) throw new Error("This source contains too many sections. Split it into smaller documents.");
    }
    currentLines = [];
  };

  for (const line of lines) {
    const heading = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (!heading) {
      currentLines.push(line);
      continue;
    }
    flush();
    const level = heading[1].length;
    const title = heading[2].trim();
    headingStack.length = level - 1;
    headingStack[level - 1] = title;
    currentTitle = title;
  }
  flush();

  return sections.map((section, ordinal) => ({ ...section, ordinal }));
}
