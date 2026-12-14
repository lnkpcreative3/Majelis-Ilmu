import { KeyRound } from 'lucide-react';

interface HeaderProps {
  onGoHome: () => void;
  onOpenSources: () => void;
  onOpenHistory: () => void;
  onOpenSearchSettings: () => void;
  onNewQuestion: () => void;
  historyCount: number;
  hasActiveChat: boolean;
}

export function Header({
  onGoHome,
  onOpenSources,
  onOpenHistory,
  onOpenSearchSettings,
  onNewQuestion,
  historyCount,
  hasActiveChat,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#C5A059]/30 bg-[#FAF8F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-3 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line editorial brand wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="font-display text-lg sm:text-2xl font-semibold tracking-tight text-[#1B4332] transition-colors hover:text-[#143326] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Majelis Ilmu
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Navigasi utama"
          className="flex items-center gap-2.5 sm:gap-7 text-xs sm:text-sm font-medium text-[#4A5550]"
        >
          <button
            type="button"
            onClick={onGoHome}
            className={`hidden sm:inline-block py-1 transition-colors hover:text-[#1B4332] whitespace-nowrap shrink-0 cursor-pointer ${
              !hasActiveChat ? 'text-[#1B4332] underline decoration-[#C5A059] underline-offset-6' : ''
            }`}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={onOpenSources}
            className="py-1 transition-colors hover:text-[#1B4332] whitespace-nowrap shrink-0 cursor-pointer"
          >
            49 Rujukan
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="py-1 transition-colors hover:text-[#1B4332] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {historyCount > 0 ? `Riwayat (${historyCount})` : 'Riwayat'}
          </button>
        </nav>

        {/* Zone 3: Primary action & compact search key settings icon */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onNewQuestion}
            className="rounded-lg bg-[#1B4332] px-2.5 py-2 sm:px-4 text-xs sm:text-sm font-medium text-[#FAF8F5] transition-colors duration-150 hover:bg-[#143326] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tanya Baru
          </button>
          <button
            type="button"
            onClick={onOpenSearchSettings}
            aria-label="Pengaturan Kunci"
            title="Pengaturan Kunci Tavily API"
            className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg border border-[#DED6C8] bg-white text-[#4A5550] transition-colors duration-150 hover:border-[#1B4332]/40 hover:bg-[#F1F5F2] hover:text-[#1B4332] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] cursor-pointer"
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
