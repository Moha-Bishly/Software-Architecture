import { FormEvent, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, MessageSquare, Paperclip, Send, Smile } from 'lucide-react';
import { chatApi, type ChatMessage } from '@/api/chat';
import { useAuth } from '@/auth/AuthContext';
import { Avatar } from './Avatar';

interface Props {
  projectId: number;
  title?: string;
}

export function ChatBox({ projectId, title = 'Project chat' }: Props) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [content,  setContent]  = useState('');
  const [err,      setErr]      = useState<string | null>(null);
  const [open,     setOpen]     = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function loadMessages() {
    try {
      setMessages(await chatApi.list(projectId, { limit: 100 }));
    } catch {
      /* poll errors are silent */
    }
  }

  useEffect(() => {
    void loadMessages();
    const interval = setInterval(() => void loadMessages(), 5000);
    return () => clearInterval(interval);
  }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open && bottomRef.current) {
      bottomRef.current.scrollTop = bottomRef.current.scrollHeight;
    }
  }, [messages, open]);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setErr(null);
    try {
      await chatApi.send(projectId, content.trim());
      setContent('');
      await loadMessages();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Send failed');
    }
  }

  return (
    <div className="card overflow-hidden p-0 animate-fade-in">
      {/* Header */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between border-b border-surface-100 px-4 py-3"
      >
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <MessageSquare className="h-3.5 w-3.5" />
          </div>
          <span className="text-[13px] font-semibold text-ink-1">{title}</span>
          {messages.length > 0 && <span className="text-[11px] text-ink-4">{messages.length}</span>}
        </div>
        <span className="inline-flex items-center gap-2">
          <span className="chip-done badge-dot text-[10.5px]">live</span>
          {open ? <ChevronUp className="h-4 w-4 text-ink-4" /> : <ChevronDown className="h-4 w-4 text-ink-4" />}
        </span>
      </button>

      {open && (
        <>
          <div ref={bottomRef} className="flex max-h-[320px] min-h-[140px] flex-col gap-2.5 overflow-y-auto p-3.5">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                <MessageSquare className="h-6 w-6 text-surface-200" />
                <p className="text-[12.5px] text-ink-4">No messages yet. Say something!</p>
              </div>
            ) : (
              messages.map((m, i) => {
                const isMe = user?.userId === m.senderId;
                const fullName = `${m.senderName}${m.senderSurname ? ` ${m.senderSurname}` : ''}`;
                const time = new Date(m.createdAt).toLocaleTimeString([], {
                  hour: '2-digit', minute: '2-digit',
                });
                return (
                  <div
                    key={m.id}
                    className={`flex items-end gap-2 animate-slide-up ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
                    style={{ animationDelay: `${i * 0.03}s` }}
                  >
                    {m.senderAvatar ? (
                      <img src={m.senderAvatar} alt={fullName} className="h-6 w-6 rounded-full object-cover" />
                    ) : (
                      <Avatar name={fullName} size={24} />
                    )}
                    <div className="max-w-[78%]">
                      <div
                        className={`rounded-xl px-3 py-2 text-[12.5px] leading-snug ${
                          isMe
                            ? 'bg-brand-600 text-white rounded-br-[4px]'
                            : 'border border-surface-200 bg-surface-50 text-ink-1 rounded-bl-[4px]'
                        }`}
                      >
                        {m.content}
                      </div>
                      <div
                        className={`mt-1 font-mono text-[10px] text-ink-4 ${isMe ? 'text-right' : 'text-left'}`}
                      >
                        {fullName.split(' ')[0]} · {time}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {err && <p className="px-4 pb-2 text-[11px] text-rose-500">{err}</p>}

          <form onSubmit={send} className="flex items-center gap-1.5 border-t border-surface-100 p-2.5">
            <button type="button" className="btn-icon"><Paperclip className="h-3.5 w-3.5" /></button>
            <input
              className="flex-1 border-0 bg-transparent px-1 py-1 text-[13px] outline-none placeholder:text-ink-4"
              placeholder="Message the team…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
            <button type="button" className="btn-icon"><Smile className="h-3.5 w-3.5" /></button>
            <button
              type="submit"
              className="btn-primary px-3 py-1.5 text-[12px]"
              disabled={!content.trim()}
              aria-label="Send"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send</span>
            </button>
          </form>
        </>
      )}
    </div>
  );
}
