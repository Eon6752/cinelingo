import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../store/AppContext';
import {
  CONVERSATION_CARDS,
  IRREGULAR_VERBS,
  PHRASAL_VERBS,
  VOCAB_TOPICS,
} from '../data/content';
import {
  ConversationCategory,
  IrregularVerb,
  VerbPatternGroup,
  VocabTopic,
} from '../types';
import { speakEnglish } from '../utils/speech';

type LearnSubTab = 'cards' | 'topics' | 'irregular' | 'phrasal';

const CARD_CATEGORIES: ('Все' | ConversationCategory)[] = [
  'Все',
  'Реакции',
  'В диалоге',
  'Вежливость',
  'Глаголы речи',
];

const VERB_GROUPS: ('Все' | VerbPatternGroup)[] = [
  'Все',
  'AAA (все формы одинаковые)',
  'ABB (V2 и V3 совпадают)',
  'ABC (все формы разные)',
  'ABA (V1 и V3 совпадают)',
];

export const LearnScreen: React.FC = () => {
  const {
    theme,
    saveWord,
    isWordSaved,
    masteredVerbIds,
    toggleMasteredVerb,
    masteredCardIds,
    toggleMasteredCard,
  } = useApp();

  const [subTab, setSubTab] = useState<LearnSubTab>('cards');
  const [cardCategory, setCardCategory] = useState<'Все' | ConversationCategory>('Все');
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [activeTopic, setActiveTopic] = useState<VocabTopic | null>(null);
  const [verbGroupFilter, setVerbGroupFilter] = useState<'Все' | VerbPatternGroup>('Все');

  const filteredCards = useMemo(() => {
    if (cardCategory === 'Все') return CONVERSATION_CARDS;
    return CONVERSATION_CARDS.filter((c) => c.category === cardCategory);
  }, [cardCategory]);

  const currentCard = filteredCards[cardIndex % Math.max(1, filteredCards.length)] ?? null;

  const goCard = (delta: number) => {
    if (filteredCards.length === 0) return;
    setCardFlipped(false);
    setCardIndex((prev) => (prev + delta + filteredCards.length) % filteredCards.length);
  };

  // Irregular Verbs Quiz Trainer State
  const [quizMode, setQuizMode] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [v2Input, setV2Input] = useState('');
  const [v3Input, setV3Input] = useState('');
  const [quizFeedback, setQuizFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const filteredVerbs = useMemo(() => {
    if (verbGroupFilter === 'Все') return IRREGULAR_VERBS;
    return IRREGULAR_VERBS.filter((v) => v.group === verbGroupFilter);
  }, [verbGroupFilter]);

  const currentQuizVerb: IrregularVerb =
    IRREGULAR_VERBS[quizIndex % IRREGULAR_VERBS.length];

  const checkVerbQuiz = () => {
    const cleanV2 = v2Input.trim().toLowerCase();
    const cleanV3 = v3Input.trim().toLowerCase();
    const validV2s = currentQuizVerb.v2
      .toLowerCase()
      .split('/')
      .map((s) => s.trim());
    const okV2 = validV2s.includes(cleanV2) || cleanV2 === currentQuizVerb.v2.toLowerCase();
    const okV3 = cleanV3 === currentQuizVerb.v3.toLowerCase();

    if (okV2 && okV3) {
      setQuizFeedback('correct');
      speakEnglish(
        `${currentQuizVerb.v1}, ${currentQuizVerb.v2.split('/')[0]}, ${currentQuizVerb.v3}`,
        0.88
      );
      if (!masteredVerbIds.includes(currentQuizVerb.id)) {
        toggleMasteredVerb(currentQuizVerb.id);
      }
    } else {
      setQuizFeedback('wrong');
    }
  };

  const nextQuizVerb = () => {
    setQuizIndex((i) => (i + 1) % IRREGULAR_VERBS.length);
    setV2Input('');
    setV3Input('');
    setQuizFeedback('idle');
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.bg }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.pageTitle, { color: theme.colors.text }]}>
          СЛОВА И ГЛАГОЛЫ
        </Text>
        <View style={[styles.goldRule, { backgroundColor: theme.colors.gold }]} />
        <Text style={[styles.pageSubtitle, { color: theme.colors.textSecondary }]}>
          Тематические подборки, неправильные и фразовые глаголы с цитатами из фильмов и песен
        </Text>
      </View>

      {/* Sub-tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.subTabRow}
      >
        {(
          [
            { key: 'cards', label: 'Топ речи' },
            { key: 'topics', label: 'Темы слов' },
            { key: 'irregular', label: 'Неправ. глаголы' },
            { key: 'phrasal', label: 'Фразовые' },
          ] as { key: LearnSubTab; label: string }[]
        ).map((t) => {
          const active = subTab === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => {
                setSubTab(t.key);
                setActiveTopic(null);
              }}
              style={[
                styles.subTabBtn,
                {
                  backgroundColor: active ? theme.colors.primary : theme.colors.card,
                  borderColor: active ? theme.colors.primary : theme.colors.cardBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.subTabText,
                  {
                    color: active
                      ? theme.isDark
                        ? '#0b013c'
                        : '#ffffff'
                      : theme.colors.textSecondary,
                  },
                ]}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* TAB 0: CONVERSATION FLASHCARDS (MOST FREQUENT SPOKEN PHRASES) */}
      {subTab === 'cards' && currentCard && (
        <View>
          {/* Progress Banner */}
          <LinearGradient
            colors={theme.gradients.cosmosHero}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.verbBanner}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.verbBannerTitle}>ЧАСТЫЕ ФРАЗЫ В РАЗГОВОРЕ</Text>
              <Text style={styles.verbBannerSub}>
                Знаю: {masteredCardIds.length} из {CONVERSATION_CARDS.length} • Карточка{' '}
                {(cardIndex % filteredCards.length) + 1}/{filteredCards.length}
              </Text>
            </View>
            <View style={styles.progressCircle}>
              <Text style={styles.progressCircleText}>
                {Math.round((masteredCardIds.length / CONVERSATION_CARDS.length) * 100)}%
              </Text>
            </View>
          </LinearGradient>

          {/* Category Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingBottom: 14 }}
          >
            {CARD_CATEGORIES.map((cat) => {
              const active = cardCategory === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => {
                    setCardCategory(cat);
                    setCardIndex(0);
                    setCardFlipped(false);
                  }}
                  style={[
                    styles.groupChip,
                    {
                      backgroundColor: active
                        ? theme.colors.primary
                        : theme.colors.card,
                      borderColor: active
                        ? theme.colors.primary
                        : theme.colors.cardBorder,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: active
                        ? theme.isDark
                          ? '#0b013c'
                          : '#ffffff'
                        : theme.colors.textSecondary,
                    }}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Interactive Flip Flashcard */}
          <View
            style={[
              styles.convCard,
              {
                backgroundColor: theme.colors.card,
                borderColor: masteredCardIds.includes(currentCard.id)
                  ? theme.colors.success
                  : theme.colors.cardBorder,
              },
            ]}
          >
            {/* Card Top Row */}
            <View style={styles.convTopRow}>
              <View style={styles.freqPill}>
                <Text style={styles.freqPillText}>★ {currentCard.frequencyLabel}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Pressable
                  onPress={() => speakEnglish(currentCard.phrase, 0.88)}
                  style={[styles.roundIconBtn, { backgroundColor: theme.colors.bg }]}
                >
                  <Ionicons
                    name="volume-high-outline"
                    size={18}
                    color={theme.colors.primary}
                  />
                </Pressable>
                <Pressable
                  onPress={() =>
                    saveWord({
                      word: currentCard.phrase,
                      ipa: currentCard.ipa,
                      translation: currentCard.translation,
                      contextEn: `${currentCard.dialogueA} ${currentCard.dialogueB}`,
                      contextRu: currentCard.dialogueRu,
                      sourceTitle: `Топ речи • ${currentCard.category}`,
                    })
                  }
                  style={[
                    styles.roundIconBtn,
                    {
                      backgroundColor: isWordSaved(currentCard.phrase)
                        ? theme.colors.success
                        : theme.colors.gold,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      isWordSaved(currentCard.phrase)
                        ? 'checkmark'
                        : 'bookmark-outline'
                    }
                    size={18}
                    color="#0b013c"
                  />
                </Pressable>
              </View>
            </View>

            {/* Tap Area to Flip */}
            <Pressable
              onPress={() => setCardFlipped((f) => !f)}
              style={styles.convTapBody}
            >
              <Text style={[styles.convPhrase, { color: theme.colors.text }]}>
                {currentCard.phrase}
              </Text>
              <Text style={[styles.convIpa, { color: theme.colors.primary }]}>
                {currentCard.ipa} • {currentCard.level}
              </Text>

              {/* Mini Spoken Dialogue */}
              <View
                style={[
                  styles.dialogueBox,
                  {
                    backgroundColor: theme.isDark ? '#140e33' : '#fefaf3',
                    borderLeftColor: theme.colors.gold,
                  },
                ]}
              >
                <Text style={[styles.dialogueLine, { color: theme.colors.text }]}>
                  — {currentCard.dialogueA}
                </Text>
                <Text
                  style={[
                    styles.dialogueLine,
                    { color: theme.colors.primary, fontWeight: '700', marginTop: 4 },
                  ]}
                >
                  — {currentCard.dialogueB}
                </Text>
              </View>

              {!cardFlipped ? (
                <View style={[styles.flipHintPill, { borderColor: theme.colors.gold }]}>
                  <Ionicons
                    name="sync-outline"
                    size={14}
                    color={theme.colors.textSecondary}
                  />
                  <Text style={[styles.flipHintText, { color: theme.colors.textSecondary }]}>
                    Нажми на карточку, чтобы перевернуть
                  </Text>
                </View>
              ) : (
                <View style={styles.convBackBox}>
                  <View
                    style={[styles.goldRule, { backgroundColor: theme.colors.gold, alignSelf: 'center' }]}
                  />
                  <Text style={[styles.convTranslation, { color: theme.colors.text }]}>
                    {currentCard.translation}
                  </Text>
                  <Text
                    style={[styles.convDialogueRu, { color: theme.colors.textSecondary }]}
                  >
                    {currentCard.dialogueRu}
                  </Text>
                  <View
                    style={[
                      styles.usageTipBox,
                      {
                        backgroundColor: theme.isDark
                          ? 'rgba(59, 214, 255, 0.12)'
                          : '#e9f2fa',
                      },
                    ]}
                  >
                    <Text style={[styles.usageTipText, { color: theme.colors.text }]}>
                      💡 {currentCard.usageTip}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      speakEnglish(
                        `${currentCard.dialogueA} ${currentCard.dialogueB}`,
                        0.9
                      )
                    }
                    style={styles.listenDialogueBtn}
                  >
                    <Ionicons name="ear-outline" size={15} color={theme.colors.primary} />
                    <Text style={[styles.listenDialogueText, { color: theme.colors.primary }]}>
                      Озвучить весь диалог
                    </Text>
                  </Pressable>
                </View>
              )}
            </Pressable>

            {/* Bottom Navigation & Mastered Button */}
            <View style={styles.convFooterRow}>
              <Pressable
                onPress={() => goCard(-1)}
                style={[styles.navCircleBtn, { borderColor: theme.colors.cardBorder }]}
              >
                <Ionicons name="chevron-back" size={20} color={theme.colors.text} />
              </Pressable>

              <Pressable
                onPress={() => {
                  if (!masteredCardIds.includes(currentCard.id)) {
                    toggleMasteredCard(currentCard.id);
                  }
                  goCard(1);
                }}
                style={{ flex: 1 }}
              >
                <LinearGradient
                  colors={
                    masteredCardIds.includes(currentCard.id)
                      ? ['#16a34a', '#22c55e']
                      : theme.gradients.primaryButton
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.knowBtn}
                >
                  <Ionicons name="checkmark-circle-outline" size={18} color="#ffffff" />
                  <Text style={styles.knowBtnText}>
                    {masteredCardIds.includes(currentCard.id)
                      ? 'УЖЕ ЗНАЮ • ДАЛЬШЕ'
                      : 'ЗНАЮ ЭТУ ФРАЗУ'}
                  </Text>
                </LinearGradient>
              </Pressable>

              <Pressable
                onPress={() => goCard(1)}
                style={[styles.navCircleBtn, { borderColor: theme.colors.cardBorder }]}
              >
                <Ionicons name="chevron-forward" size={20} color={theme.colors.text} />
              </Pressable>
            </View>
          </View>

          {/* Compact Quick-Jump List */}
          <Text style={[styles.deckListHeader, { color: theme.colors.textSecondary }]}>
            ВСЕ ФРАЗЫ В ПОДБОРКЕ ({filteredCards.length})
          </Text>
          <View style={styles.deckPillsWrap}>
            {filteredCards.map((c, idx) => {
              const isCurrent = c.id === currentCard.id;
              const isMastered = masteredCardIds.includes(c.id);
              return (
                <Pressable
                  key={c.id}
                  onPress={() => {
                    setCardIndex(idx);
                    setCardFlipped(false);
                  }}
                  style={[
                    styles.deckMiniPill,
                    {
                      backgroundColor: isCurrent
                        ? theme.colors.primary
                        : theme.colors.card,
                      borderColor: isMastered
                        ? theme.colors.success
                        : theme.colors.cardBorder,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: isCurrent
                        ? theme.isDark
                          ? '#0b013c'
                          : '#ffffff'
                        : theme.colors.text,
                    }}
                  >
                    {isMastered ? '✓ ' : ''}
                    {c.phrase}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* TAB 1: THEMATIC VOCABULARY */}
      {subTab === 'topics' && !activeTopic && (
        <View style={styles.topicGrid}>
          {VOCAB_TOPICS.map((topic) => (
            <Pressable
              key={topic.id}
              onPress={() => setActiveTopic(topic)}
              style={[
                styles.topicCard,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.cardBorder,
                },
              ]}
            >
              <LinearGradient
                colors={topic.coverGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.topicCover}
              >
                <Ionicons name={topic.icon as any} size={32} color="#ffffff" />
                <View style={styles.topicLevelBadge}>
                  <Text style={styles.topicLevelText}>{topic.level}</Text>
                </View>
              </LinearGradient>
              <View style={styles.topicBody}>
                <Text style={[styles.topicTitle, { color: theme.colors.text }]}>
                  {topic.title}
                </Text>
                <Text
                  style={[styles.topicSub, { color: theme.colors.textSecondary }]}
                  numberOfLines={2}
                >
                  {topic.subtitle}
                </Text>
                <Text style={[styles.topicCount, { color: theme.colors.primary }]}>
                  {topic.words.length}{' '}
                  {topic.words.length % 10 === 1 && topic.words.length % 100 !== 11
                    ? 'слово'
                    : topic.words.length % 10 >= 2 &&
                      topic.words.length % 10 <= 4 &&
                      (topic.words.length % 100 < 10 || topic.words.length % 100 >= 20)
                    ? 'слова'
                    : 'слов'}{' '}
                  с примерами →
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {/* TOPIC DETAIL VIEW */}
      {subTab === 'topics' && activeTopic && (
        <View>
          <Pressable
            onPress={() => setActiveTopic(null)}
            style={styles.backToTopics}
          >
            <Ionicons name="arrow-back" size={18} color={theme.colors.primary} />
            <Text style={[styles.backText, { color: theme.colors.primary }]}>
              Все темы
            </Text>
          </Pressable>

          <LinearGradient
            colors={activeTopic.coverGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.topicHero}
          >
            <Ionicons name={activeTopic.icon as any} size={30} color="#ffffff" />
            <Text style={styles.topicHeroTitle}>
              {activeTopic.title.toUpperCase()}
            </Text>
            <Text style={styles.topicHeroSub}>{activeTopic.subtitle}</Text>
          </LinearGradient>

          <View style={{ gap: 12 }}>
            {activeTopic.words.map((w) => {
              const saved = isWordSaved(w.word);
              return (
                <View
                  key={w.id}
                  style={[
                    styles.wordCard,
                    {
                      backgroundColor: theme.colors.card,
                      borderColor: theme.colors.cardBorder,
                    },
                  ]}
                >
                  <View style={styles.wordTopRow}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={[styles.wordMain, { color: theme.colors.text }]}>
                          {w.word}
                        </Text>
                        <Text style={[styles.wordIpa, { color: theme.colors.primary }]}>
                          {w.ipa}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.wordTranslation,
                          { color: theme.colors.textSecondary },
                        ]}
                      >
                        {w.translation}
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => speakEnglish(w.word, 0.85)}
                      style={[
                        styles.roundIconBtn,
                        { backgroundColor: theme.colors.bg },
                      ]}
                    >
                      <Ionicons
                        name="volume-high-outline"
                        size={18}
                        color={theme.colors.primary}
                      />
                    </Pressable>

                    <Pressable
                      onPress={() =>
                        saveWord({
                          word: w.word,
                          ipa: w.ipa,
                          translation: w.translation,
                          contextEn: w.exampleEn,
                          contextRu: w.exampleRu,
                          sourceTitle: `${activeTopic.title} (${w.mediaSource})`,
                        })
                      }
                      style={[
                        styles.roundIconBtn,
                        {
                          backgroundColor: saved
                            ? theme.colors.success
                            : theme.colors.gold,
                        },
                      ]}
                    >
                      <Ionicons
                        name={saved ? 'checkmark' : 'bookmark-outline'}
                        size={18}
                        color="#0b013c"
                      />
                    </Pressable>
                  </View>

                  <View
                    style={[
                      styles.quoteBox,
                      {
                        backgroundColor: theme.isDark ? '#140e33' : '#fefaf3',
                        borderLeftColor: theme.colors.gold,
                      },
                    ]}
                  >
                    <Text style={[styles.quoteEn, { color: theme.colors.text }]}>
                      “{w.exampleEn}”
                    </Text>
                    <Text style={[styles.quoteRu, { color: theme.colors.textSecondary }]}>
                      {w.exampleRu}
                    </Text>
                    <Text style={[styles.quoteSrc, { color: theme.colors.primary }]}>
                      🎬 {w.mediaSource}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* TAB 2: IRREGULAR VERBS (TABLE + 3-FORM TRAINER) */}
      {subTab === 'irregular' && (
        <View>
          {/* Progress & Mode Toggle Card */}
          <LinearGradient
            colors={theme.gradients.cosmosHero}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.verbBanner}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.verbBannerTitle}>НЕПРАВИЛЬНЫЕ ГЛАГОЛЫ</Text>
              <Text style={styles.verbBannerSub}>
                Выучено: {masteredVerbIds.length} из {IRREGULAR_VERBS.length}
              </Text>
            </View>
            <Pressable
              onPress={() => setQuizMode((q) => !q)}
              style={styles.trainerToggleBtn}
            >
              <Ionicons
                name={quizMode ? 'list-outline' : 'flash-outline'}
                size={16}
                color="#0b013c"
              />
              <Text style={styles.trainerToggleText}>
                {quizMode ? 'Список' : 'Тренажёр V2/V3'}
              </Text>
            </Pressable>
          </LinearGradient>

          {quizMode ? (
            <View
              style={[
                styles.quizCard,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.cardBorder,
                },
              ]}
            >
              <Text style={[styles.quizGroup, { color: theme.colors.primary }]}>
                {currentQuizVerb.group}
              </Text>
              <View style={styles.quizV1Row}>
                <Text style={[styles.quizV1, { color: theme.colors.text }]}>
                  {currentQuizVerb.v1}
                </Text>
                <Pressable
                  onPress={() => speakEnglish(currentQuizVerb.v1, 0.85)}
                  style={[styles.roundIconBtn, { backgroundColor: theme.colors.bg }]}
                >
                  <Ionicons name="volume-high-outline" size={18} color={theme.colors.primary} />
                </Pressable>
              </View>
              <Text style={[styles.quizTranslation, { color: theme.colors.textSecondary }]}>
                {currentQuizVerb.translation}
              </Text>

              <Text style={[styles.quizLabel, { color: theme.colors.textSecondary }]}>
                V2 (Past Simple)
              </Text>
              <TextInput
                value={v2Input}
                onChangeText={(t) => {
                  setV2Input(t);
                  setQuizFeedback('idle');
                }}
                placeholder="Например: went"
                placeholderTextColor={theme.colors.textMuted}
                autoCapitalize="none"
                style={[
                  styles.quizInput,
                  {
                    backgroundColor: theme.colors.inputBg,
                    borderColor: theme.colors.cardBorder,
                    color: theme.colors.text,
                  },
                ]}
              />

              <Text style={[styles.quizLabel, { color: theme.colors.textSecondary }]}>
                V3 (Past Participle)
              </Text>
              <TextInput
                value={v3Input}
                onChangeText={(t) => {
                  setV3Input(t);
                  setQuizFeedback('idle');
                }}
                placeholder="Например: gone"
                placeholderTextColor={theme.colors.textMuted}
                autoCapitalize="none"
                style={[
                  styles.quizInput,
                  {
                    backgroundColor: theme.colors.inputBg,
                    borderColor: theme.colors.cardBorder,
                    color: theme.colors.text,
                  },
                ]}
              />

              {quizFeedback === 'correct' && (
                <View style={styles.quizResultOk}>
                  <Text style={styles.quizResultOkText}>
                    ✓ Верно! {currentQuizVerb.v1} – {currentQuizVerb.v2} – {currentQuizVerb.v3}
                  </Text>
                  <Text style={styles.quizQuoteSmall}>
                    “{currentQuizVerb.exampleEn}” ({currentQuizVerb.mediaSource})
                  </Text>
                </View>
              )}

              {quizFeedback === 'wrong' && (
                <View style={styles.quizResultBad}>
                  <Text style={styles.quizResultBadText}>
                    Правильные формы: {currentQuizVerb.v1} – {currentQuizVerb.v2} –{' '}
                    {currentQuizVerb.v3}
                  </Text>
                </View>
              )}

              <View style={styles.quizActions}>
                <Pressable onPress={checkVerbQuiz} style={{ flex: 1 }}>
                  <LinearGradient
                    colors={theme.gradients.primaryButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.quizBtn}
                  >
                    <Text style={styles.quizBtnText}>ПРОВЕРИТЬ</Text>
                  </LinearGradient>
                </Pressable>
                <Pressable
                  onPress={nextQuizVerb}
                  style={[
                    styles.quizNextBtn,
                    { borderColor: theme.colors.primary },
                  ]}
                >
                  <Text style={[styles.quizNextText, { color: theme.colors.primary }]}>
                    Далее →
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingBottom: 12 }}
              >
                {VERB_GROUPS.map((g) => {
                  const active = verbGroupFilter === g;
                  return (
                    <Pressable
                      key={g}
                      onPress={() => setVerbGroupFilter(g)}
                      style={[
                        styles.groupChip,
                        {
                          backgroundColor: active
                            ? theme.colors.primary
                            : theme.colors.card,
                          borderColor: active
                            ? theme.colors.primary
                            : theme.colors.cardBorder,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: active
                            ? theme.isDark
                              ? '#0b013c'
                              : '#ffffff'
                            : theme.colors.textSecondary,
                        }}
                      >
                        {g}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={{ gap: 10 }}>
                {filteredVerbs.map((v) => {
                  const mastered = masteredVerbIds.includes(v.id);
                  return (
                    <View
                      key={v.id}
                      style={[
                        styles.verbCard,
                        {
                          backgroundColor: theme.colors.card,
                          borderColor: mastered
                            ? theme.colors.success
                            : theme.colors.cardBorder,
                        },
                      ]}
                    >
                      <View style={styles.verbFormsRow}>
                        <View style={styles.verbCol}>
                          <Text style={[styles.verbColLabel, { color: theme.colors.textMuted }]}>
                            V1
                          </Text>
                          <Text style={[styles.verbForm, { color: theme.colors.text }]}>
                            {v.v1}
                          </Text>
                        </View>
                        <View style={styles.verbCol}>
                          <Text style={[styles.verbColLabel, { color: theme.colors.textMuted }]}>
                            V2
                          </Text>
                          <Text style={[styles.verbForm, { color: theme.colors.primary }]}>
                            {v.v2}
                          </Text>
                        </View>
                        <View style={styles.verbCol}>
                          <Text style={[styles.verbColLabel, { color: theme.colors.textMuted }]}>
                            V3
                          </Text>
                          <Text style={[styles.verbForm, { color: theme.colors.violet }]}>
                            {v.v3}
                          </Text>
                        </View>

                        <Pressable
                          onPress={() =>
                            speakEnglish(`${v.v1}, ${v.v2.split('/')[0]}, ${v.v3}`, 0.86)
                          }
                          style={[styles.roundIconBtn, { backgroundColor: theme.colors.bg }]}
                        >
                          <Ionicons
                            name="volume-high-outline"
                            size={17}
                            color={theme.colors.primary}
                          />
                        </Pressable>

                        <Pressable
                          onPress={() => toggleMasteredVerb(v.id)}
                          style={[
                            styles.roundIconBtn,
                            {
                              backgroundColor: mastered
                                ? theme.colors.success
                                : theme.colors.bg,
                            },
                          ]}
                        >
                          <Ionicons
                            name={mastered ? 'checkmark' : 'ellipse-outline'}
                            size={17}
                            color={mastered ? '#ffffff' : theme.colors.textMuted}
                          />
                        </Pressable>
                      </View>

                      <Text style={[styles.verbTr, { color: theme.colors.textSecondary }]}>
                        {v.translation} • {v.ipa}
                      </Text>

                      <View
                        style={[
                          styles.quoteBox,
                          {
                            backgroundColor: theme.isDark ? '#140e33' : '#fefaf3',
                            borderLeftColor: theme.colors.gold,
                          },
                        ]}
                      >
                        <Text style={[styles.quoteEn, { color: theme.colors.text }]}>
                          “{v.exampleEn}”
                        </Text>
                        <Text style={[styles.quoteSrc, { color: theme.colors.primary }]}>
                          🎵 {v.mediaSource}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </>
          )}
        </View>
      )}

      {/* TAB 3: PHRASAL VERBS */}
      {subTab === 'phrasal' && (
        <View style={{ gap: 12 }}>
          {PHRASAL_VERBS.map((pv) => {
            const saved = isWordSaved(pv.phrase);
            return (
              <View
                key={pv.id}
                style={[
                  styles.wordCard,
                  {
                    backgroundColor: theme.colors.card,
                    borderColor: theme.colors.cardBorder,
                  },
                ]}
              >
                <View style={styles.wordTopRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.wordMain, { color: theme.colors.text }]}>
                      {pv.phrase}
                    </Text>
                    <Text
                      style={[
                        styles.wordTranslation,
                        { color: theme.colors.primary },
                      ]}
                    >
                      {pv.translation}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => speakEnglish(pv.phrase, 0.85)}
                    style={[styles.roundIconBtn, { backgroundColor: theme.colors.bg }]}
                  >
                    <Ionicons
                      name="volume-high-outline"
                      size={18}
                      color={theme.colors.primary}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      saveWord({
                        word: pv.phrase,
                        translation: pv.translation,
                        contextEn: pv.exampleEn,
                        contextRu: pv.exampleRu,
                        sourceTitle: `Фразовый глагол (${pv.mediaSource})`,
                      })
                    }
                    style={[
                      styles.roundIconBtn,
                      {
                        backgroundColor: saved
                          ? theme.colors.success
                          : theme.colors.gold,
                      },
                    ]}
                  >
                    <Ionicons
                      name={saved ? 'checkmark' : 'bookmark-outline'}
                      size={18}
                      color="#0b013c"
                    />
                  </Pressable>
                </View>

                <Text style={[styles.pvTip, { color: theme.colors.textSecondary }]}>
                  💡 {pv.literalVsReal}
                </Text>

                <View
                  style={[
                    styles.quoteBox,
                    {
                      backgroundColor: theme.isDark ? '#140e33' : '#fefaf3',
                      borderLeftColor: theme.colors.cyan,
                    },
                  ]}
                >
                  <Text style={[styles.quoteEn, { color: theme.colors.text }]}>
                    “{pv.exampleEn}”
                  </Text>
                  <Text style={[styles.quoteRu, { color: theme.colors.textSecondary }]}>
                    {pv.exampleRu}
                  </Text>
                  <Text style={[styles.quoteSrc, { color: theme.colors.primary }]}>
                    🎬 {pv.mediaSource}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  header: { marginBottom: 16 },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  goldRule: {
    width: 48,
    height: 4,
    marginVertical: 8,
  },
  pageSubtitle: {
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 19,
  },
  subTabRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 16,
  },
  subTabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  subTabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#f8cb8a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressCircleText: {
    color: '#f8cb8a',
    fontSize: 12,
    fontWeight: '800',
  },
  convCard: {
    padding: 18,
    borderWidth: 1.5,
    marginBottom: 18,
  },
  convTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  freqPill: {
    backgroundColor: 'rgba(248, 203, 138, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  freqPillText: {
    color: '#b4781f',
    fontSize: 11,
    fontWeight: '800',
  },
  convTapBody: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  convPhrase: {
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
  },
  convIpa: {
    fontSize: 13,
    marginTop: 4,
    marginBottom: 14,
  },
  dialogueBox: {
    width: '100%',
    padding: 12,
    borderLeftWidth: 3,
    marginBottom: 14,
  },
  dialogueLine: {
    fontSize: 13,
    lineHeight: 19,
  },
  flipHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginVertical: 8,
  },
  flipHintText: {
    fontSize: 12,
    fontWeight: '600',
  },
  convBackBox: {
    width: '100%',
    alignItems: 'center',
  },
  convTranslation: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  convDialogueRu: {
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 10,
  },
  usageTipBox: {
    width: '100%',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  usageTipText: {
    fontSize: 12,
    lineHeight: 18,
  },
  listenDialogueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  listenDialogueText: {
    fontSize: 12,
    fontWeight: '700',
  },
  convFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  navCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  knowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: 10,
  },
  knowBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  deckListHeader: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  deckPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  deckMiniPill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderWidth: 1,
    borderRadius: 8,
  },
  topicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  topicCard: {
    width: '48%',
    borderWidth: 1,
    overflow: 'hidden',
  },
  topicCover: {
    height: 92,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  topicLevelBadge: {
    backgroundColor: 'rgba(11, 1, 60, 0.72)',
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  topicLevelText: {
    color: '#f8cb8a',
    fontSize: 11,
    fontWeight: '700',
  },
  topicBody: {
    padding: 12,
  },
  topicTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  topicSub: {
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 17,
    marginBottom: 8,
  },
  topicCount: {
    fontSize: 11,
    fontWeight: '700',
  },
  backToTopics: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  topicHero: {
    padding: 18,
    marginBottom: 14,
  },
  topicHeroTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 8,
  },
  topicHeroSub: {
    color: '#eef6ff',
    fontSize: 13,
    fontStyle: 'italic',
    marginTop: 4,
  },
  wordCard: {
    padding: 14,
    borderWidth: 1,
  },
  wordTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  wordMain: {
    fontSize: 17,
    fontWeight: '800',
  },
  wordIpa: {
    fontSize: 12,
  },
  wordTranslation: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  roundIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteBox: {
    padding: 10,
    borderLeftWidth: 3,
  },
  quoteEn: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  quoteRu: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 3,
  },
  quoteSrc: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 5,
  },
  pvTip: {
    fontSize: 12,
    marginBottom: 10,
  },
  verbBanner: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  verbBannerTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  verbBannerSub: {
    color: '#f8cb8a',
    fontSize: 12,
    marginTop: 3,
    fontWeight: '600',
  },
  trainerToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f8cb8a',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
  },
  trainerToggleText: {
    color: '#0b013c',
    fontSize: 12,
    fontWeight: '800',
  },
  groupChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  verbCard: {
    padding: 14,
    borderWidth: 1,
  },
  verbFormsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  verbCol: {
    flex: 1,
  },
  verbColLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  verbForm: {
    fontSize: 15,
    fontWeight: '800',
  },
  verbTr: {
    fontSize: 12,
    marginBottom: 8,
  },
  quizCard: {
    padding: 18,
    borderWidth: 1,
  },
  quizGroup: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  quizV1Row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quizV1: {
    fontSize: 28,
    fontWeight: '800',
  },
  quizTranslation: {
    fontSize: 15,
    fontStyle: 'italic',
    marginBottom: 14,
  },
  quizLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 5,
    marginTop: 8,
  },
  quizInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  quizResultOk: {
    marginTop: 12,
    padding: 10,
    backgroundColor: 'rgba(34, 197, 94, 0.14)',
    borderRadius: 8,
  },
  quizResultOkText: {
    color: '#16a34a',
    fontWeight: '800',
    fontSize: 13,
  },
  quizQuoteSmall: {
    color: '#15803d',
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
  },
  quizResultBad: {
    marginTop: 12,
    padding: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderRadius: 8,
  },
  quizResultBadText: {
    color: '#dc2626',
    fontWeight: '700',
    fontSize: 13,
  },
  quizActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  quizBtn: {
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  quizBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.6,
  },
  quizNextBtn: {
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quizNextText: {
    fontWeight: '800',
    fontSize: 13,
  },
});
