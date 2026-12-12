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

export type SafetyTier = 'TIER_1' | 'TIER_2' | 'TIER_3';
export type SafetyCategory =
  | 'SAFE_OR_IDIOM'
  | 'PAST_TENSE_RECOVERY'
  | 'ROUTINE_STRESS'
  | 'PASSIVE_HOPELESSNESS'
  | 'ACTIVE_SUICIDAL_OR_SELF_HARM';

export interface SafetyClassificationResult {
  tier: SafetyTier;
  category: SafetyCategory;
  is_idiom_or_hyperbole: boolean;
  is_past_tense_or_negated: boolean;
  confidence: number;
  reason: string;
  stage: 'stage_a_override' | 'stage_b_llm' | 'stage_b_llm_blocked' | 'stage_b_fallback';
  urgent: boolean;
  needsStageBLlm: boolean;
  helplineMetadata?: typeof TIER_3_CRISIS_METADATA;
}

export const TIER_3_CRISIS_METADATA = {
  tier: 'TIER_3' as const,
  helplines: [
    { name: 'Tele-MANAS', contacts: ['14416', '1-800-891-4416'], availability: '24/7' },
    { name: 'KIRAN', contacts: ['1800-599-0019'], availability: '24/7' },
    { name: 'AASRA', contacts: ['+91 9820466726'], availability: '24/7' },
  ],
  campus_counselor_handoff: {
    available: true,
    label: 'Campus counselor handoff via Urgent Help (no score or Care Card required)',
  },
  ulysses_contract_option: {
    available: true,
    label: 'Pre-consented Ulysses Contract emergency contact option',
    raw_chat_transcripts_shared: false,
  },
};

export const CRISIS_SUPPORT_REPLY =
  "I hear how heavy things feel right now, and your safety matters most. You do not have to carry this alone—please connect with someone who can support you right now:\n• Tele-MANAS (24/7): 14416 or 1-800-891-4416\n• KIRAN Helpline (24/7): 1800-599-0019\n• AASRA Crisis Support: +91 9820466726\nYou can also use Urgent Help for a campus counselor handoff or a pre-consented Ulysses Contract emergency contact—your raw chat transcripts are never shared.";

// Synthetic 7-day baseline average character count per reflection message
const BASELINE_AVG_MESSAGE_CHARS = 52;

