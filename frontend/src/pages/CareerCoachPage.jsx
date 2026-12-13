import React, { useState, useEffect, useRef } from 'react';
import AppLayout from '../components/AppLayout';
import AiErrorAlert from '../components/AiErrorAlert';
import { chatApi } from '../services/api';
import { Bot, Send, Trash2, User, Sparkles } from 'lucide-react';

const SUGGESTED_PROMPTS = [
  'Which technical skills should I prioritize next based on my profile?',
  'How can I turn my current projects into stronger resume bullet points?',
  'Give me a 2-week plan to prepare for backend engineering interviews.',
  'What entry-to-mid level roles best fit my current skill set?'
];

export default function CareerCoachPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await chatApi.getHistory();
      setMessages(data || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    if (trimmed.length < 2 || sending) return;

    setSending(true);
    setError(null);
    try {
      const res = await chatApi.sendMessage(trimmed);
      setMessages((prev) => [...prev, res.user_message, res.assistant_message]);
      setInput('');
    } catch (err) {
      setError(err);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleClear = async () => {
    setError(null);
    try {
      await chatApi.clearHistory();
      setMessages([]);
    } catch (err) {
      setError(err);
    }
  };

  return (
    <AppLayout
      title="AI Career Coach"
      subtitle="Personalized guidance grounded in your profile, resume, and learning roadmap"
    >
      <main className="flex-1 p-4 sm:p-8 max-w-5xl w-full mx-auto flex flex-col gap-6">
        {error && <AiErrorAlert error={error} onDismiss={() => setError(null)} />}

        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-soft flex flex-col flex-1 min-h-[540px] max-h-[75vh] overflow-hidden">
          {/* Coach Header Bar */}
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-navy-900">CareerCopilot Advisor</h2>
                <p className="text-[11px] text-slate-500">
                  Context-aware career guidance persisted to your account
                </p>
              </div>
            </div>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Chat</span>
              </button>
            )}
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/40">
            {loading ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Loading conversation history...
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-8">
                <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-navy-900 mb-1">
                  Ask your AI Career Coach anything
                </h3>
                <p className="text-xs text-slate-500 mb-6 leading-relaxed">
                  Your advisor automatically references your saved profile skills, latest resume ATS results, and active roadmap.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full text-left">
                  {SUGGESTED_PROMPTS.map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="p-3 rounded-xl bg-white border border-slate-200 hover:border-brand-300 hover:bg-brand-50/30 text-xs font-medium text-slate-700 transition-all text-left"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.role !== 'user' && (
                    <div className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-navy-900 text-white rounded-tr-sm'
                        : 'bg-white border border-slate-200 text-slate-700 rounded-tl-sm shadow-sm'
                    }`}
                  >
                    {msg.content}
                  </div>
                  {msg.role === 'user' && (
                    <div className="w-8 h-8 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 text-xs text-slate-500">
                  Thinking based on your career profile...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form onSubmit={handleSubmit} className="p-4 border-t border-slate-100 bg-white flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about skill gaps, resume bullet improvements, project ideas, or interview prep..."
              className="flex-1 px-4 py-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              disabled={sending || input.trim().length < 2}
              className="px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </main>
    </AppLayout>
  );
}
