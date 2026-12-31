import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../store/AppContext';
import { speakEnglish } from '../utils/speech';

interface DictionaryScreenProps {
  onJumpToMedia: (mediaId: string, timeSec?: number) => void;
}

export const DictionaryScreen: React.FC<DictionaryScreenProps> = ({
  onJumpToMedia,
}) => {
  const { theme, savedWords, reviewWord, removeWord } = useApp();
  const [reviewMode, setReviewMode] = useState(false);
  const [flipped, setFlipped] = useState(false);

  const dueWords = useMemo(() => {
    const now = Date.now();
    return savedWords.filter((w) => w.nextReviewAt <= now);
  }, [savedWords]);

  const activeCard = dueWords[0] ?? savedWords[0] ?? null;

  const handleRate = (quality: 1 | 3 | 4 | 5) => {
    if (!activeCard) return;
    reviewWord(activeCard.id, quality);
    setFlipped(false);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.bg }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.pageTitle, { color: theme.colors.text }]}>
          СЛОВАРЬ И SRS
        </Text>
        <View style={[styles.goldRule, { backgroundColor: theme.colors.gold }]} />
        <Text style={[styles.pageSubtitle, { color: theme.colors.textSecondary }]}>
          Интервальное повторение слов с привязкой к живым цитатам из фильмов и песен
        </Text>
      </View>

      {/* SRS Summary Hero */}
      <LinearGradient
        colors={theme.gradients.cosmosHero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.srsBanner}
      >
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{savedWords.length}</Text>
            <Text style={styles.statLabel}>Всего слов</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#f8cb8a' }]}>
              {dueWords.length}
            </Text>
            <Text style={styles.statLabel}>На повторение</Text>
          </View>
        </View>

        <Pressable
          onPress={() => {
            setReviewMode((r) => !r);
            setFlipped(false);
          }}
          disabled={savedWords.length === 0}
          style={{ marginTop: 14 }}
        >
          <LinearGradient
            colors={['#478ac9', '#24d9ea']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.startBtn}
          >
            <Ionicons
              name={reviewMode ? 'list-outline' : 'albums-outline'}
              size={18}
              color="#ffffff"
            />
            <Text style={styles.startBtnText}>
              {reviewMode
                ? 'ВЕРНУТЬСЯ К СПИСКУ СЛОВ'
                : dueWords.length > 0
                ? `ПОВТОРИТЬ КАРТОЧКИ (${dueWords.length})`
                : 'ТРЕНИРОВАТЬ ВСЕ КАРТОЧКИ'}
            </Text>
          </LinearGradient>
        </Pressable>
      </LinearGradient>

      {/* FLASHCARD REVIEW MODE */}
      {reviewMode && activeCard ? (
        <View
          style={[
            styles.flashcard,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.cardBorder,
            },
          ]}
        >
          <View style={styles.flashTop}>
            <Text style={[styles.flashSource, { color: theme.colors.primary }]}>
              🎬 {activeCard.sourceTitle}
            </Text>
            <Pressable
              onPress={() => speakEnglish(activeCard.word, 0.85)}
              style={[styles.speakCircle, { backgroundColor: theme.colors.bg }]}
            >
              <Ionicons
                name="volume-high-outline"
                size={20}
                color={theme.colors.primary}
              />
            </Pressable>
          </View>

          <Pressable
            onPress={() => setFlipped((f) => !f)}
            style={styles.flashBody}
          >
            <Text style={[styles.flashWord, { color: theme.colors.text }]}>
              {activeCard.word}
            </Text>
            {activeCard.ipa ? (
              <Text style={[styles.flashIpa, { color: theme.colors.primary }]}>
                {activeCard.ipa}
              </Text>
            ) : null}

            <Text style={[styles.flashQuote, { color: theme.colors.textSecondary }]}>
              “{activeCard.contextEn}”
            </Text>

            {!flipped ? (
              <View style={[styles.tapHint, { borderColor: theme.colors.gold }]}>
                <Text style={[styles.tapHintText, { color: theme.colors.textSecondary }]}>
                  Нажмите, чтобы открыть перевод
                </Text>
              </View>
            ) : (
              <View style={styles.answerReveal}>
                <View style={[styles.revealBar, { backgroundColor: theme.colors.gold }]} />
                <Text style={[styles.flashTranslation, { color: theme.colors.text }]}>
                  {activeCard.translation}
                </Text>
                {activeCard.contextRu ? (
                  <Text style={[styles.flashQuoteRu, { color: theme.colors.textSecondary }]}>
                    {activeCard.contextRu}
                  </Text>
                ) : null}
              </View>
            )}
          </Pressable>

          {flipped && (
            <View style={styles.rateRow}>
              {(
                [
                  { q: 1, label: 'Снова', sub: '10 мин', color: '#ef4444' },
                  { q: 3, label: 'Трудно', sub: '1 дн', color: '#f59e0b' },
                  { q: 4, label: 'Хорошо', sub: '3 дн', color: '#478ac9' },
                  { q: 5, label: 'Легко', sub: '6+ дн', color: '#16a34a' },
                ] as const
              ).map((r) => (
                <Pressable
                  key={r.q}
                  onPress={() => handleRate(r.q)}
                  style={[styles.rateBtn, { backgroundColor: r.color }]}
                >
                  <Text style={styles.rateLabel}>{r.label}</Text>
                  <Text style={styles.rateSub}>{r.sub}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      ) : (
        /* WORD LIST */
        <View style={{ gap: 10 }}>
          {savedWords.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.cardBorder,
                },
              ]}
            >
              <Ionicons
                name="bookmark-outline"
                size={36}
                color={theme.colors.textMuted}
              />
              <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                Словарь пока пуст. Нажмите на любое слово в субтитрах фильма или в разделе «Учить», чтобы добавить его сюда.
              </Text>
            </View>
          ) : (
            savedWords.map((w) => {
              const isDue = w.nextReviewAt <= Date.now();
              return (
                <View
                  key={w.id}
                  style={[
                    styles.wordItem,
                    {
                      backgroundColor: theme.colors.card,
                      borderColor: theme.colors.cardBorder,
                    },
                  ]}
                >
                  <View style={styles.wordHeader}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={[styles.wordText, { color: theme.colors.text }]}>
                          {w.word}
                        </Text>
                        {isDue && (
                          <View style={styles.dueDot}>
                            <Text style={styles.dueDotText}>Повторить</Text>
                          </View>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.wordTr,
                          { color: theme.colors.primary },
                        ]}
                      >
                        {w.translation}
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => speakEnglish(w.word, 0.85)}
                      style={[styles.iconCircle, { backgroundColor: theme.colors.bg }]}
                    >
                      <Ionicons
                        name="volume-high-outline"
                        size={17}
                        color={theme.colors.primary}
                      />
                    </Pressable>

                    <Pressable
                      onPress={() => removeWord(w.id)}
                      style={[styles.iconCircle, { backgroundColor: theme.colors.bg }]}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={16}
                        color={theme.colors.textMuted}
                      />
                    </Pressable>
                  </View>

                  <Text
                    style={[styles.wordContext, { color: theme.colors.textSecondary }]}
                  >
                    “{w.contextEn}”
                  </Text>

                  <View style={styles.wordFooter}>
                    <Text
                      style={[styles.wordSource, { color: theme.colors.textMuted }]}
                      numberOfLines={1}
                    >
                      {w.sourceTitle}
                    </Text>
                    {w.sourceMediaId && (
                      <Pressable
                        onPress={() =>
                          onJumpToMedia(w.sourceMediaId!, w.sourceTimeSec)
                        }
                        style={styles.watchMomentBtn}
                      >
                        <Ionicons name="play-circle-outline" size={14} color="#478ac9" />
                        <Text style={styles.watchMomentText}>К моменту</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  header: { marginBottom: 16 },
  pageTitle: { fontSize: 22, fontWeight: '800', letterSpacing: 0.8 },
  goldRule: { width: 48, height: 4, marginVertical: 8 },
  pageSubtitle: { fontSize: 13, fontStyle: 'italic', lineHeight: 19 },
  srsBanner: { padding: 18, marginBottom: 16 },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statBox: { alignItems: 'center' },
  statNum: { color: '#ffffff', fontSize: 28, fontWeight: '800' },
  statLabel: { color: '#c7c3e6', fontSize: 12, marginTop: 2 },
  statDivider: { width: 1, height: 34, backgroundColor: '#3a306e' },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
  },
  startBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  flashcard: {
    padding: 20,
    borderWidth: 1,
    minHeight: 300,
    justifyContent: 'space-between',
  },
  flashTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  flashSource: { fontSize: 12, fontWeight: '700', flex: 1 },
  speakCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashBody: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  flashWord: { fontSize: 30, fontWeight: '800', textAlign: 'center' },
  flashIpa: { fontSize: 14, marginTop: 4 },
  flashQuote: {
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 20,
  },
  tapHint: {
    marginTop: 22,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 8,
  },
  tapHintText: { fontSize: 12, fontWeight: '600' },
  answerReveal: { alignItems: 'center', marginTop: 16, width: '100%' },
  revealBar: { width: 44, height: 3, marginBottom: 12 },
  flashTranslation: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  flashQuoteRu: {
    fontSize: 13,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 6,
  },
  rateRow: { flexDirection: 'row', gap: 6, marginTop: 12 },
  rateBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  rateLabel: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  rateSub: { color: 'rgba(255,255,255,0.85)', fontSize: 10, marginTop: 2 },
  emptyCard: {
    padding: 28,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  emptyText: { textAlign: 'center', fontSize: 13, lineHeight: 20 },
  wordItem: { padding: 14, borderWidth: 1 },
  wordHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wordText: { fontSize: 16, fontWeight: '800' },
  wordTr: { fontSize: 14, fontWeight: '600', marginTop: 2 },
  dueDot: {
    backgroundColor: '#f8cb8a',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  dueDotText: { color: '#0b013c', fontSize: 10, fontWeight: '800' },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordContext: {
    fontSize: 13,
    fontStyle: 'italic',
    marginTop: 8,
    lineHeight: 18,
  },
  wordFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  wordSource: { fontSize: 11, flex: 1 },
  watchMomentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  watchMomentText: { color: '#478ac9', fontSize: 12, fontWeight: '700' },
});
