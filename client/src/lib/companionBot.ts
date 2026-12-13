import type { ChatMessage, CompanionConversation } from '../types';
import { type ExtractedSignals, signalExtractor } from './signalExtractor';

const HISTORY_STORAGE_KEY = 'pulsebridge_companion_history_v1';

export const COMPANION_SUGGESTED_QUESTIONS = [
  "I'm really stressed about my upcoming exams.",
  'I keep falling behind on assignments and deadlines.',
  "I've been feeling lonely on campus lately.",
  'My close friend and I had an argument and it hurts.',
  'Things feel tense with my family right now.',
  "I can't seem to sleep well this week.",
  'I just feel really sad today and not sure why.',
];

export function createWelcomeMessage(firstName: string): ChatMessage {
  return {
    id: `m-welcome-${Date.now()}`,
    sender: 'pulsebridge',
    text: `Hey ${firstName} — I'm glad you checked in. I'm your PulseBridge AI companion (not a therapist or clinician), here to listen like a supportive friend. Whatever is on your mind—exams, friends, family, sleep, or just a heavy day—we can talk through it at your pace.`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

const DEFAULT_MOCK_CONVERSATIONS: CompanionConversation[] = [
  {
    id: 'conv-seed-1',
    title: "I'm really stressed about my upcoming exams.",
    updatedAt: 'Yesterday, 10:40 PM',
    messages: [
      {
        id: 'm-s1-1',
        sender: 'student',
        text: "I'm really stressed about my upcoming exams.",
        timestamp: '10:38 PM',
      },
      {
        id: 'm-s1-2',
        sender: 'pulsebridge',
        text: "Exam pressure can make your whole brain feel noisy at once. You don't have to master everything tonight—which exam is coming up first, and what's one small topic in it we could tackle for 15 minutes?",
        timestamp: '10:38 PM',
      },
      {
        id: 'm-s1-3',
        sender: 'student',
        text: 'Algorithms is on Monday and I feel behind.',
        timestamp: '10:40 PM',
      },
      {
        id: 'm-s1-4',
        sender: 'pulsebridge',
        text: "Starting with Monday's exam makes total sense. Want to list 2 practice problems to outline first, then take a 5-minute break?",
        timestamp: '10:40 PM',
      },
    ],
  },
  {
    id: 'conv-seed-2',
    title: "I can't seem to sleep well this week.",
    updatedAt: 'Dec 10, 1:15 AM',
    messages: [
      {
        id: 'm-s2-1',
        sender: 'student',
        text: "I can't seem to sleep well this week.",
        timestamp: '1:14 AM',
      },
      {
        id: 'm-s2-2',
        sender: 'pulsebridge',
        text: "Running on poor sleep makes every worry feel twice as loud. Is your mind racing when you try to lie down, or are late-night deadlines keeping you up?",
        timestamp: '1:15 AM',
      },
    ],
  },
];

export function loadConversationHistory(): CompanionConversation[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_MOCK_CONVERSATIONS);
    const parsed = JSON.parse(raw) as CompanionConversation[];
    return Array.isArray(parsed) ? parsed : structuredClone(DEFAULT_MOCK_CONVERSATIONS);
  } catch {
    return structuredClone(DEFAULT_MOCK_CONVERSATIONS);
  }
}

export function saveConversationHistory(items: CompanionConversation[]): void {
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, 15)));
  } catch {
    // ignore storage quota errors
  }
}

function pickNonRepeating(candidates: string[], history: ChatMessage[]): string {
  const botReplies = history.filter((m) => m.sender === 'pulsebridge').map((m) => m.text);
  const last = botReplies[botReplies.length - 1];
  for (const c of candidates) {
    if (c !== last && !botReplies.slice(-3).includes(c)) return c;
  }
  for (const c of candidates) {
    if (c !== last) return c;
  }
  return candidates[0];
}

export interface CompanionReplyResult {
  reply: string;
  signals: ExtractedSignals;
  urgent: boolean;
  topic: string;
  deterministicOverride: boolean;
}

