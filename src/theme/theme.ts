import { ThemeMode } from '../types';

export interface AppTheme {
  mode: ThemeMode;
  isDark: boolean;
  colors: {
    bg: string;
    bgSecondary: string;
    card: string;
    cardBorder: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    primary: string;
    primaryDark: string;
    cyan: string;
    gold: string;
    goldDark: string;
    violet: string;
    pink: string;
    success: string;
    danger: string;
    tabBarBg: string;
    tabBarBorder: string;
    inputBg: string;
    heroBg: string;
    // Cinema / Cosmos fixed palette for immersive video player
    cinemaBg: string;
    cinemaSurface: string;
    cinemaGold: string;
    cinemaCyan: string;
    cinemaText: string;
    cinemaMuted: string;
  };
  gradients: {
    primaryButton: [string, string];
    cosmosHero: [string, string, string];
    travelHero: [string, string];
  };
}

export const TRAVEL_THEME: AppTheme = {
  mode: 'travel',
  isDark: false,
  colors: {
    bg: '#e9f2fa',           // Travel.co ice-blue background
    bgSecondary: '#fefaf3',  // Space warm cream editorial surface
    card: '#ffffff',
    cardBorder: '#d6e6f5',
    text: '#0b013c',         // Space deep navy for crisp contrast
    textSecondary: '#4c7397',
    textMuted: '#6d849b',
    primary: '#478ac9',      // Travel.co brand ocean blue
    primaryDark: '#387cbd',
    cyan: '#24d9ea',         // Travel.co aqua cyan
    gold: '#f8cb8a',         // Space warm peach-gold
    goldDark: '#d2a76a',
    violet: '#583be8',
    pink: '#d84e9a',
    success: '#16a34a',
    danger: '#dc2626',
    tabBarBg: '#ffffff',
    tabBarBorder: '#d6e6f5',
    inputBg: '#ffffff',
    heroBg: '#0b013c',
    cinemaBg: '#0b013c',
    cinemaSurface: '#1c1738',
    cinemaGold: '#f8cb8a',
    cinemaCyan: '#3bd6ff',
    cinemaText: '#ffffff',
    cinemaMuted: '#b8b4dc',
  },
  gradients: {
    primaryButton: ['#478ac9', '#24d9ea'],
    cosmosHero: ['#0b013c', '#1c1738', '#2b1d5e'],
    travelHero: ['#387cbd', '#24d9ea'],
  },
};

export const COSMOS_THEME: AppTheme = {
  mode: 'cosmos',
  isDark: true,
  colors: {
    bg: '#0b013c',           // Space deep midnight indigo
    bgSecondary: '#130c47',
    card: '#1c1738',         // Space violet-navy card
    cardBorder: '#2f275c',
    text: '#ffffff',
    textSecondary: '#c7c3e6',
    textMuted: '#8d87b8',
    primary: '#f8cb8a',      // Space peach-gold primary accent
    primaryDark: '#d2a76a',
    cyan: '#3bd6ff',         // Space neon cyan
    gold: '#f8cb8a',
    goldDark: '#d2a76a',
    violet: '#583be8',
    pink: '#d84e9a',
    success: '#22c55e',
    danger: '#f87171',
    tabBarBg: '#120b38',
    tabBarBorder: '#2b235a',
    inputBg: '#251e4a',
    heroBg: '#0b013c',
    cinemaBg: '#0b013c',
    cinemaSurface: '#1c1738',
    cinemaGold: '#f8cb8a',
    cinemaCyan: '#3bd6ff',
    cinemaText: '#ffffff',
    cinemaMuted: '#b8b4dc',
  },
  gradients: {
    primaryButton: ['#583be8', '#3bd6ff'],
    cosmosHero: ['#0b013c', '#1c1738', '#311b6b'],
    travelHero: ['#478ac9', '#24d9ea'],
  },
};

export function getTheme(mode: ThemeMode): AppTheme {
  return mode === 'cosmos' ? COSMOS_THEME : TRAVEL_THEME;
}
