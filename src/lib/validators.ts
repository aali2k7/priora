import { z } from "zod";

const noHeaderInjection = (val: string) => !/[\r\n]/.test(val);

export const safeIdSchema = z
  .string()
  .trim()
  .min(1, "ID is required")
  .max(128, "ID too long")
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid ID format");

export const safeEmailSchema = z
  .string()
  .trim()
  .email("Valid email address required")
  .max(254)
  .refine(noHeaderInjection, "Invalid email characters");

export const toneSchema = z.enum([
  "concise",
  "formal",
  "direct_refusal",
  "request_call",
  "friendly",
]);

export const analyzeThreadSchema = z.object({
  threadId: safeIdSchema,
  force: z.boolean().optional().default(true),
});

export const draftStreamSchema = z.object({
  threadId: safeIdSchema,
  tone: toneSchema.optional().default("concise"),
  instruction: z.string().trim().max(1000).optional(),
});

export const draftPostSchema = z.object({
  threadId: safeIdSchema.optional(),
  tone: toneSchema.optional().default("concise"),
  instruction: z.string().trim().max(2000).optional(),
  prompt: z.string().trim().max(2000).optional(),
  topic: z.string().trim().max(500).optional(),
  recipient: z.string().trim().max(254).optional(),
  to: z.string().trim().max(254).optional(),
  subject: z.string().trim().max(300).refine(noHeaderInjection, "Invalid subject").optional(),
  bodyText: z.string().trim().max(10000).optional(),
  availabilitySlots: z
    .array(
      z.object({
        formattedLocal: z.string().max(120).optional(),
        start: z.string().max(64).optional(),
      })
    )
    .max(10)
    .optional(),
});

export const sendEmailSchema = z.object({
  to: safeEmailSchema.optional(),
  subject: z.string().trim().max(300).refine(noHeaderInjection, "Invalid subject").optional(),
  bodyText: z.string().trim().min(1, "Email body is required").max(50000),
  threadId: safeIdSchema.optional(),
  cc: z.array(safeEmailSchema).max(20).optional(),
  bcc: z.array(safeEmailSchema).max(20).optional(),
  archiveAfterSend: z.boolean().optional(),
});

export const gmailActionSchema = z.object({
  action: z.enum(["archive", "snooze", "markRead", "reply"]),
  threadId: safeIdSchema,
  value: z.string().max(20000).optional(),
  archiveAfterSend: z.boolean().optional(),
});

export const automationRuleSchema = z.object({
  name: z.string().trim().min(1, "Rule name required").max(120),
  description: z.string().trim().max(400).optional(),
  isActive: z.boolean().optional().default(true),
  priorityOrder: z.number().int().min(0).max(1000).optional().default(0),
  conditions: z
    .array(
      z.object({
        field: z.enum([
          "senderEmail",
          "senderDomain",
          "subject",
          "category",
          "priority",
          "urgencyScore",
          "sentiment",
          "hasAttachments",
        ]),
        operator: z.enum([
          "EQUALS",
          "NOT_EQUALS",
          "CONTAINS",
          "NOT_CONTAINS",
          "STARTS_WITH",
          "IN",
          "GREATER_THAN",
          "LESS_THAN",
        ]),
        value: z.union([z.string().max(300), z.number(), z.array(z.string().max(200)).max(25)]),
      })
    )
    .min(1)
    .max(10),
  actions: z
    .array(
      z.object({
        type: z.enum([
          "GENERATE_AI_DRAFT",
          "APPLY_LABEL",
          "AUTO_ARCHIVE",
          "SCHEDULE_REPLY",
          "SAFE_AUTO_SEND",
        ]),
        parameters: z.record(z.string(), z.unknown()).optional(),
      })
    )
    .min(1)
    .max(5),
});

export const adminActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("heal-syncs") }),
  z.object({
    action: z.literal("add-account"),
    email: safeEmailSchema,
    name: z.string().trim().max(120).optional(),
  }),
  z.object({
    action: z.literal("remove-user"),
    userId: safeIdSchema,
  }),
  z.object({
    action: z.literal("remove-gmail"),
    gmailAccountId: safeIdSchema,
  }),
]);
