import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { TavilySearchSettings } from '../types/chat';

interface SearchSettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: TavilySearchSettings;
  onSave: (next: TavilySearchSettings) => void;
  tavilySecretConfigured: boolean;
}

export function SearchSettingsModal({
  open,
  onClose,
  settings,
  onSave,
  tavilySecretConfigured,
}: SearchSettingsModalProps) {
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      setApiKey(settings.apiKey);
      setSavedNotice(false);
    }
  }, [open, settings.apiKey]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave({ apiKey: apiKey.trim() });
    setSavedNotice(true);
    window.setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 600);
  };

  const handleClear = () => {
    setApiKey('');
    onSave({ apiKey: '' });
    setSavedNotice(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="search-settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14221B]/45 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#DDD4C5] bg-[#FAF8F5] shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#C5A059]/35 bg-white px-6 py-5">
          <div>
            <h2
              id="search-settings-title"
              className="font-display text-2xl font-semibold text-[#1B4332]"
            >
              Pengaturan Kunci
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#5A6660]">
              Masukkan Tavily API Key secara opsional apabila variabel Secrets server belum terbaca.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan kunci"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#525E58] transition-colors hover:bg-[#EFEAE0] hover:text-[#1B4332] focus-visible:outline-2 focus-visible:outline-[#1B4332] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div className="rounded-xl border border-[#E5DDD0] bg-white px-4 py-3 text-xs leading-relaxed text-[#4E5B55]">
            {tavilySecretConfigured ? (
              <p>
                <strong className="font-semibold text-[#1B4332]">Status Secrets Server:</strong>{' '}
                Variabel <code className="font-mono">TAVILY_API_KEY</code> sudah terbaca otomatis dari server. Pengisian manual di bawah bersifat opsional.
              </p>
            ) : (
              <p>
                <strong className="font-semibold text-[#1B4332]">Status Secrets Server:</strong>{' '}
                <code className="font-mono">TAVILY_API_KEY</code> belum terdeteksi di server. Anda dapat memasukkan Tavily API Key di bawah ini (disimpan secara lokal di peramban Anda).
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="tavily-api-key"
              className="block text-xs font-medium text-[#1E2421]"
            >
              Tavily API Key
            </label>
            <input
              id="tavily-api-key"
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="tvly-..."
              className="mt-1.5 w-full rounded-lg border border-[#D8D0C3] bg-white px-3.5 py-2.5 text-sm text-[#1E2421] placeholder:text-[#8E9A94] focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          {savedNotice && (
            <p role="status" className="text-xs font-medium text-[#1B4332]">
              Tavily API Key berhasil disimpan di peramban.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5DDD0] pt-4">
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg border border-[#DFD6C8] bg-white px-3.5 py-2 text-xs font-medium text-[#5A6660] transition-colors hover:bg-[#F3EFE8] hover:text-[#1E2421] cursor-pointer"
            >
              Hapus Kunci Lokal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1B4332] px-5 py-2 text-xs sm:text-sm font-medium text-[#FAF8F5] transition-colors hover:bg-[#143326] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] cursor-pointer"
            >
              Simpan Pengaturan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
