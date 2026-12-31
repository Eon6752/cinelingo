import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

interface YouTubePlayerProps {
  youtubeId: string;
  seekTrigger?: { seconds: number; nonce: number } | null;
  playbackRate?: number;
  height?: number;
}

export const YouTubePlayer: React.FC<YouTubePlayerProps> = ({
  youtubeId,
  seekTrigger,
  playbackRate = 1,
  height = 220,
}) => {
  const webViewRef = useRef<any>(null);
  const iframeRef = useRef<any>(null);

  useEffect(() => {
    if (!seekTrigger) return;
    const secs = Math.max(0, Math.floor(seekTrigger.seconds));
    if (Platform.OS === 'web') {
      try {
        const win = iframeRef.current?.contentWindow;
        if (win) {
          win.postMessage(
            JSON.stringify({ event: 'command', func: 'seekTo', args: [secs, true] }),
            '*'
          );
          win.postMessage(
            JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
            '*'
          );
        }
      } catch {
        // ignore cross-origin issues
      }
    } else {
      webViewRef.current?.injectJavaScript(
        `if (window.ytPlayer && window.ytPlayer.seekTo) { window.ytPlayer.seekTo(${secs}, true); window.ytPlayer.playVideo(); } true;`
      );
    }
  }, [seekTrigger]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      try {
        const win = iframeRef.current?.contentWindow;
        if (win) {
          win.postMessage(
            JSON.stringify({
              event: 'command',
              func: 'setPlaybackRate',
              args: [playbackRate],
            }),
            '*'
          );
        }
      } catch {
        // ignore
      }
    } else {
      webViewRef.current?.injectJavaScript(
        `if (window.ytPlayer && window.ytPlayer.setPlaybackRate) { window.ytPlayer.setPlaybackRate(${playbackRate}); } true;`
      );
    }
  }, [playbackRate]);

  if (Platform.OS === 'web') {
    const src = `https://www.youtube.com/embed/${youtubeId}?enablejsapi=1&rel=0&modestbranding=1&playsinline=1`;
    return (
      <View style={[styles.container, { height }]}>
        {React.createElement('iframe', {
          ref: iframeRef,
          src,
          width: '100%',
          height: '100%',
          frameBorder: 0,
          allow:
            'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
          allowFullScreen: true,
          style: { border: 0, width: '100%', height: '100%' },
        })}
      </View>
    );
  }

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
        <style>
          html, body { margin: 0; padding: 0; background: #0b013c; width: 100%; height: 100%; overflow: hidden; }
          #player { width: 100%; height: 100%; }
        </style>
      </head>
      <body>
        <div id="player"></div>
        <script src="https://www.youtube.com/iframe_api"></script>
        <script>
          function onYouTubeIframeAPIReady() {
            window.ytPlayer = new YT.Player('player', {
              videoId: '${youtubeId}',
              playerVars: {
                playsinline: 1,
                rel: 0,
                modestbranding: 1
              }
            });
          }
        </script>
      </body>
    </html>
  `;

  const NativeWebView = require('react-native-webview').WebView as React.ComponentType<any>;

  return (
    <View style={[styles.container, { height }]}>
      <NativeWebView
        ref={webViewRef}
        source={{ html, baseUrl: 'https://www.youtube.com' }}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        domStorageEnabled
        style={styles.webview}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#0b013c',
    overflow: 'hidden',
  },
  webview: {
    flex: 1,
    backgroundColor: '#0b013c',
  },
});
