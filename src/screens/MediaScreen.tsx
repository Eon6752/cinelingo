import React, { useMemo, useState } from 'react';
import {
  Modal,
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
import { MediaCategory, MediaItem } from '../types';
import { extractYouTubeId } from '../utils/youtube';
import {
  LrcLibTrack,
  parseLrcToSubtitles,
  searchLrcLib,
} from '../utils/lrclib';

interface MediaScreenProps {
  onSelectMedia: (item: MediaItem) => void;
}

const CATEGORY_FILTERS: { key: 'all' | MediaCategory; label: string }[] = [
  { key: 'all', label: 'Все' },
  { key: 'movie', label: 'Фильмы' },
  { key: 'series', label: 'Сериалы' },
  { key: 'song', label: 'Песни' },
];

export const MediaScreen: React.FC<MediaScreenProps> = ({ onSelectMedia }) => {
  const { theme, themeMode, toggleTheme, mediaList, addCustomMedia, streakDays } = useApp();
  const [filter, setFilter] = useState<'all' | MediaCategory>('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [customCategory, setCustomCategory] = useState<MediaCategory>('song');
  const [errorMsg, setErrorMsg] = useState('');
  const [lrcResults, setLrcResults] = useState<LrcLibTrack[]>([]);
  const [selectedLrc, setSelectedLrc] = useState<LrcLibTrack | null>(null);
  const [searchingLrc, setSearchingLrc] = useState(false);

  const featured = mediaList[0];

  const filteredMedia = useMemo(() => {
    if (filter === 'all') return mediaList;
    return mediaList.filter((m) => m.category === filter);
  }, [filter, mediaList]);

  const handleSearchLyrics = async () => {
    const q = titleInput.trim();
    if (!q) {
      setErrorMsg('Введите название песни и исполнителя, чтобы найти текст');
      return;
    }
    setErrorMsg('');
    setSearchingLrc(true);
    try {
      const tracks = await searchLrcLib(q);
      setLrcResults(tracks);
      if (tracks.length === 0) {
        setErrorMsg('Текст в LRCLIB не найден — попробуйте уточнить название на английском');
      }
    } catch {
      setErrorMsg('Не удалось связаться с LRCLIB (проверьте интернет)');
    } finally {
      setSearchingLrc(false);
    }
  };

  const handleAddYouTube = () => {
    const ytId = extractYouTubeId(urlInput);
    if (!ytId) {
      setErrorMsg('Вставьте корректную ссылку YouTube (youtube.com или youtu.be)');
      return;
    }
    const parsedLines = selectedLrc
      ? parseLrcToSubtitles(selectedLrc.syncedLyrics, selectedLrc.plainLyrics)
      : [];

    const displayTitle =
      titleInput.trim() ||
      (selectedLrc ? `${selectedLrc.artistName} — ${selectedLrc.trackName}` : 'Моё видео с YouTube');

    const newItem: MediaItem = {
      id: `custom-${Date.now()}`,
      title: displayTitle,
      subtitle:
        customCategory === 'song'
          ? selectedLrc
            ? 'Песня • Синхронизированный текст LRCLIB'
            : 'Песня • Пользовательский трек'
          : customCategory === 'series'
          ? 'Сериал • Пользовательский отрывок'
          : 'Фильм • Пользовательский отрывок',
      category: customCategory,
      level: 'B1',
      youtubeId: ytId,
      durationLabel: selectedLrc?.duration
        ? `${Math.floor(selectedLrc.duration / 60)}:${String(
            Math.floor(selectedLrc.duration % 60)
          ).padStart(2, '0')}`
        : 'YouTube',
      accentColor: '#f8cb8a',
      coverGradient: ['#0b013c', '#478ac9'],
      coverEmoji: customCategory === 'song' ? '🎧' : '🎬',
      tag: selectedLrc ? 'Текст из LRCLIB' : 'Добавлено вами',
      description: selectedLrc
        ? `Автоматически загружено ${parsedLines.length} строк текста с таймкодами и упражнениями на слух.`
        : 'Ваше видео из YouTube. Смотрите с замедлением 0.75x и добавляйте новые слова в словарь.',
      isCustom: true,
      lines:
        parsedLines.length > 0
          ? parsedLines
          : [
              {
                id: `custom-l1-${Date.now()}`,
                startSec: 0,
                endSec: 15,
                en: 'Tip: Use 0.75x speed while watching and tap any phrase to practice pronunciation.',
                ru: 'Совет: включите скорость 0.75x. Для песен можно подгрузить текст автоматически через поиск LRCLIB выше!',
                aiBreakdown:
                  'Для песен используйте кнопку «Найти текст (LRCLIB)» — приложение автоматически создаст субтитры с таймкодами и задания на аудирование.',
                words: [
                  {
                    word: 'pronunciation',
                    normalized: 'pronunciation',
                    ipa: '/prəˌnʌnsiˈeɪʃn/',
                    translation: 'произношение',
                    contextNote: 'Обратите внимание на чтение: pro-nun-ci-a-tion.',
                    partOfSpeech: 'существительное',
                  },
                ],
              },
            ],
    };

    addCustomMedia(newItem);
    setUrlInput('');
    setTitleInput('');
    setLrcResults([]);
    setSelectedLrc(null);
    setErrorMsg('');
    setModalVisible(false);
    onSelectMedia(newItem);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.bg }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Bar — inspired by Travel.co transparent header */}
      <View style={styles.topBar}>
        <View>
          <Text style={[styles.brand, { color: theme.colors.text }]}>CineLingo</Text>
          <Text style={[styles.brandSub, { color: theme.colors.textSecondary }]}>
            English through Cinema & Music
          </Text>
        </View>
        <View style={styles.topActions}>
          <View
            style={[
              styles.streakBadge,
              {
                backgroundColor: theme.isDark ? '#251e4a' : '#ffffff',
                borderColor: theme.colors.cardBorder,
              },
            ]}
          >
            <Ionicons name="flame" size={16} color="#f59e0b" />
            <Text style={[styles.streakText, { color: theme.colors.text }]}>
              {streakDays} дн.
            </Text>
          </View>
          <Pressable
            onPress={toggleTheme}
            style={[
              styles.themeBtn,
              {
                backgroundColor: theme.isDark ? '#251e4a' : '#ffffff',
                borderColor: theme.colors.cardBorder,
              },
            ]}
          >
            <Ionicons
              name={themeMode === 'cosmos' ? 'sunny-outline' : 'moon-outline'}
              size={18}
              color={theme.isDark ? theme.colors.gold : theme.colors.primary}
            />
          </Pressable>
        </View>
      </View>

      {/* Hero Banner — inspired by Space (23167) deep indigo + peach-gold bar + italic copy */}
      {featured && (
        <LinearGradient
          colors={theme.gradients.cosmosHero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroTopRow}>
            <View style={styles.heroTag}>
              <Text style={styles.heroTagText}>{featured.tag.toUpperCase()}</Text>
            </View>
            <View style={styles.levelPill}>
              <Text style={styles.levelPillText}>{featured.level}</Text>
            </View>
          </View>

          <Text style={styles.heroTitle}>{featured.title.toUpperCase()}</Text>
          <View style={styles.goldBar} />
          <Text style={styles.heroDesc}>{featured.description}</Text>

          <View style={styles.heroActions}>
            <Pressable onPress={() => onSelectMedia(featured)} style={styles.heroCtaWrap}>
              <LinearGradient
                colors={['#478ac9', '#24d9ea']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.heroCta}
              >
                <Ionicons name="play" size={16} color="#ffffff" />
                <Text style={styles.heroCtaText}>СМОТРЕТЬ И РАЗБИРАТЬ</Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              onPress={() => setModalVisible(true)}
              style={styles.ghostBtn}
            >
              <Ionicons name="logo-youtube" size={16} color="#f8cb8a" />
              <Text style={styles.ghostBtnText}>Своя ссылка</Text>
            </Pressable>
          </View>
        </LinearGradient>
      )}

      {/* Editorial Section Header — Space + Travel.co mix */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            НАЧНИ СВОЙ ПУТЬ
          </Text>
          <View style={[styles.sectionBar, { backgroundColor: theme.colors.gold }]} />
        </View>
        <Pressable
          onPress={() => setModalVisible(true)}
          style={[styles.addLinkPill, { borderColor: theme.colors.primary }]}
        >
          <Ionicons name="add" size={16} color={theme.colors.primary} />
          <Text style={[styles.addLinkText, { color: theme.colors.primary }]}>
            YouTube
          </Text>
        </Pressable>
      </View>

      {/* Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {CATEGORY_FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? theme.colors.primary : theme.colors.card,
                  borderColor: active ? theme.colors.primary : theme.colors.cardBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  {
                    color: active
                      ? theme.isDark
                        ? '#0b013c'
                        : '#ffffff'
                      : theme.colors.textSecondary,
                  },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 2-Column Travel.co-inspired Media Grid */}
      <View style={styles.grid}>
        {filteredMedia.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => onSelectMedia(item)}
            style={[
              styles.mediaCard,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.cardBorder,
              },
            ]}
          >
            <LinearGradient
              colors={item.coverGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cardCover}
            >
              <Text style={styles.coverEmoji}>{item.coverEmoji}</Text>
              <View style={styles.cardBadgeRow}>
                <View style={styles.cardLevelBadge}>
                  <Text style={styles.cardLevelText}>{item.level}</Text>
                </View>
                <Text style={styles.cardDuration}>{item.durationLabel}</Text>
              </View>
            </LinearGradient>

            <View style={styles.cardBody}>
              <Text
                style={[styles.cardTitle, { color: theme.colors.text }]}
                numberOfLines={2}
              >
                {item.title}
              </Text>
              <View style={styles.cardMetaRow}>
                <Ionicons
                  name={
                    item.category === 'song'
                      ? 'musical-notes-outline'
                      : item.category === 'series'
                      ? 'tv-outline'
                      : 'film-outline'
                  }
                  size={13}
                  color={theme.colors.primary}
                />
                <Text
                  style={[styles.cardSubtitle, { color: theme.colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {item.subtitle}
                </Text>
              </View>
              <Text style={[styles.cardLinesCount, { color: theme.colors.textMuted }]}>
                {item.lines.length} фраз для разбора • Аудирование
              </Text>
            </View>
          </Pressable>
        ))}
      </View>

      {/* Add YouTube Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.cardBorder,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                ДОБАВИТЬ ИЗ YOUTUBE
              </Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={theme.colors.textSecondary} />
              </Pressable>
            </View>

            <Text style={[styles.modalLabel, { color: theme.colors.textSecondary }]}>
              Ссылка на клип, трейлер или сцену из фильма
            </Text>
            <TextInput
              value={urlInput}
              onChangeText={(t) => {
                setUrlInput(t);
                setErrorMsg('');
              }}
              placeholder="https://www.youtube.com/watch?v=..."
              placeholderTextColor={theme.colors.textMuted}
              autoCapitalize="none"
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.inputBg,
                  borderColor: theme.colors.cardBorder,
                  color: theme.colors.text,
                },
              ]}
            />

            <Text style={[styles.modalLabel, { color: theme.colors.textSecondary }]}>
              Название (для песен — найдёт текст с таймкодами)
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={titleInput}
                onChangeText={(t) => {
                  setTitleInput(t);
                  setSelectedLrc(null);
                }}
                placeholder="Например: Adele Hello"
                placeholderTextColor={theme.colors.textMuted}
                style={[
                  styles.input,
                  {
                    flex: 1,
                    backgroundColor: theme.colors.inputBg,
                    borderColor: theme.colors.cardBorder,
                    color: theme.colors.text,
                  },
                ]}
              />
              <Pressable
                onPress={handleSearchLyrics}
                disabled={searchingLrc}
                style={[
                  styles.lrcSearchBtn,
                  { backgroundColor: theme.colors.gold },
                ]}
              >
                <Ionicons name="musical-notes" size={16} color="#0b013c" />
                <Text style={styles.lrcSearchText}>
                  {searchingLrc ? '...' : 'Текст'}
                </Text>
              </Pressable>
            </View>

            {lrcResults.length > 0 && (
              <ScrollView
                style={{ maxHeight: 130, marginTop: 8 }}
                nestedScrollEnabled
              >
                {lrcResults.map((track) => {
                  const chosen = selectedLrc?.id === track.id;
                  return (
                    <Pressable
                      key={track.id}
                      onPress={() => {
                        setSelectedLrc(track);
                        setCustomCategory('song');
                        setTitleInput(`${track.artistName} — ${track.trackName}`);
                      }}
                      style={[
                        styles.lrcItem,
                        {
                          backgroundColor: chosen
                            ? theme.colors.primary
                            : theme.colors.bg,
                          borderColor: theme.colors.cardBorder,
                        },
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: chosen
                            ? theme.isDark
                              ? '#0b013c'
                              : '#ffffff'
                            : theme.colors.text,
                        }}
                      >
                        {track.artistName} — {track.trackName}
                      </Text>
                      <Text
                        style={{
                          fontSize: 10,
                          color: chosen
                            ? theme.isDark
                              ? '#0b013c'
                              : '#eef6ff'
                            : theme.colors.textMuted,
                        }}
                      >
                        {track.syncedLyrics
                          ? '✓ С таймкодами (LRC)'
                          : 'Текст без таймкодов'}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <View style={styles.modalCats}>
              {(['movie', 'series', 'song'] as MediaCategory[]).map((cat) => {
                const active = customCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setCustomCategory(cat)}
                    style={[
                      styles.catPill,
                      {
                        backgroundColor: active
                          ? theme.colors.primary
                          : theme.colors.bg,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '600',
                        color: active
                          ? theme.isDark
                            ? '#0b013c'
                            : '#ffffff'
                          : theme.colors.textSecondary,
                      }}
                    >
                      {cat === 'movie' ? 'Фильм' : cat === 'series' ? 'Сериал' : 'Песня'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

            <Pressable onPress={handleAddYouTube} style={{ marginTop: 14 }}>
              <LinearGradient
                colors={theme.gradients.primaryButton}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.modalSubmit}
              >
                <Text style={styles.modalSubmitText}>ОТКРЫТЬ В ПЛЕЕРЕ</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  brand: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  brandSub: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 1,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  streakText: {
    fontSize: 13,
    fontWeight: '700',
  },
  themeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    padding: 20,
    borderRadius: 4, // Crisp editorial geometry inspired by Space template
    marginBottom: 22,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  heroTag: {
    backgroundColor: 'rgba(248, 203, 138, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  heroTagText: {
    color: '#f8cb8a',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  levelPill: {
    borderWidth: 1,
    borderColor: '#3bd6ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  levelPillText: {
    color: '#3bd6ff',
    fontSize: 12,
    fontWeight: '700',
  },
  heroTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.8,
    lineHeight: 28,
  },
  goldBar: {
    width: 56,
    height: 4,
    backgroundColor: '#f8cb8a',
    marginVertical: 12,
  },
  heroDesc: {
    color: '#d8d5f2',
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 20,
    marginBottom: 16,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  heroCtaWrap: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
  },
  heroCtaText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  ghostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: '#f8cb8a',
  },
  ghostBtnText: {
    color: '#f8cb8a',
    fontSize: 12,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  sectionBar: {
    width: 44,
    height: 3,
    marginTop: 5,
  },
  addLinkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  addLinkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  filterRow: {
    gap: 8,
    paddingBottom: 14,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  mediaCard: {
    width: '48%',
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardCover: {
    height: 112,
    padding: 10,
    justifyContent: 'space-between',
  },
  coverEmoji: {
    fontSize: 34,
  },
  cardBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLevelBadge: {
    backgroundColor: 'rgba(11, 1, 60, 0.72)',
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  cardLevelText: {
    color: '#f8cb8a',
    fontSize: 11,
    fontWeight: '700',
  },
  cardDuration: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  cardBody: {
    padding: 10,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 19,
    marginBottom: 4,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  cardSubtitle: {
    fontSize: 11,
    fontStyle: 'italic',
    flex: 1,
  },
  cardLinesCount: {
    fontSize: 11,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 1, 60, 0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  modalCats: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  catPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 8,
  },
  modalSubmit: {
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalSubmitText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  lrcSearchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    borderRadius: 10,
    justifyContent: 'center',
  },
  lrcSearchText: {
    color: '#0b013c',
    fontSize: 12,
    fontWeight: '800',
  },
  lrcItem: {
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 6,
  },
});
