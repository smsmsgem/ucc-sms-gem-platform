import "server-only";
import { createHash } from "node:crypto";
import mammoth from "mammoth";
import {
  IMPORT_FILE_BYTES, IMPORT_IMAGE_BYTES, IMPORT_IMAGE_COUNT, IMPORT_MAX_CHARS,
  IMPORT_MAX_QUESTIONS, type ImportDraft, type ImportImage, parseQuestionText,
  associateImages,
} from "./mcq-import";

export type ExtractedImport = { text: string; drafts: ImportDraft[]; images: ImportImage[]; warnings: string[] };

const imagePattern = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/;
function imageBytes(uri: string): Buffer | null {
  const match = imagePattern.exec(uri);
  if (!match) return null;
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.toString("base64") !== match[2]) return null;
  const type = match[1];
  if (type === "png" && !bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return null;
  if (type === "jpeg" && !(bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)) return null;
  if (type === "webp" && !(bytes.subarray(0,4).toString() === "RIFF" && bytes.subarray(8,12).toString() === "WEBP")) return null;
  return bytes;
}
export function makeImageCollector() {
  const images: ImportImage[] = [];
  const hashes = new Map<string, string>();
  let total = 0;
  function add(dataUri: string, page?: number): string {
    const data = imageBytes(dataUri);
    if (!data) throw new Error("An embedded image is not a supported PNG, JPEG or WebP.");
    const hash = createHash("sha256").update(data).digest("hex") + ":" + (page ?? "");
    const old = hashes.get(hash);
    if (old) return old;
    total += data.length;
    if (images.length >= IMPORT_IMAGE_COUNT || total > IMPORT_IMAGE_BYTES)
      throw new Error("Too many embedded images or image data exceeds 3 MB. Split the source file.");
    const id = "IMAGE_" + (images.length + 1);
    images.push({ id, dataUri, ...(page ? { page } : {}) });
    hashes.set(hash, id);
    return id;
  }
  return { images, add };
}

function htmlToText(html: string) {
  // Mammoth returns document-derived HTML. Convert only block boundaries,
  // leaving inline formatting and actual words intact.
  const listStack: { ordered: boolean; index: number }[] = [];
  return html.replace(/<img\b[^>]*>/gi, tag => {
    const id = /\balt="(IMAGE_\d+)"/i.exec(tag)?.[1];
    return id ? "\n[" + id + "]\n" : "";
  }).replace(/<(\/?)(ol|ul|li)\b[^>]*>/gi, (tag, closing: string, name: string) => {
    if (name === "li") {
      if (closing) return "\n";
      const list = listStack.at(-1);
      return list?.ordered ? "\n" + (++list.index) + ". " : "\n";
    }
    if (closing) listStack.pop();
    else listStack.push({ ordered: name === "ol", index: Number(/\bstart="(\d+)"/i.exec(tag)?.[1] ?? 1) - 1 });
    return "\n";
  }).replace(/<\/?(?:p|h[1-6]|tr|div|br)\b[^>]*>/gi, "\n")
    .replace(/<\/?(?:td|th)\b[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, name: string) => {
      const map: Record<string,string> = { amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" " };
      if (!name.startsWith("#")) return map[name.toLowerCase()] ?? entity;
      const number = name.startsWith("#x") ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      return number >= 0 && number <= 0x10ffff ? String.fromCodePoint(number) : entity;
    }).replace(/\n{3,}/g, "\n\n").trim();
}

function parseJson(text: string, add: (data: string) => string): ImportDraft[] {
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new Error("The JSON file is invalid."); }
  const records = Array.isArray(value) ? value : value && typeof value === "object" && "questions" in value ? value.questions : null;
  if (!Array.isArray(records) || !records.length || records.length > IMPORT_MAX_QUESTIONS)
    throw new Error("Provide a JSON array of 1–1,000 questions (MedNexus or GEM format).");
  return records.map((record, i) => {
    const q = record && typeof record === "object" && !Array.isArray(record) ? record as Record<string,unknown> : {};
    const string = (v: unknown) => typeof v === "string" ? v.trim() : "";
    const sourceOptions = Array.isArray(q.options) ? q.options : [];
    const options = sourceOptions.map(o => typeof o === "string" ? o.trim() : o && typeof o === "object" && "text" in o ? string(o.text) : "");
    const labels = sourceOptions.map((o, j) => o && typeof o === "object" && "id" in o ? string(o.id).toUpperCase() : String.fromCharCode(65 + j));
    const labelsValid = labels.every((label,j) => label === String.fromCharCode(65+j));
    const answer = labelsValid ? typeof q.answer === "number" && Number.isInteger(q.answer) ? q.answer : labels.indexOf(string(q.correctAnswer).toUpperCase()) : -1;
    const explanation = q.explanation && typeof q.explanation === "object"
      ? ["objective","details","incorrectReasoning"].map(key => string((q.explanation as Record<string,unknown>)[key])).filter(Boolean).join("\n")
      : string(q.explanation);
    const media = [...(typeof q.mediaBase64 === "string" && q.mediaBase64 ? [q.mediaBase64] : []),
      ...(Array.isArray(q.images) ? q.images.filter((v): v is string => typeof v === "string") : [])];
    const stem = string(q.vignette ?? q.stem).replace(/^(?:\(\d+\)\s*|(?:Question\s+|Q\.?\s*)\d+[.):]\s*|\d+[.):]\s+)/i, "");
    return {
      stem, options, answer, explanation, module: string(q.module),
      discipline: string(q.discipline ?? q.subject), sourceNumber: i + 1,
      imageIds: [...new Set(media.map(uri => add(uri)))],
      issues: labelsValid ? [] : ["Invalid or non-contiguous option labels."],
    };
  });
}

