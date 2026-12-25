import { z } from "zod";

export const questionDraft = z
  .object({
    stem: z.string().trim().min(1).max(6000),
    options: z.array(z.string().trim().min(1).max(2000)).min(2).max(6),
    answer: z.number().int().min(0).max(5),
    explanation: z.string().trim().max(6000).default(""),
  })
  .refine(
    (item) => item.answer < item.options.length,
    "Choose one correct answer.",
  )
  .refine(
    (item) =>
      new Set(item.options.map((option) => option.toLowerCase())).size ===
      item.options.length,
    "Options must differ.",
  );

export type DraftQuestion = z.infer<typeof questionDraft>;
export type AttemptQuestion = DraftQuestion & {
  id: string;
  questionId: string;
};
export type PublicQuestion = {
  id: string;
  questionId: string;
  stem: string;
  options: string[];
};
export type SavedAnswers = Record<string, number>;

export function grade(
  questions: AttemptQuestion[],
  answers: SavedAnswers,
  mode: string,
) {
  const correct = questions.filter((q) => answers[q.id] === q.answer).length;
  const answered = questions.filter((q) => Object.hasOwn(answers, q.id)).length;
  const wrong = answered - correct;
  const score = correct - (mode === "negative" ? wrong : 0);
  return {
    correct,
    wrong,
    unanswered: questions.length - answered,
    score,
    percentage: Math.round((score / questions.length) * 10000) / 100,
  };
}

export function studentQuestions(
  questions: AttemptQuestion[],
): PublicQuestion[] {
  return questions.map(({ id, questionId, stem, options }) => ({
    id,
    questionId,
    stem,
    options,
  }));
}

export function parseQuestionText(text: string) {
  const blocks = text
    .replace(/\r/g, "")
    .replace(/^-- \d+ of \d+ --$/gm, "")
    .split(/\n(?=\s*(?:Q(?:uestion)?\s*)?\d+[.)]\s+)/i);
  return blocks
    .map((block) => {
      const lines = block
        .trim()
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      let stem = "";
      const options: string[] = [];
      let labelsValid = true;
      let answer = -1,
        explanation = "";
      for (const line of lines) {
        const option = line.match(/^([A-F])[.)]\s*(.+)$/i);
        const key = line.match(
          /^(?:correct\s+answer|answer|key)\s*[:\-]\s*([A-F])\b/i,
        );
        const rationale = line.match(
          /^(?:explanation|rationale)\s*[:\-]\s*(.*)$/i,
        );
        if (key) answer = key[1].toUpperCase().charCodeAt(0) - 65;
        else if (rationale) explanation = rationale[1];
        else if (option) {
          if (option[1].toUpperCase().charCodeAt(0) - 65 !== options.length)
            labelsValid = false;
          options.push(option[2]);
        } else if (!options.length)
          stem +=
            (stem ? "\n" : "") +
            line.replace(/^(?:Q(?:uestion)?\s*)?\d+[.)]\s*/i, "");
        else if (explanation) explanation += "\n" + line;
        else options[options.length - 1] += "\n" + line;
      }
      return { stem, options, answer: labelsValid ? answer : -1, explanation };
    })
    .filter((item) => item.stem || item.options.length);
}
