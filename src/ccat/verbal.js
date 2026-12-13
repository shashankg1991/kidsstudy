// Verbal battery: Verbal Analogies, Sentence Completion, Verbal Classification.
// The questions come from content/ccat/*.json; this file only turns items into questions.
import * as U from '../core/util.js';
import * as L from './verbal-lessons.js';

const keyOf = {
  analogies: (x) => x.a + '|' + x.c,
  sentences: (x) => x.sentence,
  classify: (x) => x.words.join(','),
};

const build = {
  analogies: (x) => {
    const o = U.options(x.answer, x.wrong);
    return {
      key: keyOf.analogies(x),
      prompt: `<p class="q-text">The first two words go together. Which word goes with <b>${x.c}</b> in the same way?</p>
<div class="pairs"><span class="pair">${x.a} → ${x.b}</span><span class="pair">${x.c} → ?</span></div>`,
      options: o.options,
      answer: o.answer,
      explain: x.why,
      speak: `${x.a} goes with ${x.b}. ${x.c} goes with what?`,
    };
  },
  sentences: (x) => {
    const o = U.options(x.answer, x.wrong);
    return {
      key: keyOf.sentences(x),
      prompt: `<p class="q-text">Which word best completes the sentence?</p>
<p class="sentence">${x.sentence.replace('___', '<span class="blank">______</span>')}</p>`,
      options: o.options,
      answer: o.answer,
      explain: x.why,
      speak: x.sentence.replace('___', 'blank'),
    };
  },
  classify: (x) => {
    const o = U.options(x.answer, x.wrong);
    return {
      key: keyOf.classify(x),
      prompt: `<p class="q-text">These three words are alike in some way. Which word goes with them?</p>
<div class="pairs">${x.words.map((w) => `<span class="pair">${w}</span>`).join('')}</div>`,
      options: o.options,
      answer: o.answer,
      explain: x.why,
      speak: `${x.words.join(', ')}. Which word goes with them?`,
    };
  },
};

// A bank-based generator: picks a random item, skipping keys in `avoid` (questions already seen).
function fromBank(kind, items) {
  const unique = [];
  const seen = new Set();
  items.forEach((x) => {
    const k = keyOf[kind](x);
    if (!seen.has(k)) {
      seen.add(k);
      unique.push(x);
    }
  });
  const gen = (level, avoid) => {
    const order = U.shuffle(unique);
    for (const it of order) {
      if (!avoid || !avoid.has(keyOf[kind](it))) return build[kind](it);
    }
    return build[kind](order[0]);
  };
  gen.size = unique.length;
  gen.items = unique;
  gen.build = (it) => build[kind](it);
  return gen;
}

export function makeVerbalTopics({ analogies, sentences, classify }) {
  return [
    {
      id: 'v-analogies', battery: 'verbal', name: 'Verbal Analogies', emoji: '🔗',
      summary: 'Two words go together. Find the word that goes with a third word in the same way.',
      learn: L.analogies, generate: fromBank('analogies', analogies),
    },
    {
      id: 'v-sentences', battery: 'verbal', name: 'Sentence Completion', emoji: '✍️',
      summary: 'A sentence has a missing word. Pick the word that makes the best sense.',
      learn: L.sentences, generate: fromBank('sentences', sentences),
    },
    {
      id: 'v-classify', battery: 'verbal', name: 'Verbal Classification', emoji: '🧺',
      summary: 'Three words are alike in some way. Find the word that belongs in the same group.',
      learn: L.classify, generate: fromBank('classify', classify),
    },
  ];
}