export async function extractImport(file: File | null, pasted: string): Promise<ExtractedImport> {
  const collector = makeImageCollector();
  const warnings: string[] = [];
  let text = pasted;
  let json = false;
  if (file) {
    if (!file.size || file.size > IMPORT_FILE_BYTES) throw new Error("Choose a file up to 3 MB.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const ext = file.name.toLowerCase().split(".").pop();
    if (ext === "docx") {
      if (!bytes.subarray(0,4).equals(Buffer.from([80,75,3,4])) ||
        !bytes.includes(Buffer.from("[Content_Types].xml")) || !bytes.includes(Buffer.from("word/document.xml")))
        throw new Error("This is not a valid Word .docx file.");
      const result = await mammoth.convertToHtml({ buffer: bytes }, {
        convertImage: mammoth.images.imgElement(async image => {
          const mime = image.contentType === "image/jpg" ? "image/jpeg" : image.contentType;
          const uri = "data:" + mime + ";base64," + await image.read("base64");
          const id = collector.add(uri);
          return { src: id, alt: id };
        }),
      });
      // Mammoth may recover from extraction errors. Make image loss visible.
      if (result.messages.some(message => message.type === "error")) throw new Error("Word extraction reported a problem. Re-export the document and retry.");
      text = htmlToText(result.value);
    } else if (ext === "pdf") {
      if (!bytes.subarray(0,5).equals(Buffer.from("%PDF-"))) throw new Error("This is not a valid PDF.");
      const { PDFParse } = await import("pdf-parse");
      const { getData } = await import("pdf-parse/worker");
      PDFParse.setWorker(getData());
      const parser = new PDFParse({ data: bytes });
      try {
        const result = await parser.getText({ pageJoiner: "" });
        if (result.total > 300) throw new Error("Split PDFs longer than 300 pages.");
        text = result.pages.map(page => "[[PAGE_" + page.num + "]]\n" + page.text).join("\n");
        if (!result.pages.some(page => page.text.trim().length > 5)) throw new Error("Scanned PDFs need OCR or a text export first.");
        try {
          const media = await parser.getImage({ imageThreshold: 0, imageBuffer: false, imageDataUrl: true });
          for (const page of media.pages) for (const image of page.images) collector.add(image.dataUrl, page.pageNumber);
        } catch (error) {
          // Do not import a potentially incomplete document if an image exceeded limits.
          throw new Error(error instanceof Error ? "PDF image extraction: " + error.message : "PDF image extraction failed.");
        }
      } finally { await parser.destroy(); }
    } else if (ext === "txt" || ext === "md" || ext === "json") {
      if (bytes.includes(0)) throw new Error("Use a UTF-8 text file.");
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes).replace(/^\uFEFF/, "");
      json = ext === "json";
    } else throw new Error("Use .docx, .pdf, .txt, .md or .json.");
  } else if (/^\s*(?:\[\s*\{|\{\s*"questions")/.test(text)) {
    json = true;
  }
  if (!text.trim()) throw new Error("No readable question text was found.");
  // Base64 images may exceed the text character budget, so check JSON after mapping.
  if (!json && text.length > IMPORT_MAX_CHARS) throw new Error("Split the document into smaller imports (maximum 200,000 text characters).");
  const parsed = json ? parseJson(text, collector.add) : parseQuestionText(text);
  if (json) {
    text = JSON.stringify(parsed.map(({ imageIds, ...draft }) => ({ ...draft, imageIds })), null, 2);
    if (text.length > IMPORT_MAX_CHARS) throw new Error("Split the JSON file into smaller imports.");
  }
  if (!parsed.length || parsed.length > IMPORT_MAX_QUESTIONS)
    throw new Error("No questions could be separated, or the document exceeds 1,000 items. Number questions and label choices A–F.");
  const drafts = associateImages(parsed, collector.images);
  const assigned = new Set(drafts.flatMap(q => [...(q.imageIds ?? []), ...(q.candidateImageIds ?? [])]));
  const unassigned = collector.images.filter(image => !assigned.has(image.id));
  if (unassigned.length) {
    warnings.push(unassigned.length + " extracted image(s) could not be linked to a question. Select images manually during review.");
    // Make otherwise unassigned images accessible on all questions.
    for (const draft of drafts) draft.candidateImageIds = [...new Set([...(draft.candidateImageIds ?? []), ...unassigned.map(i => i.id)])];
  }
  if (collector.images.some(i => i.page)) warnings.push("PDF images are grouped by page. Confirm the attachments on each question before saving.");
  return { text, drafts, images: collector.images, warnings };
}
