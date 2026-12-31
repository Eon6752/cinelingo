import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppTheme, getTheme } from '../theme/theme';
import { MediaItem, SavedWord, ThemeMode } from '../types';
import { INITIAL_MEDIA, INITIAL_SAVED_WORDS } from '../data/content';

const STORAGE_KEYS = {
  THEME: '@cinelingo/theme',
  WORDS: '@cinelingo/saved_words',
  MASTERED_VERBS: '@cinelingo/mastered_verbs',
  MASTERED_CARDS: '@cinelingo/mastered_cards',
  CUSTOM_MEDIA: '@cinelingo/custom_media',
  STREAK: '@cinelingo/streak',
  GEMINI_KEY: '@cinelingo/gemini_key',
};

interface AppContextValue {
  theme: AppTheme;
  themeMode: ThemeMode;
  toggleTheme: () => void;
  mediaList: MediaItem[];
  addCustomMedia: (item: MediaItem) => void;
  savedWords: SavedWord[];
  saveWord: (word: Omit<SavedWord, 'id' | 'intervalDays' | 'easeFactor' | 'repetitions' | 'nextReviewAt' | 'addedAt'>) => boolean;
  removeWord: (id: string) => void;
  reviewWord: (id: string, quality: 1 | 3 | 4 | 5) => void;
  isWordSaved: (word: string) => boolean;
  masteredVerbIds: string[];
  toggleMasteredVerb: (verbId: string) => void;
  masteredCardIds: string[];
  toggleMasteredCard: (cardId: string) => void;
  streakDays: number;
  geminiApiKey: string;
  setGeminiApiKey: (key: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeMode] = useState<ThemeMode>('travel');
  const [savedWords, setSavedWords] = useState<SavedWord[]>(INITIAL_SAVED_WORDS);
  const [masteredVerbIds, setMasteredVerbIds] = useState<string[]>(['v-be', 'v-go']);
  const [masteredCardIds, setMasteredCardIds] = useState<string[]>([]);
  const [customMedia, setCustomMedia] = useState<MediaItem[]>([]);
  const [streakDays, setStreakDays] = useState<number>(3);
  const [geminiApiKey, setGeminiApiKeyState] = useState<string>('');

