import { findBestMatch } from 'string-similarity';
import { intentMap } from '../data/intentMap';

const THRESHOLD = 0.4;

function normalizeText(value = ''): string {
  return value.toLowerCase().replace(/[^\w\u0900-\u097F\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function detectIntent(message: string): string {
  const query = normalizeText(message);
  if (!query) return 'unknown';

  let bestIntent = 'unknown';
  let bestScore = 0;

  for (const [intent, phrases] of Object.entries(intentMap)) {
    if (!phrases.length) continue;

    const normalizedPhrases = phrases.map((item) => normalizeText(item));
    const { bestMatch } = findBestMatch(query, normalizedPhrases);

    if (bestMatch.rating > bestScore) {
      bestScore = bestMatch.rating;
      bestIntent = intent;
    }
  }

  return bestScore >= THRESHOLD ? bestIntent : 'unknown';
}
