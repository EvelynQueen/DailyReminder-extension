# DailyReminder

A Chrome extension that reminds you to care for your physical and mental health during the workday — stand up, stretch, hydrate, and breathe — so good habits and good work go hand in hand.

**What it does:** water, stand-up and look-away breaks on a timer, a daily water goal, a short encouraging note after each break (written by AI if you add your own Claude API key), mood check-ins, quiet hours, a daily summary with a 30-day water log, personal quotes, sticky notes and a task list with countdown clocks that suggests a break when a task runs long. Your data stays on your computer.

## Features

**Health breaks**
- Water, stand-up, look-away and your own custom breaks, each with its own cycle, break length, snooze and note.
- **Active hours** per break (e.g. water only 08:00 → 20:00). Outside them the break doesn't appear.
- Every reminder, mood check-in, quote and task break suggestion appears in a **small window in the middle of Chrome**, on any tab, with **Start break**, **Snooze** and **Skip**.
- At most 3 breaks an hour; breaks due within 5 minutes merge.
- **Quiet hours**: several windows, every day, on chosen weekdays, or **only today** (deleted at midnight).
- Nothing counts while Chrome is fully closed: a running task pauses and reminders start fresh when you come back.
- **Away time**: while your computer is locked or you haven't used the mouse or keyboard for 5 minutes (e.g. the display is asleep), no reminders appear and nothing counts as Missed. Reminders start fresh when you're back; task clocks keep counting. This uses Chrome's `idle` permission, which only tells the extension "active", "idle" or "locked".

**Water**
- Daily goal and amount per drink. Log a drink by hand with **+**, fix mistakes with **−**, or type any amount.
- Each water reminder adds the amount that spreads what's left of your goal over the rest of the day.
- Cheer-up notes at ¼, ⅓, ½ and the full goal.
- **Recommended goal from your weight** (35 ml × kg, rounded to the nearest 10 ml), with a health disclaimer.
- **Water log** on the Summary screen: the last 7 days by default, up to 30, with a ⭐ on every day you hit your goal.

**Mood**
- Rate your mood with 5 emojis at 3 check-ins a day (default 09:00, 14:00, 20:00; you can change them).
- Missed a check-in? Rate it later from the Summary screen until midnight, or change a rating you already gave.
- Daily average, trend versus yesterday, and a 7-day view.

**Tasks**
- Tasks with an estimate (minutes, hours or days), urgent / important flags (Eisenhower matrix) and an optional due date.
- Sorted by quadrant, then estimate, then due date; short tasks (15 min or less) are labelled **Quick win**.
- **Countdown clock** with pause and resume; one task runs at a time. A break is suggested when a task runs past its estimate.
- Long names are shortened to 3 words; click a name to see the details and **Start**, **Edit**, **Mark done** or **Delete** it.
- Done tasks stay crossed out until midnight and can be **redone**. A **cheer-up note** appears when you finish a task.
- Overdue and undated tasks are listed below the boxes.
- **Tasks done** today, this week (Monday to today), last week, and per day.

