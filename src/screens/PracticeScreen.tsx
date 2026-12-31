import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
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
import { ChatMessage } from '../types';
import { speakEnglish } from '../utils/speech';

interface PracticeScreenProps {
  initialTopic?: string;
}

const QUICK_SCENARIOS = [
  'Interstellar — Murphy’s Law',
  'Imagine Dragons — Believer',
  'Путешествия и аэропорт',
  'Неправильные глаголы в жизни',
];

function generateLocalCoachReply(userText: string, scenario: string): ChatMessage {
  const lower = userText.toLowerCase();
  let correction: string | undefined;

  if (lower.includes('i am agree')) {
    correction = '💡 Лучше сказать «I agree» (без «am», так как agree — это глагол).';
  } else if (lower.includes('goed')) {
    correction = '💡 Неправильный глагол: go → went (не «goed»).';
  } else if (lower.includes('maked')) {
    correction = '💡 Неправильный глагол: make → made (не «maked»).';
  } else if (lower.includes('seeed') || lower.includes('seed')) {
    correction = '💡 Неправильный глагол: see → saw – seen.';
  } else if (userText.trim().split(' ').length < 4) {
    correction = '💡 Попробуй ответить более развёрнутой фразой (5+ слов), чтобы быстрее разговориться!';
  }

  const replies = [
    `That's a great point about "${scenario}"! Have you ever experienced something like that in real life?`,
    `Nice answer! Try using one irregular verb in Past Simple (like "went", "saw", or "made") to tell me what happened next.`,
    `Love how you phrased that! If you were the main character in "${scenario}", what would you do differently?`,
  ];

  return {
    id: `ai-${Date.now()}`,
    role: 'ai',
    text: replies[userText.length % replies.length],
    correction,
    translationHint:
      'Ответь на английском — я мягко поправлю ошибки и помогу закрепить слова из темы.',
  };
}

