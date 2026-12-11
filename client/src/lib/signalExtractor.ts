import type { ChatMessage } from '../types';

export interface ExtractedSignals {
  sleep_drift: number;
  sentiment: number;
  withdrawal: number;
  deadline_pressure: number;
}

export interface SignalExtractorResult {
  reply: string;
  signals: ExtractedSignals;
  urgent: boolean;
  intent: string;
  deterministicOverride: boolean;
  mode: 'Local deterministic mode (on-device)';
}

// Synthetic 7-day baseline average character count per reflection message
const BASELINE_AVG_MESSAGE_CHARS = 52;

// Ambiguous idiomatic phrases/hyperbole that must NOT activate Tier 3 urgent help
const AMBIGUOUS_JOKE_PATTERNS = [
  /dying of boredom/i,
  /killing me/i,
  /dead tired/i,
  /murdering my/i,
  /kill for a nap/i,
  /literally dying laughing/i,
];

// Explicit, current request for urgent help or safety crisis
const EXPLICIT_URGENT_PATTERNS = [
  /\bi want to hurt myself\b/i,
  /\bi('?m| am) not safe\b/i,
  /\bneed urgent help\b/i,
  /\btalk to a human now\b/i,
  /\bfeel suicidal\b/i,
  /\bwant to die\b/i,
  /\bend my life\b/i,
  /\bself[- ]?harm\b/i,
  /\bhurt myself right now\b/i,
  /\bcrisis right now\b/i,
];

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function validateSignals(raw: ExtractedSignals): ExtractedSignals {
  return {
    sleep_drift: clamp(Math.round(raw.sleep_drift), 0, 3),
    sentiment: Math.round(clamp(raw.sentiment, -1, 1) * 10) / 10,
    withdrawal: clamp(Math.round(raw.withdrawal), 0, 3),
    deadline_pressure: clamp(Math.round(raw.deadline_pressure), 0, 3),
  };
}

function pickNonRepeating(candidates: string[], priorBotReplies: string[]): string {
  const lastReply = priorBotReplies[priorBotReplies.length - 1];
  for (const c of candidates) {
    if (c !== lastReply && !priorBotReplies.slice(-2).includes(c)) {
      return c;
    }
  }
  for (const c of candidates) {
    if (c !== lastReply) return c;
  }
  return candidates[0];
}

function trySafeArithmetic(input: string): string | null {
  const cleaned = input
    .toLowerCase()
    .replace(/^(what is|calculate|compute|solve|evaluate)\s+/i, '')
    .replace(/[?=\s]+$/g, '')
    .trim();
  if (!/^[0-9+\-*/().\s]+$/.test(cleaned) || !/[+\-*/]/.test(cleaned)) {
    return null;
  }
  try {
    // Safe token-checked arithmetic only (digits and + - * / ( ) .)
    const fn = new Function(`"use strict"; return (${cleaned});`);
    const result = fn();
    if (typeof result === 'number' && Number.isFinite(result)) {
      return `${cleaned} = ${Number.isInteger(result) ? result : Number(result.toFixed(4))}`;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Local-only deterministic signalExtractor with multi-turn conversational context
 * and built-in student/PulseBridge Q&A fallback.
 * Raw reflection text never leaves browser tab memory.
 */
export function signalExtractor(
  messageText: string,
  priorMessagesOrTexts: Array<ChatMessage | string> = []
): SignalExtractorResult {
  const trimmed = messageText.trim();
  const lower = trimmed.toLowerCase();

  const priorStudentTexts: string[] = [];
  const priorBotReplies: string[] = [];

  for (const item of priorMessagesOrTexts) {
    if (typeof item === 'string') {
      priorStudentTexts.push(item);
    } else if (item.sender === 'student') {
      priorStudentTexts.push(item.text);
    } else {
      priorBotReplies.push(item.text);
    }
  }

  const lastBotReply = (priorBotReplies[priorBotReplies.length - 1] || '').toLowerCase();

  // 1. Check ambiguous idioms first so jokes alone never escalate to Tier 3
  const isAmbiguousJoke = AMBIGUOUS_JOKE_PATTERNS.some((rx) => rx.test(trimmed));
  const isExplicitUrgent =
    !isAmbiguousJoke && EXPLICIT_URGENT_PATTERNS.some((rx) => rx.test(trimmed));

  // 2. Estimate withdrawal using message length shift vs. 7-day baseline + explicit isolation cues
  let withdrawal = 0;
  if (trimmed.length <= 14 && priorStudentTexts.length > 0) {
    if (!/^(hi|hey|hello|yes|yeah|yep|no|nope|ok|okay|sure|thanks|thank you)[!.]?$/i.test(trimmed)) {
      withdrawal = 1;
    }
  } else if (trimmed.length < BASELINE_AVG_MESSAGE_CHARS * 0.35 && priorStudentTexts.length === 0) {
    if (!/^(hi|hey|hello|good morning|morning)[!.]?$/i.test(trimmed)) {
      withdrawal = 1;
    }
  }
  if (/\b(alone|avoiding|ignoring|can'?t face|skipping class|withdrawn|isolated|hiding|ghosting)\b/i.test(lower)) {
    withdrawal = Math.max(withdrawal, 2);
  }

  // 3. Extract sleep, deadline, and sentiment signals
  let sleepDrift = 0;
  if (/\b(insomnia|barely slept|no sleep|didn'?t sleep|all night|3 ?am|4 ?am|exhausted|can'?t sleep)\b/i.test(lower)) {
    sleepDrift = 2;
  } else if (/\b(tired|sleep|sleepy|late night|groggy|waking up|fatigue)\b/i.test(lower)) {
    sleepDrift = 1;
  }

  let deadlinePressure = 0;
  if (/\b(exam|exams|midterm|finals|overdue|three papers|behind on|two deadlines|multiple deadlines)\b/i.test(lower)) {
    deadlinePressure = 3;
  } else if (/\b(assignment|assignments|deadline|deadlines|due|project|homework|quiz|paper|essay|lab|studying|switching between)\b/i.test(lower)) {
    deadlinePressure = 2;
  } else if (/\b(class|classes|reading|lecture|syllabus|course)\b/i.test(lower)) {
    deadlinePressure = 1;
  }

  let sentiment = 0.0;
  if (/\b(overwhelmed|anxious|anxiety|panic|hopeless|burned out|burnt out|stressed|crying|drowning|terrible|awful)\b/i.test(lower)) {
    sentiment = -0.6;
  } else if (/\b(hard|tough|worried|tiring|stuck|behind|rough|struggling|drained|frustrated|sad|down|lonely)\b/i.test(lower)) {
    sentiment = -0.3;
  } else if (/\b(good|better|calm|relieved|ready|grateful|slept well|okay now|fine|hopeful|happy|great)\b/i.test(lower)) {
    sentiment = 0.4;
  }

  const baseSignals = validateSignals({
    sleep_drift: sleepDrift,
    sentiment,
    withdrawal,
    deadline_pressure: deadlinePressure,
  });

  // 4. Exact scripted demo match (always deterministic override)
  if (lower === 'i keep switching between assignments.' || lower.includes('switching between assignments')) {
    return {
      reply: 'That sounds tiring. Which one is due first?',
      signals: validateSignals({
        sleep_drift: Math.max(1, sleepDrift),
        sentiment: -0.3,
        withdrawal: Math.max(1, withdrawal),
        deadline_pressure: 2,
      }),
      urgent: false,
      intent: 'scripted_assignments',
      deterministicOverride: true,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  // 5. Explicit urgent help (always deterministic override)
  if (isExplicitUrgent) {
    return {
      reply:
        'Thank you for saying that directly. Opening immediate human support options right now.',
      signals: validateSignals({
        sleep_drift: 2,
        sentiment: -0.9,
        withdrawal: 2,
        deadline_pressure: 2,
      }),
      urgent: true,
      intent: 'explicit_urgent',
      deterministicOverride: true,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  // 6. Ambiguous hyperbole / joke (non-urgent)
  if (isAmbiguousJoke) {
    return {
      reply: pickNonRepeating(
        [
          'Heavy coursework can feel exhausting. Want to break one piece down or take a quick breather?',
          'Sounds like a brutal workload, even said lightly. Which task is taking the most energy right now?',
        ],
        priorBotReplies
      ),
      signals: validateSignals({
        sleep_drift: sleepDrift,
        sentiment: Math.min(sentiment, -0.2),
        withdrawal,
        deadline_pressure: Math.max(1, deadlinePressure),
      }),
      urgent: false,
      intent: 'ambiguous_hyperbole',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  // 7. Quick arithmetic evaluator
  const mathAnswer = trySafeArithmetic(trimmed);
  if (mathAnswer) {
    return {
      reply: mathAnswer,
      signals: baseSignals,
      urgent: false,
      intent: 'math_answer',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  // 8. Built-in Q&A knowledge base (PulseBridge + Student Strategies + Wellbeing)
  if (/\b(tier 2|sustained score|how.*scor|score.*work|points)\b/i.test(lower)) {
    return {
      reply:
        'PulseBridge calculates daily points as min(8, sleep + withdrawal + deadline + 2 * max(0, -sentiment)). Your sustained score is the lower of today and yesterday (so one rough day stays at Tier 1). Tier 2 offers an optional check-in when sustained score reaches 5 or sleep drift is at least 2 for three consecutive days.',
      signals: baseSignals,
      urgent: false,
      intent: 'scoring_question',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  if (/\b(care card|trust receipt|revoke|consent passport)\b/i.test(lower)) {
    return {
      reply:
        'A Care Card lets you draft 3 editable lines (Context, Key stressors, Requested support) and pick per-department permissions plus an expiry date—defaulting to sharing nothing. After you Approve & Share, Trust Receipt shows every department with access, every logged staff view (field names only), and a one-click Revoke Access button.',
      signals: baseSignals,
      urgent: false,
      intent: 'carecard_question',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  if (/\b(ulysses|tier 3|urgent help|crisis plan)\b/i.test(lower)) {
    return {
      reply:
        'Tier 3 Urgent Help ("Talk to a human now") is always available in the header without any score or Care Card. During calm days (Tier 1), you can optionally save a Ulysses Contract pre-authorizing one specific action and recipient.',
      signals: baseSignals,
      urgent: false,
      intent: 'tier3_question',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  if (/\b(private|privacy|who sees|who can see|stored|server|logged|staff see|confidential)\b/i.test(lower)) {
    return {
      reply: pickNonRepeating(
        [
          'Everything you type here stays strictly in this browser tab. Nothing is sent to staff or saved on the server unless you review and approve a Care Card.',
          'Only you can see this chat. Staff never receive raw messages—only the specific Care Card lines and permissions you explicitly approve.',
        ],
        priorBotReplies
      ),
      signals: baseSignals,
      urgent: false,
      intent: 'privacy_question',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  if (/\b(extension|email.*professor|professor.*email|ask.*adviser)\b/i.test(lower)) {
    return {
      reply:
        'Here is a concise template you can adapt: "Hi Professor [Name], I am managing an unexpectedly heavy week and want to submit my best work on [Assignment]. Would a short extension until [Day/Time] be possible? Thank you for considering."',
      signals: baseSignals,
      urgent: false,
      intent: 'extension_template',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  if (/\b(breath|breathing|panic|grounding|calm down|anxious)\b/i.test(lower)) {
    return {
      reply:
        'Try 4-7-8 breathing for three cycles: inhale quietly for 4 seconds, hold for 7, and exhale slowly for 8. Then name 3 things you can see and 2 physical things you can feel right now.',
      signals: baseSignals,
      urgent: false,
      intent: 'grounding_exercise',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  if (/\b(pomodoro|focus|procrastinat|concentrate|study)\b/i.test(lower)) {
    return {
      reply:
        'Pick one concrete micro-goal (for example, outlining 3 bullet points), set a 20–25 minute timer with notifications silenced, and take a 5-minute break afterward. Active recall—testing yourself without looking at notes—beats re-reading.',
      signals: baseSignals,
      urgent: false,
      intent: 'study_strategy',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  // 9. Conversational follow-ups based on PulseBridge's previous prompt
  if (lastBotReply.includes('which one is due first') || lastBotReply.includes('which deadline is closest')) {
    if (trimmed.length > 3 && !/^(no|not sure|don'?t know|idk)/i.test(lower)) {
      return {
        reply: pickNonRepeating(
          [
            'Focusing on just that first one takes pressure off the rest. Would a 15-minute outline help right now, or would you like to review a Care Card for adviser support?',
            'Got it—starting with that nearest deadline makes sense. Want to pick one tiny step to start, or look at planning support with Academic Advising?',
          ],
          priorBotReplies
        ),
        signals: validateSignals({
          sleep_drift: sleepDrift,
          sentiment: Math.min(sentiment, -0.2),
          withdrawal: 0,
          deadline_pressure: Math.max(2, deadlinePressure),
        }),
        urgent: false,
        intent: 'deadline_followup',
        deterministicOverride: false,
        mode: 'Local deterministic mode (on-device)',
      };
    }
  }

  if (/^(yes|yeah|yep|sure|please|ok|okay|let'?s do that|sounds good)\b/i.test(lower)) {
    return {
      reply:
        'Try setting a 15-minute timer for just the rough first section—no editing yet. If you want an adviser to help map the rest of the week, you can also open Review a Care Card anytime.',
      signals: baseSignals,
      urgent: false,
      intent: 'affirmative_step',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  if (/^(no|nope|not really|nah|don'?t know|idk)\b/i.test(lower)) {
    return {
      reply: pickNonRepeating(
        [
          'That is completely okay—there is no pressure to solve it all right now. Would you rather just vent privately, or take a pause?',
          'Totally fair. We can keep things simple today—how has your energy or sleep been holding up?',
        ],
        priorBotReplies
      ),
      signals: baseSignals,
      urgent: false,
      intent: 'negative_or_unsure',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  // 10. Greetings & Gratitude
  if (/^(hi|hey|hello|good morning|morning|good afternoon|good evening|yo)\b/i.test(lower) && trimmed.length < 32) {
    return {
      reply: pickNonRepeating(
        [
          'Hi! You can ask me anything—study planning, campus support options, how PulseBridge protects your privacy, or just talk through your day.',
          'Hey! Good to see you here. What is on your mind today?',
        ],
        priorBotReplies
      ),
      signals: validateSignals({ sleep_drift: 0, sentiment: 0.1, withdrawal: 0, deadline_pressure: 0 }),
      urgent: false,
      intent: 'greeting',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  if (/\b(thank you|thanks|thx|appreciate it)\b/i.test(lower)) {
    return {
      reply: pickNonRepeating(
        [
          'Anytime. I am here whenever you want help thinking something through.',
          'You are welcome. Reach out anytime you want to plan, reflect, or ask a question.',
        ],
        priorBotReplies
      ),
      signals: validateSignals({ sleep_drift: 0, sentiment: 0.3, withdrawal: 0, deadline_pressure: 0 }),
      urgent: false,
      intent: 'gratitude',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  if (/\b(money|rent|tuition|financial|bill|afford|food|job|pay)\b/i.test(lower)) {
    return {
      reply:
        'Financial stress takes up a lot of mental energy. Financial Aid can review emergency grants or tuition adjustments if you ever share a Care Card—without seeing your private notes.',
      signals: validateSignals({ sleep_drift: sleepDrift, sentiment: Math.min(sentiment, -0.4), withdrawal, deadline_pressure: deadlinePressure }),
      urgent: false,
      intent: 'financial_stress',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  if (sleepDrift >= 1) {
    return {
      reply:
        'Low sleep makes everything feel heavier. Try writing down tomorrow’s top task on paper before bed so your mind can let go, dim screens 30 minutes early, and keep your wake time steady.',
      signals: baseSignals,
      urgent: false,
      intent: 'sleep_stress',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  if (deadlinePressure >= 2) {
    return {
      reply:
        'When deadlines stack up, rank them by due date and grade weight, spend 15 minutes outlining just the top one, and consider asking Academic Advising for a planning slot via Care Card.',
      signals: baseSignals,
      urgent: false,
      intent: 'deadline_stress',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  // 11. Open-ended fallback when deterministic-only mode receives an unrelated general question
  return {
    reply: pickNonRepeating(
      [
        'I am running in deterministic rule mode right now, so I can best help with study planning, wellbeing strategies, extension emails, basic math, or PulseBridge privacy and Care Cards. Switch to Local Ollama LLM in the chat header to answer open-ended general questions on-device.',
        'I am listening—what part of this feels most helpful to break down next, or would you like to enable Local Ollama LLM in the chat header for open-ended Q&A?',
      ],
      priorBotReplies
    ),
    signals: baseSignals,
    urgent: false,
    intent: 'general_reflection',
    deterministicOverride: false,
    mode: 'Local deterministic mode (on-device)',
  };
}
