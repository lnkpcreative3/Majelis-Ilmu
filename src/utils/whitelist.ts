import type { VerifiedSource } from '../types/chat';

export interface DomainGroup {
  category: string;
  description: string;
  domains: readonly string[];
}

export const WHITELISTED_DOMAIN_GROUPS: readonly DomainGroup[] = [
  {
    category: 'Situs Dakwah & Konsultasi Indonesia',
    description: 'Artikel ilmiah, tanya jawab fiqih, aqidah, adab, dan kajian berbahasa Indonesia.',
    domains: [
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
      'fatwaulama.com',
      'fatawa.my.id',
      'yufid.com',
      'yufid.tv',
      'radiorodja.com',
      'rodja.tv',
      'kajian.net',
      'islamdownload.net',
    ],
  },
  {
    category: 'Ensiklopedia Hadits & Kitab',
    description: 'Pencarian hadits shahih, takhrij, serta perpustakaan kitab para ulama.',
    domains: [
      'sunnah.com',
      'dorar.net',
      'hadeethenc.com',
      'hadits.id',
      'hadits.in',
      'hadits.tazkia.ac.id',
      'carihadis.com',
      'shamela.ws',
    ],
  },
  {
    category: 'Fatwa Ulama & Situs Masyayikh',
    description: 'Kumpulan fatwa resmi lembaga fatwa dan situs resmi ulama Ahlus Sunnah wal Jama\'ah.',
    domains: [
      'islamweb.net',
      'islamqa.info',
      'abdurrahman.org',
      'alifta.gov.sa',
      'binbaz.org.sa',
      'binothaimeen.net',
      'af.org.sa',
      'alfawzan.af.org.sa',
      'saleh.af.org.sa',
      'alalbany.org',
      'muqbel.net',
      'rabee.net',
      'al-abbaad.com',
      'sheikhallohaidan.com',
      'al-badr.net',
      'sualruhaily.com',
      'alshathri.net',
      'obied-aljabri.com',
      'sohaymi.com',
      'rslan.com',
    ],
  },
] as const;

export const WHITELISTED_DOMAINS: readonly string[] = WHITELISTED_DOMAIN_GROUPS.flatMap(
  (group) => group.domains
);

// Sort longer domains first so specific subdomains (e.g. alfawzan.af.org.sa) match before parent (af.org.sa)
const SORTED_WHITELIST = [...WHITELISTED_DOMAINS].sort((a, b) => b.length - a.length);

export interface RawGroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
  resolvedUri?: string;
}

/**
 * Safely extracts and normalizes a lowercase hostname from a URL string.
 */
export function extractDomainFromUrl(rawUrl: string | undefined | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
}

/**
 * Checks whether a hostname matches one of the 49 whitelisted domains
 * (exact match or valid subdomain, never partial suffix spoofing like notmuslim.or.id).
 */
export function matchWhitelistedDomain(hostname: string | undefined | null): string | null {
  if (!hostname) return null;
  const normalized = hostname.toLowerCase().trim().replace(/^www\./, '').replace(/\.$/, '');
  if (!normalized) return null;

  for (const allowed of SORTED_WHITELIST) {
    if (normalized === allowed || normalized.endsWith(`.${allowed}`)) {
      return allowed;
    }
  }
  return null;
}

/**
 * Checks if a grounding redirect title explicitly names one of the 49 whitelisted domains.
 * Used only as a secondary check when Gemini returns a vertexaisearch redirect URL.
 */
export function matchWhitelistedDomainInTitle(title: string | undefined | null): string | null {
  if (!title) return null;
  const lower = title.toLowerCase().trim();
  if (!lower) return null;

  for (const allowed of SORTED_WHITELIST) {
    const escaped = allowed.replace(/\./g, '\\.');
    const boundaryPattern = new RegExp(`(^|[^a-z0-9-])${escaped}([^a-z0-9-]|$)`, 'i');
    if (boundaryPattern.test(lower)) {
      return allowed;
    }
  }
  return null;
}

export function isGroundingRedirectUrl(url: string | undefined | null): boolean {
  const host = extractDomainFromUrl(url);
  if (!host) return false;
  return (
    host === 'vertexaisearch.cloud.google.com' ||
    host.endsWith('.vertexaisearch.cloud.google.com')
  );
}

/**
 * Strictly filters Gemini groundingMetadata.groundingChunks so ONLY links belonging
 * to one of the 49 whitelisted domains are returned. Deduplicates by normalized URL.
 */
export function filterGroundingChunks(
  chunks: readonly RawGroundingChunk[] | undefined | null
): VerifiedSource[] {
  if (!Array.isArray(chunks) || chunks.length === 0) {
    return [];
  }

  const seenUrls = new Set<string>();
  const verified: VerifiedSource[] = [];

  for (const chunk of chunks) {
    const rawUri = chunk?.web?.uri?.trim();
    const resolvedUri = chunk?.resolvedUri?.trim();
    const rawTitle = chunk?.web?.title?.trim() ?? '';

    const candidateUri = resolvedUri || rawUri;
    if (!candidateUri) continue;

    let matchedDomain: string | null = null;
    let finalUrl = candidateUri;

    // Primary check: verify hostname of resolved/direct URL
    const host = extractDomainFromUrl(candidateUri);
    if (host) {
      matchedDomain = matchWhitelistedDomain(host);
    }

    // Secondary check: if Gemini returned a Vertex grounding redirect that couldn't be resolved
    // to its final URL, verify whether chunk.web.title explicitly identifies a whitelisted domain.
    if (!matchedDomain && rawUri && isGroundingRedirectUrl(rawUri) && !resolvedUri) {
      matchedDomain = matchWhitelistedDomainInTitle(rawTitle);
      finalUrl = rawUri;
    }

    if (!matchedDomain) continue;

    // Ensure final URL is safe http/https
    const finalHost = extractDomainFromUrl(finalUrl);
    if (!finalHost) continue;

    // Deduplicate normalized URL
    const dedupeKey = finalUrl.replace(/\/+$/, '').toLowerCase();
    if (seenUrls.has(dedupeKey)) continue;
    seenUrls.add(dedupeKey);

    const displayTitle =
      rawTitle && rawTitle.toLowerCase() !== matchedDomain
        ? rawTitle
        : `Artikel di ${matchedDomain}`;

    verified.push({
      title: displayTitle,
      url: finalUrl,
      domain: matchedDomain,
    });
  }

  return verified;
}
