import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppProvider, useApp } from './src/store/AppContext';
import { MediaItem, TabKey } from './src/types';
import { MediaScreen } from './src/screens/MediaScreen';
import { PlayerScreen } from './src/screens/PlayerScreen';
import { LearnScreen } from './src/screens/LearnScreen';
import { DictionaryScreen } from './src/screens/DictionaryScreen';
import { PracticeScreen } from './src/screens/PracticeScreen';

const TABS: { key: TabKey; label: string; icon: string; activeIcon: string }[] = [
  { key: 'media', label: 'Медиа', icon: 'film-outline', activeIcon: 'film' },
  { key: 'learn', label: 'Учить', icon: 'book-outline', activeIcon: 'book' },
  { key: 'dictionary', label: 'Словарь', icon: 'albums-outline', activeIcon: 'albums' },
  { key: 'practice', label: 'ИИ-чат', icon: 'chatbubbles-outline', activeIcon: 'chatbubbles' },
];

const MainShell: React.FC = () => {
  const { theme, mediaList, savedWords } = useApp();
  const [activeTab, setActiveTab] = useState<TabKey>('media');
  const [selectedMedia, setSelectedMedia] = useState<{
    item: MediaItem;
    initialTimeSec?: number;
  } | null>(null);
  const [practiceTopic, setPracticeTopic] = useState<string | undefined>(undefined);

  const dueCount = savedWords.filter((w) => w.nextReviewAt <= Date.now()).length;

  const handleJumpToMedia = (mediaId: string, timeSec?: number) => {
    const found = mediaList.find((m) => m.id === mediaId);
    if (found) {
      setSelectedMedia({ item: found, initialTimeSec: timeSec });
    }
  };

  if (selectedMedia) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.cinemaBg }}>
        <StatusBar style="light" />
        <PlayerScreen
          media={selectedMedia.item}
          initialTimeSec={selectedMedia.initialTimeSec}
          onBack={() => setSelectedMedia(null)}
          onOpenPractice={(title) => {
            setSelectedMedia(null);
            setPracticeTopic(title);
            setActiveTab('practice');
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        {activeTab === 'media' && (
          <MediaScreen
            onSelectMedia={(item) => setSelectedMedia({ item })}
          />
        )}
        {activeTab === 'learn' && <LearnScreen />}
        {activeTab === 'dictionary' && (
          <DictionaryScreen onJumpToMedia={handleJumpToMedia} />
        )}
        {activeTab === 'practice' && (
          <PracticeScreen initialTopic={practiceTopic} />
        )}
      </View>

      {/* Bottom Tab Navigation */}
      <View
        style={[
          styles.tabBar,
          {
            backgroundColor: theme.colors.tabBarBg,
            borderTopColor: theme.colors.tabBarBorder,
          },
        ]}
      >
        {TABS.map((t) => {
          const active = activeTab === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setActiveTab(t.key)}
              style={styles.tabItem}
            >
              <View>
                <Ionicons
                  name={(active ? t.activeIcon : t.icon) as any}
                  size={22}
                  color={active ? theme.colors.primary : theme.colors.textMuted}
                />
                {t.key === 'dictionary' && dueCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{dueCount}</Text>
                  </View>
                )}
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: active ? theme.colors.primary : theme.colors.textMuted,
                    fontWeight: active ? '800' : '600',
                  },
                ]}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <MainShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    backgroundColor: '#f8cb8a',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#0b013c',
    fontSize: 9,
    fontWeight: '800',
  },
});
