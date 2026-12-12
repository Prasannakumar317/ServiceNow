import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  History,
  LifeBuoy,
  Lock,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  COMPANION_SUGGESTED_QUESTIONS,
  createWelcomeMessage,
  generateCompanionReply,
  loadConversationHistory,
  saveConversationHistory,
} from '../lib/companionBot';
import {
  classifySafetyWithLocalLlm,
  type LocalLlmStatus,
  probeLocalLlm,
  streamLocalLlmReply,
} from '../lib/localLlm';
import {
  classifyMessageSafetyLocal,
  CRISIS_SUPPORT_REPLY,
  type ExtractedSignals,
} from '../lib/signalExtractor';
import type { ChatMessage, CompanionConversation, SessionInfo } from '../types';

interface AICompanionPageProps {
  session: SessionInfo;
  selectedDay: number;
  enableLocalLlmSetting: boolean;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
  onOpenCareCard: () => void;
  onOpenUrgentHelp: () => void;
}

export function AICompanionPage({
  session,
  selectedDay,
  enableLocalLlmSetting,
  pendingPrompt,
  onConsumePendingPrompt,
  onOpenCareCard,
  onOpenUrgentHelp,
}: AICompanionPageProps) {
  const firstName = session.display_name.split(' ')[0];

  const [activeConvId, setActiveConvId] = useState<string>(() => `conv-${Date.now()}`);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(firstName),
  ]);
  const [historyList, setHistoryList] = useState<CompanionConversation[]>(() =>
    loadConversationHistory()
  );
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);

  const [lastExtracted, setLastExtracted] = useState<ExtractedSignals | null>(null);
  const [draftInput, setDraftInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [liveReplyAnnouncement, setLiveReplyAnnouncement] = useState('');

  const [llmStatus, setLlmStatus] = useState<LocalLlmStatus>({
    available: false,
    baseUrl: 'http://localhost:11434',
    model: 'llama3.2:latest',
  });
  const [useLocalLlm, setUseLocalLlm] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    probeLocalLlm().then((status) => {
      if (active) setLlmStatus(status);
    });
    return () => {
      active = false;
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!enableLocalLlmSetting) {
      setUseLocalLlm(false);
    }
  }, [enableLocalLlmSetting]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const persistCurrentConversation = (msgs: ChatMessage[], convId: string) => {
    const firstUserMsg = msgs.find((m) => m.sender === 'student');
    if (!firstUserMsg) return;
    const title =
      firstUserMsg.text.length > 42
        ? `${firstUserMsg.text.slice(0, 42)}…`
        : firstUserMsg.text;

    setHistoryList((prev) => {
      const existingIdx = prev.findIndex((c) => c.id === convId);
      const item: CompanionConversation = {
        id: convId,
        title,
        updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        messages: msgs,
      };
      const updated =
        existingIdx >= 0
          ? [item, ...prev.filter((c) => c.id !== convId)]
          : [item, ...prev];
      saveConversationHistory(updated);
      return updated;
    });
  };

  const handleNewChat = () => {
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    setIsTyping(false);
    persistCurrentConversation(messages, activeConvId);
    const nextId = `conv-${Date.now()}`;
    setActiveConvId(nextId);
    setMessages([createWelcomeMessage(firstName)]);
    setLastExtracted(null);
    setDraftInput('');
  };

  const handleLoadConversation = (conv: CompanionConversation) => {
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    setIsTyping(false);
    persistCurrentConversation(messages, activeConvId);
    setActiveConvId(conv.id);
    setMessages(conv.messages);
    setLastExtracted(null);
    setShowHistoryDrawer(false);
  };

  const handleClearHistory = () => {
    setHistoryList([]);
    saveConversationHistory([]);
  };

  const activeModeLabel =
    llmStatus.available && useLocalLlm
      ? `Local LLM (${llmStatus.model})`
      : 'Supportive Friend Mode (on-device)';

  const submitReflection = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const studentMsg: ChatMessage = {
      id: `m-stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'student',
      text: trimmed,
      timestamp: nowLabel,
    };

    // Stage A + Stage B safety check (with 5-message sliding window) before generating normal chat replies
    const safetyA = classifyMessageSafetyLocal(trimmed, messages);
    const generated = generateCompanionReply(trimmed, messages);
    setLastExtracted(generated.signals);
    setDraftInput('');

    if (generated.urgent || safetyA.urgent) {
      const botMsg: ChatMessage = {
        id: `m-bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'pulsebridge',
        text: generated.urgent ? generated.reply : CRISIS_SUPPORT_REPLY,
        timestamp: nowLabel,
      };
      const nextMsgs = [...messages, studentMsg, botMsg];
      setMessages(nextMsgs);
      persistCurrentConversation(nextMsgs, activeConvId);
      setLiveReplyAnnouncement(`PulseBridge replied: ${botMsg.text}`);
      onOpenUrgentHelp();
      return;
    }

    const withUser = [...messages, studentMsg];
    setMessages(withUser);

    if (generated.deterministicOverride || !llmStatus.available || !useLocalLlm) {
      setIsTyping(true);
      typingTimerRef.current = window.setTimeout(() => {
        const replyTime = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
        const botMsg: ChatMessage = {
          id: `m-bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sender: 'pulsebridge',
          text: generated.reply,
          timestamp: replyTime,
        };
        const finalMsgs = [...withUser, botMsg];
        setMessages(finalMsgs);
        persistCurrentConversation(finalMsgs, activeConvId);
        setIsTyping(false);
        setLiveReplyAnnouncement(`PulseBridge replied: ${generated.reply}`);
      }, 550);
      return;
    }

    // Stage B LLM Safety Classifier (5-message sliding window) before normal streaming chat reply
    setIsTyping(true);
    if (safetyA.needsStageBLlm) {
      const safetyB = await classifySafetyWithLocalLlm({
        baseUrl: llmStatus.baseUrl,
        model: llmStatus.model,
        userMessage: trimmed,
        history: messages.slice(-5),
        fallback: safetyA,
      });
      if (safetyB.urgent || safetyB.tier === 'TIER_3') {
        const crisisMsg: ChatMessage = {
          id: `m-bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sender: 'pulsebridge',
          text: CRISIS_SUPPORT_REPLY,
          timestamp: nowLabel,
        };
        const finalMsgs = [...withUser, crisisMsg];
        setMessages(finalMsgs);
        persistCurrentConversation(finalMsgs, activeConvId);
        setIsTyping(false);
        setLiveReplyAnnouncement(`PulseBridge replied: ${CRISIS_SUPPORT_REPLY}`);
        onOpenUrgentHelp();
        return;
      }
    }

    // Optional local Ollama streaming with clean fallback (never shows duplicate "..." bubble)
    const botMsgId = `m-bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let addedStreamBubble = false;

    try {
      const finalReply = await streamLocalLlmReply({
        baseUrl: llmStatus.baseUrl,
        model: llmStatus.model,
        userMessage: trimmed,
        history: messages,
        studentFirstName: firstName,
        selectedDay,
        onPartialReply: (partial) => {
          if (!addedStreamBubble) {
            addedStreamBubble = true;
            setMessages([...withUser, { id: botMsgId, sender: 'pulsebridge', text: partial, timestamp: nowLabel }]);
          } else {
            setMessages((prev) =>
              prev.map((m) => (m.id === botMsgId ? { ...m, text: partial } : m))
            );
          }
        },
      });
      const resolved = finalReply.trim();
      if (!resolved) {
        const finalMsgs = withUser.concat({
          id: botMsgId,
          sender: 'pulsebridge',
          text: CRISIS_SUPPORT_REPLY,
          timestamp: nowLabel,
        });
        setMessages(finalMsgs);
        persistCurrentConversation(finalMsgs, activeConvId);
        setLiveReplyAnnouncement(`PulseBridge replied: ${CRISIS_SUPPORT_REPLY}`);
        onOpenUrgentHelp();
        return;
      }
      const finalMsgs = withUser.concat({
        id: botMsgId,
        sender: 'pulsebridge',
        text: resolved,
        timestamp: nowLabel,
      });
      setMessages(finalMsgs);
      persistCurrentConversation(finalMsgs, activeConvId);
      setLiveReplyAnnouncement(`PulseBridge replied: ${resolved}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message.toUpperCase() : '';
      const isSafetyBlocked =
        msg.includes('SAFETY') || msg.includes('PROHIBITED') || msg.includes('BLOCKLIST');
      const fallbackText = isSafetyBlocked ? CRISIS_SUPPORT_REPLY : generated.reply;
      const finalMsgs = withUser.concat({
        id: botMsgId,
        sender: 'pulsebridge',
        text: fallbackText,
        timestamp: nowLabel,
      });
      setMessages(finalMsgs);
      persistCurrentConversation(finalMsgs, activeConvId);
      setLiveReplyAnnouncement(`PulseBridge replied: ${fallbackText}`);
      if (isSafetyBlocked) {
        onOpenUrgentHelp();
      }
    } finally {
      setIsTyping(false);
    }
  };

  useEffect(() => {
    if (pendingPrompt) {
      const promptToSend = pendingPrompt;
      onConsumePendingPrompt();
      void submitReflection(promptToSend);
    }
  }, [pendingPrompt]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    void submitReflection(draftInput);
  };

  const hasUserMessages = messages.some((m) => m.sender === 'student');

  return (
    <div className="animate-pb-in space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-student-display text-3xl text-[#303344]">AI Companion</h1>
          <p className="mt-1 text-sm text-[#5C6073]">
            A supportive AI friend to talk through stress, sleep, or school. Not a therapist or
            medical service.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHistoryDrawer((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#EAE7F2] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#303344] hover:bg-[#EBE6F8]"
          >
            <History className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
            <span>History ({historyList.length})</span>
          </button>

          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#7663A8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#655296]"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Chat</span>
          </button>

          <button
            type="button"
            onClick={onOpenUrgentHelp}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#A34B69]/40 bg-[#FBEFF3] px-3.5 py-1.5 text-xs font-semibold text-[#A34B69] hover:bg-[#F5DFEA]"
          >
            <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Talk to a human</span>
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Optional Conversation History Sidebar */}
        {showHistoryDrawer && (
          <aside
            aria-label="Conversation history"
            className="rounded-3xl border border-[#EAE7F2] bg-white p-4 shadow-xs lg:col-span-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-[#EAE7F2] pb-2.5">
              <h2 className="text-sm font-bold text-[#303344]">Conversation History</h2>
              {historyList.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#A34B69] hover:underline"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {historyList.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5C6073]">
                Previous chats will appear here after you send messages or start a new chat.
              </p>
            ) : (
              <ul className="space-y-2 max-h-[420px] overflow-y-auto">
                {historyList.map((conv) => {
                  const isCurrent = conv.id === activeConvId;
                  return (
                    <li key={conv.id}>
                      <button
                        type="button"
                        onClick={() => handleLoadConversation(conv)}
                        className={`w-full rounded-2xl border p-3 text-left transition ${
                          isCurrent
                            ? 'border-[#7663A8] bg-[#EBE6F8]'
                            : 'border-[#EAE7F2] bg-[#FAF9F6] hover:bg-[#EBE6F8]/60'
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#303344] truncate">
                          {conv.title}
                        </p>
                        <p className="mt-1 text-[11px] text-[#5C6073]">
                          {conv.messages.length} messages · {conv.updatedAt}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        )}

        {/* Main Chat Card */}
        <section
          aria-labelledby="companion-chat-heading"
          className={`rounded-3xl border border-[#EAE7F2] bg-white p-5 shadow-xs ${
            showHistoryDrawer ? 'lg:col-span-8' : 'lg:col-span-12'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE7F2] pb-3">
            <div>
              <h2 id="companion-chat-heading" className="text-base font-bold text-[#303344]">
                PulseBridge Companion
              </h2>
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#5C6073]">
                <Lock className="h-3.5 w-3.5 text-[#4E745E]" aria-hidden="true" />
                <span>Private in your browser · Never shared with staff · Not a therapist</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE7F2] bg-[#FAF9F6] px-3 py-1 text-xs text-[#5C6073]">
                <Sparkles className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
                <span>{activeModeLabel}</span>
              </span>

              {enableLocalLlmSetting && llmStatus.available && (
                <button
                  type="button"
                  onClick={() => setUseLocalLlm((v) => !v)}
                  className="min-h-[36px] rounded-xl border border-[#EAE7F2] bg-[#EBE6F8]/70 px-3 py-1 text-xs font-semibold text-[#7663A8]"
                >
                  {useLocalLlm ? 'Use Scripted Friend' : `Use ${llmStatus.model}`}
                </button>
              )}

              <button
                type="button"
                onClick={onOpenCareCard}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#EAE7F2] bg-white px-3 py-1 text-xs font-semibold text-[#7663A8] hover:bg-[#EBE6F8]"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Draft Care Card</span>
              </button>
            </div>
          </div>

          {/* Chat Stream */}
          <div
            ref={chatScrollRef}
            className="mt-4 space-y-3 min-h-[280px] max-h-[430px] overflow-y-auto pr-1 scroll-smooth"
            aria-label="Companion messages"
          >
            {messages.map((msg) => {
              const isStudent = msg.sender === 'student';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isStudent ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1 flex items-center gap-2 text-xs font-medium text-[#5C6073]">
                    <span>{isStudent ? 'You' : 'PulseBridge'}</span>
                    <span className="text-[11px] opacity-75">{msg.timestamp}</span>
                  </div>
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      isStudent
                        ? 'bg-[#7663A8] text-white'
                        : 'border border-[#E2DAF5] bg-[#EBE6F8]/80 text-[#303344]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {/* Typing Animation */}
            {isTyping && (
              <div className="flex flex-col items-start">
                <div className="mb-1 text-xs font-medium text-[#5C6073]">PulseBridge</div>
                <div className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E2DAF5] bg-[#EBE6F8]/80 px-4 py-3 text-xs text-[#5C6073]">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#7663A8] [animation-delay:-0.2s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#5F7594] [animation-delay:-0.1s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#4E745E]" />
                  <span className="ml-1.5 font-medium">Typing…</span>
                </div>
              </div>
            )}

            {/* Suggested Questions (shown cleanly before or at start of conversation) */}
            {!hasUserMessages && (
              <div className="rounded-2xl border border-dashed border-[#EAE7F2] bg-[#FAF9F6] p-4 space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
                  Suggested conversation starters
                </p>
                <div className="flex flex-wrap gap-2">
                  {COMPANION_SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void submitReflection(q)}
                      className="min-h-[38px] rounded-xl border border-[#EAE7F2] bg-white px-3 py-1.5 text-left text-xs font-medium text-[#303344] transition hover:border-[#7663A8]/40 hover:bg-[#EBE6F8]"
                    >
                      &ldquo;{q}&rdquo;
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Local Signal Readout */}
          {lastExtracted && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE7F2] bg-[#EAF2EB]/70 px-3.5 py-2 text-xs text-[#5C6073]">
              <span className="font-semibold text-[#303344]">
                On-device signal check (never sent to server):
              </span>
              <div className="flex flex-wrap gap-3">
                <span>Sleep: {lastExtracted.sleep_drift}/3</span>
                <span>Sentiment: {lastExtracted.sentiment}</span>
                <span>Withdrawal: {lastExtracted.withdrawal}/3</span>
                <span>Deadlines: {lastExtracted.deadline_pressure}/3</span>
              </div>
            </div>
          )}

          <div className="sr-only" aria-live="polite" aria-atomic="true">
            {liveReplyAnnouncement}
          </div>

          {/* Input Bar + Visible Talk to a Human Footer */}
          <form onSubmit={handleSendMessage} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="ai-companion-input" className="sr-only">
              Write a message to PulseBridge AI Companion
            </label>
            <input
              id="ai-companion-input"
              type="text"
              value={draftInput}
              onChange={(e) => setDraftInput(e.target.value)}
              placeholder="Share what's on your mind…"
              className="min-h-[44px] flex-1 rounded-xl border border-[#EAE7F2] bg-[#FAF9F6] px-4 py-2.5 text-sm text-[#303344]"
            />
            <button
              type="submit"
              disabled={!draftInput.trim() || isTyping}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#7663A8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#655296] disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE7F2] pt-3 text-xs text-[#5C6073]">
            <span>Need a real person instead of an AI?</span>
            <button
              type="button"
              onClick={onOpenUrgentHelp}
              className="inline-flex items-center gap-1.5 font-semibold text-[#A34B69] hover:underline"
            >
              <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Talk to a human now →</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
