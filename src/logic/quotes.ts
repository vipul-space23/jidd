import quotesRaw from '@/data/quotes.json';
import { getTodayIso } from '@/logic/plan90';

export interface DailyQuote {
  quote: string;
  author: string;
}

const QUOTES = quotesRaw as DailyQuote[];

/**
 * Picks a deterministic quote for the given YYYY-MM-DD date so every new day
 * automatically shows a fresh quote without any manual shuffle button.
 */
export function getDailyQuote(isoDate?: string): DailyQuote {
  const dateStr = isoDate ?? getTodayIso();
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return QUOTES[hash % QUOTES.length];
}

/** Picks a random motivational quote for celebrations and popups. */
export function getRandomQuote(): DailyQuote {
  return QUOTES[Math.floor(Math.random() * QUOTES.length)];
}
