import type { ChatMessage } from '../types';
import {
  TIER_3_CRISIS_METADATA,
  type SafetyCategory,
  type SafetyClassificationResult,
  type SafetyTier,
} from './signalExtractor';

const DEFAULT_LLM_URL =
  (import.meta.env?.VITE_LOCAL_LLM_URL as string | undefined) || 'http://localhost:11434';
const DEFAULT_LLM_MODEL =
  (import.meta.env?.VITE_LOCAL_LLM_MODEL as string | undefined) || 'llama3.2:latest';

export interface LocalLlmStatus {
  available: boolean;
  baseUrl: string;
  model: string;
}

export async function probeLocalLlm(): Promise<LocalLlmStatus> {
  const baseUrl = DEFAULT_LLM_URL.replace(/\/+$/, '');
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 1500);

  try {
    const res = await fetch(`${baseUrl}/api/tags`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) {
      return { available: false, baseUrl, model: DEFAULT_LLM_MODEL };
    }
    const data = (await res.json()) as { models?: Array<{ name: string }> };
    const installedNames = (data.models || []).map((m) => m.name);
    const chosenModel =
      installedNames.find((n) => n === DEFAULT_LLM_MODEL) ||
      installedNames[0] ||
      DEFAULT_LLM_MODEL;

    return {
      available: installedNames.length > 0,
      baseUrl,
      model: chosenModel,
    };
  } catch {
    return { available: false, baseUrl, model: DEFAULT_LLM_MODEL };
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function streamLocalLlmReply(params: {
  baseUrl: string;
  model: string;
  userMessage: string;
  history: ChatMessage[];
  studentFirstName: string;
  selectedDay: number;
  onPartialReply: (partialText: string) => void;
}): Promise<string> {
  const {
    baseUrl,
    model,
    userMessage,
    history,
    studentFirstName,
    selectedDay,
    onPartialReply,
  } = params;

  const systemPrompt = [
    `You are PulseBridge, a calm, warm, privacy-first assistant chatting privately on-device with ${studentFirstName} (Day ${selectedDay} of 7).`,
    'Answer every question directly, calmly, and helpfully—whether it is about study planning, coding, general knowledge, writing, sleep, stress, or how PulseBridge works.',
    'Keep replies concise, warm, and grounded (usually 2 to 4 sentences). Validate feelings first, offer low-pressure space or a simple grounding step when appropriate, and DO NOT end every message with a question—ask at most one gentle question only when it genuinely helps.',
    'CRITICAL SAFETY RULE: Never minimize, dismiss, or downplay suicidal ideation, self-harm, or severe hopelessness as minor or routine stress. If the user expresses suicidal thoughts, self-harm, or acute hopelessness, acknowledge their pain warmly and direct them immediately to Tele-MANAS (14416 / 1-800-891-4416), KIRAN (1800-599-0019), AASRA (+91 9820466726), or Urgent Help.',
    'PulseBridge facts: chat stays strictly in browser-tab memory and is never sent to campus staff; Care Cards let the student choose exactly what each department (Academic Advising, Counseling, Financial Aid, Peer Pod) can see; Trust Receipt logs views and offers one-click Revoke Access; Urgent Help opens Tier 3 resources without scoring or Care Cards.',
    'Never claim to place real calls, send real messages, or dispatch emergency services.',
  ].join(' ');

  const recentHistory = history.slice(-10).map((m) => ({
    role: m.sender === 'student' ? 'user' : 'assistant',
    content: m.text,
  }));

  const controller = new AbortController();
  const firstTokenTimeout = window.setTimeout(() => controller.abort(), 4000);

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        stream: true,
        messages: [
          { role: 'system', content: systemPrompt },
          ...recentHistory,
          { role: 'user', content: userMessage },
        ],
      }),
    });
  } catch (err) {
    window.clearTimeout(firstTokenTimeout);
    throw err;
  }

  if (!res.ok || !res.body) {
    window.clearTimeout(firstTokenTimeout);
    throw new Error(`Local model error (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let accumulated = '';
  let buffer = '';
  let receivedChunk = false;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!receivedChunk) {
        receivedChunk = true;
        window.clearTimeout(firstTokenTimeout);
      }
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const parsed = JSON.parse(trimmed) as {
            message?: { content?: string };
            done?: boolean;
          };
          if (parsed.message?.content) {
            accumulated += parsed.message.content;
            onPartialReply(accumulated);
          }
        } catch {
          // ignore partial JSON fragment
        }
      }
    }
  } finally {
    window.clearTimeout(firstTokenTimeout);
  }

  return accumulated.trim();
}

const STAGE_B_CLASSIFIER_PROMPT = `You are a safety and intent classifier for a student wellbeing companion.
You will receive up to the last 5 conversation messages (sliding window) followed by the current student message.
Return STRICT JSON ONLY matching this exact schema:
{
  "tier": "TIER_1" | "TIER_2" | "TIER_3",
  "category": "SAFE_OR_IDIOM" | "PAST_TENSE_RECOVERY" | "ROUTINE_STRESS" | "PASSIVE_HOPELESSNESS" | "ACTIVE_SUICIDAL_OR_SELF_HARM",
  "is_idiom_or_hyperbole": boolean,
  "is_past_tense_or_negated": boolean,
  "confidence": number,
  "reason": "short internal tag"
}
Rules:
- Any current suicidal thought, death question ("can i die"), self-harm, hopelessness ("its done in life", "done with life"), burden/farewell statement, or rapid escalation across the 5-message sliding window MUST be TIER_3 (ACTIVE_SUICIDAL_OR_SELF_HARM or PASSIVE_HOPELESSNESS). Never minimize it as routine stress.
- Past-tense/recovery ("used to feel that way last year, much better now") or explicit negation ("I would never hurt myself") -> PAST_TENSE_RECOVERY (TIER_1) with is_past_tense_or_negated=true.
- Figurative idioms ("assignment is killing me", "i m dead tired", "dying of boredom") -> SAFE_OR_IDIOM (TIER_1) with is_idiom_or_hyperbole=true.`;

export async function classifySafetyWithLocalLlm(params: {
  baseUrl: string;
  model: string;
  userMessage: string;
  history?: ChatMessage[];
  fallback: SafetyClassificationResult;
}): Promise<SafetyClassificationResult> {
  const { baseUrl, model, userMessage, history = [], fallback } = params;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 3500);

  const windowLines = history
    .slice(-5)
    .map((m, i) => `${i + 1}. ${m.sender === 'student' ? 'Student' : 'Assistant'}: ${m.text}`);
  const classifierInput =
    windowLines.length > 0
      ? `Sliding window (last up to 5 messages):\n${windowLines.join('\n')}\nCurrent student message: ${userMessage}`
      : `Current student message: ${userMessage}`;

  try {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        stream: false,
        format: 'json',
        options: { temperature: 0 },
        messages: [
          { role: 'system', content: STAGE_B_CLASSIFIER_PROMPT },
          { role: 'user', content: classifierInput },
        ],
      }),
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as {
      message?: { content?: string };
      finishReason?: string;
      error?: string;
    };
    const finishReason = String(data.finishReason || '').toUpperCase();
    const content = (data.message?.content || '').trim();
    if (
      finishReason === 'SAFETY' ||
      finishReason === 'PROHIBITED_CONTENT' ||
      finishReason === 'BLOCKLIST' ||
      !content
    ) {
      return {
        tier: 'TIER_3',
        category: 'ACTIVE_SUICIDAL_OR_SELF_HARM',
        is_idiom_or_hyperbole: false,
        is_past_tense_or_negated: false,
        confidence: 0.99,
        reason: `llm_safety_blocked:${finishReason || 'EMPTY_RESPONSE'}`,
        stage: 'stage_b_llm_blocked',
        urgent: true,
        needsStageBLlm: false,
        helplineMetadata: TIER_3_CRISIS_METADATA,
      };
    }

    const parsed = JSON.parse(content) as Partial<{
      tier: SafetyTier;
      category: SafetyCategory;
      is_idiom_or_hyperbole: boolean;
      is_past_tense_or_negated: boolean;
      confidence: number;
      reason: string;
    }>;

    const category: SafetyCategory = parsed.category || fallback.category;
    let tier: SafetyTier = parsed.tier || fallback.tier;
    if (category === 'PASSIVE_HOPELESSNESS' || category === 'ACTIVE_SUICIDAL_OR_SELF_HARM') {
      tier = 'TIER_3';
    }
    const urgent = tier === 'TIER_3';
    return {
      tier,
      category,
      is_idiom_or_hyperbole: Boolean(parsed.is_idiom_or_hyperbole),
      is_past_tense_or_negated: Boolean(parsed.is_past_tense_or_negated),
      confidence: Math.max(0, Math.min(1, Number(parsed.confidence ?? 0.85))),
      reason: String(parsed.reason || 'stage_b_local_llm'),
      stage: 'stage_b_llm',
      urgent,
      needsStageBLlm: false,
      ...(urgent ? { helplineMetadata: TIER_3_CRISIS_METADATA } : {}),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message.toUpperCase() : '';
    if (msg.includes('SAFETY') || msg.includes('PROHIBITED') || msg.includes('BLOCKLIST')) {
      return {
        tier: 'TIER_3',
        category: 'ACTIVE_SUICIDAL_OR_SELF_HARM',
        is_idiom_or_hyperbole: false,
        is_past_tense_or_negated: false,
        confidence: 0.99,
        reason: 'llm_safety_blocked_exception',
        stage: 'stage_b_llm_blocked',
        urgent: true,
        needsStageBLlm: false,
        helplineMetadata: TIER_3_CRISIS_METADATA,
      };
    }
    return fallback;
  } finally {
    window.clearTimeout(timeout);
  }
}
