import * as Speech from 'expo-speech';

export function speakEnglish(text: string, rate = 0.92) {
  try {
    Speech.stop();
    Speech.speak(text, {
      language: 'en-US',
      rate,
      pitch: 1.0,
    });
  } catch {
    // Graceful no-op if speech engine unavailable
  }
}

export function stopSpeaking() {
  try {
    Speech.stop();
  } catch {
    // ignore
  }
}
