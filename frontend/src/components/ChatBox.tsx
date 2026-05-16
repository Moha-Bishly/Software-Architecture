import { FormEvent, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Send } from 'lucide-react';
import { chatApi, type ChatMessage } from '@/api/chat';

interface Props {
  projectId: number;
  title?: string;
}

const ROLE_COLORS: Record<string, string> = {
  Admin:      'bg-rose-100 text-rose-700',
  PM:         'bg-violet-100 text-violet-700',
  TeamMember: 'bg-emerald-100 text-emerald-700',
};

export function ChatBox({ projectId, title = 'Project Chat' }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [content, setContent] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function loadMessages() {
    try {
      setMessages(await chatApi.list(projectId, { limit: 100 }));
    } catch {
      // silently ignore poll errors
    }
  }

  useEffect(() => {
    void loadMessages();
    const interval = setInterval(() => void loadMessages(), 5000);
    return () => clearInterval(interval);
  }, [projectId]);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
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
    <div className="card overflow-hidden">
      {/* Header */}
      <button
        type="button"
        className="flex w-full items-center justify-between pb-0 group"
        onClick={() => setOpen((o) => !o)}
      >
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50">
            <Send className="h-3.5 w-3.5 text-brand-600" />
          </div>
          <span className="text-sm font-semibold text-slate-900 group-hover:text-brand-700 transition-colors">
            {title}
          </span>
          {messages.length > 0 && (
            <span className="text-xs text-slate-400">{messages.length}</span>
          )}
        </div>
        {open
          ? <ChevronUp className="h-4 w-4 text-slate-400" />
          : <ChevronDown className="h-4 w-4 text-slate-400" />
        }
      </button>

      {open && (
        <div className="mt-4 flex flex-col gap-3">
          {/* Message list */}
          <div className="h-64 overflow-y-auto space-y-3 pr-1">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 text-center">
                <Send className="h-6 w-6 text-slate-200" />
                <p className="text-sm text-slate-400">No messages yet. Say something!</p>
              </div>
            ) : (
              messages.map((m) => {
                const initials = (
                  (m.senderName[0] ?? '?').toUpperCase() +
                  (m.senderSurname?.[0] ?? '').toUpperCase()
                );
                const time = new Date(m.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div key={m.id} className="flex gap-2.5 text-sm">
                    <div className="shrink-0 mt-0.5">
                      {m.senderAvatar ? (
                        <img src={m.senderAvatar} alt={m.senderName} className="h-7 w-7 rounded-full object-cover" />
                      ) : (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 select-none">
                          {initials}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                        <span className="text-xs font-semibold text-slate-800">
                          {m.senderName}{m.senderSurname ? ` ${m.senderSurname}` : ''}
                        </span>
                        <span className={`badge text-[10px] ${ROLE_COLORS[m.senderRole] ?? 'bg-slate-100 text-slate-600'}`}>
                          {m.senderRole}
                        </span>
                        <span className="text-[10px] text-slate-400">{time}</span>
                      </div>
                      <p className="text-sm text-slate-700 break-words leading-snug">{m.content}</p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {err && <p className="text-xs text-rose-500">{err}</p>}

          {/* Input */}
          <form onSubmit={send} className="flex gap-2">
            <input
              className="input flex-1"
              placeholder="Type a message…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
            <button type="submit" className="btn-primary px-3" aria-label="Send">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