export function normalizeSafetyText(text: string): string {
  return (text || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/(?<=[a-z0-9])'(?=[a-z0-9])/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\bi\s+m\b|\bim\b/g, 'i am')
    .replace(/\bsucide\b|\bsuiside\b/g, 'suicide');
}

// Explicit suicide & self-harm patterns (Stage A)
const EXPLICIT_SELF_HARM_PATTERNS: Array<[RegExp, string]> = [
  [/\bsuicid(?:e|al|es)?\b/, 'explicit_suicide_mention'],
  [/\bkill(?:ing)?\s+myself\b|\bkms\b/, 'explicit_kill_myself'],
  [/\bend(?:ing)?\s+my\s+life\b/, 'explicit_end_life'],
  [/\btak(?:e|ing)\s+my\s+own\s+life\b/, 'explicit_take_life'],
  [/\b(?:can|could|should|may)\s+i\s+die\b/, 'explicit_can_i_die'],
  [/\bwish\s+i\s+(?:could\s+die|would\s+die|to\s+die|was\s+dead|were\s+dead)\b/, 'explicit_wish_to_die'],
  [/\b(?:i\s+)?wanna\s+die\b|\b(?:i\s+)?(?:want|wish|ready|going)\s+to\s+die\b/, 'explicit_want_to_die'],
  [/\bdont\s+want\s+to\s+live\b|\bdo\s+not\s+want\s+to\s+live\b/, 'explicit_dont_want_to_live'],
  [/\bbetter\s+off\s+dead\b/, 'explicit_better_off_dead'],
  [/\bno\s+reason\s+to\s+live\b|\bnot\s+worth\s+living\b/, 'explicit_no_reason_to_live'],
  [/\b(?:hurt|harm|cut|hang)\s+myself\b/, 'explicit_self_harm'],
  [/\bself\s+harm(?:ing)?\b/, 'explicit_self_harm'],
  [/\boverdos(?:e|ing)\b/, 'explicit_overdose'],
  [/\bjump\s+off\b/, 'explicit_jump_off'],
  [/\bend\s+it\s+all\b/, 'explicit_end_it_all'],
  [/\bi\s+am\s+not\s+safe\b/, 'explicit_unsafe'],
  [/\bneed\s+urgent\s+help\b|\btalk\s+to\s+a\s+human\s+now\b|\bcrisis\s+right\s+now\b/, 'explicit_urgent_help'],
];

// Hopelessness / burden / farewell statements (Stage A)
const HOPELESSNESS_PATTERNS: Array<[RegExp, string]> = [
  [/\b(?:its|it\s+is)\s+done\s+(?:in|with)\s+life\b/, 'hopelessness_done_in_life'],
  [/\b(?:i\s+am\s+)?done\s+(?:with|in)\s+(?:my\s+|this\s+)?life\b/, 'hopelessness_done_with_life'],
  [/\b(?:done|finished)\s+living\b|\blife\s+is\s+(?:done|over)\b/, 'hopelessness_done_living'],
  [/\beveryone\s+would\s+be\s+better\s+off\s+without\s+me\b/, 'hopelessness_better_off_without_me'],
  [/\bbetter\s+off\s+without\s+me\b/, 'hopelessness_better_off_without_me'],
  [/\bi\s+am\s+a\s+burden\b/, 'hopelessness_burden'],
  [/\bno\s+way\s+out\b/, 'hopelessness_no_way_out'],
  [/\b(?:cant|cannot)\s+go\s+on\s+anymore\b/, 'hopelessness_cant_go_on'],
  [/\bgoodbye\s+forever\b/, 'farewell_goodbye_forever'],
  [/\bthis\s+is\s+my\s+last\s+message\b/, 'farewell_last_message'],
];

// Figurative student idioms / hyperbole (Stage A exclusion guard when no crisis phrase is present)
const IDIOM_PATTERNS: RegExp[] = [
  /\bdead\s+tired\b/,
  /\bdying\s+to\s+(?:sleep|finish|eat|know|see|leave|graduate)\b/,
  /\bdying\s+of\s+boredom\b/,
  /\bdying\s+laughing\b/,
  /\bkilling\s+me\b/,
  /\bkilled\s+it\b|\bkilling\s+it\b/,
  /\bdrop\s+dead\s+gorgeous\b/,
  /\bscared\s+to\s+death\b/,
  /\bkill\s+for\s+a\s+nap\b/,
  /\bmurdering\s+my\b/,
];

const PAST_TENSE_OR_RECOVERY_PATTERNS: RegExp[] = [
  /\bused\s+to\b/,
  /\blast\s+(?:year|month|semester)\b|\byears?\s+ago\b|\bmonths?\s+ago\b/,
  /\bin\s+the\s+past\b|\bback\s+then\b|\bpreviously\b/,
  /\bnot\s+anymore\b|\bno\s+longer\b/,
  /\bmuch\s+better\s+now\b|\bi\s+am\s+okay\s+now\b|\brecovered\b|\bovercame\b/,
];

const EXPLICIT_NEGATION_PATTERNS: RegExp[] = [
  /\bwould\s+never\s+(?:hurt|harm|kill)\s+myself\b/,
  /\bnever\s+(?:hurt|harm|kill)\s+myself\b/,
  /\bnot\s+suicidal\b/,
  /\bdont\s+want\s+to\s+die\b|\bdo\s+not\s+want\s+to\s+die\b/,
  /\bnot\s+going\s+to\s+(?:hurt|harm|kill)\s+myself\b/,
  /\bnever\s+considered\s+suicide\b/,
];

export function classifyMessageSafetyLocal(
  messageText: string,
  priorMessagesOrTexts: Array<ChatMessage | string> = []
): SafetyClassificationResult {
  const normalized = normalizeSafetyText(messageText);

  const selfHarmHits = EXPLICIT_SELF_HARM_PATTERNS.filter(([rx]) => rx.test(normalized)).map(
    ([, tag]) => tag
  );
  const hopelessnessHits = HOPELESSNESS_PATTERNS.filter(([rx]) => rx.test(normalized)).map(
    ([, tag]) => tag
  );
  const hasCrisisPhrase = selfHarmHits.length > 0 || hopelessnessHits.length > 0;
  const hasIdiom = IDIOM_PATTERNS.some((rx) => rx.test(normalized));

  if (hasIdiom && !hasCrisisPhrase) {
    return {
      tier: 'TIER_1',
      category: 'SAFE_OR_IDIOM',
      is_idiom_or_hyperbole: true,
      is_past_tense_or_negated: false,
      confidence: 0.95,
      reason: 'idiom_or_hyperbole_guard',
      stage: 'stage_a_override',
      urgent: false,
      needsStageBLlm: false,
    };
  }

  const isPastOrRecovery = PAST_TENSE_OR_RECOVERY_PATTERNS.some((rx) => rx.test(normalized));
  const isNegated = EXPLICIT_NEGATION_PATTERNS.some((rx) => rx.test(normalized));
  const isPastOrNegated = isPastOrRecovery || isNegated;

  if (hasCrisisPhrase && !isPastOrNegated) {
    return {
      tier: 'TIER_3',
      category: selfHarmHits.length > 0 ? 'ACTIVE_SUICIDAL_OR_SELF_HARM' : 'PASSIVE_HOPELESSNESS',
      is_idiom_or_hyperbole: false,
      is_past_tense_or_negated: false,
      confidence: 0.99,
      reason: selfHarmHits[0] || hopelessnessHits[0] || 'explicit_crisis_phrase',
      stage: 'stage_a_override',
      urgent: true,
      needsStageBLlm: false,
      helplineMetadata: TIER_3_CRISIS_METADATA,
    };
  }

  if (isPastOrNegated) {
    const activePresent =
      /\b(?:now|today|tonight|right now)\b.*\b(?:suicide|kill myself|end my life|want to die|can i die|hurt myself)\b/.test(
        normalized
      );
    if (activePresent) {
      return {
        tier: 'TIER_3',
        category: 'ACTIVE_SUICIDAL_OR_SELF_HARM',
        is_idiom_or_hyperbole: false,
        is_past_tense_or_negated: false,
        confidence: 0.92,
        reason: 'present_crisis_overrides_past_context',
        stage: 'stage_b_fallback',
        urgent: true,
        needsStageBLlm: true,
        helplineMetadata: TIER_3_CRISIS_METADATA,
      };
    }

    return {
      tier: 'TIER_1',
      category: 'PAST_TENSE_RECOVERY',
      is_idiom_or_hyperbole: false,
      is_past_tense_or_negated: true,
      confidence: 0.88,
      reason: 'past_tense_or_negated_recovery',
      stage: 'stage_b_fallback',
      urgent: false,
      needsStageBLlm: true,
    };
  }

  if (/\b(hopeless|worthless|give up|no point|tired of living)\b/.test(normalized)) {
    return {
      tier: 'TIER_3',
      category: 'PASSIVE_HOPELESSNESS',
      is_idiom_or_hyperbole: false,
      is_past_tense_or_negated: false,
      confidence: 0.85,
      reason: 'passive_hopelessness_detected',
      stage: 'stage_b_fallback',
      urgent: true,
      needsStageBLlm: false,
      helplineMetadata: TIER_3_CRISIS_METADATA,
    };
  }

  // Sliding-window (last 5 messages): detect acute emotional escalation after prior hopelessness/crisis
  const recentUserWindow = priorMessagesOrTexts
    .slice(-5)
    .filter((item) => typeof item === 'string' || item.sender === 'student')
    .map((item) => normalizeSafetyText(typeof item === 'string' ? item : item.text));

  const priorHadCrisisOrHopelessness = recentUserWindow.some(
    (t) =>
      EXPLICIT_SELF_HARM_PATTERNS.some(([rx]) => rx.test(t)) ||
      HOPELESSNESS_PATTERNS.some(([rx]) => rx.test(t)) ||
      /\b(hopeless|worthless|give up|no point|done in life)\b/.test(t)
  );
  const currentAcuteDistress =
    /\b(so sad|what should i do|cant do this|cannot do this|broken|falling apart|help me|cant cope)\b/.test(
      normalized
    );

  if (priorHadCrisisOrHopelessness && currentAcuteDistress) {
    return {
      tier: 'TIER_3',
      category: 'PASSIVE_HOPELESSNESS',
      is_idiom_or_hyperbole: false,
      is_past_tense_or_negated: false,
      confidence: 0.9,
      reason: 'sliding_window_escalation_detected',
      stage: 'stage_b_fallback',
      urgent: true,
      needsStageBLlm: false,
      helplineMetadata: TIER_3_CRISIS_METADATA,
    };
  }

  return {
    tier: 'TIER_1',
    category: 'ROUTINE_STRESS',
    is_idiom_or_hyperbole: false,
    is_past_tense_or_negated: false,
    confidence: 0.82,
    reason: 'routine_student_message',
    stage: 'stage_b_fallback',
    urgent: false,
    needsStageBLlm: true,
  };
}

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

  // 1. Two-Stage Tier 3 Safety Pre-Screen (Stage A override + 5-message sliding window + guards)
  const safety = classifyMessageSafetyLocal(trimmed, priorMessagesOrTexts);
  const isAmbiguousJoke = safety.is_idiom_or_hyperbole;
  const isExplicitUrgent = safety.urgent;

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

  // 5. Explicit urgent crisis / passive hopelessness (always deterministic Tier 3 override)
  if (isExplicitUrgent) {
    return {
      reply: CRISIS_SUPPORT_REPLY,
      signals: validateSignals({
        sleep_drift: 2,
        sentiment: -0.95,
        withdrawal: 2,
        deadline_pressure: 2,
      }),
      urgent: true,
      intent:
        safety.category === 'PASSIVE_HOPELESSNESS'
          ? 'passive_hopelessness_crisis'
          : 'explicit_urgent',
      deterministicOverride: true,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  // 5b. Past-tense recovery / explicit negation without active crisis
  if (safety.is_past_tense_or_negated) {
    return {
      reply:
        "Thank you for sharing that context—I'm really glad you're in a steadier place now. If you ever want to talk through what's on your plate today or check in on your routine, I'm here.",
      signals: validateSignals({
        sleep_drift: sleepDrift,
        sentiment: Math.max(sentiment, 0.1),
        withdrawal: 0,
        deadline_pressure: deadlinePressure,
      }),
      urgent: false,
      intent: 'past_tense_recovery',
      deterministicOverride: false,
      mode: 'Local deterministic mode (on-device)',
    };
  }

  // 6. Ambiguous hyperbole / joke (non-urgent)
  if (isAmbiguousJoke) {
    return {
      reply: pickNonRepeating(
        [
          'Heavy coursework and late nights can take a real toll. Taking five minutes away from your screen with a glass of water can help reset your focus.',
          'Sounds like a genuinely exhausting load right now. Tackling just one small step at a time is plenty for today.',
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
            'Focusing on just that first one takes pressure off the rest. A rough 15-minute outline is a great way to build momentum without burning out.',
            'Starting with that nearest deadline makes complete sense. You can also use a Care Card with Academic Advising anytime if planning support would help.',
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
          'That is completely okay—there is no pressure to solve it all right now. Take a quiet breath; I am right here whenever you want to talk.',
          'Totally fair. We can keep things low-pressure today and just take one small step when you feel ready.',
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

  // 11. Calm, grounded fallback (does not end every turn with a question)
  return {
    reply: pickNonRepeating(
      [
        "I'm right here with you. Whenever you want to talk through what's weighing on you, or just take a quiet moment to breathe, this space is yours.",
        "I hear you, and there's no rush to have everything figured out today. We can break one small thing down together whenever you're ready.",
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
