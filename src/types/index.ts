export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export type MediaCategory = 'movie' | 'series' | 'song';

export interface WordGloss {
  word: string;
  normalized: string;
  ipa: string;
  translation: string;
  contextNote: string;
  partOfSpeech: string;
}

export interface SubtitleLine {
  id: string;
  startSec: number;
  endSec: number;
  en: string;
  ru: string;
  aiBreakdown?: string;
  slangOrIdiom?: string;
  blankWord?: string; // Target word for listening fill-in-the-blank
  blankHint?: string;
  words: WordGloss[];
}

export interface MediaItem {
  id: string;
  title: string;
  subtitle: string;
  category: MediaCategory;
  level: CefrLevel;
  youtubeId: string;
  durationLabel: string;
  accentColor: string;
  coverGradient: [string, string];
  coverEmoji: string;
  tag: string;
  description: string;
  isCustom?: boolean;
  lines: SubtitleLine[];
}

export interface TopicWord {
  id: string;
  word: string;
  ipa: string;
  translation: string;
  level: CefrLevel;
  exampleEn: string;
  exampleRu: string;
  mediaSource: string; // Movie/Song quote source
}

export interface VocabTopic {
  id: string;
  title: string;
  subtitle: string;
  level: CefrLevel;
  icon: string;
  coverGradient: [string, string];
  words: TopicWord[];
}

export type VerbPatternGroup =
  | 'AAA (все формы одинаковые)'
  | 'ABB (V2 и V3 совпадают)'
  | 'ABC (все формы разные)'
  | 'ABA (V1 и V3 совпадают)';

export interface IrregularVerb {
  id: string;
  v1: string;
  v2: string;
  v3: string;
  ipa: string;
  translation: string;
  group: VerbPatternGroup;
  level: CefrLevel;
  exampleEn: string;
  exampleRu: string;
  mediaSource: string;
}

export interface PhrasalVerb {
  id: string;
  phrase: string;
  translation: string;
  literalVsReal: string;
  level: CefrLevel;
  exampleEn: string;
  exampleRu: string;
  mediaSource: string;
}

export type ConversationCategory =
  | 'Реакции'
  | 'В диалоге'
  | 'Вежливость'
  | 'Глаголы речи';

export interface ConversationCard {
  id: string;
  phrase: string;
  ipa: string;
  translation: string;
  category: ConversationCategory;
  frequencyLabel: string;
  level: CefrLevel;
  dialogueA: string;
  dialogueB: string;
  dialogueRu: string;
  usageTip: string;
}

export interface SavedWord {
  id: string;
  word: string;
  ipa?: string;
  translation: string;
  contextEn: string;
  contextRu?: string;
  sourceTitle: string;
  sourceMediaId?: string;
  sourceTimeSec?: number;
  // SM-2 SRS fields
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  nextReviewAt: number; // timestamp ms
  addedAt: number;
}

export type ThemeMode = 'travel' | 'cosmos';

export type TabKey = 'media' | 'learn' | 'dictionary' | 'practice';

export interface ChatMessage {
  id: string;
  role: 'ai' | 'user';
  text: string;
  correction?: string;
  translationHint?: string;
}
