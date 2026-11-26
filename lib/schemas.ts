import { z } from "zod";
import { LOGIC_OPERATORS, QUESTION_TYPES } from "@/lib/constants";

const accent = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour such as #e4573d");

export const formCreateSchema = z.object({
  title: z.string().trim().min(1, "Give your form a title").max(120),
  description: z.string().max(1000).optional(),
  theme: z
    .object({
      accent: accent.optional(),
      display: z.enum(["serif", "sans"]).optional(),
    })
    .optional(),
  settings: z
    .object({
      oneQuestionAtATime: z.boolean().optional(),
      progressBar: z.boolean().optional(),
      showQuestionNumbers: z.boolean().optional(),
    })
    .optional(),
});

export const formPatchSchema = formCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Nothing to update",
);

const logicSchema = z.object({
  questionId: z.string().min(1, "Choose the question this rule depends on"),
  operator: z.enum(LOGIC_OPERATORS),
  value: z.string().max(200).default(""),
  action: z.enum(["show", "hide"]).default("show"),
});

const questionBase = z.object({
  type: z.enum(QUESTION_TYPES),
  title: z.string().trim().min(1, "Add a question title").max(240),
  description: z.string().max(500).optional(),
  required: z.boolean().optional(),
  options: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  ratingMax: z.number().int().min(2).max(10).optional(),
  logic: logicSchema.nullable().optional(),
});

function checkOptions(
  options: string[] | undefined,
  type: string,
  ctx: z.RefinementCtx,
) {
  if (!options) return;
  const normalized = options.map((option) => option.trim().toLowerCase());
  if (new Set(normalized).size !== normalized.length) {
    ctx.addIssue({
      code: "custom",
      message: "Each option must be unique — remove duplicates.",
    });
  }
  if ((type === "single_choice" || type === "multiple_choice") && options.length < 2) {
    ctx.addIssue({
      code: "custom",
      message: "Choice questions need at least two options.",
    });
  }
}

function checkLogic(logic: z.infer<typeof logicSchema> | null | undefined, ctx: z.RefinementCtx) {
  if (logic && logic.operator !== "is_answered" && !logic.value.trim()) {
    ctx.addIssue({
      code: "custom",
      message: "Add a value for this logic rule.",
    });
  }
}

export const questionCreateSchema = questionBase.superRefine((value, ctx) => {
  checkOptions(value.options, value.type, ctx);
  checkLogic(value.logic, ctx);
});

export const questionPatchSchema = questionBase.partial().superRefine((value, ctx) => {
  if (value.options !== undefined) checkOptions(value.options, value.type ?? "", ctx);
  if (value.logic !== undefined) checkLogic(value.logic, ctx);
});

export const reorderSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "Provide the full question order").max(200),
});

export const responseSubmitSchema = z.object({
  sessionId: z.string().trim().min(3, "Missing session id").max(80),
  complete: z.boolean().default(false),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1).max(60),
        value: z.union([z.string().max(10000), z.number(), z.array(z.string().max(200)).max(50)]),
      }),
    )
    .max(100, "Too many answers"),
});
