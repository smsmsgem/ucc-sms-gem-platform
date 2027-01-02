// Structured MCQ extraction adapted from MedNexus's explicit-tag parser.
// No clinical inference, generated answers, or automatic course creation.
export const IMPORT_MAX_QUESTIONS = 1000;
export const IMPORT_MAX_CHARS = 200_000;
export const IMPORT_BATCH_SIZE = 25;
export const IMPORT_FILE_BYTES = 3_000_000; // Serverless action payload budget.
export const IMPORT_IMAGE_BYTES = 3_000_000;
export const IMPORT_IMAGE_COUNT = 50;

export type ImportImage = { id: string; dataUri: string; page?: number };
export type ImportDraft = {
  stem: string;
  options: string[];
  answer: number;
  explanation: string;
  module?: string;
  discipline?: string;
  sourceNumber?: number;
  courseId?: string | null;
  imageIds?: string[];
  candidateImageIds?: string[];
  pages?: number[];
  issues?: string[];
};
export type ImportCourse = { id: string; module: string; name: string; cohort_id?: string };
export type ImportMetadata = {
  fingerprint?: string;
  images?: ImportImage[];
  warnings?: string[];
  assessmentOnly?: boolean;
};

const QUESTION = /^(?:(?:Question\s+|Q\.?\s*)(\d{1,4})(?:[.):]\s*|\s+|$)|(\d{1,4})[.):](?:\s+|$)|\((\d{1,4})\)(?:\s+|$))(.*)$/i;
const OPTION = /^(\*?)\s*(?:\(([A-F])\)|([A-F])[.):\-])\s*(.+)$/i;
const ANSWER = /^(?:correct[\s_]+(?:answer|option)|answer|ans|key)\s*[:.\-–—]\s*(.*)$/i;
const EXPLANATION = /^(?:explanation|rationale|discussion|reason|solution|note)\s*[:.\-–—]\s*(.*)$/i;
const ANSWER_LETTER = /^\(?([A-F])\)?[.)]?\s*$/i;
const MARKER = /\[IMAGE_(\d+)\]/gi;
const cleanHeading = (line: string) => line.replace(/^#{1,6}\s+/, "").replace(/^\*\*(.*?)\*\*\s*:?\s*$/, "$1").trim();
const cleanTag = (value: string) => value.replace(/^\*\*|\*\*$/g, "").trim();

type Pending = {
  module: string;
  discipline: string;
  sourceNumber?: number;
  stem: string[];
  options: { label: string; text: string }[];
  answers: string[];
  explanation: string[];
  section: "stem" | "options" | "answer" | "explanation";
  pages: Set<number>;
  imageIds: Set<string>;
  issues: string[];
};

export function parseQuestionText(raw: string): ImportDraft[] {
  const results: ImportDraft[] = [];
  let currentModule = "", discipline = "";
  let pending: Pending | undefined;
  let page = 0;
  const beforeImages: string[] = [];
  const start = (number?: number): Pending => ({
    module: currentModule, discipline, sourceNumber: number, stem: [], options: [], answers: [],
    explanation: [], section: "stem", pages: new Set(page ? [page] : []),
    imageIds: new Set(beforeImages.splice(0)), issues: [],
  });
  const flush = () => {
    if (!pending) return;
    const q = pending;
    if (q.stem.length || q.options.length || q.sourceNumber !== undefined) {
      const issues = [...q.issues];
      const labels = q.options.map(o => o.label);
      const uniqueAnswers = [...new Set(q.answers)];
      const labelsValid = labels.every((v, i) => v === String.fromCharCode(65 + i));
      if (!labelsValid) issues.push("Missing, repeated, or out-of-order option labels.");
      if (uniqueAnswers.length > 1) issues.push("Conflicting answer keys.");
      const answer = labelsValid && uniqueAnswers.length === 1 ? labels.indexOf(uniqueAnswers[0]) : -1;
      if (uniqueAnswers.length === 1 && answer < 0) issues.push("Answer does not match an option.");
      results.push({
        stem: q.stem.join("\n").trim(),
        options: q.options.map(o => o.text.trim()),
        answer,
        explanation: q.explanation.join("\n").trim(),
        module: q.module, discipline: q.discipline, sourceNumber: q.sourceNumber,
        imageIds: [...q.imageIds], pages: [...q.pages],
        ...(issues.length ? { issues } : {}),
      });
    }
    pending = undefined;
  };
  for (const rawLine of raw.replace(/\r/g, "").split("\n")) {
    const line = cleanHeading(rawLine.trim());
    if (!line || /^--- Page Break ---$/i.test(line) || /^-- \d+ of \d+ --$/.test(line)) continue;
    const pageMarker = /^\[\[PAGE_(\d+)\]\]$/.exec(line);
    if (pageMarker) { page = Number(pageMarker[1]); continue; }
    const tag = /^(MODULE|DISCIPLINE|SUBJECT|TOPIC)\s*[:.\-]\s*(.+)$/i.exec(line.replace(/\*\*/g, ""));
    if (tag) {
      flush();
      if (tag[1].toUpperCase() === "MODULE") { currentModule = cleanTag(tag[2]); discipline = ""; }
      else discipline = cleanTag(tag[2]);
      continue;
    }
    const head = QUESTION.exec(line);
    if (head) {
      flush();
      pending = start(Number(head[1] ?? head[2] ?? head[3]));
      const text = head[4].trim();
      for (const m of text.matchAll(MARKER)) pending.imageIds.add("IMAGE_" + m[1]);
      const stem = text.replace(MARKER, "").trim();
      if (stem) pending.stem.push(stem);
      continue;
    }
    const markerIds = [...line.matchAll(MARKER)].map(m => "IMAGE_" + m[1]);
    // A standalone image before the first question belongs to the next stem.
    if (!pending && markerIds.length && !line.replace(MARKER, "").trim()) {
      beforeImages.push(...markerIds);
      continue;
    }
    if (!pending) {
      // Skip document titles/preamble until a numbered question. An unnumbered
      // single MCQ is supported only when its following lines contain choices.
      pending = start();
    }
    if (page) pending.pages.add(page);
    markerIds.forEach(id => pending!.imageIds.add(id));
    if (markerIds.length && pending.section !== "stem") pending.issues.push("Confirm image placement against the original document.");
    const content = line.replace(MARKER, "").trim();
    if (!content) continue;
    const rationale = EXPLANATION.exec(content);
    if (rationale) {
      pending.section = "explanation";
      if (rationale[1]) pending.explanation.push(rationale[1]);
      continue;
    }
    if (pending.section !== "explanation") {
      const key = ANSWER.exec(content);
      if (key) {
        pending.section = "answer";
        const letter = ANSWER_LETTER.exec(key[1].trim());
        if (letter) pending.answers.push(letter[1].toUpperCase());
        else if (key[1].trim()) pending.issues.push("Unrecognized answer key.");
        continue;
      }
      if (pending.section === "answer" && /^\(?[A-F]\)?[.)]?$/i.test(content)) {
        pending.answers.push(content.match(/[A-F]/i)![0].toUpperCase());
        continue;
      }
      const option = OPTION.exec(content);
      if (option) {
        pending.section = "options";
        const label = (option[2] ?? option[3]).toUpperCase();
        const marked = !!option[1] || /\s*(?:\(\s*correct\s*\)|\*)\s*$/i.test(option[4]);
        const text = option[4].replace(/\s*(?:\(\s*correct\s*\)|\*)\s*$/i, "").trim();
        pending.options.push({ label, text });
        if (marked) pending.answers.push(label);
        continue;
      }
    }
    if (pending.section === "explanation") pending.explanation.push(content);
    else if (pending.section === "options" && pending.options.length) {
      pending.options[pending.options.length - 1].text += " " + content;
    } else if (pending.section === "stem") pending.stem.push(content);
    else pending.issues.push("Unrecognized text after answer key.");
  }
  flush();
  // Ignore unnumbered document preamble, but retain incomplete numbered items.
  return results.filter(q => q.sourceNumber !== undefined || q.options.length > 0);
}

