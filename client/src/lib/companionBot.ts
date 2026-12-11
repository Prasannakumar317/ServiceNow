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

export function loadConversationHistory(): CompanionConversation[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CompanionConversation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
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
          "Exam pressure can make your whole brain feel noisy at once. You don't have to master everything tonight—which exam is coming up first, and what's one small topic in it we could tackle for 15 minutes?",
          "It makes complete sense that exams are weighing on you. When everything feels urgent, picking just one past-paper question or outline takes the edge off. How are you feeling about the exam that's closest?",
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
          "Juggling multiple deadlines at once is genuinely exhausting, and falling behind doesn't mean you're failing—it means your plate is overloaded. Which course or assignment feels heaviest right now?",
          "Academic pressure builds up fast when everything feels due at the same time. Would it help to break one assignment into three tiny steps together, or look at asking Academic Advising for a planning check-in?",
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
          "Feeling lonely—especially on a busy campus where everyone looks settled—can really ache. I'm really glad you said it out loud here. Has it been feeling heavier in the evenings, or has something changed recently?",
          "You're not strange for feeling isolated; a lot of students feel disconnected even in crowded classes. Would low-pressure connection feel better right now—like texting one familiar person or exploring a Peer Pod—or do you just want to talk about how this week has felt?",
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
          "Tension with a friend or roommate takes up so much emotional space because you care about the relationship. What happened—and are you feeling more hurt, frustrated, or unsure what to say next?",
          "Friendship bumps hurt way more than people admit. Sometimes taking a short breather before replying keeps things from spiraling. Do you want to vent about what they did, or bounce around a calm message you could send?",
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
          "Family stress can feel extra heavy because you're trying to balance your own wellbeing with people who matter to you (or who put big expectations on you). Is this about pressure from home, a disagreement, or feeling misunderstood?",
          "Carrying family tension while also keeping up with classes is a lot for one person. You don't have to fix everything between you all today—what's the part of the situation draining you the most right now?",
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
          "Running on poor sleep makes every worry feel twice as loud. Is your mind racing when you try to lie down, or are late-night deadlines keeping you up?",
          "I hear you—being exhausted while still trying to function is rough. Tonight doesn't have to be perfect; would you like to try a 2-minute 4-7-8 breathing reset in the Calm Toolkit, or talk through what's keeping your mind awake?",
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
          "I'm really sorry today feels so heavy. You don't have to force yourself to look cheerful or explain everything neatly—sometimes sadness just sits there. Did something specific set it off, or did it build up quietly over the last few days?",
          "Thank you for being honest about feeling low. On days like this, even small things—getting water, wrapping up in a blanket, or talking to someone safe—count as a lot. Would you like to keep chatting here, or would talking to a real human feel supportive right now?",
        ],
        history
      ),
      signals: { ...base.signals, sentiment: Math.min(-0.5, base.signals.sentiment) },
      urgent: false,
      topic: 'feeling_sad',
      deterministicOverride: false,
    };
  }

  // 8. General conversation / follow-ups
  if (base.intent === 'general_reflection') {
    return {
      reply: pickNonRepeating(
        [
          "I'm listening—tell me a bit more about how your day is going. Has something specific been on your mind, or are you just needing a quiet place to talk things out?",
          "Got you. Sometimes talking through even ordinary stuff helps clear mental clutter. What's taking up the most space in your head right now—school, people, rest, or something else?",
          "I'm right here with you. If you want, we can unpack whatever's happening step by step, or keep it light today. What sounds most helpful right now?",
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
