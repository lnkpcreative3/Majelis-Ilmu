import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isPredominantlyArabic,
  parseMarkdownBlocks,
  tokenizeInline,
  formatAnswerForCopy,
} from './markdownParser';

test('isPredominantlyArabic distinguishes Arabic Quranic script from Indonesian text', () => {
  assert.equal(
    isPredominantlyArabic('وَمَا خَلَقْتُ الْجِنَّ وَالْإِنسَ إِلَّا لِيَعْبُدُونِ'),
    true
  );
  assert.equal(
    isPredominantlyArabic('Artinya: Dan Aku tidak menciptakan jin dan manusia melainkan supaya mereka beribadah kepada-Ku.'),
    false
  );
});

test('parseMarkdownBlocks structures 3 headings, Arabic blockquotes, and lists', () => {
  const sample = `## 1. Inti Jawaban
Menjaga tauhid adalah kewajiban utama setiap muslim.

## 2. Dalil & Penjelasan Ulama
> وَمَا خَلَقْتُ الْجِنَّ وَالْإِنسَ إِلَّا لِيَعْبُدُونِ
> "Dan Aku tidak menciptakan jin dan manusia melainkan supaya mereka beribadah kepada-Ku." (QS. Adz-Dzariyat: 56)

## 3. Penerapan Praktis
- Mempelajari ilmu aqidah yang shahih.
- Memperbanyak doa memohon keteguhan iman.`;

  const blocks = parseMarkdownBlocks(sample);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'paragraph');
  assert.equal(blocks[2].type, 'heading');
  assert.equal(blocks[3].type, 'blockquote');
  if (blocks[3].type === 'blockquote') {
    assert.equal(blocks[3].lines.length, 2);
    assert.equal(blocks[3].lines[0].isArabic, true);
    assert.equal(blocks[3].lines[1].isArabic, false);
  }
  assert.equal(blocks[4].type, 'heading');
  assert.equal(blocks[5].type, 'unordered-list');
  if (blocks[5].type === 'unordered-list') {
    assert.equal(blocks[5].items.length, 2);
  }
});

test('tokenizeInline parses bold, italic, and inline Arabic cleanly', () => {
  const tokens = tokenizeInline('Bacalah **Subhanallah** (سُبْحَانَ اللَّهِ) dengan *khusyuk*.');
  assert.ok(tokens.some((t) => t.type === 'bold' && t.value === 'Subhanallah'));
  assert.ok(tokens.some((t) => t.type === 'arabic' && t.value.includes('سُبْحَانَ')));
  assert.ok(tokens.some((t) => t.type === 'italic' && t.value === 'khusyuk'));
});

test('formatAnswerForCopy outputs clean readable text with verified sources and disclaimer', () => {
  const formatted = formatAnswerForCopy(
    '## 1. Inti Jawaban\n**Tauhid** adalah pondasi utama.',
    [{ title: 'Keutamaan Tauhid', url: 'https://muslim.or.id/1', domain: 'muslim.or.id' }],
    'Apa itu tauhid?'
  );

  assert.ok(formatted.includes('Pertanyaan:\nApa itu tauhid?'));
  assert.ok(formatted.includes('1. Inti Jawaban'));
  assert.ok(formatted.includes('Tauhid adalah pondasi utama.'));
  assert.ok(formatted.includes('https://muslim.or.id/1'));
  assert.ok(formatted.includes("Ahlus Sunnah wal Jama'ah"));
});
