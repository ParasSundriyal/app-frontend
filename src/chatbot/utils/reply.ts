import { faq } from '../data/faq';
import { DhamSarthiResponse } from '../types/dhamSarthi';
import { getLastIntent, setLastIntent } from './context';
import { detectLanguage } from './language';
import { detectIntent } from './smartIntent';

function pickReply(intent: string, lang: 'hi' | 'en'): string {
  const entry = faq[intent];
  if (!entry) {
    return faq.unknown[lang];
  }
  return entry[lang] || entry.en || faq.unknown[lang];
}

export function buildOfflineReply(
  message: string,
  userId?: string,
): { reply: string; intent: string; structured: DhamSarthiResponse } {
  const lang = detectLanguage(message);
  const detectedIntent = detectIntent(message);

  let intent = detectedIntent;
  if (detectedIntent === 'unknown') {
    const previousIntent = getLastIntent(userId);
    if (previousIntent) {
      intent = previousIntent;
    }
  }

  if (detectedIntent !== 'unknown') {
    setLastIntent(userId, detectedIntent);
  }

  return {
    reply: pickReply(intent, lang),
    intent,
    structured: {
      intent: 'general_chat',
      title: 'DhamSarthi AI (Offline)',
      summary: pickReply(intent, lang),
      icon: 'info',
      priority: 'normal',
      data: {},
      actions: ['Weather Forecast', 'Kedarnath Route', 'Temple Timings', 'Emergency Help'],
    },
  };
}
