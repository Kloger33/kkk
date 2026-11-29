import type { Tutor } from '../data/tutorsData';

/**
 * Everyday words people type, mapped to the topic names tutors pick.
 * Lets "work", "writing" or "tuk tuk" find the right tutors.
 */
const TOPIC_WORDS: Record<string, string[]> = {
  'Business Khmer': ['work', 'business', 'office', 'job', 'ngo', 'meeting', 'meetings', 'formal'],
  'Script & Reading': ['read', 'reading', 'write', 'writing', 'script', 'alphabet', 'letters', 'literacy'],
  'Travel Khmer': ['travel', 'trip', 'tourist', 'tuk', 'tuktuk', 'market', 'daily', 'food', 'taxi'],
  Conversational: ['speak', 'speaking', 'talk', 'conversation', 'conversational', 'chat', 'family', 'beginner'],
  Pronunciation: ['pronounce', 'pronunciation', 'accent', 'sound', 'sounds', 'listening'],
};

const STOP_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'for', 'to', 'in', 'of', 'with', 'tutor', 'tutors', 'teacher', 'khmer', 'learn', 'lesson', 'lessons']);

const normalise = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Words worth matching in a query. "Business khmer at ITC" -> ["business", "itc"]. */
export const searchTerms = (query: string): string[] =>
  normalise(query)
    .split(' ')
    .filter((w) => w && !STOP_WORDS.has(w));

const haystack = (tutor: Tutor): string => {
  const topicWords = tutor.focusAreas.flatMap((f) => TOPIC_WORDS[f] ?? []);
  return normalise(
    [tutor.name, tutor.university, tutor.year, tutor.headline, tutor.bio, ...tutor.focusAreas, ...topicWords].join(' ')
  );
};

/** Every meaningful word must appear somewhere. A query of only filler words matches everyone. */
export const tutorMatches = (tutor: Tutor, query: string): boolean => {
  const terms = searchTerms(query);
  if (terms.length === 0) return true;
  const text = haystack(tutor);
  return terms.every((t) => text.includes(t));
};