export function generateCompanionReply(
  userText: string,
  history: ChatMessage[]
): CompanionReplyResult {
  const base = signalExtractor(userText, history);
  const lower = userText.trim().toLowerCase();

  // Preserve urgent Tier 3 redirect and exact scripted demo override
  if (base.urgent || base.deterministicOverride) {
    return {
      reply: base.reply,
      signals: base.signals,
      urgent: base.urgent,
      topic: base.intent,
      deterministicOverride: base.deterministicOverride,
    };
  }

  // Non-therapist boundary reminder if asked directly
  if (/\b(therapist|doctor|clinician|counselor|counsellor|diagnos|real person|human)\b/i.test(lower)) {
    return {
      reply:
        "Just to be completely honest with you: I'm an AI companion, not a therapist, doctor, or human counselor. I'm here to help you reflect and organize thoughts, and if you'd like real human support anytime, you can tap \"Talk to a human\" right here or share a Care Card when you're ready.",
      signals: base.signals,
      urgent: false,
      topic: 'boundary_reminder',
      deterministicOverride: false,
    };
  }

  // 1. Exam stress
  if (/\b(exam|exams|midterm|midterms|finals|final|test|tests|revision|quiz|grade|grades)\b/i.test(lower)) {
    return {
      reply: pickNonRepeating(
        [
          "Exam pressure can make your whole mind feel noisy at once. You don't have to master everything tonight—picking just one small topic for a 15-minute review and then taking a breather is plenty.",
          "It makes complete sense that exams are weighing on you right now. Focusing on one past-paper question at a time takes the edge off when everything feels urgent.",
        ],
        history
      ),
      signals: base.signals,
      urgent: false,
      topic: 'exam_stress',
      deterministicOverride: false,
    };
  }

  // 2. Academic pressure
  if (/\b(assignment|assignments|deadline|deadlines|workload|homework|paper|project|behind on|falling behind|class|classes|professor|academic)\b/i.test(lower)) {
    return {
      reply: pickNonRepeating(
        [
          "Juggling multiple deadlines at once is genuinely exhausting, and falling behind doesn't mean you're failing—it means your plate is overloaded. Starting with a tiny 10-minute outline for the nearest task is a solid first step.",
          "Academic pressure builds up fast when everything feels due at once. Take a slow breath—you can break one assignment into small pieces here or request an Academic Advising check-in via a Care Card anytime.",
        ],
        history
      ),
      signals: base.signals,
      urgent: false,
      topic: 'academic_pressure',
      deterministicOverride: false,
    };
  }

  // 3. Loneliness
  if (/\b(lonely|loneliness|alone|isolated|no friends|nobody cares|left out|homesick|miss home|by myself)\b/i.test(lower)) {
    return {
      reply: pickNonRepeating(
        [
          "Feeling lonely—especially on a busy campus where everyone looks settled—can really ache. I'm glad you said it out loud here, and there is zero pressure to pretend you're okay.",
          "It's completely understandable to feel disconnected even in crowded classes. Whenever you feel up to it, a low-pressure step like texting one familiar person or looking at Peer Pod options is always there for you.",
        ],
        history
      ),
      signals: { ...base.signals, withdrawal: Math.max(2, base.signals.withdrawal), sentiment: Math.min(-0.4, base.signals.sentiment) },
      urgent: false,
      topic: 'loneliness',
      deterministicOverride: false,
    };
  }

  // 4. Friendship problems
  if (/\b(friend|friends|friendship|roommate|bestie|argument|fight|fighting|ignored|ghosted|drama|conflict)\b/i.test(lower)) {
    return {
      reply: pickNonRepeating(
        [
          "Tension with someone you care about takes up a lot of emotional space. It's okay to pause and let the dust settle before deciding what you want to say.",
          "Friendship conflict hurts way more than people give it credit for. Take a quiet breather right now—you don't have to fix the whole situation tonight.",
        ],
        history
      ),
      signals: { ...base.signals, sentiment: Math.min(-0.3, base.signals.sentiment) },
      urgent: false,
      topic: 'friendship_problems',
      deterministicOverride: false,
    };
  }

  // 5. Family problems
  if (/\b(family|parents|mom|mother|dad|father|brother|sister|sibling|home life|expectations|relatives)\b/i.test(lower)) {
    return {
      reply: pickNonRepeating(
        [
          "Family stress can feel extra heavy when you're balancing school alongside expectations from home. You deserve calm space to catch your breath without trying to resolve everything today.",
          "Carrying family tension while keeping up with classes is a lot for one person. I'm right here if you just want a quiet place to let it out.",
        ],
        history
      ),
      signals: { ...base.signals, sentiment: Math.min(-0.3, base.signals.sentiment) },
      urgent: false,
      topic: 'family_problems',
      deterministicOverride: false,
    };
  }

  // 6. Sleep problems
  if (/\b(sleep|sleeping|insomnia|tired|exhausted|fatigue|up late|awake|nightmare|can'?t sleep|barely slept|3 ?am|4 ?am)\b/i.test(lower)) {
    return {
      reply: pickNonRepeating(
        [
          "Running on poor sleep makes every worry feel twice as loud. Try letting your shoulders drop and taking three slow 4-7-8 breaths—tonight doesn't have to be perfect.",
          "Being exhausted while still trying to get through the day is genuinely rough. Stepping away from bright screens and opening the Calm Toolkit for two minutes can help your body settle a little.",
        ],
        history
      ),
      signals: { ...base.signals, sleep_drift: Math.max(2, base.signals.sleep_drift) },
      urgent: false,
      topic: 'sleep_problems',
      deterministicOverride: false,
    };
  }

  // 7. Feeling sad
  if (/\b(sad|sadness|down|crying|cry|empty|upset|hurt|heartbroken|heavy|blue|numb|low|depressed)\b/i.test(lower)) {
    return {
      reply: pickNonRepeating(
        [
          "I'm really sorry things feel so heavy right now. You don't have to force yourself to be cheerful or explain everything neatly—just getting some water, taking a slow breath, and sitting quietly for a minute counts for a lot.",
          "Thank you for being honest about feeling so sad. I'm right here with you, and if talking to a real person would feel steadier right now, \"Talk to a human\" is always open one tap away.",
        ],
        history
      ),
      signals: { ...base.signals, sentiment: Math.min(-0.5, base.signals.sentiment) },
      urgent: false,
      topic: 'feeling_sad',
      deterministicOverride: false,
    };
  }

  // 8. General conversation / follow-ups (warm, grounded, never forcing a trailing question)
  if (base.intent === 'general_reflection') {
    return {
      reply: pickNonRepeating(
        [
          "I'm right here with you. Take a slow breath—there's no pressure to explain everything cleanly, and we can take things one step at a time whenever you're ready.",
          "I hear you. Carrying a lot on your own is tiring, so give yourself permission to pause for a minute. You can share whatever feels comfortable, or open Talk to a human anytime if you'd like extra support.",
          "Thank you for checking in. Even a brief pause to settle your breathing can help take a little weight off the day.",
        ],
        history
      ),
      signals: base.signals,
      urgent: false,
      topic: 'general_conversation',
      deterministicOverride: false,
    };
  }

  return {
    reply: base.reply,
    signals: base.signals,
    urgent: base.urgent,
    topic: base.intent,
    deterministicOverride: base.deterministicOverride,
  };
}
