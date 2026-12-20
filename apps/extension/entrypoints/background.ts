import {
  ALLOWED_ORIGINS,
  normalizeAllowedApiBaseUrl,
  saveConnection,
} from "../lib/storage";

interface ConnectTokenMessage {
  type?: string;
  token?: unknown;
  apiBaseUrl?: unknown;
}

export default defineBackground(() => {
  chrome.runtime.onMessageExternal.addListener(
    (message: ConnectTokenMessage, sender, sendResponse) => {
      if (message?.type !== "UIDECK_CONNECT_TOKEN") {
        return false;
      }

      const senderOrigin = sender.origin ?? "";
      const isAllowedSender = (ALLOWED_ORIGINS as readonly string[]).includes(
        senderOrigin,
      );
      if (!isAllowedSender) {
        sendResponse({ ok: false, error: "Untrusted origin" });
        return false;
      }

      if (typeof message.token !== "string" || !message.token.trim()) {
        sendResponse({ ok: false, error: "Missing token" });
        return false;
      }

      const apiBaseUrl = normalizeAllowedApiBaseUrl(
        typeof message.apiBaseUrl === "string"
          ? message.apiBaseUrl
          : senderOrigin,
      );

      saveConnection({ token: message.token, apiBaseUrl })
        .then(() => sendResponse({ ok: true }))
        .catch(() =>
          sendResponse({ ok: false, error: "Failed to persist token" }),
        );

      return true;
    },
  );
});
