import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, type Content } from '@google/genai';
import { SYARI_SYSTEM_INSTRUCTION } from './server/prompt.ts';
import {
  NO_RESULTS_MESSAGE,
  TAVILY_INCLUDE_DOMAINS,
  buildTavilyReferencePrompt,
  parseTavilyResults,
  type RawTavilyResult,
} from './src/utils/tavilySearch.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-3.5-flash-lite';
const TAVILY_SEARCH_ENDPOINT = 'https://api.tavily.com/search';

function getServerTavilyApiKey(): string {
  return (process.env.TAVILY_API_KEY || '').trim();
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY_MISSING: Environment variable GEMINI_API_KEY atau API_KEY tidak ditemukan.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface IncomingHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

function buildConversationContents(
  groundedUserPrompt: string,
  history: IncomingHistoryItem[]
): Content[] {
  const contents: Content[] = [];
  const recentHistory = history.slice(-6);

  for (const item of recentHistory) {
    if (!item || typeof item.content !== 'string') continue;
    const text = item.content.trim();
    if (!text) continue;
    contents.push({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: text.slice(0, 3000) }],
    });
  }

  contents.push({
    role: 'user',
    parts: [{ text: groundedUserPrompt }],
  });

  return contents;
}

function extractErrorMeta(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error);

  let status =
    typeof error === 'object' && error !== null && 'status' in error
      ? Number((error as { status?: number }).status)
      : NaN;

  if (!Number.isFinite(status) || status <= 0) {
    try {
      const parsed = JSON.parse(rawMessage) as { error?: { code?: number } };
      if (parsed?.error?.code && Number.isFinite(Number(parsed.error.code))) {
        status = Number(parsed.error.code);
      }
    } catch {
      // Plain-text error message
    }
  }

  if (rawMessage.startsWith('GEMINI_API_KEY_MISSING')) {
    return { status: 503, message: rawMessage };
  }

  return {
    status: Number.isFinite(status) && status >= 400 && status <= 599 ? status : 500,
    message: rawMessage,
  };
}

