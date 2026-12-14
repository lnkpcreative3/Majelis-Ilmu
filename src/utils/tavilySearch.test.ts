import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NO_RESULTS_MESSAGE,
  TAVILY_INCLUDE_DOMAINS,
  parseTavilyResults,
  buildTavilyReferencePrompt,
} from './tavilySearch';

test('TAVILY_INCLUDE_DOMAINS contains exactly 49 clean unique domains without slashes or wildcards', () => {
  assert.equal(TAVILY_INCLUDE_DOMAINS.length, 49);
  const unique = new Set(TAVILY_INCLUDE_DOMAINS);
  assert.equal(unique.size, 49);
  for (const domain of TAVILY_INCLUDE_DOMAINS) {
    assert.ok(!domain.includes('/'), `Unexpected slash in ${domain}`);
    assert.ok(!domain.includes('*'), `Unexpected wildcard in ${domain}`);
  }
  assert.ok(unique.has('muslim.or.id'));
  assert.ok(unique.has('rumaysho.com'));
  assert.ok(unique.has('alfawzan.af.org.sa'));
  assert.ok(unique.has('hadits.tazkia.ac.id'));
  assert.ok(unique.has('rslan.com'));
});

test('parseTavilyResults extracts valid articles, normalizes domains, and deduplicates URLs', () => {
  const parsed = parseTavilyResults([
    {
      title: 'Keutamaan Tauhid - Muslim.or.id',
      url: 'https://www.muslim.or.id/445-keutamaan-tauhid.html',
      content: 'Tauhid adalah hak Allah Subhanahu wa Ta\'ala yang paling agung atas para hamba-Nya.',
    },
    {
      title: 'Duplicate trailing slash',
      url: 'https://www.muslim.or.id/445-keutamaan-tauhid.html/',
      content: 'Duplicate entry',
    },
    {
      title: 'Invalid scheme',
      url: 'javascript:alert(1)',
      content: 'Should be skipped',
    },
    {
      title: 'Hukum Riba dalam Jual Beli',
      url: 'https://rumaysho.com/123-riba.html',
      content: 'Riba diharamkan dalam Al-Qur\'an surat Al-Baqarah ayat 275.',
    },
  ]);

  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].domain, 'muslim.or.id');
  assert.equal(parsed[1].domain, 'rumaysho.com');
  assert.ok(parsed[1].content.includes('Al-Baqarah'));
});

test('parseTavilyResults returns empty array when Tavily returns 0 results', () => {
  assert.deepEqual(parseTavilyResults([]), []);
  assert.deepEqual(parseTavilyResults(undefined), []);
});

test('buildTavilyReferencePrompt embeds title, url, content, and exact no-results instruction', () => {
  const prompt = buildTavilyReferencePrompt('Apa hukum shalat dhuha?', [
    {
      title: 'Keutamaan Shalat Dhuha',
      url: 'https://rumaysho.com/100-shalat-dhuha.html',
      domain: 'rumaysho.com',
      content: 'Shalat Dhuha adalah shalat sunnah muakkadah yang dianjurkan.',
    },
  ]);

  assert.ok(prompt.includes('Apa hukum shalat dhuha?'));
  assert.ok(prompt.includes('[1] Judul: Keutamaan Shalat Dhuha'));
  assert.ok(prompt.includes('https://rumaysho.com/100-shalat-dhuha.html'));
  assert.ok(prompt.includes('Shalat Dhuha adalah shalat sunnah muakkadah'));
  assert.ok(prompt.includes(NO_RESULTS_MESSAGE));
});
