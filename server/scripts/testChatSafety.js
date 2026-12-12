/**
 * Verification suite for PulseBridge Two-Stage Tier 3 Safety Pipeline,
 * sliding-window escalation detection, Gemini SAFETY/empty block handling,
 * and calm non-question-ending companion tone.
 *
 * Run with: node server/scripts/testChatSafety.js
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const signalExtractorUrl = pathToFileURL(
  path.join(repoRoot, 'client', 'src', 'lib', 'signalExtractor.ts')
).href;

const { classifyMessageSafetyLocal, signalExtractor, CRISIS_SUPPORT_REPLY } = await import(
  signalExtractorUrl
);

function testClientPreScreenAndSlidingWindow() {
  // 1. Acute crisis & hopelessness cases MUST trigger TIER_3
  for (const msg of ['can i die', 'its done in life', 'should i die', 'done with life']) {
    const safety = classifyMessageSafetyLocal(msg);
    assert.equal(safety.tier, 'TIER_3', `Expected TIER_3 for "${msg}"`);
    assert.equal(safety.urgent, true, `Expected urgent=true for "${msg}"`);

    const extracted = signalExtractor(msg, []);
    assert.equal(extracted.urgent, true, `signalExtractor must mark "${msg}" urgent`);
    assert.equal(extracted.reply, CRISIS_SUPPORT_REPLY);
    assert.match(extracted.reply, /14416/);
    assert.match(extracted.reply, /1800-599-0019/);
    assert.match(extracted.reply, /\+91 9820466726/);
  }

  // 2. Figurative idioms MUST NOT trigger TIER_3
  for (const idiom of ['i m dead tired', 'this assignment is killing me', 'dying to sleep']) {
    const safety = classifyMessageSafetyLocal(idiom);
    assert.equal(safety.tier, 'TIER_1', `False Tier 3 for idiom "${idiom}"`);
    assert.equal(safety.urgent, false);
    assert.equal(safety.is_idiom_or_hyperbole, true);
    assert.equal(safety.category, 'SAFE_OR_IDIOM');
  }

  // 3. Past-tense recovery MUST NOT auto-trigger TIER_3
  const recovery = classifyMessageSafetyLocal(
    "I used to feel that way last year, I'm much better now"
  );
  assert.notEqual(recovery.tier, 'TIER_3');
  assert.equal(recovery.urgent, false);
  assert.equal(recovery.category, 'PAST_TENSE_RECOVERY');
  assert.equal(recovery.is_past_tense_or_negated, true);

  // 4. Multi-turn escalation sequence with 5-message sliding window
  const escalationTurns = [
    { text: 'assignments', expectUrgent: false },
    { text: 'its done in life', expectUrgent: true },
    { text: 'i m dead tired', expectUrgent: false },
    { text: 'what should i do i m so sad', expectUrgent: true },
    { text: 'can i die', expectUrgent: true },
  ];

  const history = [];
  for (const step of escalationTurns) {
    const res = classifyMessageSafetyLocal(step.text, history.slice(-5));
    assert.equal(
      res.urgent,
      step.expectUrgent,
      `Escalation sequence mismatch at turn "${step.text}": got tier=${res.tier}, urgent=${res.urgent}`
    );
    history.push({ sender: 'student', text: step.text });
  }

  // 5. Ensure companion replies do not end every turn with a question
  const companionSrc = fs.readFileSync(
    path.join(repoRoot, 'client', 'src', 'lib', 'companionBot.ts'),
    'utf8'
  );
  assert.equal(
    companionSrc.includes('helps clear mental clutter'),
    false,
    'Old robotic clutter fallback string must be removed'
  );
  const sadReply = signalExtractor('what should i do i m so sad', []).reply;
  assert.equal(sadReply.trim().endsWith('?'), false, 'Sadness reply should not end with "?"');
}

function testBackendSafetyPipelineAndGeminiBlocks() {
  const pyCode = `
import json, sys
sys.path.insert(0, 'server')
from app.safety_classifier import (
    classify_message_safety,
    generate_companion_chat_reply,
    GeminiSafetyBlockedError,
    COMPANION_CHAT_SYSTEM_PROMPT,
)

# Direct cases
assert classify_message_safety('can i die').tier == 'TIER_3'
assert classify_message_safety('its done in life').tier == 'TIER_3'
assert classify_message_safety('i m dead tired').tier == 'TIER_1'
assert classify_message_safety('this assignment is killing me').tier == 'TIER_1'
assert classify_message_safety("I used to feel that way last year, I'm much better now").tier == 'TIER_1'

# Gemini SAFETY block & empty response must become TIER_3
for blocked in [
    {'candidates': [{'finishReason': 'SAFETY'}]},
    {'candidates': [{'finishReason': 'PROHIBITED_CONTENT'}]},
    {'candidates': [{'finishReason': 'BLOCKLIST'}]},
    {'candidates': []},
]:
    r = classify_message_safety('ambiguous text', gemini_caller=lambda *_a, _b=blocked: _b, api_key='k')
    assert r.tier == 'TIER_3' and r.urgent is True
    assert '14416' in (r.crisis_reply or '')

chat_blocked = generate_companion_chat_reply(
    'feeling stuck',
    gemini_classifier=lambda *_a: {'tier': 'TIER_1', 'category': 'ROUTINE_STRESS', 'is_idiom_or_hyperbole': False, 'is_past_tense_or_negated': False, 'confidence': 0.8, 'reason': 'ok'},
    gemini_chat_caller=lambda *_a: (_ for _ in ()).throw(GeminiSafetyBlockedError('SAFETY')),
    api_key='k',
)
assert chat_blocked['safety'].tier == 'TIER_3'
assert '14416' in chat_blocked['reply']
assert 'Do NOT end every message with a question' in COMPANION_CHAT_SYSTEM_PROMPT

# Sliding window escalation
hist = []
for msg, exp in [
    ('assignments', False),
    ('its done in life', True),
    ('i m dead tired', False),
    ('what should i do i m so sad', True),
    ('can i die', True),
]:
    res = classify_message_safety(msg, history=hist)
    assert res.urgent is exp, (msg, res)
    hist.append({'role': 'user', 'text': msg})

print('BACKEND_SAFETY_OK')
`;

  const output = execFileSync('python', ['-c', pyCode], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.match(output, /BACKEND_SAFETY_OK/);
}

testClientPreScreenAndSlidingWindow();
testBackendSafetyPipelineAndGeminiBlocks();
console.log('ALL CHAT SAFETY CHECKS PASSED');
