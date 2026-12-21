import { GoogleGenAI } from "@google/genai";
import {
  analyzeEmailThreadWithGroq,
  generateDraftWithGroq,
  generateNewEmailDraftWithGroq,
  streamDraftWithGroq,
  testGroqConnection,
  ThreadMessageInput,
  ThreadAnalysisInput,
  GROQ_MODEL,
  isAIAvailable as isGroqAvailable,
} from "./groq";
import { GeminiEmailAnalysis, ToneModifier } from "@/types/ai";

export type { ThreadMessageInput, ThreadAnalysisInput };

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

export function isAIAvailable(): boolean {
  return Boolean(process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY);
}

/**
 * Smart Model Router:
 * - Fast/simple tasks (short threads <= 5 msgs) -> Groq LPU for sub-second latency
 * - Complex multi-turn threads (>= 6 msgs) or custom reasoning -> Google Gemini when GEMINI_API_KEY is set, with Groq failover
 */
export async function analyzeEmailThreadWithGemini(
  input: ThreadAnalysisInput
): Promise<GeminiEmailAnalysis> {
  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
  const isComplexThread = input.messages.length >= 6;

  if (geminiKey && isComplexThread) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const windowMsgs = input.messages.slice(-15);
      const transcript = windowMsgs
        .map(
          (m, idx) =>
            `[${idx + 1}] ${m.sender} -> ${m.recipient} (${m.timestamp}): ${(
              m.bodyText || m.snippet || ""
            )
              .replace(/\s+/g, " ")
              .slice(0, 600)}`
        )
        .join("\n");

      const res = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Analyze this ${input.messages.length}-message email thread and return strict JSON with keys: summary, executiveBrief, priority (urgent|high|normal|low), category (action_required|deadline_today|vip|fyi|newsletter), urgencyScore (0-100), importanceScore (0-100), actionRequired (boolean), actionItems (string[]), commitments (array), deadline (string|null), keyDecisionRequired (string|null), sentiment, reason, keyInformation, aiInsights (string[]), suggestedAction, suggestedReply.\n\nSubject: ${input.subject}\nMessages:\n${transcript}`,
        config: { responseMimeType: "application/json", temperature: 0.1 },
      });

      const text = res.text;
      if (text) {
        return JSON.parse(text) as GeminiEmailAnalysis;
      }
    } catch (err) {
      console.warn("[AI Router] Gemini complex analysis fallback to Groq:", err);
    }
  }

  return analyzeEmailThreadWithGroq(input);
}

export async function generateDraftWithGemini(
  subject: string,
  messages: ThreadMessageInput[],
  tone: ToneModifier = "concise",
  customInstructions?: string
): Promise<{ draftText: string; intentStrategy: string }> {
  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
  const isComplex = messages.length >= 6 || Boolean(customInstructions && customInstructions.length > 80);

  if (geminiKey && isComplex) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const windowMsgs = messages.slice(-15);
      const transcript = windowMsgs
        .map(
          (m, idx) =>
            `[${idx + 1}] ${m.sender}: ${(m.bodyText || m.snippet || "").slice(0, 600)}`
        )
        .join("\n");

      const res = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Draft a ${tone} reply to "${subject}".${
          customInstructions ? ` Instructions: ${customInstructions}` : ""
        }\nReturn JSON {"draftText":"...","intentStrategy":"..."}.\n\n${transcript}`,
        config: { responseMimeType: "application/json", temperature: 0.3 },
      });

      if (res.text) {
        const parsed = JSON.parse(res.text);
        if (typeof parsed.draftText === "string") {
          return {
            draftText: parsed.draftText,
            intentStrategy:
              typeof parsed.intentStrategy === "string"
                ? parsed.intentStrategy
                : `Gemini ${tone} strategy`,
          };
        }
      }
    } catch (err) {
      console.warn("[AI Router] Gemini draft fallback to Groq:", err);
    }
  }

  return generateDraftWithGroq(subject, messages, tone, customInstructions);
}

export const generateNewEmailDraftWithGemini = generateNewEmailDraftWithGroq;
export { streamDraftWithGroq };

export async function testGeminiConnection(): Promise<{
  success: boolean;
  model: string;
  message: string;
  latencyMs?: number;
}> {
  if (isGroqAvailable()) {
    return testGroqConnection();
  }
  return {
    success: false,
    model: GROQ_MODEL,
    message: "No AI API key configured",
  };
}
