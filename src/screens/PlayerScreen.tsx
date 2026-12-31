import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { MediaItem, SubtitleLine, WordGloss } from '../types';
import { YouTubePlayer } from '../components/YouTubePlayer';
import { useApp } from '../store/AppContext';
import { speakEnglish } from '../utils/speech';
import { formatTime } from '../utils/youtube';

interface PlayerScreenProps {
  media: MediaItem;
  initialTimeSec?: number;
  onBack: () => void;
  onOpenPractice: (contextTitle: string) => void;
}

export const PlayerScreen: React.FC<PlayerScreenProps> = ({
  media,
  initialTimeSec,
  onBack,
  onOpenPractice,
}) => {
  const { theme, saveWord, isWordSaved } = useApp();
  const [mode, setMode] = useState<'subtitles' | 'listening'>('subtitles');
  const [showRussian, setShowRussian] = useState(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [seekTrigger, setSeekTrigger] = useState<{ seconds: number; nonce: number } | null>(
    initialTimeSec !== undefined ? { seconds: initialTimeSec, nonce: 1 } : null
  );
  const [expandedLineId, setExpandedLineId] = useState<string | null>(
    media.lines[0]?.id ?? null
  );
  const [selectedGloss, setSelectedGloss] = useState<{
    gloss: WordGloss;
    line: SubtitleLine;
  } | null>(null);
  const [blankInputs, setBlankInputs] = useState<Record<string, string>>({});
  const [blankStatus, setBlankStatus] = useState<Record<string, 'correct' | 'wrong' | undefined>>({});

  const jumpTo = (seconds: number) => {
    setSeekTrigger({ seconds, nonce: Date.now() });
  };

  const handleWordTap = (rawToken: string, line: SubtitleLine) => {
    const clean = rawToken.replace(/[^a-zA-Z'-]/g, '').toLowerCase();
    if (!clean) return;
    speakEnglish(clean, 0.85);
    const match = line.words.find(
      (w) =>
        w.word.toLowerCase() === clean ||
        w.normalized.toLowerCase().includes(clean)
    );
    const gloss: WordGloss = match ?? {
      word: clean,
      normalized: clean,
      ipa: '',
      translation: 'Нажмите «В словарь», чтобы запомнить в контексте',
      contextNote: `Фраза: "${line.en}"`,
      partOfSpeech: 'слово',
    };
    setSelectedGloss({ gloss, line });
  };

  const handleCheckBlank = (line: SubtitleLine) => {
    if (!line.blankWord) return;
    const answer = (blankInputs[line.id] ?? '').trim().toLowerCase();
    const target = line.blankWord.trim().toLowerCase();
    setBlankStatus((prev) => ({
      ...prev,
      [line.id]: answer === target ? 'correct' : 'wrong',
    }));
  };

  const handleSaveSelected = () => {
    if (!selectedGloss) return;
    saveWord({
      word: selectedGloss.gloss.normalized || selectedGloss.gloss.word,
      ipa: selectedGloss.gloss.ipa,
      translation: selectedGloss.gloss.translation,
      contextEn: selectedGloss.line.en,
      contextRu: selectedGloss.line.ru,
      sourceTitle: media.title,
      sourceMediaId: media.id,
      sourceTimeSec: selectedGloss.line.startSec,
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.cinemaBg }]}>
      {/* Cinema Top Header */}
      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#ffffff" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {media.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {media.subtitle} • {media.level}
          </Text>
        </View>
        <Pressable
          onPress={() => setPlaybackRate((r) => (r === 1 ? 0.75 : 1))}
          style={[
            styles.speedBtn,
            playbackRate === 0.75 && { borderColor: '#3bd6ff', backgroundColor: '#1e2c59' },
          ]}
        >
          <Text style={styles.speedText}>{playbackRate}x</Text>
        </Pressable>
      </View>

      {/* Embedded YouTube Player */}
      <YouTubePlayer
        youtubeId={media.youtubeId}
        seekTrigger={seekTrigger}
        playbackRate={playbackRate}
        height={215}
      />

      {/* Mode Switcher + Controls */}
      <View style={styles.controlsBar}>
        <View style={styles.modeTabs}>
          <Pressable
            onPress={() => setMode('subtitles')}
            style={[styles.modeTab, mode === 'subtitles' && styles.modeTabActive]}
          >
            <Text
              style={[
                styles.modeTabText,
                mode === 'subtitles' && styles.modeTabTextActive,
              ]}
            >
              СУБТИТРЫ И РАЗБОР
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMode('listening')}
            style={[styles.modeTab, mode === 'listening' && styles.modeTabActive]}
          >
            <Text
              style={[
                styles.modeTabText,
                mode === 'listening' && styles.modeTabTextActive,
              ]}
            >
              АУДИРОВАНИЕ
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => setShowRussian((s) => !s)}
          style={styles.ruToggle}
        >
          <Text style={styles.ruToggleText}>{showRussian ? 'RU: ВКЛ' : 'RU: ВЫКЛ'}</Text>
        </Pressable>
      </View>

      {/* Subtitle / Listening Feed */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.feedContent}
        showsVerticalScrollIndicator={false}
      >
        {mode === 'subtitles' ? (
          <>
            <Text style={styles.hintBanner}>
              Нажмите на любое слово для контекстного перевода и озвучки, или на таймкод — чтобы перейти к моменту в видео.
            </Text>
            {media.lines.map((line) => {
              const isExpanded = expandedLineId === line.id;
              const tokens = line.en.split(' ');
              return (
                <View key={line.id} style={styles.lineCard}>
                  <View style={styles.lineTopRow}>
                    <Pressable
                      onPress={() => jumpTo(line.startSec)}
                      style={styles.timeBadge}
                    >
                      <Ionicons name="play" size={12} color="#0b013c" />
                      <Text style={styles.timeText}>{formatTime(line.startSec)}</Text>
                    </Pressable>

                    <View style={styles.lineActions}>
                      <Pressable
                        onPress={() => speakEnglish(line.en, playbackRate === 0.75 ? 0.75 : 0.92)}
                        style={styles.iconAction}
                      >
                        <Ionicons name="volume-high-outline" size={18} color="#3bd6ff" />
                      </Pressable>
                      {line.aiBreakdown && (
                        <Pressable
                          onPress={() =>
                            setExpandedLineId(isExpanded ? null : line.id)
                          }
                          style={[
                            styles.aiChip,
                            isExpanded && { backgroundColor: '#f8cb8a' },
                          ]}
                        >
                          <Ionicons
                            name="sparkles"
                            size={12}
                            color={isExpanded ? '#0b013c' : '#f8cb8a'}
                          />
                          <Text
                            style={[
                              styles.aiChipText,
                              isExpanded && { color: '#0b013c' },
                            ]}
                          >
                            ИИ-разбор
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </View>

                  {/* Interactive Tappable Words */}
                  <View style={styles.wordsWrap}>
                    {tokens.map((tok, idx) => {
                      const clean = tok.replace(/[^a-zA-Z'-]/g, '').toLowerCase();
                      const isKey = line.words.some(
                        (w) =>
                          w.word.toLowerCase() === clean ||
                          w.normalized.toLowerCase().includes(clean)
                      );
                      return (
                        <Pressable
                          key={`${line.id}-${idx}`}
                          onPress={() => handleWordTap(tok, line)}
                          style={[styles.wordToken, isKey && styles.wordTokenKey]}
                        >
                          <Text
                            style={[styles.wordText, isKey && styles.wordTextKey]}
                          >
                            {tok}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {showRussian && <Text style={styles.ruText}>{line.ru}</Text>}

                  {isExpanded && line.aiBreakdown && (
                    <View style={styles.breakdownBox}>
                      {line.slangOrIdiom && (
                        <Text style={styles.idiomTag}>
                          ★ {line.slangOrIdiom}
                        </Text>
                      )}
                      <Text style={styles.breakdownText}>{line.aiBreakdown}</Text>
                    </View>
                  )}
                </View>
              );
            })}

            {/* CTA to discuss this scene/song with AI */}
            <Pressable
              onPress={() => onOpenPractice(media.title)}
              style={{ marginTop: 8 }}
            >
              <LinearGradient
                colors={['#583be8', '#3bd6ff']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.discussBtn}
              >
                <Ionicons name="chatbubble-ellipses-outline" size={18} color="#ffffff" />
                <Text style={styles.discussBtnText}>
                  ОБСУДИТЬ СЦЕНУ С ИИ-СОБЕСЕДНИКОМ
                </Text>
              </LinearGradient>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.hintBanner}>
              Прослушайте фрагмент и впишите пропущенное слово на слух.
            </Text>
            {media.lines
              .filter((l) => l.blankWord)
              .map((line) => {
                const status = blankStatus[line.id];
                const masked = line.en.replace(
                  new RegExp(`\\b${line.blankWord}\\b`, 'i'),
                  '________'
                );
                return (
                  <View key={line.id} style={styles.lineCard}>
                    <View style={styles.lineTopRow}>
                      <Pressable
                        onPress={() => jumpTo(line.startSec)}
                        style={styles.timeBadge}
                      >
                        <Ionicons name="play" size={12} color="#0b013c" />
                        <Text style={styles.timeText}>
                          Слушать ({formatTime(line.startSec)})
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => speakEnglish(line.en, 0.8)}
                        style={styles.iconAction}
                      >
                        <Ionicons name="ear-outline" size={18} color="#3bd6ff" />
                      </Pressable>
                    </View>

                    <Text style={styles.maskedText}>{masked}</Text>
                    {showRussian && (
                      <Text style={styles.ruText}>
                        Подсказка: {line.blankHint} ({line.ru})
                      </Text>
                    )}

                    <View style={styles.blankInputRow}>
                      <TextInput
                        value={blankInputs[line.id] ?? ''}
                        onChangeText={(txt) => {
                          setBlankInputs((p) => ({ ...p, [line.id]: txt }));
                          setBlankStatus((p) => ({ ...p, [line.id]: undefined }));
                        }}
                        placeholder="Введите услышанное слово..."
                        placeholderTextColor="#8d87b8"
                        autoCapitalize="none"
                        style={[
                          styles.blankInput,
                          status === 'correct' && { borderColor: '#22c55e' },
                          status === 'wrong' && { borderColor: '#f87171' },
                        ]}
                      />
                      <Pressable
                        onPress={() => handleCheckBlank(line)}
                        style={styles.checkBtn}
                      >
                        <Text style={styles.checkBtnText}>OK</Text>
                      </Pressable>
                    </View>

                    {status === 'correct' && (
                      <Text style={styles.correctMsg}>
                        ✓ Отлично! Правильное слово: {line.blankWord}
                      </Text>
                    )}
                    {status === 'wrong' && (
                      <Text style={styles.wrongMsg}>
                        Почти! Послушайте ещё раз (подсказка: начинается на «
                        {line.blankWord?.slice(0, 2)}...»)
                      </Text>
                    )}
                  </View>
                );
              })}
          </>
        )}
      </ScrollView>

      {/* Selected Word Context Popup Sheet */}
      {selectedGloss && (
        <View style={styles.glossSheet}>
          <View style={styles.glossHeader}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={styles.glossWord}>
                  {selectedGloss.gloss.normalized || selectedGloss.gloss.word}
                </Text>
                {selectedGloss.gloss.ipa ? (
                  <Text style={styles.glossIpa}>{selectedGloss.gloss.ipa}</Text>
                ) : null}
              </View>
              <Text style={styles.glossPos}>{selectedGloss.gloss.partOfSpeech}</Text>
            </View>
            <Pressable
              onPress={() =>
                speakEnglish(
                  selectedGloss.gloss.normalized || selectedGloss.gloss.word,
                  0.85
                )
              }
              style={styles.glossSpeakBtn}
            >
              <Ionicons name="volume-high" size={18} color="#0b013c" />
            </Pressable>
            <Pressable onPress={() => setSelectedGloss(null)}>
              <Ionicons name="close" size={22} color="#b8b4dc" />
            </Pressable>
          </View>

          <Text style={styles.glossTranslation}>
            {selectedGloss.gloss.translation}
          </Text>
          <Text style={styles.glossNote}>{selectedGloss.gloss.contextNote}</Text>

          <Pressable
            onPress={handleSaveSelected}
            disabled={isWordSaved(
              selectedGloss.gloss.normalized || selectedGloss.gloss.word
            )}
            style={[
              styles.saveWordBtn,
              isWordSaved(
                selectedGloss.gloss.normalized || selectedGloss.gloss.word
              ) && { backgroundColor: '#22c55e' },
            ]}
          >
            <Ionicons
              name={
                isWordSaved(
                  selectedGloss.gloss.normalized || selectedGloss.gloss.word
                )
                  ? 'checkmark-circle'
                  : 'bookmark-outline'
              }
              size={18}
              color="#0b013c"
            />
            <Text style={styles.saveWordBtnText}>
              {isWordSaved(
                selectedGloss.gloss.normalized || selectedGloss.gloss.word
              )
                ? 'УЖЕ В ВАШЕМ СЛОВАРЕ'
                : 'ДОБАВИТЬ В СЛОВАРЬ (SRS)'}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#1c1738',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    color: '#b8b4dc',
    fontSize: 12,
    fontStyle: 'italic',
  },
  speedBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#f8cb8a',
  },
  speedText: {
    color: '#f8cb8a',
    fontSize: 12,
    fontWeight: '800',
  },
  controlsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#140c45',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2159',
  },
  modeTabs: {
    flexDirection: 'row',
    gap: 8,
  },
  modeTab: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  modeTabActive: {
    backgroundColor: '#f8cb8a',
  },
  modeTabText: {
    color: '#b8b4dc',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  modeTabTextActive: {
    color: '#0b013c',
  },
  ruToggle: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#3bd6ff',
    borderRadius: 6,
  },
  ruToggleText: {
    color: '#3bd6ff',
    fontSize: 11,
    fontWeight: '700',
  },
  feedContent: {
    padding: 14,
    paddingBottom: 120,
    gap: 12,
  },
  hintBanner: {
    color: '#b8b4dc',
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 4,
  },
  lineCard: {
    backgroundColor: '#1c1738',
    borderWidth: 1,
    borderColor: '#2f275c',
    padding: 14,
  },
  lineTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f8cb8a',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  timeText: {
    color: '#0b013c',
    fontSize: 11,
    fontWeight: '800',
  },
  lineActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconAction: {
    padding: 4,
  },
  aiChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#f8cb8a',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  aiChipText: {
    color: '#f8cb8a',
    fontSize: 11,
    fontWeight: '700',
  },
  wordsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 8,
  },
  wordToken: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  wordTokenKey: {
    backgroundColor: 'rgba(59, 214, 255, 0.16)',
    borderBottomWidth: 1,
    borderBottomColor: '#3bd6ff',
  },
  wordText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
  wordTextKey: {
    color: '#3bd6ff',
    fontWeight: '700',
  },
  ruText: {
    color: '#c7c3e6',
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 19,
  },
  breakdownBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#2f275c',
  },
  idiomTag: {
    color: '#f8cb8a',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  breakdownText: {
    color: '#e3e0f8',
    fontSize: 13,
    lineHeight: 19,
  },
  maskedText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 23,
    marginBottom: 6,
  },
  blankInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  blankInput: {
    flex: 1,
    backgroundColor: '#120c30',
    borderWidth: 1,
    borderColor: '#3e3478',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#ffffff',
    fontSize: 14,
  },
  checkBtn: {
    backgroundColor: '#f8cb8a',
    paddingHorizontal: 18,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnText: {
    color: '#0b013c',
    fontWeight: '800',
    fontSize: 13,
  },
  correctMsg: {
    color: '#22c55e',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  wrongMsg: {
    color: '#f87171',
    fontSize: 12,
    marginTop: 8,
  },
  discussBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
  },
  discussBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  glossSheet: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: '#150f36',
    borderWidth: 1.5,
    borderColor: '#f8cb8a',
    padding: 16,
    borderRadius: 10,
  },
  glossHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  glossWord: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '800',
  },
  glossIpa: {
    color: '#3bd6ff',
    fontSize: 13,
  },
  glossPos: {
    color: '#f8cb8a',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginTop: 2,
  },
  glossSpeakBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#3bd6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glossTranslation: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  glossNote: {
    color: '#c7c3e6',
    fontSize: 13,
    fontStyle: 'italic',
    marginBottom: 12,
  },
  saveWordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#f8cb8a',
    paddingVertical: 11,
    borderRadius: 8,
  },
  saveWordBtnText: {
    color: '#0b013c',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
});