interface TavilyApiResponse {
  results?: RawTavilyResult[];
  detail?: { error?: string } | string;
  error?: string;
  message?: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/config-status', (_req, res) => {
    res.json({
      tavilySecretConfigured: Boolean(getServerTavilyApiKey()),
    });
  });

  app.post('/api/ask', async (req, res) => {
    const rawQuestion = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const rawHistory = Array.isArray(req.body?.history)
      ? (req.body.history as IncomingHistoryItem[])
      : [];

    if (!rawQuestion) {
      res.status(400).json({
        error: 'Pertanyaan tidak boleh kosong. Silakan tulis pertanyaan Anda terlebih dahulu.',
      });
      return;
    }

    if (rawQuestion.length > 2000) {
      res.status(400).json({
        error: 'Pertanyaan terlalu panjang. Mohon ringkas hingga maksimal 2.000 karakter.',
      });
      return;
    }

    // Step 1: Resolve Tavily API Key (manual local override if provided, otherwise server Secret)
    const manualKey =
      typeof req.body?.tavilyApiKey === 'string' ? req.body.tavilyApiKey.trim() : '';
    const tavilyApiKey = manualKey || getServerTavilyApiKey();

    if (!tavilyApiKey) {
      res.status(400).json({
        error:
          'Kunci Tavily API (TAVILY_API_KEY) belum diatur. Silakan tambahkan melalui Settings > Secrets atau klik ikon Pengaturan Kunci di pojok kanan atas.',
        errorDetails: {
          source: 'TAVILY_CONFIG',
          status: 400,
          message:
            'Missing TAVILY_API_KEY (environment variable server dan pengaturan lokal keduanya kosong).',
        },
      });
      return;
    }

    // Step 1B: Query Tavily Search API across the exact 49 trusted domains
    let tavilyData: TavilyApiResponse;
    try {
      const tavilyResponse = await fetch(TAVILY_SEARCH_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tavilyApiKey}`,
        },
        body: JSON.stringify({
          query: rawQuestion,
          search_depth: 'basic',
          max_results: 6,
          include_domains: [...TAVILY_INCLUDE_DOMAINS],
        }),
        signal: AbortSignal.timeout(20000),
      });

      const rawText = await tavilyResponse.text();
      try {
        tavilyData = JSON.parse(rawText) as TavilyApiResponse;
      } catch {
        tavilyData = {};
      }

      if (!tavilyResponse.ok) {
        const apiStatus = tavilyResponse.status;
        const parsedDetail =
          typeof tavilyData?.detail === 'string'
            ? tavilyData.detail
            : tavilyData?.detail?.error ||
              tavilyData?.error ||
              tavilyData?.message ||
              rawText ||
              tavilyResponse.statusText;

        let friendly =
          'Gagal menelusuri artikel melalui Tavily Search API. Periksa kembali Tavily API Key atau kuota kredit pencarian Anda.';
        if (apiStatus === 401 || apiStatus === 403) {
          friendly =
            'Tavily Search API menolak kunci API ini. Pastikan Tavily API Key yang dimasukkan sudah benar dan masih aktif.';
        } else if (apiStatus === 429) {
          friendly =
            'Batas permintaan atau kuota kredit Tavily Search API sedang tercapai. Silakan coba kembali beberapa saat lagi.';
        }

        res.status(apiStatus).json({
          error: friendly,
          errorDetails: {
            source: 'Tavily Search API',
            status: apiStatus,
            message: parsedDetail,
          },
        });
        return;
      }
    } catch (error: unknown) {
      const rawMessage = error instanceof Error ? error.message : String(error);
      res.status(502).json({
        error:
          'Tidak dapat menghubungi layanan Tavily Search API. Silakan periksa koneksi internet dan coba kembali.',
        errorDetails: {
          source: 'Tavily Search API',
          status: 502,
          message: rawMessage,
        },
      });
      return;
    }

    const articles = parseTavilyResults(tavilyData.results);

    // Zero results from Tavily -> Do NOT invoke Gemini; return honest message directly
    if (articles.length === 0) {
      res.json({
        answer: NO_RESULTS_MESSAGE,
        sources: [],
      });
      return;
    }

    // Step 2: Summarize exclusively from Tavily results using standard Gemini chat (NO googleSearch tool)
    try {
      const ai = createGeminiClient();
      const groundedPrompt = buildTavilyReferencePrompt(rawQuestion, articles);
      const contents = buildConversationContents(groundedPrompt, rawHistory);

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents,
        config: {
          temperature: 0.2,
          systemInstruction: SYARI_SYSTEM_INSTRUCTION,
        },
      });

      const answer = (response.text ?? '').trim();
      if (!answer) {
        res.status(502).json({
          error:
            'Maaf, ringkasan jawaban tidak dapat disusun saat ini. Silakan coba kirim ulang pertanyaan Anda.',
          errorDetails: {
            source: 'Gemini API',
            status: 502,
            message: 'Empty response text returned by Gemini API.',
          },
        });
        return;
      }

      res.json({
        answer,
        sources: articles.map((item) => ({
          title: item.title,
          url: item.url,
          domain: item.domain,
        })),
      });
    } catch (error: unknown) {
      const { status, message } = extractErrorMeta(error);

      if (message.startsWith('GEMINI_API_KEY_MISSING') || status === 401 || status === 403) {
        res.status(status === 401 || status === 403 ? status : 503).json({
          error:
            'Layanan belum terhubung dengan kunci API Gemini yang valid. Mohon periksa pengaturan kunci API pada panel Settings > Secrets.',
          errorDetails: {
            source: 'Gemini API',
            status,
            message,
          },
        });
        return;
      }

      if (status === 429) {
        res.status(429).json({
          error:
            'Batas kuota permintaan Gemini API sedang tercapai. Mohon tunggu sejenak lalu coba kembali, atau periksa paket kunci API Anda di Settings > Secrets.',
          errorDetails: {
            source: 'Gemini API',
            status,
            message,
          },
        });
        return;
      }

      console.error('Error in /api/ask (Gemini stage):', error);
      res.status(status).json({
        error:
          'Artikel rujukan ditemukan dari Tavily, namun terjadi kendala saat menyusun jawaban melalui Gemini API.',
        errorDetails: {
          source: 'Gemini API',
          status,
          message,
        },
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
