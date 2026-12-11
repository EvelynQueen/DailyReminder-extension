# DailyReminder

A Chrome extension that reminds you to care for your physical and mental health during the workday — stand up, stretch, hydrate, and breathe — so good habits and good work go hand in hand.

**What it does:** water, stand-up and look-away breaks on a timer, a daily water goal, a short encouraging note after each break (written by AI if you add your own Claude API key), quiet hours, a daily summary, personal quotes and a small task list that suggests a break when a task runs long. Your data stays on your computer.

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
2. Turn on the reminders you want (water, stand up, look away). They start **off** until you turn them on.
3. When a reminder appears:
   - **Start break**: opens a small window with a countdown. When it ends, press **Done** to see your note.
   - **Snooze**: the reminder comes back after 5 minutes (you can change this for each reminder). Snoozing a second time counts as skipped.
   - **X** (close): counts as skipped. No answer for 5 minutes counts as missed.
4. Open the **Today** tab to see your water total, today's summary and the last 7 days.

### 5. Optional: AI notes with your own Claude API key

Without a key, the app shows built-in notes after each break, and everything else works the same.

1. Create a key in your Anthropic account: [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys).
2. In DailyReminder, open **Settings → AI notes**, paste the key and click **Save**, then **Test key**.

Good to know:
- AI usage is **billed to your own Anthropic account**. The app makes at most 20 AI calls a day. Setting a spending limit on your key is a good idea.
- The key is stored only on this computer and is shown masked (e.g. `sk-...a1b2`).
- Only anonymous details are sent to the AI: the type of break, your progress numbers and the time of day. Your name, notes, tasks, quotes and weight are never sent.

### 6. After changing the code

Run `npm run build` again, then go to `chrome://extensions` and click the **reload** arrow on the DailyReminder card.

## Troubleshooting

- **No reminders appear.**
  - Check the reminder is turned **on** in the Reminders tab, and that you are not inside your **quiet hours**.
  - Make sure Chrome is allowed to show notifications. On Windows: **Settings → System → Notifications → Google Chrome**, and turn off **Do not disturb**. On macOS: **System Settings → Notifications → Google Chrome**.
  - Chrome must stay open (it can be in the background).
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
| `FrontEnd/src/lib/` | Business rules (reminders, water, quiet hours, AI note, tasks, quotes) |
| `FrontEnd/src/background/` | Service worker: timers, notifications and AI calls |
| `FrontEnd/src/popup/` | The toolbar popup screens |
| `FrontEnd/src/break/` | The small break window with the countdown |
| `FrontEnd/tests/` | Unit tests |
| `Requirements/BRD.md` | Business Requirements Document (the source of truth for what to build) |
| `AGENTS.md` | Rules for AI coding agents working on this project |
