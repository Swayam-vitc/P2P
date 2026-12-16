import React, { useState } from 'react';
import { MessageSquare, Send, X, Sparkles, Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { apiPost } from '@/lib/api';

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
}

export function FloatingChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: 'Hi! I’m the RozgaarHub AI Assistant. Ask me about resume ATS scores, skill gaps, LeetCode prep, or mock interviews.',
    },
  ]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const data = await apiPost<{ reply: string }>('/api/chat', { message: trimmed });
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Our AI server is offline right now, but you can explore Resume Analyzer, Skill Gap Analysis, and Mock Interviews directly from your dashboard!',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 no-print">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            className="mb-3 w-[340px] sm:w-[380px] rounded-2xl border border-border-strong bg-bg-elevated shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle bg-bg-card">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-zinc-950">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-text-primary">RozgaarHub AI</p>
                  <p className="text-[11px] text-text-muted">Placement Assistant</p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-text-muted hover:text-text-primary hover:bg-bg-subtle"
                aria-label="Close assistant"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="h-72 overflow-y-auto p-4 space-y-3 text-sm">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={
                    m.role === 'user'
                      ? 'ml-8 rounded-2xl rounded-br-sm bg-amber-500 text-zinc-950 px-3.5 py-2.5 font-medium'
                      : 'mr-8 rounded-2xl rounded-bl-sm bg-bg-subtle text-text-primary px-3.5 py-2.5 border border-border-subtle'
                  }
                >
                  {m.text}
                </div>
              ))}
              {loading && (
                <div className="mr-8 flex items-center gap-2 rounded-2xl bg-bg-subtle px-3.5 py-2.5 text-text-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
                  Thinking...
                </div>
              )}
            </div>

            <form onSubmit={sendMessage} className="flex items-center gap-2 p-3 border-t border-border-subtle bg-bg-card">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about resumes, DSA, interviews..."
                className="flex-1 rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-amber-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setOpen((v) => !v)}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500 text-zinc-950 shadow-amber-glow hover:bg-amber-400 transition-transform hover:scale-105"
        aria-label="Toggle RozgaarHub AI Assistant"
      >
        {open ? <X className="h-5 w-5" /> : <MessageSquare className="h-5 w-5" />}
      </button>
    </div>
  );
}
