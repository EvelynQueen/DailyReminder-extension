import {
  changeTourPorts,
  checkChromeReopened,
  handleAlarm,
  handleGetNote,
  handleIdleState,
  handleLogWater,
  handlePopupAction,
  handlePopupClosed,
  handleRateMood,
  handleSubtractWater,
  handleTaskNote,
  handleTestKey,
  handleTourEnded,
  initDefaults,
  serial,
  syncAll,
  syncTodayGoal,
} from "./engine";
import { TOUR_PORT } from "../lib/tour";
import { AWAY_IDLE_SEC } from "../lib/away";
import type { Request } from "../lib/messages";

// Background service worker: wires Chrome events to the engine.
// Every event registers synchronously at the top level, as Manifest V3 requires.
// F14: reminders use a centred pop-up window, not Chrome notifications (BR-57, RU-38).

chrome.runtime.onInstalled.addListener(() => {
  void serial(async () => {
    await initDefaults();
    await checkChromeReopened(); // F17 / RU-42
    await syncAll(false);
  });
});

// NFR-05: reminders keep working after the browser restarts.
// F17 / RU-42: if Chrome was closed, the closed time is not counted.
chrome.runtime.onStartup.addListener(() => {
  void serial(async () => {
    await initDefaults();
    await checkChromeReopened();
    await syncAll(true);
  });
});

// F17 / RU-42: an alarm that was due while Chrome was closed may fire before onStartup, so check first.
chrome.alarms.onAlarm.addListener((alarm) => {
  void serial(async () => {
    await checkChromeReopened();
    await handleAlarm(alarm.name);
  });
});

// F23 / BR-69 / RU-49: away = PC locked, or no mouse or keyboard use for 5 minutes.
chrome.idle.setDetectionInterval(AWAY_IDLE_SEC);
chrome.idle.onStateChanged.addListener((state) => {
  void serial(async () => {
    await checkChromeReopened();
    await handleIdleState(state);
  });
});

// RU-38: closing the pop-up window with X = Skip for the break reminders still waiting in it.
chrome.windows.onRemoved.addListener((windowId) => {
  void serial(() => handlePopupClosed(windowId));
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
      case "popupAction":
        // RU-38: Start break / Snooze / Skip / Close on a card in the centred window.
        return { ok: await serial(() => handlePopupAction(message.cardId, message.action)) };
      case "tourEnded":
        await serial(() => handleTourEnded());
        return { ok: true };
      case "logWater":
        // BR-37 / RU-23. Uses the queue inside; the AI call (if any) runs outside it.
        return handleLogWater(message.amountMl);
      case "subtractWater":
        // BR-38 / RU-25.
        return handleSubtractWater(message.amountMl);
      case "taskNote":
        // F16 / BR-61 / RU-41. Uses the queue inside; the AI call runs outside it.
        return handleTaskNote(message.taskId);
    }
  };
  run().then(sendResponse, () => sendResponse(undefined));
  return true;
});
