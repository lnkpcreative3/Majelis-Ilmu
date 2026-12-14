import { useEffect } from 'react';
import { Trash2, X } from 'lucide-react';
import type { ConversationThread } from '../types/chat';

interface HistoryDrawerProps {
  open: boolean;
  threads: ConversationThread[];
  activeThreadId: string | null;
  onClose: () => void;
  onSelectThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onClearAll: () => void;
}

export function HistoryDrawer({
  open,
  threads,
  activeThreadId,
  onClose,
  onSelectThread,
  onDeleteThread,
  onClearAll,
}: HistoryDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#14221B]/45 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#DDD4C5] bg-[#FAF8F5] shadow-xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#C5A059]/35 bg-white px-6 py-5">
          <div>
            <h2
              id="history-drawer-title"
              className="font-display text-2xl font-semibold text-[#1B4332]"
            >
              Riwayat Tanya Jawab
            </h2>
            <p className="mt-0.5 text-xs text-[#64716A]">
              Tersimpan secara lokal di peramban Anda
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup riwayat"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#525E58] transition-colors hover:bg-[#EFEAE0] hover:text-[#1B4332] focus-visible:outline-2 focus-visible:outline-[#1B4332] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {threads.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-[#35423C]">
                Belum ada riwayat pertanyaan
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6B7771]">
                Setiap sesi tanya jawab akan tersimpan otomatis di sini agar mudah dibaca ulang kapan saja.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {threads.map((thread) => {
                const isActive = thread.id === activeThreadId;
                const formattedDate = new Date(thread.updatedAt).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });
                const answerCount = thread.messages.filter((m) => m.role === 'assistant').length;

                return (
                  <li
                    key={thread.id}
                    className={`flex items-start justify-between gap-2 rounded-xl border p-3.5 transition-colors ${
                      isActive
                        ? 'border-[#1B4332]/45 bg-[#EFF4F1]'
                        : 'border-[#E5DDD0] bg-white hover:border-[#C5A059]/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectThread(thread.id);
                        onClose();
                      }}
                      className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-[#1B4332] cursor-pointer"
                    >
                      <p className="line-clamp-2 text-sm font-medium text-[#1E2421]">
                        {thread.title}
                      </p>
                      <p className="mt-1.5 text-xs text-[#64716A] tabular-nums">
                        {formattedDate} · {answerCount} jawaban
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteThread(thread.id)}
                      aria-label={`Hapus riwayat ${thread.title}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#7F8B85] transition-colors hover:bg-[#F5E8E8] hover:text-[#9B2C2C] focus-visible:outline-2 focus-visible:outline-[#9B2C2C] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {threads.length > 0 && (
          <div className="border-t border-[#E5DDD0] bg-white px-6 py-3.5">
            <button
              type="button"
              onClick={onClearAll}
              className="w-full rounded-lg border border-[#E5D4D4] px-4 py-2 text-xs font-medium text-[#8B2E2E] transition-colors hover:bg-[#FAF1F1] cursor-pointer"
            >
              Bersihkan Semua Riwayat
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
