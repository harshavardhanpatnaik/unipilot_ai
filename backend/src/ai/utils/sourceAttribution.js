/**
 * Source Attribution and Grounding Utility
 * Follows prompts/AI_AGENT_DESIGN.md §6.
 *
 * Ensures all generated content is accurately grounded in student course materials,
 * preserving document names, page numbers, slide numbers, and timestamps.
 */

/**
 * Formats an array of source document fragments into a structured grounding context string.
 * @param {Array<{ filename?: string, fileName?: string, text?: string, content?: string, page?: number|string, pageNumber?: number|string, slide?: number|string, slideNumber?: number|string, timestamp?: string, documentType?: string, fileType?: string }>} documents
 * @returns {string} Grounded context string
 */
export function buildSourceContext(documents = []) {
  if (!Array.isArray(documents) || documents.length === 0) {
    return 'No source materials provided.';
  }

  return documents
    .map((doc, idx) => {
      const fileName = doc.filename || doc.fileName || 'Untitled Document';
      const parts = [`Source ${idx + 1}: ${fileName}`];
      const page = doc.page || doc.pageNumber;
      const slide = doc.slide || doc.slideNumber;
      if (page) parts.push(`Page ${page}`);
      if (slide) parts.push(`Slide ${slide}`);
      if (doc.timestamp) parts.push(`Timestamp: ${doc.timestamp}`);

      const header = `=== [${parts.join(' | ')}] ===`;
      const body = (doc.text || doc.content || '').trim() || '(No extractable text)';
      return `${header}\n${body}\n`;
    })
    .join('\n');
}

/**
 * Extracts source citation references from generated text.
 * Matches patterns like [Source 1: Lecture1.pdf | Page 14], [Source: Lecture1.pdf, Page 12], or [Source 2].
 * @param {string} text
 * @returns {Array<Object>} List of found citation objects
 */
export function extractCitations(text) {
  if (!text || typeof text !== 'string') return [];
  const citationRegex = /\[Source(?:\s+(\d+))?:?\s*([^\]]*)\]/gi;
  const citations = [];
  let match;

  while ((match = citationRegex.exec(text)) !== null) {
    const raw = match[0];
    const sourceNumber = match[1] ? parseInt(match[1], 10) : null;
    const body = (match[2] || '').trim();

    let fileName = null;
    let page = null;
    let slide = null;

    if (body) {
      const fileMatch = body.match(/^([^,|]+)/);
      if (fileMatch) fileName = fileMatch[1].trim();

      const pageMatch = body.match(/Page\s+(\d+)/i);
      if (pageMatch) page = parseInt(pageMatch[1], 10);

      const slideMatch = body.match(/Slide\s+(\d+)/i);
      if (slideMatch) slide = parseInt(slideMatch[1], 10);
    }

    citations.push({
      raw,
      sourceNumber,
      fileName,
      page,
      slide,
      citationText: body,
    });
  }

  return citations;
}

/**
 * Verifies that cited sources match at least one of the available document names or index numbers.
 * @param {Array<Object|string>} citations
 * @param {Array<{ filename?: string, fileName?: string }>} availableDocs
 * @returns {{ isValid: boolean, validCount: number, invalidCitations: Array<any> }}
 */
export function verifyCitations(citations, availableDocs = []) {
  const availableNames = availableDocs
    .map((d) => (d.filename || d.fileName || '').toLowerCase())
    .filter(Boolean);

  const invalidCitations = [];
  let validCount = 0;

  for (const cite of citations) {
    const raw = typeof cite === 'string' ? cite : cite.citationText || cite.raw || '';
    const srcNum = typeof cite === 'object' && cite.sourceNumber ? cite.sourceNumber : null;

    const matchedByName = availableNames.some((name) => name && raw.toLowerCase().includes(name));
    const matchedByNum = srcNum !== null && srcNum >= 1 && srcNum <= availableDocs.length;

    if (matchedByName || matchedByNum) {
      validCount++;
    } else {
      invalidCitations.push(cite);
    }
  }

  return {
    isValid: invalidCitations.length === 0,
    validCount,
    invalidCitations,
  };
}

export default {
  buildSourceContext,
  extractCitations,
  verifyCitations,
};
