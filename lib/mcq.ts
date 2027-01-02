import { z } from "zod";

export const questionDraft = z
  .object({
    stem: z.string().trim().min(1).max(6000),
    options: z.array(z.string().trim().min(1).max(2000)).min(2).max(6),
    answer: z.number().int().min(0).max(5),
    explanation: z.string().trim().max(6000).default(""),
    images: z.array(z.string()).max(50).optional(),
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
  images?: string[];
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
  return questions.map(({ id, questionId, stem, options, images }) => ({
    id,
    questionId,
    stem,
    options,
    ...(images?.length ? { images } : {}),
  }));
}

export { parseQuestionText } from "./mcq-import";
