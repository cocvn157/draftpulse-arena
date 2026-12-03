import type { ArenaRank } from '../shared/blitzEngine';

const STORAGE_KEY = 'draftpulse_blitz_records_v1';

export interface StoredRecords {
  bestScore: number;
  bestRank: ArenaRank;
  bestSeed: string;
  matchesPlayed: number;
}

const DEFAULT_RECORDS: StoredRecords = {
  bestScore: 0,
  bestRank: 'Bronze',
  bestSeed: 'C9-BLITZ-2026',
  matchesPlayed: 0,
};

export function loadRecords(): StoredRecords {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_RECORDS };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_RECORDS };
    const parsed = JSON.parse(raw) as Partial<StoredRecords>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      bestRank:
        parsed.bestRank === 'Gold' ||
        parsed.bestRank === 'Silver' ||
        parsed.bestRank === 'Bronze'
          ? parsed.bestRank
          : 'Bronze',
      bestSeed: typeof parsed.bestSeed === 'string' ? parsed.bestSeed : 'C9-BLITZ-2026',
      matchesPlayed: typeof parsed.matchesPlayed === 'number' ? parsed.matchesPlayed : 0,
    };
  } catch {
    return { ...DEFAULT_RECORDS };
  }
}

export function saveMatchRecord(
  score: number,
  rank: ArenaRank,
  seed: string
): { records: StoredRecords; isNewBest: boolean } {
  const prev = loadRecords();
  const isNewBest = score > prev.bestScore;
  const next: StoredRecords = {
    bestScore: isNewBest ? score : prev.bestScore,
    bestRank: isNewBest ? rank : prev.bestRank,
    bestSeed: isNewBest ? seed : prev.bestSeed,
    matchesPlayed: prev.matchesPlayed + 1,
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore quota/private mode errors cleanly
  }
  return { records: next, isNewBest };
}
