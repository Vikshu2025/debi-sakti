import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RemedyPage } from './RemedyPage';
import { SevaDanPage } from './SevaDanPage';

test('Remedy page contains exactly the three approved selectable topics and no details', () => {
  const html = renderToStaticMarkup(createElement(RemedyPage));
  const topics = [...html.matchAll(/class="card remedy-topic"[^>]*>([^<]+)<\/button>/g)].map((match) => match[1]);

  assert.deepEqual(topics, ['Vedic', 'Tantrik', 'Jyotish']);
  assert.equal((html.match(/<button\b/g) ?? []).length, 3);
  assert.match(html, /aria-pressed="false"/);
  assert.doesNotMatch(html, /details|subsection|booking|service/i);
});

test('Seva/Dan stays separate from Remedy topics and has no transaction actions', () => {
  const html = renderToStaticMarkup(createElement(SevaDanPage));

  assert.match(html, /<h1>Seva\/Dan<\/h1>/);
  assert.doesNotMatch(html, />Vedic<|>Tantrik<|>Jyotish<|booking|payment|donation/i);
});

test('Seva/Dan introduction preserves the three owner-supplied Bengali paragraphs verbatim', () => {
  const html = renderToStaticMarkup(createElement(SevaDanPage));
  const paragraphs = [...html.matchAll(/<p>(.*?)<\/p>/gs)].map((match) =>
    match[1].replaceAll('&#x27;', "'").replaceAll('&quot;', '"'),
  );

  assert.deepEqual(paragraphs, [
    "আধ্যাত্মিক যাত্রায় 'সেবা' এবং 'দান' কেবল কিছু নিয়ম পালনের আচার নয়, বরং এগুলো অন্তরের পবিত্রতা অর্জনের এবং পরমাত্মার সঙ্গে সংযোগ স্থাপনের মূল চাবিকাঠি। আমাদের এই ডিজিটাল প্ল্যাটফর্মের মাধ্যমে দেশ-বিদেশের যে প্রান্ত থেকেই আপনি পূজা, হোম, যজ্ঞ বা বৈদিক-তান্ত্রিক অনুুষ্ঠান সম্পন্ন করুন না কেন, মনে রাখবেন—দান ও সেবা ছাড়া কোনো আধ্যাত্মিক সিদ্ধি বা পূর্ণ ফললাভ সম্ভব নয়।",
    '"দান শুধু দেওয়া নয়, বরং সঠিক পন্থায় এবং বিশুদ্ধ চিত্তে অর্পণ করার নামই প্রকৃত দান।"',
    '​তাই, কেবল অনুদান প্রদান করাই যথেষ্ট নয়; দানের সঠিক অর্থ, তার নিয়ম এবং আধ্যাত্মিক তাৎপর্য জানা প্রতিটি সাধক ও ভক্তের জন্য অত্যন্ত জরুরি। এই প্ল্যাটফর্মটি একটি পবিত্র সেবামূলক প্রতিষ্ঠান হিসেবে আপনাদের সেই সঠিক পথ প্রদর্শন করতে এবং আপনাদের পুণ্য অর্জনে পরম সহায়ক হতে বদ্ধপরিকর। আসুন, সঠিক পন্থায় সেবা ও দানে ব্রতী হয়ে আমাদের জীবনকে ধন্য করি।',
  ]);
});