const normalized = (text: string) => text.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
export function resolveCourse(draft: ImportDraft, courses: ImportCourse[], fallback?: ImportCourse): string | null {
  const moduleName = draft.module || fallback?.module || "";
  const discipline = draft.discipline || (draft.module && normalized(draft.module) !== normalized(fallback?.module ?? "") ? "" : fallback?.name) || "";
  if (!moduleName || !discipline) return null;
  const matches = courses.filter(c => normalized(c.module) === normalized(moduleName) && normalized(c.name) === normalized(discipline));
  return matches.length === 1 ? matches[0].id : null;
}

export function courseForDraft(draft: ImportDraft, legacyCourse: string) {
  return draft.courseId === undefined ? legacyCourse : draft.courseId;
}

export function contentKey(draft: Pick<ImportDraft, "stem" | "options">, courseId: string) {
  const normalize = (text: string) => normalized(text.replace(/<[^>]*>/g, " ").replace(/[\p{P}\p{S}]+/gu, " "));
  return JSON.stringify([courseId, normalize(draft.stem), draft.options.map(normalize).sort()]);
}

export function associateImages(drafts: ImportDraft[], images: ImportImage[]) {
  const known = new Set(images.map(i => i.id));
  return drafts.map(draft => {
    const explicit = (draft.imageIds ?? []).filter(id => known.has(id));
    const missing = (draft.imageIds ?? []).filter(id => !known.has(id));
    const pageImages = images.filter(image => image.page && draft.pages?.includes(image.page));
    // PDF extraction exposes page-level, not question-level, positioning.
    // Never silently guess an association. The reviewer selects these.
    const candidates = pageImages.map(i => i.id).filter(id => !explicit.includes(id));
    return {
      ...draft,
      imageIds: explicit,
      candidateImageIds: candidates,
      issues: [...(draft.issues ?? []), ...missing.map(id => "Missing source image " + id)],
    };
  });
}

export function importBatches<T>(items: T[]): T[][] {
  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += IMPORT_BATCH_SIZE) batches.push(items.slice(i, i + IMPORT_BATCH_SIZE));
  return batches;
}