  useEffect(() => {
    const loadState = async () => {
      try {
        const [
          storedTheme,
          storedWords,
          storedVerbs,
          storedCards,
          storedMedia,
          storedStreak,
          storedKey,
        ] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.THEME),
          AsyncStorage.getItem(STORAGE_KEYS.WORDS),
          AsyncStorage.getItem(STORAGE_KEYS.MASTERED_VERBS),
          AsyncStorage.getItem(STORAGE_KEYS.MASTERED_CARDS),
          AsyncStorage.getItem(STORAGE_KEYS.CUSTOM_MEDIA),
          AsyncStorage.getItem(STORAGE_KEYS.STREAK),
          AsyncStorage.getItem(STORAGE_KEYS.GEMINI_KEY),
        ]);

        if (storedTheme === 'travel' || storedTheme === 'cosmos') {
          setThemeMode(storedTheme);
        }
        if (storedWords) {
          setSavedWords(JSON.parse(storedWords));
        }
        if (storedVerbs) {
          setMasteredVerbIds(JSON.parse(storedVerbs));
        }
        if (storedCards) {
          setMasteredCardIds(JSON.parse(storedCards));
        }
        if (storedMedia) {
          setCustomMedia(JSON.parse(storedMedia));
        }
        if (storedStreak) {
          setStreakDays(Number(storedStreak) || 1);
        }
        if (storedKey) {
          setGeminiApiKeyState(storedKey);
        }
      } catch {
        // Fallback to initial defaults
      }
    };
    loadState();
  }, []);

  const toggleTheme = () => {
    setThemeMode((prev) => {
      const next: ThemeMode = prev === 'travel' ? 'cosmos' : 'travel';
      AsyncStorage.setItem(STORAGE_KEYS.THEME, next).catch(() => {});
      return next;
    });
  };

  const addCustomMedia = (item: MediaItem) => {
    setCustomMedia((prev) => {
      const next = [item, ...prev];
      AsyncStorage.setItem(STORAGE_KEYS.CUSTOM_MEDIA, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const isWordSaved = (word: string) => {
    const normalized = word.trim().toLowerCase();
    return savedWords.some((w) => w.word.trim().toLowerCase() === normalized);
  };

  const saveWord: AppContextValue['saveWord'] = (payload) => {
    const normalized = payload.word.trim().toLowerCase();
    if (savedWords.some((w) => w.word.trim().toLowerCase() === normalized)) {
      return false;
    }
    const now = Date.now();
    const newWord: SavedWord = {
      ...payload,
      id: `sw-${now}-${Math.random().toString(36).slice(2, 6)}`,
      intervalDays: 0,
      easeFactor: 2.5,
      repetitions: 0,
      nextReviewAt: now, // Due immediately for first practice
      addedAt: now,
    };
    setSavedWords((prev) => {
      const next = [newWord, ...prev];
      AsyncStorage.setItem(STORAGE_KEYS.WORDS, JSON.stringify(next)).catch(() => {});
      return next;
    });
    return true;
  };

  const removeWord = (id: string) => {
    setSavedWords((prev) => {
      const next = prev.filter((w) => w.id !== id);
      AsyncStorage.setItem(STORAGE_KEYS.WORDS, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  // SM-2 Spaced Repetition Algorithm
  const reviewWord = (id: string, quality: 1 | 3 | 4 | 5) => {
    const now = Date.now();
    setSavedWords((prev) => {
      const next = prev.map((w) => {
        if (w.id !== id) return w;

        let repetitions = w.repetitions;
        let intervalDays = w.intervalDays;
        let easeFactor = w.easeFactor;

        if (quality < 3) {
          repetitions = 0;
          intervalDays = 0; // Review again soon
        } else {
          if (repetitions === 0) {
            intervalDays = 1;
          } else if (repetitions === 1) {
            intervalDays = 6;
          } else {
            intervalDays = Math.round(intervalDays * easeFactor);
          }
          repetitions += 1;
          easeFactor = Math.max(
            1.3,
            easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
          );
        }

        const delayMs =
          intervalDays === 0 ? 10 * 60 * 1000 : intervalDays * 24 * 60 * 60 * 1000;

        return {
          ...w,
          repetitions,
          intervalDays,
          easeFactor: Number(easeFactor.toFixed(2)),
          nextReviewAt: now + delayMs,
        };
      });

      AsyncStorage.setItem(STORAGE_KEYS.WORDS, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const toggleMasteredVerb = (verbId: string) => {
    setMasteredVerbIds((prev) => {
      const exists = prev.includes(verbId);
      const next = exists ? prev.filter((id) => id !== verbId) : [...prev, verbId];
      AsyncStorage.setItem(STORAGE_KEYS.MASTERED_VERBS, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const toggleMasteredCard = (cardId: string) => {
    setMasteredCardIds((prev) => {
      const exists = prev.includes(cardId);
      const next = exists ? prev.filter((id) => id !== cardId) : [...prev, cardId];
      AsyncStorage.setItem(STORAGE_KEYS.MASTERED_CARDS, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const setGeminiApiKey = (key: string) => {
    setGeminiApiKeyState(key.trim());
    AsyncStorage.setItem(STORAGE_KEYS.GEMINI_KEY, key.trim()).catch(() => {});
  };

  const theme = useMemo(() => getTheme(themeMode), [themeMode]);
  const mediaList = useMemo(() => [...customMedia, ...INITIAL_MEDIA], [customMedia]);

  return (
    <AppContext.Provider
      value={{
        theme,
        themeMode,
        toggleTheme,
        mediaList,
        addCustomMedia,
        savedWords,
        saveWord,
        removeWord,
        reviewWord,
        isWordSaved,
        masteredVerbIds,
        toggleMasteredVerb,
        masteredCardIds,
        toggleMasteredCard,
        streakDays,
        geminiApiKey,
        setGeminiApiKey,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
