import type { VerifiedSource } from '../types/chat';

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'arabic'; value: string };

export interface BlockquoteLine {
  text: string;
  isArabic: boolean;
}

export type MarkdownBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'blockquote'; lines: BlockquoteLine[] }
  | { type: 'unordered-list'; items: string[] }
  | { type: 'ordered-list'; items: string[] }
  | { type: 'divider' };

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const LATIN_CHAR_REGEX = /[A-Za-z]/g;

/**
 * Returns true if the text contains Arabic characters.
 */
export function containsArabic(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

/**
 * Returns true if a line or paragraph is predominantly Arabic script
 * (ideal for Quranic verses and Arabic Hadith matan rendered in RTL Amiri font).
 */
export function isPredominantlyArabic(text: string): boolean {
  const arabicMatches = text.match(ARABIC_CHAR_REGEX);
  if (!arabicMatches || arabicMatches.length < 4) return false;
  const latinMatches = text.match(LATIN_CHAR_REGEX);
  const latinCount = latinMatches ? latinMatches.length : 0;
  return arabicMatches.length >= latinCount;
}

/**
 * Parses a Markdown response into clean semantic blocks without using raw HTML injection.
 * Automatically groups blockquotes and promotes standalone Arabic dalil lines into blockquote boxes.
 */
export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const normalized = markdown.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'divider' });
      i++;
      continue;
    }

    // Headings (#, ##, ###)
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const cleanHeading = headingMatch[2].replace(/\*\*/g, '').trim();
      blocks.push({ type: 'heading', level, text: cleanHeading });
      i++;
      continue;
    }

    // Numbered section headers sometimes emitted as bold lines like "**(1) Inti Jawaban**" or "**1. Inti Jawaban**"
    const boldSectionMatch = trimmed.match(
      /^\*\*\s*(?:\(\s*[1-3]\s*\)|[1-3]\.)\s*(Inti Jawaban|Dalil\s*&\s*Penjelasan Ulama|Penerapan Praktis)\s*:?\s*\*\*$/i
    );
    if (boldSectionMatch) {
      blocks.push({
        type: 'heading',
        level: 2,
        text: trimmed.replace(/\*\*/g, '').replace(/:$/, '').trim(),
      });
      i++;
      continue;
    }

    // Markdown blockquote (> ...)
    if (trimmed.startsWith('>')) {
      const quoteLines: BlockquoteLine[] = [];
      while (i < lines.length) {
        const current = lines[i].trim();
        if (current.startsWith('>')) {
          const content = current.replace(/^>+\s?/, '').trim();
          if (content) {
            quoteLines.push({
              text: content,
              isArabic: isPredominantlyArabic(content),
            });
          }
          i++;
        } else {
          break;
        }
      }
      if (quoteLines.length > 0) {
        blocks.push({ type: 'blockquote', lines: quoteLines });
      }
      continue;
    }

    // Standalone Arabic verse / Hadith line outside explicit blockquote -> promote to blockquote
    if (isPredominantlyArabic(trimmed)) {
      const quoteLines: BlockquoteLine[] = [{ text: trimmed, isArabic: true }];
      i++;
      // If the immediately following non-empty line is a direct translation ("Artinya: ..." or quoted text), include it cleanly
      let lookahead = i;
      while (lookahead < lines.length && !lines[lookahead].trim()) {
        lookahead++;
      }
      if (lookahead < lines.length) {
        const nextTrimmed = lines[lookahead].trim();
        if (/^(Artinya\s*:|Terjemah(?:an)?\s*:|["“])/i.test(nextTrimmed)) {
          quoteLines.push({ text: nextTrimmed, isArabic: false });
          i = lookahead + 1;
        }
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, '').trim());
        i++;
      }
      blocks.push({ type: 'unordered-list', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, '').trim());
        i++;
      }
      blocks.push({ type: 'ordered-list', items });
      continue;
    }

    // Standard paragraph (accumulate consecutive plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur.startsWith('#') ||
        cur.startsWith('>') ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(cur) ||
        /^[-*•]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur) ||
        isPredominantlyArabic(cur)
      ) {
        break;
      }
      paraLines.push(cur);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

/**
 * Splits a single line of text into bold, italic, Arabic-script, and plain text tokens.
 */
export function tokenizeInline(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|[\u0600-\u06FF][\u0600-\u06FF\s\u064B-\u065F\u0670\u06D6-\u06ED،؛؟«»()]*[\u0600-\u06FF])/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }

    const segment = match[0];
    if (segment.startsWith('**') && segment.endsWith('**')) {
      tokens.push({ type: 'bold', value: segment.slice(2, -2) });
    } else if (segment.startsWith('*') && segment.endsWith('*')) {
      tokens.push({ type: 'italic', value: segment.slice(1, -1) });
    } else {
      tokens.push({ type: 'arabic', value: segment });
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

/**
 * Formats an AI response cleanly as plain text for copying into personal notes.
 */
export function formatAnswerForCopy(
  answer: string,
  sources?: readonly VerifiedSource[],
  question?: string
): string {
  const cleanedAnswer = answer
    .replace(/\r\n/g, '\n')
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const parts: string[] = [];

  if (question && question.trim()) {
    parts.push(`Pertanyaan:\n${question.trim()}`);
  }

  parts.push(cleanedAnswer);

  if (sources && sources.length > 0) {
    const sourceLines = sources.map(
      (s, index) => `${index + 1}. ${s.title} (${s.domain}) — ${s.url}`
    );
    parts.push(`Sumber Rujukan Terverifikasi:\n${sourceLines.join('\n')}`);
  }

  parts.push(
    'Catatan: Jawaban ini adalah rangkuman dari situs rujukan ilmiah. Untuk persoalan pribadi, keluarga, atau waris yang spesifik, silakan berkonsultasi langsung kepada ustadz atau ulama Ahlus Sunnah wal Jama\'ah.'
  );

  return parts.join('\n\n');
}
