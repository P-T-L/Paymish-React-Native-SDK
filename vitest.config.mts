import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const native = fileURLToPath(new URL("./tests/native.tsx", import.meta.url));

// React Native itself does not run in Node, so the tests use small stand-ins for its views.
export default defineConfig({
  resolve: { alias: { "react-native-webview": native, "react-native": native } },
});
