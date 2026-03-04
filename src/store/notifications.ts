import type { SessionMode } from "../db";

// --- Helpers ---

function nextModeLabel(completedMode: SessionMode, nextMode: SessionMode): string {
  if (completedMode === "focus") {
    return nextMode === "long" ? "long break" : "short break";
  }
  return "focus";
}

function notificationBody(completedMode: SessionMode, nextMode: SessionMode): string {
  const label = nextModeLabel(completedMode, nextMode);
  if (completedMode === "focus") {
    return `Focus session complete \u2014 time for a ${label}!`;
  }
  return `Break complete \u2014 time to focus!`;
}

// --- Tauri detection ---

function isTauri(): boolean {
  return "__TAURI_INTERNALS__" in window;
}

// --- Browser Notification API ---

let browserPermissionRequested = false;

async function requestBrowserPermission(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;

  browserPermissionRequested = true;
  const result = await Notification.requestPermission();
  return result === "granted";
}

function sendBrowserNotification(title: string, body: string): void {
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  // Only notify when tab is not focused (in browser mode).
  if (document.hasFocus()) return;

  try {
    new Notification(title, { body });
  } catch {
    // Silently degrade if Notification constructor fails.
  }
}

// --- Tauri notification ---

async function sendTauriNotification(title: string, body: string): Promise<void> {
  try {
    const { sendNotification, isPermissionGranted, requestPermission } =
      await import("@tauri-apps/plugin-notification");

    let permitted = await isPermissionGranted();
    if (!permitted) {
      const result = await requestPermission();
      permitted = result === "granted";
    }
    if (!permitted) return;

    sendNotification({ title, body });
  } catch {
    // Plugin not available or errored; silently degrade.
  }
}

// --- Public API ---

/**
 * Request notification permission eagerly (browser only).
 * Called once on first session complete so the permission prompt
 * appears in response to a user-initiated action.
 */
export async function ensureNotificationPermission(): Promise<void> {
  if (isTauri()) return; // Tauri handles permission on send.
  if (browserPermissionRequested) return;
  await requestBrowserPermission();
}

/**
 * Send a session-complete notification.
 * Tries Tauri plugin first, falls back to browser Notification API.
 */
export function notifySessionComplete(
  completedMode: SessionMode,
  nextMode: SessionMode,
): void {
  const title = "neko-pomo";
  const body = notificationBody(completedMode, nextMode);

  if (isTauri()) {
    sendTauriNotification(title, body).catch(() => {
      // Already handled inside; extra safety.
    });
  } else {
    sendBrowserNotification(title, body);
  }
}
