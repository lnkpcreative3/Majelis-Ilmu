import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WHITELISTED_DOMAINS,
  extractDomainFromUrl,
  matchWhitelistedDomain,
  filterGroundingChunks,
} from './whitelist';

test('contains all 49 unique whitelisted domains', () => {
  assert.equal(WHITELISTED_DOMAINS.length, 49);
  const unique = new Set(WHITELISTED_DOMAINS);
  assert.equal(unique.size, 49);
  assert.ok(unique.has('muslim.or.id'));
  assert.ok(unique.has('rumaysho.com'));
  assert.ok(unique.has('alfawzan.af.org.sa'));
  assert.ok(unique.has('rslan.com'));
  assert.ok(unique.has('hadits.tazkia.ac.id'));
});

test('extractDomainFromUrl parses valid http/https URLs and rejects unsafe schemes', () => {
  assert.equal(extractDomainFromUrl('https://www.muslim.or.id/123-tauhid.html'), 'muslim.or.id');
  assert.equal(extractDomainFromUrl('http://en.islamqa.info/en/answers/1'), 'en.islamqa.info');
  assert.equal(extractDomainFromUrl('javascript:alert(1)'), null);
  assert.equal(extractDomainFromUrl('not-a-url'), null);
});

test('matchWhitelistedDomain allows exact and subdomain matches while rejecting lookalikes', () => {
  assert.equal(matchWhitelistedDomain('rumaysho.com'), 'rumaysho.com');
  assert.equal(matchWhitelistedDomain('www.konsultasisyariah.com'), 'konsultasisyariah.com');
  assert.equal(matchWhitelistedDomain('en.islamqa.info'), 'islamqa.info');
  assert.equal(matchWhitelistedDomain('alfawzan.af.org.sa'), 'alfawzan.af.org.sa');
  assert.equal(matchWhitelistedDomain('notmuslim.or.id'), null);
  assert.equal(matchWhitelistedDomain('muslim.or.id.evil.com'), null);
  assert.equal(matchWhitelistedDomain('wikipedia.org'), null);
});

test('filterGroundingChunks keeps only whitelisted domains, supports Vertex redirect titles, and deduplicates', () => {
  const result = filterGroundingChunks([
    {
      web: {
        uri: 'https://muslim.or.id/445-keutamaan-tauhid.html',
        title: 'Keutamaan Tauhid - Muslim.or.id',
      },
    },
    {
      web: {
        uri: 'https://muslim.or.id/445-keutamaan-tauhid.html/',
        title: 'Duplicate Trailing Slash',
      },
    },
    {
      web: {
        uri: 'https://id.wikipedia.org/wiki/Islam',
        title: 'Islam - Wikipedia',
      },
    },
    {
      web: {
        uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/abc123',
        title: 'rumaysho.com',
      },
    },
    {
      web: {
        uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/xyz789',
        title: 'detik.com',
      },
    },
    {
      web: {
        uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/resolved1',
        title: 'Fatwa Shalat Khusyuk',
      },
      resolvedUri: 'https://almanhaj.or.id/1234-shalat-khusyuk.html',
    },
  ]);

  assert.equal(result.length, 3);
  assert.equal(result[0].domain, 'muslim.or.id');
  assert.equal(result[1].domain, 'rumaysho.com');
  assert.equal(result[1].title, 'Artikel di rumaysho.com');
  assert.equal(result[2].domain, 'almanhaj.or.id');
  assert.equal(result[2].url, 'https://almanhaj.or.id/1234-shalat-khusyuk.html');
});