export const PracticeScreen: React.FC<PracticeScreenProps> = ({ initialTopic }) => {
  const { theme, geminiApiKey, setGeminiApiKey } = useApp();
  const [scenario, setScenario] = useState(
    initialTopic || QUICK_SCENARIOS[0]
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [keyDraft, setKeyDraft] = useState(geminiApiKey);

  useEffect(() => {
    if (initialTopic) {
      setScenario(initialTopic);
    }
  }, [initialTopic]);

  useEffect(() => {
    setMessages([
      {
        id: `welcome-${scenario}`,
        role: 'ai',
        text: `Hey! Let's practice English on the topic "${scenario}". What did you think about it, or which phrase stood out to you?`,
        translationHint:
          'Привет! Давай попрактикуем английский по этой теме. Что тебе больше всего запомнилось?',
      },
    ]);
  }, [scenario]);

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      if (geminiApiKey) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            geminiApiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `You are a friendly English tutor discussing "${scenario}". Reply in 2-3 natural English sentences to the student's message: "${trimmed}". If the student made an English grammar or word-choice mistake, add a brief Russian tip starting with "💡".`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        const data = await res.json();
        const aiText =
          data?.candidates?.[0]?.content?.parts?.[0]?.text ??
          'Great try! Tell me a little more in English.';
        const parts = aiText.split('💡');
        const aiMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          role: 'ai',
          text: parts[0].trim(),
          correction: parts[1] ? `💡 ${parts[1].trim()}` : undefined,
        };
        setMessages((prev) => [...prev, aiMsg]);
      } else {
        const localReply = generateLocalCoachReply(trimmed, scenario);
        setMessages((prev) => [...prev, localReply]);
      }
    } catch {
      const fallback = generateLocalCoachReply(trimmed, scenario);
      setMessages((prev) => [...prev, fallback]);
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.pageTitle, { color: theme.colors.text }]}>
            ИИ-ПРАКТИКА
          </Text>
          <View style={[styles.goldRule, { backgroundColor: theme.colors.gold }]} />
        </View>
        <Pressable
          onPress={() => {
            setKeyDraft(geminiApiKey);
            setShowKeyBox((s) => !s);
          }}
          style={[
            styles.keyBtn,
            {
              backgroundColor: theme.colors.card,
              borderColor: geminiApiKey ? theme.colors.success : theme.colors.cardBorder,
            },
          ]}
        >
          <Ionicons
            name="sparkles-outline"
            size={15}
            color={geminiApiKey ? theme.colors.success : theme.colors.primary}
          />
          <Text
            style={{
              fontSize: 11,
              fontWeight: '700',
              color: geminiApiKey ? theme.colors.success : theme.colors.primary,
            }}
          >
            {geminiApiKey ? 'Gemini ВКЛ' : 'Подкл. Gemini'}
          </Text>
        </Pressable>
      </View>

      {/* Optional Free Gemini API Key Box */}
      {showKeyBox && (
        <View
          style={[
            styles.keyCard,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.cardBorder,
            },
          ]}
        >
          <Text style={[styles.keyHelp, { color: theme.colors.textSecondary }]}>
            Опционально: вставьте бесплатный ключ Google AI Studio (Gemini), чтобы общаться с живым ИИ. Без ключа работает встроенный офлайн-тренажёр.
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <TextInput
              value={keyDraft}
              onChangeText={setKeyDraft}
              placeholder="AIza..."
              placeholderTextColor={theme.colors.textMuted}
              secureTextEntry
              style={[
                styles.keyInput,
                {
                  backgroundColor: theme.colors.inputBg,
                  borderColor: theme.colors.cardBorder,
                  color: theme.colors.text,
                },
              ]}
            />
            <Pressable
              onPress={() => {
                setGeminiApiKey(keyDraft);
                setShowKeyBox(false);
              }}
              style={styles.keySaveBtn}
            >
              <Text style={styles.keySaveText}>OK</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Scenario Selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ maxHeight: 44 }}
        contentContainerStyle={styles.scenarioRow}
      >
        {QUICK_SCENARIOS.map((sc) => {
          const active = scenario === sc;
          return (
            <Pressable
              key={sc}
              onPress={() => setScenario(sc)}
              style={[
                styles.scenarioChip,
                {
                  backgroundColor: active ? theme.colors.primary : theme.colors.card,
                  borderColor: active ? theme.colors.primary : theme.colors.cardBorder,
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
                {sc}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Messages */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.chatList}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((m) => {
          const isUser = m.role === 'user';
          return (
            <View
              key={m.id}
              style={[
                styles.bubble,
                isUser
                  ? [styles.userBubble, { backgroundColor: theme.colors.primary }]
                  : [
                      styles.aiBubble,
                      {
                        backgroundColor: theme.colors.card,
                        borderColor: theme.colors.cardBorder,
                      },
                    ],
              ]}
            >
              <Text
                style={[
                  styles.bubbleText,
                  {
                    color: isUser
                      ? theme.isDark
                        ? '#0b013c'
                        : '#ffffff'
                      : theme.colors.text,
                  },
                ]}
              >
                {m.text}
              </Text>

              {!isUser && (
                <View style={styles.aiMetaRow}>
                  {m.translationHint ? (
                    <Text
                      style={[
                        styles.hintText,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      {m.translationHint}
                    </Text>
                  ) : null}
                  <Pressable
                    onPress={() => speakEnglish(m.text, 0.9)}
                    style={styles.speakSmall}
                  >
                    <Ionicons
                      name="volume-high-outline"
                      size={16}
                      color={theme.colors.primary}
                    />
                  </Pressable>
                </View>
              )}

              {m.correction ? (
                <View style={styles.correctionBox}>
                  <Text style={styles.correctionText}>{m.correction}</Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>

      {/* Input Bar */}
      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: theme.colors.card,
            borderTopColor: theme.colors.cardBorder,
          },
        ]}
      >
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Напишите ответ на английском..."
          placeholderTextColor={theme.colors.textMuted}
          onSubmitEditing={sendMessage}
          style={[
            styles.chatInput,
            {
              backgroundColor: theme.colors.inputBg,
              borderColor: theme.colors.cardBorder,
              color: theme.colors.text,
            },
          ]}
        />
        <Pressable onPress={sendMessage} disabled={sending}>
          <LinearGradient
            colors={theme.gradients.primaryButton}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.sendBtn}
          >
            <Ionicons name="send" size={17} color="#ffffff" />
          </LinearGradient>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  pageTitle: { fontSize: 22, fontWeight: '800', letterSpacing: 0.8 },
  goldRule: { width: 48, height: 4, marginTop: 6 },
  keyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  keyCard: {
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 12,
    borderWidth: 1,
    borderRadius: 10,
  },
  keyHelp: { fontSize: 12, lineHeight: 17 },
  keyInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
  },
  keySaveBtn: {
    backgroundColor: '#f8cb8a',
    paddingHorizontal: 14,
    borderRadius: 8,
    justifyContent: 'center',
  },
  keySaveText: { color: '#0b013c', fontWeight: '800', fontSize: 12 },
  scenarioRow: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  scenarioChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  chatList: {
    padding: 16,
    gap: 12,
    paddingBottom: 24,
  },
  bubble: {
    maxWidth: '88%',
    padding: 14,
    borderRadius: 12,
  },
  userBubble: {
    alignSelf: 'flex-end',
  },
  aiBubble: {
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  aiMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 8,
  },
  hintText: {
    fontSize: 11,
    fontStyle: 'italic',
    flex: 1,
  },
  speakSmall: {
    padding: 4,
  },
  correctionBox: {
    marginTop: 8,
    padding: 8,
    backgroundColor: 'rgba(248, 203, 138, 0.22)',
    borderRadius: 8,
  },
  correctionText: {
    color: '#b45309',
    fontSize: 12,
    fontWeight: '600',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
  },
  chatInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
