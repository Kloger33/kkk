import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchThreads, fetchConversation, sendMessage, Thread, ChatMessage } from '../services/kto';

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Open straight into a conversation with this person (e.g. from a tutor card). */
  startWith?: { id: number; name: string } | null;
}

/**
 * Real messages between a learner and a tutor (or the KTO team).
 * The server only allows messages between people who share a lesson.
 */
export const ChatModal: React.FC<ChatModalProps> = ({ isOpen, onClose, startWith }) => {
  const { user } = useAuth();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [active, setActive] = useState<{ id: number; name: string } | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const loadThreads = useCallback(async () => {
    try {
      setThreads(await fetchThreads());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  const open = useCallback(async (who: { id: number; name: string }) => {
    setActive(who);
    setError(null);
    try {
      setMessages(await fetchConversation(who.id));
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    void loadThreads();
    if (startWith) void open(startWith);
    else setActive(null);
  }, [isOpen, startWith, loadThreads, open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !text.trim()) return;
    setSending(true);
    setError(null);
    try {
      const m = await sendMessage(active.id, text.trim());
      setMessages((prev) => [...prev, m]);
      setText('');
      void loadThreads();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#172033]/50 p-0 sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Messages"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl h-[88vh] sm:h-[620px] bg-white rounded-t-[14px] sm:rounded-[14px] border border-[#DCE3EE] flex overflow-hidden"
      >
        {/* Conversations */}
        <aside className={`${active ? 'hidden sm:flex' : 'flex'} w-full sm:w-64 shrink-0 flex-col border-r border-[#E6EBF3]`}>
          <div className="h-14 px-4 flex items-center justify-between border-b border-[#E6EBF3]">
            <h2 className="text-lg font-bold text-[#172033]">Messages</h2>
            <button onClick={onClose} aria-label="Close" className="sm:hidden w-10 h-10 -mr-2 flex items-center justify-center text-[#545B70]">
              <X className="w-5 h-5" />
            </button>
          </div>
          <ul className="flex-1 overflow-y-auto">
            {threads.length === 0 && (
              <li className="px-4 py-6 text-[15px] text-[#545B70]">
                No conversations yet. You can message a tutor after you book a lesson with them.
              </li>
            )}
            {threads.map((t) => (
              <li key={t.user_id}>
                <button
                  onClick={() => open({ id: t.user_id, name: t.name })}
                  className={`w-full text-left px-4 py-3 border-b border-[#F0F3F8] cursor-pointer ${
                    active?.id === t.user_id ? 'bg-[#EEF2F7]' : 'hover:bg-[#F6F8FB]'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-semibold text-[#172033] truncate">{t.name}</span>
                    {t.unread > 0 && (
                      <span className="text-xs font-semibold text-white bg-[#2445C8] rounded-full px-2 py-0.5" aria-label={`${t.unread} unread`}>
                        {t.unread}
                      </span>
                    )}
                  </span>
                  <span className="block text-sm text-[#545B70] truncate">{t.last_message}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Conversation */}
        <section className={`${active ? 'flex' : 'hidden sm:flex'} flex-1 flex-col min-w-0`}>
          <div className="h-14 px-4 flex items-center justify-between border-b border-[#E6EBF3]">
            <div className="flex items-center gap-2 min-w-0">
              {active && (
                <button onClick={() => setActive(null)} className="sm:hidden text-[15px] text-[#2445C8] mr-1 cursor-pointer">
                  Back
                </button>
              )}
              <p className="text-[16px] font-semibold text-[#172033] truncate">{active ? active.name : 'Choose a conversation'}</p>
            </div>
            <button onClick={onClose} aria-label="Close" className="hidden sm:flex w-10 h-10 -mr-2 items-center justify-center rounded-[10px] text-[#545B70] hover:bg-[#EEF2F7]">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2 bg-[#FAFBFD]">
            {active && messages.length === 0 && !error && (
              <p className="text-[15px] text-[#545B70]">No messages yet. Say suosdei!</p>
            )}
            {messages.map((m) => {
              const mine = m.sender_id === user?.id;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <p
                    className={`max-w-[80%] px-3.5 py-2 rounded-[14px] text-[15px] leading-relaxed whitespace-pre-wrap ${
                      mine ? 'bg-[#2445C8] text-white' : 'bg-white border border-[#E6EBF3] text-[#172033]'
                    }`}
                  >
                    {m.body}
                    <span className={`block text-xs mt-1 ${mine ? 'text-white/70' : 'text-[#8A91A5]'}`}>
                      {new Date(m.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                    </span>
                  </p>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>

          {error && <p role="alert" className="px-4 py-2 text-sm text-[#8A1C12] bg-[#FDECEA]">{error}</p>}

          {active && (
            <form onSubmit={send} className="p-3 border-t border-[#E6EBF3] flex gap-2">
              <label htmlFor="chat-input" className="sr-only">
                Message
              </label>
              <input
                id="chat-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={4000}
                placeholder={`Message ${active.name.split(' ')[0]}`}
                className="flex-1 h-11 px-3.5 rounded-[10px] border border-[#C7D0E0] text-base sm:text-[15px] focus:outline-hidden focus:border-[#2445C8] focus:ring-2 focus:ring-[#2445C8]/25"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="h-11 px-5 rounded-[10px] bg-[#2445C8] text-white font-semibold text-[15px] disabled:opacity-50 cursor-pointer"
              >
                Send
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};