**Sticky notes**
- A **Notes** tab for quick notes of your own, up to 1,000 characters each and 100 notes in total.
- Pick a colour (yellow, pink, blue, green or purple), **pin** important notes to the top, **edit** with Save, and **delete** after a confirmation.
- **Search** finds notes by text (upper or lower case doesn't matter). Notes stay until you delete them and are never sent to the AI.

**Notes and more**
- A short note after each break: written by AI with your own Claude key, or a built-in note (English or Vietnamese).
- Your own quotes, shown at a period you choose. A personal greeting and a guided tour on first use.

> This is a prototype. It is not on the Chrome Web Store, so you install it by hand (it takes about 5 minutes).

## UI 
<img width="382" height="602" alt="2" src="https://github.com/user-attachments/assets/18271807-92ff-42a1-a59d-67c4f37b63e9" />
<img width="384" height="607" alt="3" src="https://github.com/user-attachments/assets/de9ae2df-a254-49fc-af4b-2d8d5260263d" />
<img width="385" height="603" alt="4" src="https://github.com/user-attachments/assets/466b248a-f194-4535-acbe-0e80434ddd35" />
<img width="382" height="604" alt="Capture" src="https://github.com/user-attachments/assets/b508918e-0412-40f4-a602-8d68e714fcf8" />

## How to run it

### 1. What you need

- **Google Chrome** (desktop).
- **Node.js 22.12 or newer.** Download the LTS version from [nodejs.org](https://nodejs.org). To check, open a terminal and type `node --version`.
- **Git** (optional). You can also download the code as a ZIP from GitHub: green **Code** button → **Download ZIP**, then unzip it.

### 2. Get the code and build it

Open a terminal (on Windows: PowerShell) and run:

```bash
git clone https://github.com/EvelynQueen/DailyReminder-extension.git
cd DailyReminder-extension/FrontEnd
npm install
npm run build
```

- `npm install` downloads the tools the project needs (only the first time).
- `npm run build` creates the ready-to-use extension in the folder `FrontEnd/dist`.

### 3. Load it into Chrome

1. Open Chrome and go to `chrome://extensions`.
2. Turn on **Developer mode** (top-right switch).
3. Click **Load unpacked** and choose the `FrontEnd/dist` folder.
4. Click the puzzle-piece icon in the Chrome toolbar and **pin** DailyReminder so its water-drop icon is always visible.

### 4. First use

1. Click the DailyReminder icon. A short **guided tour** starts (you can skip it and replay it later from **Settings**).
2. Open the **Breaks** tab and turn on the reminders you want (water, stand up, look away). They start **off** until you turn them on. Tap a break to change its cycle or set its active hours.
3. When a reminder appears in the window in the middle of Chrome:
   - **Start break**: shows a countdown. When it ends, press **Done** to see your note.
   - **Snooze**: the reminder comes back after 5 minutes (you can change this for each reminder). Snoozing a second time counts as skipped.
   - **Skip** or **X** (close the window): counts as skipped. No answer for 5 minutes counts as missed.
4. Open the **Today** tab to log water, and the **Summary** tab for today's results, the water log, tasks done and your mood check-ins.

### 5. Optional: AI notes with your own Claude API key

Without a key, the app shows built-in notes after each break, and everything else works the same.

1. Create a key in your Anthropic account: [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys).
2. In DailyReminder, open **Settings → AI notes**, paste the key and click **Save**, then **Test key**.

Good to know:
- AI usage is **billed to your own Anthropic account**. The app makes at most 20 AI calls a day. Setting a spending limit on your key is a good idea.
- The key is stored only on this computer and is shown masked (e.g. `sk-...a1b2`).
- Only anonymous details are sent to the AI: the type of break, your progress numbers, the time of day and today's latest mood as a number from 1 to 5. For a finished task, only "on time" or "over estimate" and how many tasks you finished today. Your name, notes, task names, quotes and weight are never sent.

### 6. After changing the code

Run `npm run build` again, then go to `chrome://extensions` and click the **reload** arrow on the DailyReminder card.

## Troubleshooting

- **No reminders appear.**
  - Check the reminder is turned **on** in the Breaks tab, and that you are inside its **active hours** and not inside your **quiet hours**.
  - If you haven't used the mouse or keyboard for 5 minutes, or the computer is locked, reminders pause on purpose (away time). They start again one cycle after you're back.
  - Chrome must stay open (it can be in the background). Reminders appear in their own small window, so Windows or macOS notification settings don't matter.
  - After rebuilding, click the **reload** arrow on the DailyReminder card in `chrome://extensions`.
  - Timers can be up to about 30 seconds late. That is normal for Chrome extensions.
- **"Key not valid"**: copy the key again from your Anthropic account and paste it with no spaces.
- **`npm test` fails on Windows with "Cannot read properties of undefined (reading 'config')"**: the terminal path starts with a lowercase drive letter. Run `cd D:\DailyReminder-extension\FrontEnd` (capital `D`, or whichever drive you use) and try again.

## For developers

Commands (run inside `FrontEnd/`):

| Command | What it does |
| --- | --- |
| `npm test` | Runs the unit tests (one or more per business rule, named with its BRD ID) |
| `npm run typecheck` | Checks the TypeScript code |
| `npm run build` | Builds the extension into `dist/` |

Built with Chrome Manifest V3, React, TypeScript, Vite, Tailwind CSS and Vitest. The AI notes use Claude Haiku 5.5 through the official Anthropic SDK.

| Folder | Contents |
| --- | --- |
| `FrontEnd/src/lib/` | Business rules (reminders, active hours, water, quiet hours, mood, AI note, tasks, quotes, sticky notes, away time) |
| `FrontEnd/src/background/` | Service worker: timers, the centred pop-up window and AI calls |
| `FrontEnd/src/popup/` | The toolbar popup screens |
| `FrontEnd/src/popupWindow/` | The centred window for reminders, mood check-ins, quotes and task suggestions |
| `FrontEnd/src/break/` | The small break window with the countdown |
| `FrontEnd/tests/` | Unit tests |
| `Requirements/BRD.md` | Business Requirements Document (the source of truth for what to build) |
| `AGENTS.md` | Rules for AI coding agents working on this project |
