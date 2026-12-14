export interface VerifiedSource {
  title: string;
  url: string;
  domain: string;
  content?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: VerifiedSource[];
  timestamp: string;
  topic?: string;
}

export interface ConversationThread {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface QuickTopic {
  id: string;
  number: string;
  label: string;
  subtitle: string;
  starterQuestion: string;
}

export interface AskApiResponse {
  answer: string;
  sources: VerifiedSource[];
}

export interface AskApiErrorDetails {
  source?: string;
  status?: number | string;
  message: string;
}

export interface TavilySearchSettings {
  apiKey: string;
}
