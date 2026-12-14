import type { ConversationThread, TavilySearchSettings } from '../types/chat';

const STORAGE_KEY = 'majelis_ilmu_threads_v1';
const TAVILY_SETTINGS_KEY = 'majelis_ilmu_tavily_settings_v1';
const MAX_THREADS = 25;

export function loadThreads(): ConversationThread[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ConversationThread =>
        Boolean(item && typeof item.id === 'string' && Array.isArray(item.messages))
    );
  } catch {
    return [];
  }
}

export function saveThreads(threads: ConversationThread[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(threads.slice(0, MAX_THREADS)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadTavilySettings(): TavilySearchSettings {
  if (typeof window === 'undefined') return { apiKey: '' };
  try {
    const raw = window.localStorage.getItem(TAVILY_SETTINGS_KEY);
    if (!raw) return { apiKey: '' };
    const parsed = JSON.parse(raw) as Partial<TavilySearchSettings>;
    return {
      apiKey: typeof parsed?.apiKey === 'string' ? parsed.apiKey.trim() : '',
    };
  } catch {
    return { apiKey: '' };
  }
}

export function saveTavilySettings(settings: TavilySearchSettings): void {
  if (typeof window === 'undefined') return;
  try {
    const apiKey = settings.apiKey.trim();
    if (!apiKey) {
      window.localStorage.removeItem(TAVILY_SETTINGS_KEY);
    } else {
      window.localStorage.setItem(TAVILY_SETTINGS_KEY, JSON.stringify({ apiKey }));
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function createThreadTitle(question: string): string {
  const cleaned = question.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 68) return cleaned;
  return `${cleaned.slice(0, 65).trim()}...`;
}
