import { useEffect, useRef, useState } from 'react';
import { KeyRound, RefreshCw } from 'lucide-react';
import type {
  AskApiErrorDetails,
  AskApiResponse,
  ChatMessage,
  ConversationThread,
  QuickTopic,
  TavilySearchSettings,
} from './types/chat';
import { QUICK_TOPICS } from './utils/topics';
import {
  createThreadTitle,
  loadTavilySettings,
  loadThreads,
  saveTavilySettings,
  saveThreads,
} from './utils/storage';
import { GeometricBackdrop, GoldGeometricDivider } from './components/GeometricOrnament';
import { Header } from './components/Header';
import { QuestionComposer } from './components/QuestionComposer';
import { QuickTopicGrid } from './components/QuickTopicGrid';
import { AnswerCard } from './components/AnswerCard';
import { SourcesModal } from './components/SourcesModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import { SearchSettingsModal } from './components/SearchSettingsModal';
import { Footer } from './components/Footer';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [threads, setThreads] = useState<ConversationThread[]>(() => loadThreads());
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<AskApiErrorDetails | null>(null);
  const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(null);
  const [sourcesModalOpen, setSourcesModalOpen] = useState(false);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [searchSettingsOpen, setSearchSettingsOpen] = useState(false);
  const [tavilySettings, setTavilySettings] = useState<TavilySearchSettings>(() =>
    loadTavilySettings()
  );
  const [tavilySecretConfigured, setTavilySecretConfigured] = useState(false);

  const mainInputRef = useRef<HTMLTextAreaElement | null>(null);
  const followupInputRef = useRef<HTMLTextAreaElement | null>(null);
  const latestMessageRef = useRef<HTMLDivElement | null>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;
  const messages = activeThread?.messages ?? [];

  useEffect(() => {
    saveThreads(threads);
  }, [threads]);

  useEffect(() => {
    let active = true;
    fetch('/api/config-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { tavilySecretConfigured?: boolean } | null) => {
        if (active && data && typeof data.tavilySecretConfigured === 'boolean') {
          setTavilySecretConfigured(data.tavilySecretConfigured);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (messages.length === 1) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (messages.length > 1) {
      latestMessageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [messages.length]);

  const handleSaveTavilySettings = (next: TavilySearchSettings) => {
    setTavilySettings(next);
    saveTavilySettings(next);
  };

  const sendQuestion = async (question: string, topicLabel?: string) => {
    const trimmed = question.trim();
    if (!trimmed || isLoading) return;

    setErrorMessage(null);
    setErrorDetails(null);
    setLastFailedQuestion(null);

    const now = new Date().toISOString();
    const userMessage: ChatMessage = {
      id: createId(),
      role: 'user',
      content: trimmed,
      timestamp: now,
      topic: topicLabel,
    };

    const existingThread = threads.find((t) => t.id === activeThreadId) ?? null;
    const priorMessages = existingThread ? existingThread.messages : [];
    const targetThreadId = existingThread ? existingThread.id : createId();

    if (existingThread) {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? { ...t, updatedAt: now, messages: [...t.messages, userMessage] }
            : t
        )
      );
    } else {
      const newThread: ConversationThread = {
        id: targetThreadId,
        title: createThreadTitle(trimmed),
        createdAt: now,
        updatedAt: now,
        messages: [userMessage],
      };
      setThreads((prev) => [newThread, ...prev]);
      setActiveThreadId(targetThreadId);
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          history: priorMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          tavilyApiKey: tavilySettings.apiKey || undefined,
        }),
      });

      const data = (await response.json()) as Partial<AskApiResponse> & {
        error?: string;
        errorDetails?: AskApiErrorDetails;
      };

      if (!response.ok || !data.answer) {
        const friendlyError =
          data.error ||
          'Maaf, terjadi kendala saat mengambil jawaban. Silakan coba beberapa saat lagi.';
        setErrorMessage(friendlyError);
        setErrorDetails(
          data.errorDetails ?? {
            status: response.status,
            message: data.error || `HTTP ${response.status} ${response.statusText}`,
          }
        );
        setLastFailedQuestion(trimmed);
        return;
      }

      const assistantMessage: ChatMessage = {
        id: createId(),
        role: 'assistant',
        content: data.answer,
        sources: Array.isArray(data.sources) ? data.sources : [],
        timestamp: new Date().toISOString(),
      };

      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? {
                ...t,
                updatedAt: assistantMessage.timestamp,
                messages: [...t.messages, assistantMessage],
              }
            : t
        )
      );
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      setErrorMessage(
        'Terjadi gangguan jaringan atau respons server tidak dapat dibaca. Silakan coba kembali.'
      );
      setErrorDetails({
        source: 'Network / Client',
        status: 'NETWORK_ERROR',
        message: rawMessage,
      });
      setLastFailedQuestion(trimmed);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectTopic = (topic: QuickTopic) => {
    void sendQuestion(topic.starterQuestion, topic.label);
  };

  const handleGoHome = () => {
    setActiveThreadId(null);
    setErrorMessage(null);
    setErrorDetails(null);
    setLastFailedQuestion(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNewQuestion = () => {
    setActiveThreadId(null);
    setErrorMessage(null);
    setErrorDetails(null);
    setLastFailedQuestion(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.setTimeout(() => {
      mainInputRef.current?.focus({ preventScroll: true });
    }, 50);
  };

  const handleDeleteThread = (threadId: string) => {
    setThreads((prev) => prev.filter((t) => t.id !== threadId));
    if (activeThreadId === threadId) {
      setActiveThreadId(null);
    }
  };

  const handleClearHistory = () => {
    setThreads([]);
    setActiveThreadId(null);
    setHistoryDrawerOpen(false);
  };

  const handleRetry = () => {
    if (!lastFailedQuestion || isLoading) return;
    if (activeThreadId) {
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== activeThreadId) return t;
          const last = t.messages[t.messages.length - 1];
          if (last && last.role === 'user' && last.content === lastFailedQuestion) {
            return { ...t, messages: t.messages.slice(0, -1) };
          }
          return t;
        })
      );
    }
    void sendQuestion(lastFailedQuestion);
  };

  const isConversationActive = Boolean(activeThread && messages.length > 0);

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#FAF8F5] text-[#1E2421]">
      <GeometricBackdrop />

      <Header
        onGoHome={handleGoHome}
        onOpenSources={() => setSourcesModalOpen(true)}
        onOpenHistory={() => setHistoryDrawerOpen(true)}
        onOpenSearchSettings={() => setSearchSettingsOpen(true)}
        onNewQuestion={handleNewQuestion}
        historyCount={threads.length}
        hasActiveChat={isConversationActive}
      />

      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {!isConversationActive ? (
          /* Warm Editorial Welcome Screen */
          <div className="mx-auto flex w-full max-w-3xl flex-col items-center">
            <GoldGeometricDivider className="mb-6 w-full max-w-xs" />

            <p className="text-xs font-medium tracking-[0.14em] text-[#8F7035] text-center">
              Al-Qur&apos;an · As-Sunnah · Pemahaman Salafush Shalih
            </p>

            <h1 className="font-display mt-3 text-center text-4xl font-semibold tracking-tight text-[#1B4332] sm:text-5xl [text-wrap:balance]">
              Tanya Jawab Ilmu Syar&apos;i
            </h1>

            <p className="mt-4 max-w-xl text-center text-[0.96rem] leading-[1.78] text-[#4E5B55]">
              Ajukan pertanyaan seputar agama Islam dengan bahasa sehari-hari. Jawaban disusun secara tenang dan terstruktur dari 49 situs rujukan ilmiah Ahlus Sunnah wal Jama&apos;ah.
            </p>

            {/* Primary Focal Anchor: Question Composer */}
            <div className="mt-9 w-full">
              <QuestionComposer
                onSubmit={(q) => void sendQuestion(q)}
                isLoading={isLoading}
                inputRef={mainInputRef}
              />
            </div>

            {/* 6 Quick Topic Buttons */}
            <div className="mt-12 w-full">
              <QuickTopicGrid
                topics={QUICK_TOPICS}
                onSelectTopic={handleSelectTopic}
                disabled={isLoading}
              />
            </div>

            {/* Subtle Reference Transparency Strip */}
            <div className="mt-12 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-[#C5A059]/30 pt-6 text-xs text-[#64716A]">
              <span>3 Bagian Jelas: Inti · Dalil · Penerapan</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setSourcesModalOpen(true)}
                className="font-medium text-[#1B4332] underline decoration-[#C5A059] underline-offset-4 transition-colors hover:text-[#123023] cursor-pointer"
              >
                Lihat 49 Situs Rujukan Terpercaya
              </button>
            </div>
          </div>
        ) : (
          /* Scholarly Conversation View */
          <div className="mx-auto flex w-full max-w-3xl flex-col">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-[#C5A059]/35 pb-4">
              <div>
                <p className="text-xs text-[#64716A]">
                  Sesi Tanya Jawab Ilmiah
                </p>
                <h1 className="font-display mt-0.5 text-2xl sm:text-3xl font-semibold text-[#1B4332]">
                  {activeThread?.title}
                </h1>
              </div>
              <button
                type="button"
                onClick={handleGoHome}
                className="text-xs font-medium text-[#1B4332] underline decoration-[#C5A059] underline-offset-4 hover:text-[#123023] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Kembali ke Topik Cepat
              </button>
            </div>

            {/* Messages Thread */}
            <div className="space-y-6" data-testid="conversation-thread">
              {messages.map((message, index) => {
                const isLatestMessage = index === messages.length - 1;
                if (message.role === 'user') {
                  return (
                    <div
                      key={message.id}
                      ref={isLatestMessage ? latestMessageRef : undefined}
                      className="scroll-mt-20 rounded-2xl border border-[#E5DDD0] bg-[#F3EFE8] px-5 py-4 sm:px-6"
                    >
                      <div className="flex items-center justify-between gap-3 text-xs text-[#6B7771]">
                        <span className="font-medium text-[#1B4332]">
                          Pertanyaan{message.topic ? ` · ${message.topic}` : ''}
                        </span>
                        <span className="tabular-nums">
                          {new Date(message.timestamp).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="mt-2 text-[0.98rem] leading-relaxed text-[#1E2421]">
                        {message.content}
                      </p>
                    </div>
                  );
                }

                const previousQuestion =
                  index > 0 && messages[index - 1]?.role === 'user'
                    ? messages[index - 1].content
                    : undefined;

                return (
                  <div
                    key={message.id}
                    ref={isLatestMessage ? latestMessageRef : undefined}
                    className="scroll-mt-20"
                  >
                    <AnswerCard
                      message={message}
                      relatedQuestion={previousQuestion}
                    />
                  </div>
                );
              })}

              {/* Calm Loading State */}
              {isLoading && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-2xl border border-[#E5DDD0] bg-white px-6 py-7"
                >
                  <p className="font-display text-lg font-semibold text-[#1B4332]">
                    Menelusuri artikel &amp; menyusun rujukan ilmiah...
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#64716A]">
                    Mencari artikel pada 49 situs terpercaya melalui Tavily lalu merangkum dalil dan penjelasan ulama secara rapi.
                  </p>
                  <div className="mt-5 space-y-3" aria-hidden="true">
                    <div className="h-3 w-3/4 rounded bg-[#EFEAE0]" />
                    <div className="h-3 w-full rounded bg-[#F4F0E8]" />
                    <div className="h-3 w-5/6 rounded bg-[#F4F0E8]" />
                  </div>
                </div>
              )}

              {/* Graceful Error State with Technical Details */}
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-2xl border border-[#DFC4C4] bg-[#FDF8F8] px-5 py-4 sm:px-6"
                >
                  <p className="text-sm font-medium text-[#8B2E2E]">
                    Kendala Penelusuran
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#5C3A3A]">
                    {errorMessage}
                  </p>
                  {errorDetails && (
                    <div className="mt-3 rounded-lg border border-[#E8D5D5] bg-white/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#6E4A4A] font-mono break-words">
                      <span className="font-semibold">
                        Detail Teknis
                        {errorDetails.source ? ` [${errorDetails.source}]` : ''}
                        {errorDetails.status !== undefined ? ` (Status ${errorDetails.status})` : ''}:
                      </span>{' '}
                      {errorDetails.message}
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    {lastFailedQuestion && (
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#8B2E2E]/30 bg-white px-4 py-2 text-xs font-medium text-[#8B2E2E] transition-colors hover:bg-[#FAF1F1] cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Coba Lagi</span>
                      </button>
                    )}
                    {(errorDetails?.source === 'TAVILY_CONFIG' ||
                      errorDetails?.source === 'Tavily Search API') && (
                      <button
                        type="button"
                        onClick={() => setSearchSettingsOpen(true)}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-[#FAF8F5] transition-colors hover:bg-[#143326] cursor-pointer"
                      >
                        <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Buka Pengaturan Kunci</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Follow-up Question Composer */}
            <div className="mt-10 border-t border-[#C5A059]/35 pt-7">
              <p className="mb-3 text-sm font-medium text-[#1B4332]">
                Ajukan pertanyaan lanjutan
              </p>
              <QuestionComposer
                onSubmit={(q) => void sendQuestion(q)}
                isLoading={isLoading}
                compact
                placeholder="Tulis pertanyaan lanjutan dari pembahasan di atas..."
                submitLabel="Kirim"
                inputRef={followupInputRef}
              />
            </div>
          </div>
        )}
      </main>

      <Footer />

      <SourcesModal
        open={sourcesModalOpen}
        onClose={() => setSourcesModalOpen(false)}
      />

      <SearchSettingsModal
        open={searchSettingsOpen}
        onClose={() => setSearchSettingsOpen(false)}
        settings={tavilySettings}
        onSave={handleSaveTavilySettings}
        tavilySecretConfigured={tavilySecretConfigured}
      />

      <HistoryDrawer
        open={historyDrawerOpen}
        threads={threads}
        activeThreadId={activeThreadId}
        onClose={() => setHistoryDrawerOpen(false)}
        onSelectThread={(id) => {
          setActiveThreadId(id);
          setErrorMessage(null);
          setErrorDetails(null);
          setLastFailedQuestion(null);
        }}
        onDeleteThread={handleDeleteThread}
        onClearAll={handleClearHistory}
      />
    </div>
  );
}
