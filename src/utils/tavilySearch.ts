import type { VerifiedSource } from '../types/chat.ts';
import { extractDomainFromUrl } from './whitelist.ts';

export const NO_RESULTS_MESSAGE =
  "Wallahu a'lam, rujukan spesifik mengenai permasalahan ini belum ditemukan pada 49 situs sumber terpercaya. Sebaiknya permasalahan ini ditanyakan secara langsung kepada ustadz atau ulama Ahlus Sunnah wal Jama'ah.";

export const TAVILY_INCLUDE_DOMAINS: readonly string[] = [
  'muslim.or.id',
  'rumaysho.com',
  'almanhaj.or.id',
  'konsultasisyariah.com',
  'muslimah.or.id',
  'pengusahamuslim.com',
  'kisahmuslim.com',
  'khotbahjumat.com',
  'remajaislam.com',
  'firanda.com',
  'darussalaf.or.id',
  'forumsalafy.net',
  'atsar.id',
  'yufid.com',
  'yufid.tv',
  'radiorodja.com',
  'rodja.tv',
  'kajian.net',
  'islamdownload.net',
  'binbaz.org.sa',
  'binothaimeen.net',
  'af.org.sa',
  'alfawzan.af.org.sa',
  'saleh.af.org.sa',
  'alalbany.org',
  'alifta.gov.sa',
  'rabee.net',
  'dorar.net',
  'islamqa.info',
  'abdurrahman.org',
  'sunnah.com',
  'hadeethenc.com',
  'hadits.id',
  'hadits.in',
  'hadits.tazkia.ac.id',
  'carihadis.com',
  'islamweb.net',
  'shamela.ws',
  'muqbel.net',
  'fatwaulama.com',
  'fatawa.my.id',
  'al-abbaad.com',
  'sheikhallohaidan.com',
  'al-badr.net',
  'sualruhaily.com',
  'alshathri.net',
  'obied-aljabri.com',
  'sohaymi.com',
  'rslan.com',
] as const;

export interface RawTavilyResult {
  title?: string;
  url?: string;
  content?: string;
}

export interface TavilyArticle extends VerifiedSource {
  content: string;
}

/**
 * Parses and deduplicates results returned by the Tavily Search API.
 */
export function parseTavilyResults(
  results: readonly RawTavilyResult[] | undefined | null
): TavilyArticle[] {
  if (!Array.isArray(results) || results.length === 0) {
    return [];
  }

  const seenUrls = new Set<string>();
  const articles: TavilyArticle[] = [];

  for (const item of results) {
    const rawUrl = typeof item?.url === 'string' ? item.url.trim() : '';
    const host = extractDomainFromUrl(rawUrl);
    if (!rawUrl || !host) continue;

    const dedupeKey = rawUrl.replace(/\/+$/, '').toLowerCase();
    if (seenUrls.has(dedupeKey)) continue;
    seenUrls.add(dedupeKey);

    const cleanTitle =
      typeof item?.title === 'string' && item.title.trim()
        ? item.title.replace(/\s+/g, ' ').trim()
        : `Artikel di ${host}`;

    const cleanContent =
      typeof item?.content === 'string'
        ? item.content.replace(/\s+/g, ' ').trim()
        : '';

    articles.push({
      title: cleanTitle,
      url: rawUrl,
      domain: host,
      content: cleanContent,
    });
  }

  return articles;
}

/**
 * Builds the grounded user prompt containing ONLY the Tavily Search API
 * results (title, url, content) as Gemini's exclusive reading material.
 */
export function buildTavilyReferencePrompt(
  question: string,
  articles: readonly TavilyArticle[]
): string {
  const formattedRefs = articles
    .map((article, idx) => {
      const num = idx + 1;
      return [
        `[${num}] Judul: ${article.title}`,
        `Sumber: ${article.domain}`,
        `Tautan: ${article.url}`,
        `Isi Rujukan: ${article.content || '(Tidak ada ringkasan isi)'}`,
      ].join('\n');
    })
    .join('\n\n');

  return [
    `Pertanyaan Pengguna:\n${question.trim()}`,
    `Bahan Bacaan Rujukan (SATU-SATUNYA sumber yang boleh dirujuk — hasil dari Tavily Search API pada 49 situs terpercaya):`,
    formattedRefs,
    `Instruksi Penting:\nSusun jawaban berdasarkan bahan bacaan rujukan di atas saja. Jangan mengarang dalil, nomor ayat, nomor hadits, atau penjelasan yang tidak selaras dengan bahan rujukan. Jika bahan rujukan di atas ternyata tidak relevan atau tidak cukup untuk menjawab pertanyaan pengguna secara akurat, sampaikan dengan jujur: "${NO_RESULTS_MESSAGE}"`,
  ].join('\n\n');
}
