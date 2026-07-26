/**
 * Piece Projection mobile wrapper
 * @format
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

const WEBSITE_URL = 'https://peaceprojection.netlify.app/';
const APP_NAME = 'Piece Projection';
const APP_DESCRIPTION = 'A mission to educate Muslims';
const ALLOWED_HOSTS = ['peaceprojection.netlify.app', 'www.peaceprojection.netlify.app'];

type BrandState = 'loading' | 'offline';
type ThemeMode = 'light' | 'dark' | 'system';

type AppTheme = {
  background: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  border: string;
  statusBarStyle: 'default' | 'light-content' | 'dark-content';
};

const THEME_TOKENS = {
  dark: {
    background: '#0c2215',
    surface: '#121a15',
    text: '#dfe6e0',
    muted: '#9caa9e',
    accent: '#3dbd8a',
    border: 'rgba(255, 255, 255, 0.06)',
    statusBarStyle: 'light-content' as const,
  },
  light: {
    background: '#94e5d7',
    surface: '#fefcf8',
    text: '#1a2b21',
    muted: '#43594c',
    accent: '#0f6e4c',
    border: 'rgba(27, 67, 50, 0.1)',
    statusBarStyle: 'dark-content' as const,
  },
};

const THEME_STORAGE_KEY = 'peaceprojection.themeMode';

type BrandScreenProps = {
  theme: AppTheme;
  state?: BrandState;
  onRetry?: () => void;
};

function BrandScreen({theme, state = 'loading', onRetry}: BrandScreenProps) {
  const isOffline = state === 'offline';

  return (
    <View style={[styles.brandContainer, {backgroundColor: theme.background}]}> 
      <View style={[styles.brandCard, {backgroundColor: theme.surface, borderColor: theme.border}]}> 
        <View style={styles.brandContent}>
          <Text style={[styles.appName, {color: theme.text}]}>{APP_NAME}</Text>
          <Text style={[styles.description, {color: theme.muted}]}>{APP_DESCRIPTION}</Text>
          {isOffline ? (
            <>
              <Text style={[styles.offlineText, {color: theme.text}]}>No internet connection</Text>
              <Pressable
                onPress={onRetry}
                style={({pressed}) => [
                  styles.retryButton,
                  {backgroundColor: theme.accent, opacity: pressed ? 0.9 : 1},
                ]}>
                <Text style={styles.retryButtonText}>Retry</Text>
              </Pressable>
            </>
          ) : (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={theme.accent} />
              <Text style={[styles.loadingText, {color: theme.muted}]}>Loading</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

function App() {
  const colorScheme = useColorScheme();
  const [themeMode, setThemeMode] = useState<ThemeMode>('system');
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(colorScheme === 'dark' ? 'dark' : 'light');

  useEffect(() => {
    const loadThemeMode = async () => {
      try {
        const storedMode = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (storedMode === 'light' || storedMode === 'dark' || storedMode === 'system') {
          setThemeMode(storedMode);
        }
      } catch {
        // ignore storage errors
      }
    };

    loadThemeMode();
  }, []);

  useEffect(() => {
    if (themeMode === 'system') {
      setResolvedTheme(colorScheme === 'dark' ? 'dark' : 'light');
      return;
    }

    setResolvedTheme(themeMode);
  }, [colorScheme, themeMode]);

  const theme = useMemo<AppTheme>(() => THEME_TOKENS[resolvedTheme], [resolvedTheme]);

  return (
    <SafeAreaProvider>
      <StatusBar hidden translucent backgroundColor="transparent" />
      <AppContent theme={theme} />
    </SafeAreaProvider>
  );
}

type AppContentProps = {
  theme: AppTheme;
};

function AppContent({theme}: AppContentProps) {
  const safeAreaInsets = useSafeAreaInsets();
  const webViewRef = useRef<any>(null);
  const [brandState, setBrandState] = useState<BrandState>('loading');
  const [isWebViewVisible, setIsWebViewVisible] = useState(false);
  const [isWebViewLoaded, setIsWebViewLoaded] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(WEBSITE_URL);
  const [webViewSession, setWebViewSession] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    let active = true;

    const applyConnectivityState = async () => {
      const state = await NetInfo.fetch();
      if (!active) {
        return;
      }

      if (!state.isConnected) {
        setBrandState('offline');
        setIsWebViewVisible(false);
        setIsWebViewLoaded(false);
        return;
      }

      setBrandState('loading');
      setIsWebViewVisible(true);
      setIsWebViewLoaded(false);
    };

    applyConnectivityState();

    const unsubscribe = NetInfo.addEventListener(nextState => {
      if (!active) {
        return;
      }

      if (!nextState.isConnected) {
        setBrandState('offline');
        setIsWebViewVisible(false);
        setIsWebViewLoaded(false);
        return;
      }

      setBrandState('loading');
      setIsWebViewVisible(true);
      setIsWebViewLoaded(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }

      return false;
    });

    return () => handler.remove();
  }, [canGoBack]);

  const handleRetry = async () => {
    setIsRetrying(true);
    setBrandState('loading');
    setIsWebViewVisible(false);
    setIsWebViewLoaded(false);

    const state = await NetInfo.fetch();
    if (!state.isConnected) {
      setBrandState('offline');
      setIsWebViewVisible(false);
      setIsWebViewLoaded(false);
      setIsRetrying(false);
      return;
    }

    setIsWebViewVisible(true);
    setIsWebViewLoaded(false);
    setCurrentUrl(WEBSITE_URL);
    setCanGoBack(false);
    setWebViewSession(value => value + 1);
    setIsRetrying(false);
  };

  const handleShouldStartLoadWithRequest = (request: {url: string}) => {
    const url = request.url;

    if (!url || url.startsWith('about:blank')) {
      return true;
    }

    if (url.startsWith('http://') || url.startsWith('https://')) {
      try {
        const parsedUrl = new URL(url);
        const isAllowedHost = ALLOWED_HOSTS.includes(parsedUrl.hostname);

        if (isAllowedHost) {
          return true;
        }

        Linking.openURL(url);
        return false;
      } catch {
        return true;
      }
    }

    Linking.openURL(url);
    return false;
  };

  const handleNavigationStateChange = (navState: WebViewNavigation) => {
    setCanGoBack(navState.canGoBack);
    setCurrentUrl(navState.url || WEBSITE_URL);
  };

  const handleWebViewError = () => {
    setBrandState('offline');
    setIsWebViewVisible(false);
    setIsWebViewLoaded(false);
  };

  const shouldShowBrandOverlay = !isWebViewLoaded || brandState === 'offline';

  return (
    <View style={[styles.container, {backgroundColor: theme.background}]}> 
      <View style={[styles.container, {paddingBottom: safeAreaInsets.bottom}]}> 
        {shouldShowBrandOverlay ? (
          <View pointerEvents={isWebViewLoaded ? 'none' : 'auto'} style={styles.brandOverlay}> 
            {!(isWebViewVisible && isWebViewLoaded) ? (
              <BrandScreen theme={theme} state={brandState} onRetry={handleRetry} />
            ) : null}
          </View>
        ) : null}
        {isWebViewVisible ? (
          <View style={styles.webViewWrapper}> 
            <WebView
              key={webViewSession}
              ref={webViewRef}
              source={{uri: currentUrl}}
              style={styles.webView}
              onNavigationStateChange={handleNavigationStateChange}
              onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
              onLoadEnd={() => {
                setIsWebViewLoaded(true);
                setBrandState('loading');
              }}
              onError={handleWebViewError}
              onHttpError={handleWebViewError}
              javaScriptEnabled
              domStorageEnabled
              allowsBackForwardNavigationGestures={false}
              pullToRefresh={false}
              bounces={false}
              overScrollMode="never"
              injectedJavaScriptBeforeContentLoaded={`(function(){ const style = document.createElement('style'); style.innerHTML = 'body{-webkit-touch-callout:none;-webkit-user-select:none;} img,video{-webkit-user-select:none;}'; document.head.appendChild(style); })();`}
              injectedJavaScript={`(function(){ window.addEventListener('contextmenu', function(event){ event.preventDefault(); }); })();`}
              setBuiltInZoomControls={false}
              setDisplayZoomControls={false}
              setSupportMultipleWindows={false}
              originWhitelist={['*']}
              sharedCookiesEnabled
              cacheEnabled={false}
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  brandContainer: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  brandCard: {
    width: '88%',
    maxWidth: 420,
    borderRadius: 24,
    borderWidth: 1,
    padding: 28,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: {width: 0, height: 8},
    elevation: 4,
  },
  brandContent: {
    alignItems: 'center',
  },
  appName: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
  },
  offlineText: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '600',
  },
  retryButton: {
    marginTop: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  loadingRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  brandOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
  },
  webViewWrapper: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
    marginTop: 0,
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});

export default App;
