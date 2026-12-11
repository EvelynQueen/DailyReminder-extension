import {
  changeTourPorts,
  handleAlarm,
  handleGetNote,
  handleLogWater,
  handleSubtractWater,
  handleMoodRateButton,
  handleMoodSnooze,
  handleRateMood,
  handleSkip,
  handleSnooze,
  handleStartBreak,
  handleTestKey,
  handleTourEnded,
  initDefaults,
  moodIndexFromNotification,
  occIdFromNotification,
  serial,
  syncAll,
  syncTodayGoal,
} from "./engine";
import { TOUR_PORT } from "../lib/tour";
import type { Request } from "../lib/messages";

// Background service worker: wires Chrome events to the engine.
// Every event registers synchronously at the top level, as Manifest V3 requires.

chrome.runtime.onInstalled.addListener(() => {
  void serial(async () => {
    await initDefaults();
    await syncAll(false);
  });
});

// NFR-05: reminders keep working after the browser restarts.
chrome.runtime.onStartup.addListener(() => {
  void serial(async () => {
    await initDefaults();
    await syncAll(true);
  });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  void serial(() => handleAlarm(alarm.name));
});

// BR-04: buttons 0 = Start break (Done), 1 = Snooze.
// BR-42: mood check-in buttons 0 = Rate mood, 1 = Snooze.
chrome.notifications.onButtonClicked.addListener((notifId, buttonIndex) => {
  const moodIndex = moodIndexFromNotification(notifId);
  if (moodIndex !== null) {
    void serial(() => (buttonIndex === 0 ? handleMoodRateButton(moodIndex) : handleMoodSnooze(moodIndex)));
    return;
  }
  const occId = occIdFromNotification(notifId);
  if (!occId) return;
  void serial(() => (buttonIndex === 0 ? handleStartBreak(occId) : handleSnooze(occId)));
});

// Clicking the notification body does nothing on purpose. Some systems close the notification on a body click;
// we remember the click so that close is NOT counted as Skip.
const bodyClicked = new Set<string>();
chrome.notifications.onClicked.addListener((notifId) => {
  const occId = occIdFromNotification(notifId);
  if (occId) bodyClicked.add(occId);
});

// RU-04: closing the notification with X = Skip. We wait a moment so a button press that also closes
// the notification is handled first (then the reminder is no longer waiting and the close is ignored).
chrome.notifications.onClosed.addListener((notifId, byUser) => {
  const occId = occIdFromNotification(notifId);
  if (!occId || !byUser) return;
  setTimeout(() => {
    if (bodyClicked.delete(occId)) return;
    void serial(() => handleSkip(occId));
  }, 1500);
});

// Rebuild timers when the user changes reminders, settings, tasks or quotes.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (["reminders", "settings", "tasks", "quotes"].some((k) => k in changes)) {
    void serial(async () => {
      if ("settings" in changes) await syncTodayGoal();
      await syncAll(false);
    });
  }
});

// RU-20: the popup keeps this port open while the tour is on screen.
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== TOUR_PORT) return;
  changeTourPorts(1);
  port.onDisconnect.addListener(() => changeTourPorts(-1));
});

chrome.runtime.onMessage.addListener((message: Request, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return false;
  const run = async () => {
    switch (message.type) {
      case "getNote":
        return handleGetNote(message.occurrenceId);
      case "testKey":
        return { result: await handleTestKey() };
      case "rateMood":
        // BR-42 / RU-26.
        return { ok: await serial(() => handleRateMood(message.index, message.rating)) };
      case "tourEnded":
        await serial(() => handleTourEnded());
        return { ok: true };
      case "logWater":
        // BR-37 / RU-23. Uses the queue inside; the AI call (if any) runs outside it.
        return handleLogWater(message.amountMl);
      case "subtractWater":
        // BR-38 / RU-25.
        return handleSubtractWater(message.amountMl);
    }
  };
  run().then(sendResponse, () => sendResponse(undefined));
  return true;
});
