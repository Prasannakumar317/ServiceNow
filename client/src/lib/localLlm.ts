import type { ChatMessage } from '../types';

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
    `You are PulseBridge, a calm, accurate, privacy-first assistant chatting privately on-device with ${studentFirstName} (Demo Day ${selectedDay} of 7).`,
    'Answer every question directly, clearly, and helpfully—whether it is about study planning, coding, general knowledge, writing, sleep, stress, or how PulseBridge works.',
    'Keep replies concise and readable (usually 2 to 5 sentences, or brief bullet points when helpful).',
    'PulseBridge facts: chat stays strictly in browser-tab memory and is never sent to campus staff; Care Cards let the student choose exactly what each department (Academic Advising, Counseling, Financial Aid, Peer Pod) can see; Trust Receipt logs views and offers one-click Revoke Access; Talk to a human now opens Tier 3 urgent resources without scoring or Care Cards.',
    'Never claim to place real calls, send real messages, or dispatch emergency services.',
  ].join(' ');

  const recentHistory = history.slice(-10).map((m) => ({
    role: m.sender === 'student' ? 'user' : 'assistant',
    content: m.text,
  }));

  const res = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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

  if (!res.ok || !res.body) {
    throw new Error(`Local model error (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let accumulated = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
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

  return accumulated.trim();
}
