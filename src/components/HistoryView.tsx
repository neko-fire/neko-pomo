import { createResource, For, Show } from "solid-js";
import { db, type Session, type SessionMode } from "../db";
import "./HistoryView.css";

type DayGroup = {
  date: string;
  sessions: Session[];
};

async function fetchSessions(): Promise<Session[]> {
  return db.sessions.orderBy("startedAt").reverse().toArray();
}

function sessionLocalDate(isoString: string): string {
  const d = new Date(isoString);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

function groupByDay(sessions: Session[]): DayGroup[] {
  const map = new Map<string, Session[]>();
  for (const s of sessions) {
    const date = sessionLocalDate(s.startedAt);
    if (!map.has(date)) map.set(date, []);
    map.get(date)!.push(s);
  }
  return Array.from(map.entries()).map(([date, sessions]) => ({
    date,
    sessions,
  }));
}

function formatTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

const MODE_LABEL: Record<SessionMode, string> = {
  focus: "Focus",
  short: "Short Break",
  long: "Long Break",
};

export default function HistoryView() {
  // refetch is available for T-07 to trigger when a session completes while history is visible
  const [sessions, { refetch: _refetchSessions }] = createResource(fetchSessions);
  void _refetchSessions;

  const groups = () => {
    const s = sessions();
    if (!s) return [];
    return groupByDay(s);
  };

  return (
    <div class="history-view">
      <Show when={sessions.loading}>
        <p class="history-loading">Loading…</p>
      </Show>
      <Show when={sessions() !== undefined && groups().length === 0}>
        <p class="history-empty">
          No sessions yet. Complete a focus session to see it here.
        </p>
      </Show>
      <For each={groups()}>
        {(group) => {
          const focusSessions = group.sessions.filter(
            (s) => s.mode === "focus",
          );
          const shortBreaks = group.sessions.filter((s) => s.mode === "short");
          const longBreaks = group.sessions.filter((s) => s.mode === "long");
          const totalFocusMin = Math.floor(
            focusSessions.reduce((sum, s) => sum + s.durationSeconds, 0) / 60,
          );

          return (
            <div class="history-day">
              <div class="history-day-header">
                <h2 class="history-day-date">{formatDate(group.date)}</h2>
                <p class="history-day-summary">
                  {focusSessions.length} focus · {totalFocusMin} min
                  <Show when={shortBreaks.length > 0}>
                    {" "}· {shortBreaks.length} short
                  </Show>
                  <Show when={longBreaks.length > 0}>
                    {" "}· {longBreaks.length} long
                  </Show>
                </p>
              </div>
              <ul class="history-session-list">
                <For each={group.sessions}>
                  {(session) => (
                    <li class="history-session-row">
                      <span class="history-session-time">
                        {formatTime(session.startedAt)}
                      </span>
                      <span
                        class={`history-session-badge history-session-badge--${session.mode}`}
                      >
                        {MODE_LABEL[session.mode]}
                      </span>
                      <span class="history-session-duration">
                        {formatDuration(session.durationSeconds)}
                      </span>
                    </li>
                  )}
                </For>
              </ul>
            </div>
          );
        }}
      </For>
    </div>
  );
}
