import { useEffect, useState } from 'react';
import { ExternalLink, Search, X } from 'lucide-react';
import { WHITELISTED_DOMAIN_GROUPS, WHITELISTED_DOMAINS } from '../utils/whitelist';

interface SourcesModalProps {
  open: boolean;
  onClose: () => void;
}

export function SourcesModal({ open, onClose }: SourcesModalProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const trimmed = query.trim().toLowerCase();
  const filteredGroups = WHITELISTED_DOMAIN_GROUPS.map((group) => ({
    ...group,
    domains: group.domains.filter((domain) =>
      trimmed ? domain.toLowerCase().includes(trimmed) : true
    ),
  })).filter((group) => group.domains.length > 0);

  const visibleCount = filteredGroups.reduce((acc, g) => acc + g.domains.length, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sources-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14221B]/45 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#DDD4C5] bg-[#FAF8F5] shadow-xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#C5A059]/35 bg-white px-6 py-5">
          <div>
            <h2
              id="sources-modal-title"
              className="font-display text-2xl font-semibold text-[#1B4332]"
            >
              Daftar 49 Situs Rujukan Ilmiah
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#5A6660]">
              Seluruh penelusuran jawaban dan kartu tautan sumber disaring secara ketat agar hanya merujuk pada {WHITELISTED_DOMAINS.length} domain terpercaya berikut.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar rujukan"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#525E58] transition-colors hover:bg-[#EFEAE0] hover:text-[#1B4332] focus-visible:outline-2 focus-visible:outline-[#1B4332] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Search Input */}
        <div className="border-b border-[#E5DDD0] bg-[#FAF8F5] px-6 py-3.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7771]"
              aria-hidden="true"
            />
            <label htmlFor="search-whitelist-input" className="sr-only">
              Cari domain rujukan
            </label>
            <input
              id="search-whitelist-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama situs (mis. muslim.or.id, rumaysho, islamqa)..."
              className="w-full rounded-lg border border-[#D8D0C3] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1E2421] placeholder:text-[#7F8B85] focus:border-[#1B4332] focus:outline-none"
            />
          </div>
          <p className="mt-2 text-xs text-[#64716A] tabular-nums">
            Menampilkan {visibleCount} dari {WHITELISTED_DOMAINS.length} situs rujukan
          </p>
        </div>

        {/* Grouped Domains List */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {filteredGroups.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#64716A]">
              Tidak ada situs rujukan yang cocok dengan kata kunci &ldquo;{query}&rdquo;.
            </p>
          ) : (
            filteredGroups.map((group) => (
              <section key={group.category}>
                <h3 className="font-display text-lg font-semibold text-[#1B4332]">
                  {group.category}
                </h3>
                <p className="mb-3 text-xs text-[#64716A]">{group.description}</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.domains.map((domain) => (
                    <a
                      key={domain}
                      href={`https://${domain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#E6DFD3] bg-white px-3.5 py-2.5 text-sm text-[#26322C] transition-colors hover:border-[#1B4332]/40 hover:bg-[#F3F7F4] hover:text-[#1B4332]"
                    >
                      <span className="truncate font-medium">{domain}</span>
                      <ExternalLink
                        className="h-3.5 w-3.5 shrink-0 text-[#7F8B85]"
                        aria-hidden="true"
                      />
                    </a>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
