import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import { isHttps, resultFromUrl, type PaymishCheckoutResult } from "./result";

export interface PaymishCheckoutProps {
  /** `data.authorization_url` from your server. Checkout is open while this is set. */
  authorizationUrl: string | null | undefined;
  /** The same `callback_url` your server sent. The app catches it, so it never opens. */
  callbackUrl: string;
  /** Called once for each payment. Set `authorizationUrl` to null here to close checkout. */
  onFinished: (result: PaymishCheckoutResult) => void;
  title?: string;
  closeLabel?: string;
}

export function PaymishCheckout({
  authorizationUrl,
  callbackUrl,
  onFinished,
  title = "Pay",
  closeLabel = "Close",
}: PaymishCheckoutProps) {
  const finishedFor = useRef<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    finishedFor.current = null;
    setFailed(false);
  }, [authorizationUrl]);

  if (!authorizationUrl) return null;
  if (!isHttps(authorizationUrl) || !isHttps(callbackUrl)) {
    throw new Error("PaymishCheckout: authorizationUrl and callbackUrl must be https addresses.");
  }

  const finish = (result: PaymishCheckoutResult) => {
    if (finishedFor.current === authorizationUrl) return;
    finishedFor.current = authorizationUrl;
    onFinished(result);
  };
  const close = () => finish({ status: "closed" });

  /** Returns false to stop the page from opening. */
  const allow = (url: string): boolean => {
    const result = resultFromUrl(url, callbackUrl);
    if (result) {
      finish(result);
      return false;
    }
    // Only web pages. Frames use about: and blob: addresses.
    return /^(https|about|blob|data):/i.test(url);
  };

  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <SafeAreaView style={styles.screen}>
        <View style={styles.bar}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Pressable accessibilityRole="button" onPress={close} hitSlop={12}>
            <Text style={styles.action}>{closeLabel}</Text>
          </Pressable>
        </View>
        {failed ? (
          <View style={styles.center}>
            <Text style={styles.message}>This page did not load.</Text>
            <Pressable
              accessibilityRole="button"
              hitSlop={12}
              onPress={() => {
                setFailed(false);
                setAttempt(attempt + 1);
              }}
            >
              <Text style={styles.action}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <WebView
            key={`${authorizationUrl}#${attempt}`}
            source={{ uri: authorizationUrl }}
            // Every address goes through `allow`, which decides.
            originWhitelist={["*"]}
            onShouldStartLoadWithRequest={(request) => allow(request.url)}
            onNavigationStateChange={(state) => {
              const result = resultFromUrl(state.url, callbackUrl);
              if (result) finish(result);
            }}
            onError={() => setFailed(true)}
            startInLoadingState
            renderLoading={() => (
              <View style={[StyleSheet.absoluteFill, styles.center]}>
                <ActivityIndicator size="large" color="#144f5d" />
              </View>
            )}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ffffff" },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: { fontSize: 17, fontWeight: "600", color: "#0c2f38" },
  action: { fontSize: 16, color: "#144f5d", fontWeight: "600" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#ffffff" },
  message: { fontSize: 16, color: "#0c2f38", marginBottom: 16 },
});
