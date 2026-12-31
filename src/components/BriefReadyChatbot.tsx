import { useState, useRef, useEffect, type KeyboardEvent } from 'react';
import { Send, Trash2, Bot, User, Loader2 } from 'lucide-react';
import { ChatMessage } from '../types/brief';
import { sendChatMessage } from '../services/chatbotService';

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  created_at: new Date().toISOString(),
  content:
    'Welcome to BriefReady Assistant. I can help you create project briefs, understand Confirmed, Unclear, and Missing classifications, work with evidence-linked requirements, edit or restore saved briefs, update account settings, and troubleshoot the app.',
};

export function BriefReadyChatbot() {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [validationError, setValidationError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed) {
      setValidationError('Please enter a question before sending.');
      return;
    }

    setValidationError('');
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    const apiHistory = nextHistory
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .map((m) => ({ role: m.role, content: m.content }));

    const res = await sendChatMessage({
      message: trimmed,
      history: apiHistory,
    });

    setSending(false);

    if (res.status === 'ok' && res.data?.reply) {
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: res.data!.reply,
          created_at: new Date().toISOString(),
        },
      ]);
      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `assistant-error-${Date.now()}`,
        role: 'assistant',
        content: res.message,
        created_at: new Date().toISOString(),
        isError: true,
      },
    ]);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  const handleClear = () => {
    setMessages([WELCOME_MESSAGE]);
    setValidationError('');
    setInput('');
  };

  return (
    <section
      aria-label="BriefReady Assistant AI Support Chatbot"
      className="flex flex-col rounded-[26px] bg-white border border-[#E2E6EC] shadow-[0_18px_40px_-24px_rgba(38,54,74,0.16)] overflow-hidden"
    >
      {/* Chat Header */}
      <div className="flex items-center justify-between gap-4 border-b border-[#EEF2F6] bg-[#F8F7F2]/80 px-5 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2457E6] text-white shadow-[0_8px_16px_-8px_rgba(36,87,230,0.65)]">
            <Bot className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[16px] font-bold text-[#26364A] truncate">
              BriefReady Assistant
            </h2>
            <p className="text-[12px] text-[#526478]">
              Ask anything about using BriefReady
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClear}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[#DCE2EB] bg-white px-3 text-[12.5px] font-semibold text-[#526478] hover:text-[#9F3A00] hover:border-[#FFB45C] transition-colors whitespace-nowrap"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear
        </button>
      </div>

      {/* Conversation History */}
      <div className="h-[340px] sm:h-[380px] overflow-y-auto px-5 py-5 space-y-4 bg-[#F8F7F2]/40">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF2FE] text-[#2457E6]">
                  <Bot className="h-4 w-4" />
                </span>
              )}

              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-[14px] leading-[1.6] whitespace-pre-wrap break-words ${
                  isUser
                    ? 'bg-[#2457E6] text-white rounded-br-md shadow-[0_8px_18px_-10px_rgba(36,87,230,0.55)]'
                    : msg.isError
                      ? 'bg-[#FFF5E8] border border-[#FFB45C] text-[#8A4A00] rounded-bl-md'
                      : 'bg-white border border-[#E2E6EC] text-[#26364A] rounded-bl-md shadow-[0_4px_12px_-10px_rgba(38,54,74,0.14)]'
                }`}
              >
                {msg.content}
              </div>

              {isUser && (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E9EFFF] text-[#2457E6]">
                  <User className="h-4 w-4" />
                </span>
              )}
            </div>
          );
        })}

        {sending && (
          <div className="flex items-center gap-2.5" aria-live="polite">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF2FE] text-[#2457E6]">
              <Bot className="h-4 w-4" />
            </span>
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md bg-white border border-[#E2E6EC] px-4 py-2.5 text-[13px] text-[#526478]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2457E6]" />
              BriefReady Assistant is responding…
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-[#EEF2F6] bg-white p-4">
        {validationError && (
          <p role="alert" className="mb-2 text-[12.5px] font-medium text-[#8A4A00]">
            {validationError}
          </p>
        )}

        <div className="flex items-end gap-2.5">
          <textarea
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (validationError) setValidationError('');
            }}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="Ask about creating briefs, requirements, settings, or troubleshooting..."
            aria-label="Message BriefReady Assistant"
            className="flex-1 min-h-[44px] max-h-[120px] resize-y rounded-xl border border-[#D8DEE7] bg-[#F8F7F2]/60 px-4 py-2.5 text-[14px] text-[#26364A] placeholder:text-[#8A98A9] focus:bg-white focus:border-[#2457E6] focus:outline-none"
          />
          <button
            type="button"
            disabled={sending || !input.trim()}
            onClick={() => void handleSend()}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#2457E6] px-4 sm:px-5 text-[14px] font-semibold text-white hover:bg-[#1B44BB] disabled:opacity-45 disabled:pointer-events-none transition-colors"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
        <p className="mt-2 text-[11.5px] text-[#66788D]">
          Press Enter to send · Shift+Enter for a new line · Conversation clears when you leave or reset
        </p>
      </div>
    </section>
  );
}
