# DailyReminder: Business Requirements Document (BRD)

Dec 10, 2026 · @Evelyn

DailyReminder promises **healthy breaks that keep you productive**: a Chrome extension that protects body and mind during the workday without breaking focus. This BRD is a prefilled draft built from your ideas and the specialist review; you own it now, so change anything.

**How to read this draft**

- **Source** columns say where each line came from: *Idea* = your words, *Review* = the specialist review, *Draft* = my suggestion to fill a gap. Delete or rewrite any *Draft* line you disagree with.
- **\[TODO\]** = a decision only you can make. Replace it with your answer.
- *Hint:* lines in italics teach the BA reason behind a section. Delete them before you submit.
- Your blank template is untouched at [DailyReminder BRD (template)](https://claude.ai/artifact/QmHk1P8ALuZvfUegSXhJXW); this draft follows the same sections.

## Document control

| Field | Value |
| --- | --- |
| Project | DailyReminder (Chrome extension) |
| Author / BA | Evelyn |
| Version | 0.12 (F24 sticky notes; v0.11 F23 away time; v0.10 F1b back to 35 ml × kg, height removed; v0.9 added F19 30-day water log, F20 active hours, F21 today-only quiet hours, F22 tasks per day and week; approved by Evelyn) |
| Date | 2026-12-11 |
| Reviewers | Evelyn's friends and colleagues (also the UAT testers) |
| Status | Draft |

*Hint: raise the version each time you change scope (0.2, 0.3...) and add one line to a change log at the bottom. Reviewers love seeing that you manage versions.*

## 1. Executive summary

People who work at a screen all day forget to drink, move and rest their eyes, and their focus and mood drop with their health. DailyReminder is a Chrome extension that sends smart health breaks (water, stand up, look away) and follows each one with a short, context-aware AI note. A light layer of personal quotes keeps motivation up, and an optional task list suggests a break when work runs over its estimate. Data stays on the user's device by default.

**Main promise:** healthy breaks that keep you productive.

**Expected outcome:** Users act on at least 70% of reminders and hit their water goal on 5 of 7 days a week.

*Hint: write this section last. A manager should understand the whole product from these 5 lines alone.*

## 2. Background and problem

Desk workers and students spend 6 or more hours a day in front of a screen. They forget to drink water, sit too long and strain their eyes, which leads to fatigue, back and neck pain and lower focus. Phone reminders get swiped away, and simple timers feel noisy and generic, so people mute them within days.

**Problem statement:** Desk workers *need* gentle health breaks that fit their workday *because* forgetting to drink, move and rest hurts both their body and their focus, *but* today's reminders are noisy, generic and easy to ignore.

**Why now: **I'm a hardworking person — I can sit in front of a screen for hours. However, after working as a colleague at corporate, I realized that my physical health isn't as good as it used to be, and neither are my friends/colleagues (4/5 my colleagues drink less than 1.5L of water / day and 3 of them don't stand up after spend 2 hours in front of screen). So I made this extension not only for myself but also for everyone, to help them keep their physical and mental health in better shape while still getting their work done.

## 3. Business objectives and success metrics

The product succeeds when users actually take the breaks and stay productive, not when it sends many notifications.

| ID | Objective | Metric (how it is measured) | Target |
| --- | --- | --- | --- |
| OBJ-1 | Keep physical health good during work | % of reminders acted on = (Done + Snoozed-then-Done) ÷ reminders shown | &#32;≥ 70% |
| OBJ-2 | Keep users hydrated | Days the water goal is hit ÷ active days | 5 of 7 days a week |
| OBJ-3 | Keep users working effectively | % of tasks finished within their estimate | >= 70% |
| OBJ-4 | Keep mental health good | Daily average of the mood check-ins (1-5, RU-28) shown in the daily summary | average ≥ 3.5 |
| OBJ-5 | Avoid reminder fatigue | % of users who still have reminders on after 7 days | ≥ 80% |

## 4. Stakeholders

| Stakeholder | Role | Interest / what they need |
| --- | --- | --- |
| Evelyn | Product owner, BA, Testers | A clear, testable product for the MoMo AI Talent portfolio |
| Desk workers and students (target users) | End users | Breaks that help, not nag; quick setup; privacy |
| UAT testers (friends, colleagues) | Testers | Simple test scripts; a build they can install |
| AI provider (Claude API, called directly with each user's own key) | External service | Gets only anonymous context; usage stays within budget |

**Target user persona:** Evelyn* , 21, BA in Ho Chi Minh City, 9 hours at a laptop, wants to drink 2 L a day . *

## 5. Scope

Scope is ranked with MoSCoW so the health promise ships first: reminders and the AI note are the core, quotes are light, and tasks come in only where they link to health.

| FID | Feature | MoSCoW | Why this priority |
| --- | --- | --- | --- |
| F1 | Health reminders (water, stand up, look away) with duration, cycle and note | Must | The core promise |
| F1a | Water tracking: amount per drink, daily total, goal, cheer-up note | Must | Makes hydration measurable |
| F1b | Recommended water amount (35 ml/kg/day), user can override | Should | Helpful, but needs weight input and a disclaimer |
| F2 | Task list with time estimates and Eisenhower Matrix | Could | Only in scope where it links to health: suggest a break when a task runs past its estimate |
| F2a | Break suggestion when task time exceeds estimate | Should | The link that keeps F2 on-promise |
| F3 | Personal quotes shown randomly | Could (light) | Supports mood; small effort |
| F4 | AI-suggested note after a reminder | Must | Makes breaks feel personal and useful |
| F5 | Daily summary screen | Should | Shows progress and feeds the success metrics |
| F6 | Personal greeting: user enters their name and is greeted each time they open the extension | Could | Makes the app feel friendly; very small effort |
| F7 | Guided tour on first use | Should | Helps a new user set up a reminder in under 2 minutes (NFR-06). Built last, after the Could items, because its steps use F6 (name), F3 (quotes) and F2 (tasks). |
| F8 | Bring your own API key: each user enters their own AI key to turn on AI notes | Must | The extension runs independently on each device; F4 needs a key to work |
| F9 | Undo water log, with the amount per water reminder recalculated after every add or remove | Must | Mistakes in the water log must be fixable, and the remaining drinks should spread the rest of the goal over the day |
| F10 | Mood check-ins: rate mood 1-5 at 3 checkpoints a day, see the daily average and the trend | Should | Supports mental health (OBJ-4) with more than one data point a day |
| F13 | Delete a task (done or not), after a confirmation | Should | Lets the user clean up the task list |
| F14 | Centred pop-up window: every reminder, mood check-in, task break suggestion and quote appears in a small window in the middle of the Chrome window, instead of a corner notification | Must | Reminders are easy to miss in the corner; the core promise (F1) depends on being seen |
| F12 | Task countdown: countdown clock, pause and resume, done tasks crossed out, redo, and a list for overdue or undated tasks | Should | Lets the user pause work for a break and see what is done today |
| F11 | Task quick-win sorting: sort tasks by quadrant, then estimate, then due date; label quick wins | Should | Helps the user pick short tasks that fit between breaks |
| F15 | Edit an unfinished task | Should | Lets the user fix a name, estimate, flags or due date without deleting the task |
| F16 | Cheer-up note when a task is finished | Should | Rewards finishing work and supports mood (OBJ-4) |
| F17 | Stop all counting and reminders while Chrome is fully closed | Must | Time away from Chrome must not run task clocks or hurt the summary |
| F18 | Short task names (first 3 words) with a details panel | Should | Keeps the task boxes readable; details and actions are one click away |
| F19 | Water log for the past 30 days (7 shown by default), with a star on days the goal was hit | Should | Shows hydration habits over time (OBJ-2) |
| F20 | Active hours per reminder (e.g. 08:00 to 20:00) | Should | Reminders only during the hours the user wants them |
| F21 | Today-only quiet hours, deleted at midnight | Should | A one-off quiet time (e.g. a meeting) without editing the daily windows |
| F22 | Tasks done per day and per week | Should | Shows productivity over time (OBJ-3) |
| F23 | Away time: no reminders and nothing recorded as Missed while the PC is locked or not used for 5 minutes | Should | Time away from the desk (e.g. the display asleep) must not hurt the summary |
| F24 | Sticky notes in a Notes tab: add, edit, delete, colours, pin, search | Should | Replaces paper sticky notes (section 4 "Work planning") |

**Out of scope (this version):**

- User accounts, cloud sync and a backend database (data stays local)
- Mobile app, other browsers
- Medical advice or diagnosis
- Chrome Web Store publishing

## 6. Current state vs future state

| Area | Current state (today) | Future state (with DailyReminder) |
| --- | --- | --- |
| Hydration | Users guess; drink when thirsty; no total | Water reminders log each drink, show progress to a daily goal and cheer on the goal |
| Movement and eyes | Users sit 2-3 hours straight until pain starts | Stand-up and look-away breaks on a cycle, with snooze and quiet hours |
| Motivation | Generic phone timers, swiped away | A short AI note after each break that fits the user's progress |
| Mood | No support during the day | The user's own quotes, shown at a period the user sets (default 90 minutes, minimum 20), and a 1-5 energy check at the end of the day |
| Work planning | Sticky notes; tasks run over with no break | Tasks with estimates and Eisenhower quadrant; a break is suggested when a task runs over |
| Insight | No record of habits | Daily summary: breaks taken, water total, goal hit or not |

## 7. Business requirements

**F1 Health reminders (Must)**

| ID | Requirement | Priority | Source |
| --- | --- | --- | --- |
| BR-01 | The user can create reminders of type water, stand up, look away, or a custom reminder with a name they type (custom reminders use general fallback notes). Water, stand up and look away are ready-made at install and start turned **off**. Defaults: water every 45 min, 1-min break; stand up every 45 min, 2-min break; look away every 20 min, 20-sec break. | Must | Idea |
| BR-02 | Each reminder has a cycle period (how often), a break duration (how long), and an optional note. The break duration is shown as a countdown in a small break window. | Must | Idea |
| BR-03 | The user can turn each reminder on or off and edit it at any time. | Must | Draft |
| BR-04 | When a reminder fires, the centred pop-up window (BR-57) shows three buttons: **Start break** (= Done, RU-01), **Snooze** (RU-02) and **Skip** (RU-04). Closing the window (X) = Skip. Start break shows the countdown; when it ends, a Done button shows the note (BR-13). *(Changed in v0.6: was a corner notification with two buttons.)* | Must | Review |
| BR-05 | A reminder with no response is recorded as Missed (see rule RU-03). | Must | Review |
| BR-06 | The user can set quiet hours when no reminders or quotes appear. The user can add several windows; each repeats every day, on chosen weekdays, or only today (BR-67). There are no default quiet hours. | Must | Review |
| BR-07 | The system never shows more than the maximum reminders per hour (RU-05). | Must | Review |

**F1a / F1b Water tracking (Must / Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-08 | The user sets an amount per drink (ml) and a daily water goal (ml). Defaults: goal 2,000 ml, 250 ml per drink. The amount per drink is the default for the + and − buttons (BR-37, BR-38) and the fallback amount for water reminders (RU-24). | Must |
| BR-09 | Each Done on a water reminder adds the amount per water reminder (RU-24) to today's total. | Must |
| BR-10 | When today's total first reaches 1/4, 1/3 and 1/2 of the goal, and the full goal, the user sees a cheer-up note (each milestone once a day). With a working API key the note is written by AI; otherwise the user's own cheer-up message is shown (set in water settings), or a built-in note if they left it empty. | Must |
| BR-11 | The user can ask for a recommended daily goal from body weight (RU-07) and override it. Weight (kg) is optional, but the Recommend button only works once a weight is entered. Without it, the goal stays as the user set it (default 2,000 ml). *(Changed in v0.10: height removed, back to 35 ml × kg.)* | Should |
| BR-12 | The recommendation is shown with a health disclaimer. | Should |
| BR-37 | The user can log a drink by hand on the Today screen: a "+ [amount per drink]" button adds the amount per drink, and a field lets the user type a different amount (whole ml, more than 0). It adds to today's water total only and is not counted as a Done break, except as described in RU-23. | Should |

**F19 Water log, 30 days (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-65 | The Summary screen has a "Water log" card: one row per day, newest first, for up to 30 days (today included): date, ml drunk / that day's goal, and ⭐ if the goal was hit (RU-45). 7 days are shown by default; "Show 30 days" expands the list and "Show less" collapses it. Days with no saved data are not listed. | Should |

**F20 Active hours per reminder (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-66 | Each reminder can have optional active hours "from → to" (e.g. 08:00 → 20:00), set in its edit form. Start must be before end (same day); they apply every day. Empty = all day (RU-46). | Should |

**F21 Today-only quiet hours (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-67 | A quiet-hours window can repeat "Every day", "Chosen weekdays" or **"Only today"**. An "Only today" window shows a "Today only" label and is deleted automatically at midnight (RU-47). | Should |

**F4 AI-suggested note (Must)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-13 | After the user finishes a break (Done only, not after Snooze or Skip), the system shows a short AI note that fits the context (reminder type, today's progress, time of day). | Must |
| BR-14 | If the AI service is offline or slow, the system shows a note from a built-in list instead. The list has 5 notes per reminder type in English and Vietnamese. | Must |
| BR-15 | No personal data (name, notes, tasks, weight, custom reminder names) is sent to the AI service. A custom reminder is sent only as "custom break". The only exception is today's latest mood rating as a number from 1 to 5 (BR-44), approved by Evelyn in v0.4. | Must |
| BR-35 | The user can choose the language of AI and built-in notes: English or Vietnamese. Only the notes change; screens and buttons stay in English. The default follows Chrome's language (Vietnamese if Chrome is set to Vietnamese, otherwise English). | Should |

**F5 Daily summary (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-16 | The user can see a daily summary: reminders done, snoozed, skipped and missed; water total vs goal; tasks done. | Should |
| BR-17 | The summary also shows the last 7 days. | Could |
| BR-68 | The Summary screen has a "Tasks done" card: today, this week (Monday to today), last week (the Monday-Sunday before), and this week's count for each day Monday to Sunday (RU-48). *(F22, new in v0.9.)* | Should |
| BR-36 | ~~At the end of the day the user can rate their mood or energy from 1 to 5 in the daily summary (feeds OBJ-4).~~ **Replaced in v0.4** by the mood check-ins (BR-41 to BR-46). | — |

**F3 Personal quotes (Could, light)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-18 | The user can add, edit and delete their own quotes. | Could |
| BR-19 | The system shows one random quote after a period the user sets, following RU-08 and RU-09. | Could |

**F2 Task list with estimates (Could, health-linked)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-20 | The user can add a task with a time estimate in minutes, hours or days. | Should (moved up from Could: F2a needs it) |
| BR-21 | The user marks each task urgent or not and important or not; the system places it in an Eisenhower quadrant (RU-10). | Could |
| BR-22 | The user can start a task timer; when time on a task passes its estimate, the system suggests a break. The timer starts only when the user presses Start. Since v0.5 the timer is a countdown that can be paused (BR-51, BR-52). | Should |
| BR-23 | The user can mark a task done. | Should (moved up from Could: the summary counts tasks done) |

**F6 Personal greeting (Could)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-24 | The user can enter, edit or clear a display name (optional). | Could |
| BR-25 | Each time the user opens the extension, it greets them by name (see RU-16). | Could |
| BR-26 | The name is stored only on the device and is never sent to the AI service (BR-15). | Must |

**F7 Guided tour (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-27 | On the first open after install, the extension starts a short step-by-step tour of the main features. | Should |
| BR-28 | The tour's first step asks for the user's name (optional) so the greeting works from day one. | Should |
| BR-29 | The user can skip the tour at any step, or go back and next. | Should |
| BR-30 | The user can replay the tour at any time from Settings. | Should |

**F8 Bring your own API key (Must)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-31 | The user can paste, replace or delete their own AI API key in Settings. | Must |
| BR-32 | The user can test the key and sees a clear "Key works" or "Key not valid" message. | Should |
| BR-33 | Without a valid key, every other feature still works and the app shows fallback notes instead of AI notes (BR-14). | Must |
| BR-34 | The app shows a short help link on how to get a key and a note that AI usage is billed to the user's own account. | Should |

**F9 Undo water log (Must)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-38 | The user can subtract water on the Today screen: a "− [amount per drink]" button subtracts the amount per drink, and the "Other amount" field has a Subtract button next to Add for a typed amount (whole ml, more than 0). There is no list of entries. Subtracting changes only the water total (RU-25). | Must |
| BR-39 | Today's water total never goes below 0 ml. | Must |
| BR-40 | After every water add or subtract, the app recalculates the amount per water reminder (RU-24) and shows it on the Today screen. Water reminders add this calculated amount when the user presses Start break. The "amount per drink" setting stays the default for the + and − buttons and the fallback amount (RU-24). | Must |

**F10 Mood check-ins (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-41 | The user rates their mood from 1 to 5 on an emoji scale at 3 checkpoints a day: 1 😫, 2 😕, 3 😐, 4 😊, 5 🤩. Default checkpoints are 09:00, 14:00 and 20:00. The user can change them in a "Mood check-ins" group on the Settings screen; the times must be in order (first < second < third) and all different. These check-ins replace BR-36. | Should |
| BR-42 | At each checkpoint the centred pop-up window (BR-57) shows the 5 emojis to rate right away, and **Snooze** (RU-27). *(Changed in v0.6: was a notification with "Rate mood" and "Snooze".)* The user can also rate an open checkpoint from the Summary screen. A checkpoint that is not rated in time is stored as "skipped", never as 0 (RU-26). | Should |
| BR-43 | The Summary screen shows today's 3 check-ins (emoji, "skipped" or "not yet"), today's mood average with one decimal and the nearest emoji (RU-28), and a trend arrow versus yesterday (RU-29). The 7-day view shows each day's average. | Should |
| BR-44 | Today's latest mood rating (a number 1-5 only) is sent with the AI note context after a reminder (NFR-02, RU-11). If there is no rating today, no mood is sent. Without an AI note (no key, offline, slow, daily cap), built-in notes are shown; when today's latest mood is 1 or 2, gentler built-in notes are used (5 per language, drafted by Claude for Evelyn's approval). | Should |
| BR-45 | Mood screens show this note: *"Mood check-ins are for your own reflection, not medical advice. If you often feel low, talk to someone you trust or a health professional."* | Should |
| BR-46 | Mood data is stored only in local storage on the device (NFR-01). | Should |
| BR-64 | Until midnight, on the Summary screen, the user can rate any of today's check-ins whose time has passed, even one shown as "skipped", and can change a rating already given today by tapping it and picking a new emoji (RU-44). *(New in v0.8.)* | Should |

**F11 Task quick-win sorting (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-47 | Each task has a time estimate (in minutes, hours or days, as in BR-20) plus urgent and important (yes/no), which give its Eisenhower quadrant (RU-10). For sorting and the Quick-win label, the estimate is converted to minutes (1 hour = 60 min, 1 day = 480 min, RU-14). | Should |
| BR-48 | Each task can have an optional due date (date only, no time). | Should |
| BR-49 | Tasks stay in the four quadrant boxes (RU-10), in the order Q1, Q2, Q3, Q4; inside each box they are sorted by RU-30. Since v0.5, unfinished tasks that are overdue or have no due date move to a list below the boxes (BR-55). | Should |
| BR-50 | Tasks with an estimate of 15 minutes or less are labelled "Quick win" (RU-31). | Should |

**F12 Task countdown, pause, done and redo (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-51 | When the user starts a task, a countdown clock shows the time left of its estimate (e.g. 30:00 down to 0:00). At 0:00 the clock turns warm-coloured and counts up as "+m:ss over" (RU-32). | Should |
| BR-52 | The user can pause and resume a running task (e.g. to take a break). Only one task runs at a time: starting a task pauses the one that is running (RU-33). | Should |
| BR-53 | A finished task stays visible, crossed out, at the bottom of its quadrant box until midnight, and still counts as done in the summary (RU-34). | Should |
| BR-54 | The user can **Redo** a finished task: it starts fresh (RU-35). | Should |
| BR-55 | The quadrant boxes show unfinished tasks whose due date is today or later. Unfinished tasks that are overdue or have no due date are shown in a list **"Overdue or no due date"** below the boxes (RU-36). | Should |

**F13 Delete a task (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-56 | The user can delete any task, done or not. The app first asks "Delete <task>?" with **Delete** and **Cancel** (RU-37). | Should |

**F14 Centred pop-up window (Must)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-57 | Break reminders, mood check-ins, task break suggestions and quotes appear in a small DailyReminder window **in the middle of the Chrome window**, on top, on any tab, even when the extension popup is closed. No corner notification is shown (RU-38). | Must |
| BR-58 | When several items come at the same time (e.g. merged reminders, RU-05, or a quote), they are shown as separate cards stacked in **one** window; each card keeps its own buttons and is counted separately (RU-39). | Must |
| BR-59 | Task break suggestions (RU-13) and quotes (RU-08) appear as cards with a **Close** button (RU-39). | Must |

**F15 Edit a task (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-60 | The user can edit an unfinished task (not started, running or paused): name, estimate and unit, urgent, important, due date. The same checks as adding apply (BR-20, BR-48). A done task must be Redone first (BR-54). Edit is in the task's details panel (BR-63). | Should |

**F16 Cheer-up note when a task is finished (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-61 | When the user presses **Mark done**, a short cheer-up note appears in the Tasks tab until the user closes it (RU-41). | Should |

**F17 Stop counting while Chrome is closed (Must)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-62 | While Chrome is fully closed nothing counts: no task running time, no reminders, nothing recorded as Missed (RU-42). | Must |

**F24 Sticky notes (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-70 | The popup has a 5th tab, **Notes**, after Summary. It lists the user's notes (RU-50). *(New in v0.12.)* | Should |
| BR-71 | The user can add a note: text up to 1,000 characters and a colour (yellow, pink, blue, green or purple; default yellow), saved with a **Save** button. An empty note cannot be saved. At most 100 notes; when there are 100, Add is turned off with the message "You have 100 notes. Delete one to add a new note." (RU-51). *(New in v0.12.)* | Should |
| BR-72 | The user can edit a note's text and colour (saved with **Save**), and pin or unpin it. *(New in v0.12.)* | Should |
| BR-73 | The user can delete a note after confirming "Delete this note?"; there is no undo (like RU-37). *(New in v0.12.)* | Should |
| BR-74 | A search box shows only the notes that contain the typed text (RU-52). Clearing it shows all notes again. *(New in v0.12.)* | Should |

**F23 Away time (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-69 | While the user is away (the PC is locked, or no mouse or keyboard use for 5 minutes, e.g. the display has gone to sleep), no reminders, quotes or task break suggestions appear and nothing is recorded as Missed (RU-49). Task clocks keep counting. Needs the Chrome `idle` permission. *(New in v0.11.)* | Should |

**F18 Short task names with details (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-63 | A task name longer than 3 words is shown as its first 3 words followed by "…" (RU-43). Clicking the name opens a details panel below the row: full name, estimate, quadrant, due date, time left, and the buttons Start / Pause / Resume, Mark done, Edit (BR-60) and Delete (BR-56). Clicking the name again closes it. | Should |

## 8. Non-functional requirements

| ID | Category | Requirement | Source |
| --- | --- | --- | --- |
| NFR-01 | Privacy | All user data (reminders, water log, tasks, quotes, weight, mood check-ins, notes) is stored locally on the device by default. | Review |
| NFR-02 | Privacy | Requests to the AI service carry only anonymous context: reminder type, progress numbers, time of day, and today's latest mood rating as a number from 1 to 5 (BR-44). | Review, changed by Evelyn in v0.4 |
| NFR-03 | Performance | The AI note appears within 3 seconds, or the fallback note is shown. | Review |
| NFR-04 | Cost | Each user uses their own AI API key and pays for their own calls. The app caps AI calls at 20 per day to protect the user's budget; after that, built-in notes are shown for the rest of the day. No developer key ships inside the extension. | Review |
| NFR-05 | Reliability | Reminders keep working after the browser restarts. | Draft |
| NFR-06 | Usability | A new user sets up their first reminder in under 2 minutes without help. | Draft |
| NFR-07 | Accessibility | All controls work by keyboard; text contrast meets WCAG AA. | Draft |
| NFR-08 | AI safety | AI notes are short  ≤ 30 words positive, and never give medical advice. A longer reply is cut at the last full sentence that fits in 30 words; if no full sentence fits, a built-in note is shown. | Review |

## 9. Business rules

Business rules are the exact policies the product must follow. Numbers marked \[TODO\] are suggestions for you to confirm.

**Reminder behaviour**

| ID | Rule |
| --- | --- |
| RU-01 | **Done:** the break is counted as taken. Pressing **Start break** counts as Done straight away, even if the user closes the break window early or never taps Done; the Done tap only closes the countdown and shows the note. For water reminders, the amount per water reminder (RU-24) is added to today's total. |
| RU-02 | **Snooze:** the reminder returns after 5 minutes by default, or a user-configured interval (must be < full cycle time) for each reminder. A reminder can be snoozed at most 2 times: the 1st snooze brings it back; the 2nd snooze records it as Skipped straight away. |
| RU-03 | **Missed:** a reminder receives no response (no tap, snooze, or skip) within the response window of **5 minutes** and closes itself automatically.  For water reminders, the amount per drink is not added to today's total. |
| RU-04 | **Skipped:** the user actively dismisses the reminder (with the Skip button, by closing the pop-up window with X, or by using the 2nd snooze) without completing the break; it is recorded, and the next cycle starts as normal.  For water reminders, the amount per drink is not added to today's total. |
| RU-05 | At most 3 reminders may appear within any 60-minute window. If two reminders are due within 5 minutes of each other, they merge into a single combined break. A merged break uses **one** of the 3 slots, but each reminder in it still shows as its own notification and is started and counted separately. A reminder that would go over the limit waits and shows as soon as a slot is free. |
| RU-06 | No reminders, AI notes, or quotes appear during quiet hours. A reminder due during quiet hours is not shown and not recorded. Cycles resume automatically once quiet hours end, starting fresh from the end time (e.g. quiet hours end at 13:00 and the cycle is 45 min, so the next reminder comes at 13:45). |
| RU-23 | **Manual drink:** after water is added or subtracted by hand (BR-37, BR-38), the water reminder's cycle restarts from that moment; the cycle length itself does not change (e.g. every 45 min, so the next water reminder comes 45 min later). If a water reminder is waiting for an answer, the manual drink answers it: the notification closes and is recorded as Done, and the water is added only once. If the drink reaches a milestone (BR-10), a cheer-up note is shown in the popup: AI note first (counts toward the 20 daily calls, NFR-04), otherwise the user's own message, otherwise a built-in note. No note during quiet hours (RU-06). |

**Water recommendation formula (RU-07)**

```latex
\text{Daily goal (ml)} = 35 \times \text{body weight (kg)}
```

The goal is rounded to the nearest 10 ml. Example: 55 kg gives 1,925 ml, shown as 1,930 ml a day; 60 kg gives 2,100 ml. *(Changed in v0.10, Evelyn's choice: back to 35 ml × kg; the v0.9 body surface area method with height is no longer used.)* Only the daily goal is suggested; the user sets the amount per drink themselves. The user can override the suggested goal. There are no minimum or maximum limits on weight or goal. The app shows this disclaimer: *"This is a general estimate, not medical advice. Needs change with health, activity and weather. Ask a doctor if you have a medical condition."*&#32;

**Quotes**

| ID | Rule | Source |
| --- | --- | --- |
| RU-08 | A quote is shown at most once per period. The user sets the period: default 90 minutes, minimum 20 minutes. | Review, changed by Evelyn |
| RU-09 | Quotes are shown in random order with no repeat until all quotes have been shown once; then the cycle starts again. | Review |

**AI note**

| ID | Rule | Source |
| --- | --- | --- |
| RU-11 | The AI note uses context: reminder type, action taken, today's progress, time of day, and today's latest mood rating 1-5 if there is one (BR-44). Progress for water is in ml (e.g. "1,500 of 2,100 ml"); for other reminders it is done vs shown today (e.g. "3 of 5 done today"). | Review |
| RU-12 | If no AI reply arrives within the NFR-03 limit, a fallback note for that reminder type is shown. | Review |

**Eisenhower Matrix (RU-10)**

|  | Important | Not important |
| --- | --- | --- |
| **Urgent** | Q1 Do first | Q3 Delegate or keep short |
| **Not urgent** | Q2 Schedule | Q4 Drop or do later |

A task's quadrant comes only from the two yes/no flags the user sets. Tasks are shown in four boxes laid out like the matrix above (one box per quadrant). Inside each box, tasks are sorted by RU-30. Since v0.5, the boxes hold unfinished tasks due today or later plus today's finished tasks (crossed out, at the bottom); overdue and undated unfinished tasks are listed below the boxes (RU-36).

**Task and break link**

| ID | Rule | Source |
| --- | --- | --- |
| RU-13 | When time on a task passes its estimate, the system suggests a stand-up or look-away break once, then again every 30 minutes while the task runs. Since v0.5, "time on a task" means running time only: paused time does not count and no suggestions come while a task is paused (RU-33). | Review |
| RU-14 | Estimates in days count as 8 working hours per day. | Draft |

**Water log (F19)**

| ID | Rule | Source |
| --- | --- | --- |
| RU-45 | A day gets a ⭐ when its water total is at least that day's saved goal (goal more than 0), the same test as "goal hit" in BR-16. | Evelyn |

**Active hours (F20)**

| ID | Rule | Source |
| --- | --- | --- |
| RU-46 | Outside its active hours a reminder is not shown and not recorded (like RU-06). The first reminder of the day comes one cycle after the start time (e.g. start 08:00, every 45 min: first at 08:45). After the end time there are none until the next day; a snooze that would come back after the end is dropped. For water, "reminders left" (RU-24) counts only due times before the end time. Quiet hours (RU-06) still apply inside active hours. | Evelyn |

**Today-only quiet hours (F21)**

| ID | Rule | Source |
| --- | --- | --- |
| RU-47 | An "Only today" window works like any quiet window (RU-06), must end before midnight (start before end), and is deleted automatically at 00:00. | Evelyn |

**Tasks per day and week (F22)**

| ID | Rule | Source |
| --- | --- | --- |
| RU-48 | A week runs Monday 00:00 to Sunday 24:00 local time. A task counts on the day it was marked done (BR-16). Today's count follows Redo and Delete (RU-35, RU-37); past days' counts are fixed at midnight. | Evelyn |

**Day and data**

| ID | Rule | Source |
| --- | --- | --- |
| RU-15 | A new day starts at 00:00 local time; daily totals reset then and the summary for the past day is kept. The app keeps 30 days (today and the 29 days before); older days are deleted. *(Changed in v0.9: was 7 days.)* The 7-day view (BR-17) still shows 7 days. | Draft |

**Greeting and guided tour**

| ID | Rule |
| --- | --- |
| RU-16 | The greeting changes with local time: "Good morning, \[name\]" (05:00-11:59), "Good afternoon, \[name\]" (12:00-17:59), "Good evening, \[name\]" (18:00-04:59). With no name saved, it says "Hello there". |
| RU-17 | A name is 1 to 30 characters; spaces at the start and end are removed. |
| RU-18 | The tour has at most 5 steps: (1) your name, (2) set up reminders, (3) water goal, (4) AI note after a break, with an optional field to paste an API key, (5) quotes and tasks. |
| RU-19 | Once the tour is finished or skipped, it never starts automatically again; only "Replay tour" in Settings shows it. |
| RU-20 | No reminders fire while the tour is open; they start after the tour ends. |

**API key**

| ID | Rule |
| --- | --- |
| RU-21 | The API key is stored only on the user's device (local storage, not synced), shown masked (e.g. sk-...a1b2), and sent only to the AI provider over HTTPS. |
| RU-22 | If the AI provider rejects the key, the app stops AI calls, shows fallback notes, and asks the user to check the key in Settings. |

**Water log and amount per reminder (F9)**

| ID | Rule |
| --- | --- |
| RU-24 | **Amount per water reminder** = remaining ml ÷ water reminders left today, **rounded to the nearest 10 ml**, then kept between **100 ml and 500 ml**. Remaining ml = daily goal − today's total, never below 0. Water reminders left = the due times of the enabled water reminder from now (including one waiting for an answer) until the next quiet-hours window starts today, or until midnight if there is none, counted by the plain cycle (delays from RU-05 are ignored). If no water reminders are left, or remaining is 0 ml, a water reminder adds the "amount per drink" setting instead. Recalculated after every add or subtract. |
| RU-25 | **Subtracting water:** the amount is subtracted from today's total; the total never goes below 0. Done, Snoozed, Skipped and Missed counts do not change. A milestone cheer-up note that was already shown today is not shown again, even if the total drops below it and passes it again (BR-10). After a subtract, the water cycle restarts (RU-23). |

**Mood check-ins (F10)**

| ID | Rule |
| --- | --- |
| RU-26 | A mood rating is a whole number from 1 to 5. A checkpoint is open until the next checkpoint time; the last checkpoint of the day until midnight. After that an unrated checkpoint shows as **skipped**, never 0, and is left out of averages. Since v0.8 this deadline only decides when a checkpoint shows as skipped and when its pop-up stops; it can still be rated from the Summary screen until midnight (RU-44). At midnight unrated checkpoints are stored as skipped. |
| RU-27 | A mood check-in in the pop-up window follows RU-02 (snooze returns after 5 min; the 2nd snooze closes it) and RU-03 (closes itself after 5 min with no answer). Closing it does not skip the checkpoint: it can still be rated until the RU-26 deadline. A checkpoint inside quiet hours (RU-06) shows when quiet hours end, if that is before its RU-26 deadline; otherwise it is skipped. Mood check-ins do not count toward the 3-per-hour limit (RU-05). |
| RU-28 | **Daily mood average** = mean of today's rated checkpoints, shown with one decimal (e.g. 3.7) and the emoji of the nearest whole number (.5 rounds up). Skipped checkpoints are not counted. With no ratings there is no average. |
| RU-44 | **Late rating and changing a rating:** until 00:00, on the Summary screen, any of today's checkpoints whose time has come can be rated (even if shown as skipped) or re-rated; a checkpoint cannot be rated before its time. The new rating replaces the old one (no history kept). The average (RU-28) and trend (RU-29) use the new rating, and the mood sent to the AI (BR-44) is the most recently given rating. After midnight the day is closed: unrated checkpoints are stored as skipped and can no longer be rated (RU-15). The pop-up window is unchanged. |
| RU-29 | **Trend** = today's average compared with yesterday's, both with one decimal: higher = up, lower = down, equal = same (any difference counts). No trend is shown if either day has no ratings. |

**Task sorting (F11)**

| ID | Rule |
| --- | --- |
| RU-30 | **Sort order:** quadrant first (Q1, then Q2, then Q3, then Q4, one box each), then estimate in minutes from shortest to longest, then due date from earliest to latest (tasks without a due date come after tasks with one), then the order the tasks were added (earliest first). |
| RU-31 | A task with an estimate of **15 minutes or less** (after converting to minutes, BR-47) is labelled "Quick win". |

**Task countdown (F12)**

| ID | Rule |
| --- | --- |
| RU-32 | **Countdown** = estimate in minutes (BR-47) − running time (paused time excluded). When it reaches 0:00, the clock shows "+m:ss over" and the break suggestion follows RU-13. |
| RU-33 | **Pause / resume:** pausing stops the clock and the break suggestions; resume continues from where it stopped. Only one task runs at a time; starting a task pauses the running one. |
| RU-34 | **Done tasks** are shown crossed out at the bottom of their quadrant box until 00:00 (RU-15), then hidden. They count in "tasks done" for the day they were finished (BR-16). |
| RU-35 | **Redo:** the task is no longer done; its clock resets to the full estimate (not started, no running time). If it was finished today, today's "tasks done" count goes down by 1; finishing it again counts again. |
| RU-36 | **List below the boxes ("Overdue or no due date"):** unfinished tasks whose due date is before today come first (oldest due date first), then unfinished tasks with no due date. Within each group, tasks follow RU-30 (quadrant, then estimate, then order added). Each task shows its quadrant. A task due today is not overdue. |

**Delete a task (F13)**

| ID | Rule |
| --- | --- |
| RU-37 | **Delete:** after the user confirms, the task is removed for good (no undo). A running task's clock and break suggestions stop. If the task was finished today, today's "tasks done" count goes down by 1 (like Redo, RU-35). Cancel keeps the task as it was. |

**Centred pop-up window (F14)**

| ID | Rule |
| --- | --- |
| RU-38 | **Pop-up window:** opens centred on the current Chrome window, on top and focused. A break reminder card has **Start break**, **Snooze** and **Skip** (BR-04); a mood card has the 5 emojis and **Snooze** (BR-42). Closing the window with X = **Skip** for every break reminder still waiting in it (RU-04); a mood check-in stays rateable (RU-27). With no answer for 5 minutes, a break reminder card counts as **Missed** (RU-03) and a mood card closes (RU-27). The window closes when its last card is answered or closed. Quiet hours (RU-06), the 3-per-hour limit (RU-05) and the tour (RU-20) work as before. The "notifications" permission is no longer needed. |
| RU-39 | **Several at once:** a new item that comes while the window is open is added as a new card to the same window. Task break suggestion and quote cards have a Close button and close by themselves after 5 minutes. |

**Edit a task (F15)**

| ID | Rule |
| --- | --- |
| RU-40 | **Edit:** saving moves the task to its new quadrant or list (RU-30, RU-36). For a started task the running time is kept, so the countdown = new estimate − running time (RU-32). Cancel keeps the task as it was. Done tasks cannot be edited. |

**Task cheer-up note (F16)**

| ID | Rule |
| --- | --- |
| RU-41 | **Task cheer-up note:** AI note first (counts toward the 20 daily calls, NFR-04; 3-second limit, NFR-03). The AI gets only: "task finished", "on time" or "over estimate", the number of tasks done today, and the time of day; never the task name or any task text (BR-15). Otherwise a built-in note (5 English, 5 Vietnamese, below), in the note language (BR-35). No note during quiet hours (RU-06). |

Built-in task notes (approved by Evelyn in v0.7):

| # | English | Vietnamese |
| --- | --- | --- |
| 1 | Task done! Nice work. Take a breath and enjoy the win. | Xong việc rồi! Làm tốt lắm. Hít thở sâu và tận hưởng nhé. |
| 2 | One more off your list. Small steps add up. | Thêm một việc hoàn thành. Từng bước nhỏ sẽ thành chuyện lớn. |
| 3 | Well done! A quick stretch before the next one? | Giỏi lắm! Vươn vai một chút trước việc tiếp theo nhé? |
| 4 | Finished! You stayed with it, and it shows. | Hoàn thành rồi! Bạn đã kiên trì và kết quả thật rõ ràng. |
| 5 | Great job closing that out. Keep the steady pace. | Tuyệt vời! Cứ giữ nhịp độ đều đặn như vậy nhé. |

**Chrome closed (F17)**

| ID | Rule |
| --- | --- |
| RU-42 | **Chrome closed:** the app saves an "alive" time every minute; on the next Chrome start, the time after the last alive time counts as closed (accurate to about 1 minute). On reopen: a task that was running is paused at the last alive time (the user presses Resume); break reminders still waiting unanswered are dropped and not recorded (like quiet hours, RU-06); all reminder cycles start fresh from the moment Chrome opens. Mood check-ins stay rateable until their RU-26 deadline. |

**Sticky notes (F24)**

| ID | Rule |
| --- | --- |
| RU-50 | **Order:** pinned notes first, then the others. Inside each group, the most recently edited note comes first (a new note counts as edited when it is created; only a change of text or colour counts as an edit, pinning or unpinning does not). Notes are kept until the user deletes them. *(New in v0.12.)* |
| RU-51 | **Limits:** a note's text is at most **1,000 characters**, counted after trimming spaces at the start and end; a note of only spaces counts as empty and cannot be saved. At most **100 notes**. *(New in v0.12.)* |
| RU-52 | **Search:** a note matches if its text contains the search text; upper or lower case does not matter, and spaces at the start and end of the search are ignored. Results keep the RU-50 order. *(New in v0.12.)* |

**Away time (F23)**

| ID | Rule |
| --- | --- |
| RU-49 | **Away:** the user is away when Chrome reports the PC as locked, or as idle after **5 minutes** with no mouse or keyboard use (Chrome cannot see the display itself turning off). The user is back at the first mouse or keyboard use. **While away**, it works like quiet hours (RU-06): a reminder that comes due is not shown and not recorded; a snoozed reminder that comes back is dropped; no quote or task break suggestion appears; a mood check-in waits until the user is back and stays rateable until its RU-26 deadline. **When the user becomes away**, break reminders still waiting for an answer (on screen or snoozed) are dropped and not recorded as Missed (like RU-42). **When the user is back**, every reminder cycle starts fresh from that moment (e.g. back at 14:10 with a 45-min cycle, so the next reminder comes at 14:55). Task clocks are not paused. *(New in v0.11.)* |

**Short task names (F18)**

| ID | Rule |
| --- | --- |
| RU-43 | Words are split on spaces. A name of 3 words or fewer is shown in full; a longer name shows its first 3 words + "…". The full name is always shown in the details panel. |

## 10. Assumptions, constraints and dependencies

| Type | Item |
| --- | --- |
| Assumption | Users keep Chrome open during their workday. |
| Assumption | Users will tap Done honestly; the app cannot check that they really drank or stood up. |
| Assumption | 35 ml/kg/day is a reasonable general estimate for healthy adults. |
| Constraint | Built in one day by one person, so Must items come first. |
| Constraint | Chrome extension (Manifest V3); no backend database; data stays local. |
| Constraint | AI budget is limited (see NFR-04). |
| Dependency | Each user's own AI API key (Claude; notes use the Claude Haiku 5.5 model for low cost and speed). The extension calls the AI provider directly from the user's device; there is no shared server. |
| Dependency | ~~Chrome notifications must be allowed by the user and the operating system.~~ Since v0.6 reminders use a centred pop-up window (F14), so Windows/Chrome notification settings no longer matter. Chrome must be open. |

## 11. Risks

| Risk | Impact | Likelihood | Mitigation | Source |
| --- | --- | --- | --- | --- |
| Users find reminders noisy and turn them off | High | High | Max reminders per hour, merging, quiet hours, one-click snooze (RU-02 to RU-06) | Review |
| Water advice is taken as medical advice | High | Medium | Disclaimer and user override (RU-07) | Review |
| AI note is slow, offline or off-tone | Medium | Medium | Time limit plus fallback list (RU-12), safety rules (NFR-08) | Review |
| AI cost grows | Medium | Low | Daily cap per user (NFR-04) | Review |
| Personal data leaks to the AI service | High | Low | Send only anonymous context (NFR-02); mood is sent only as a number 1-5, never text or times | Review |
| Too many features for one day | High | High | MoSCoW: ship F1, F1a and F4 first; cut Could items | Review |
| Task list pulls focus away from health | Medium | Medium | Keep F2 only where it triggers a break (BR-22) | Review |
| Non-technical users can't get or don't want to pay for an API key | Medium | High | App fully works without a key using fallback notes (BR-33); help link (BR-34) | Draft |
| User's API key is exposed on the device | High | Low | Local-only storage, masked display, never logged (RU-21); advise a key with a spending limit | Draft |

## 12. Open questions, glossary and sign-off

**Open questions for you to decide**

- [x] Snooze length and max snoozes (RU-02), and the Missed timeout (RU-03)? **5 min, max 2 (2nd snooze = Skipped); Missed after 5 min.**
- [x] Max reminders per hour and the merge window (RU-05)? **3 per 60 min; merge within 5 min.**
- [x] Default quiet hours (RU-06)? **No default; the user adds their own windows.**
- [x] Is weight optional? If the user skips it, what default goal applies (e.g. 2,000 ml)? **Optional; default goal 2,000 ml.**
- [x] How long is "a period" before a quote shows, beyond the 90-minute minimum? **User sets it: default 90 min, minimum 20 min (RU-08 changed).**
- [x] Does the AI note show after every reminder, or only after Done? **Only after Done.**
- [x] Should the task timer start automatically or only when the user presses Start? **Only when the user presses Start.**
- [x] Should the daily summary include a 1-5 mood check (for OBJ-4)? **Yes (BR-36).**
- [x] AI note language: English, Vietnamese, or the user's choice? **User's choice, English or Vietnamese (BR-35).**

**Open questions for v0.4 (F9, F10, F11), all answered by Evelyn**

- [x] **Q-A1** Remove any entry or only the last? **Neither: a − button subtracts the amount per drink, and a Subtract button subtracts a typed amount; no entry list (BR-38).**
- [x] **Q-A2** Does subtracting lower the Done count? **No, only the water total changes (RU-25).**
- [x] **Q-A3** Calculated amount vs the amount-per-drink setting? **Water reminders use the calculated amount; the setting stays the default for + and − and the fallback (BR-40, RU-24).**
- [x] **Q-A4** RU-23 restart vs "interval stays fixed"? **Both + and − restart the water cycle; the cycle length does not change (RU-23).**
- [x] **Q-A5** How far ahead to count? **Until the next quiet-hours window today, or midnight if none; plain cycle, RU-05 delays ignored (RU-24).**
- [x] **Q-A6** No reminders left, or goal reached? **Fall back to the amount-per-drink setting (RU-24).**
- [x] **Q-A7** Rounding and limits? **Nearest 10 ml; minimum 100 ml, maximum 500 ml (RU-24).**
- [x] **Q-A8** Milestone note again after subtracting? **No, each milestone note at most once a day (RU-25).**
- [x] **Q-B1** Replace BR-36? **Yes; OBJ-4 now uses the daily average of check-ins.**
- [x] **Q-B2** Emojis? **😫 😕 😐 😊 🤩 (BR-41).**
- [x] **Q-B3** Where and what rules for checkpoint times? **Settings screen; in order and all different (BR-41).**
- [x] **Q-B4** Send mood to the AI? **Yes, the latest mood as a number 1-5 only; NFR-02, BR-15 and AGENTS.md §5 updated (BR-44).**
- [x] **Q-B5** Which mood, and mood-aware fallback? **Today's latest only; gentler built-in notes when the mood is 1 or 2 (BR-44).**
- [x] **Q-B6** Wording? **"Mood check-ins are for your own reflection, not medical advice. If you often feel low, talk to someone you trust or a health professional." (BR-45).**
- [x] **Q-B7** When is a checkpoint skipped, and in quiet hours? **Rateable until the next checkpoint (last one until midnight); inside quiet hours it shows when they end (RU-26, RU-27).**
- [x] **Q-B8** Snooze, hourly limit, how to rate? **Same as RU-02; not counted in RU-05; notification with "Rate mood" + "Snooze" (BR-42, RU-27).**
- [x] **Q-B9** How to show the average? **One decimal plus the nearest emoji (RU-28).**
- [x] **Q-B10** Trend threshold and place? **Any difference counts; shown on the Summary screen (BR-43, RU-29).**
- [x] **Q-C1** Estimate units? **Keep minutes / hours / days and convert to minutes (BR-47).**
- [x] **Q-C2** Due date? **Optional, date only; tasks without one sort after tasks with one (BR-48, RU-30).**
- [x] **Q-C3** Layout? **Keep the four boxes and sort inside each box (BR-49, RU-10).**
- [x] **Q-C4** Tie-break? **The task added first comes first (RU-30).**

**Glossary**

| Term | Meaning |
| --- | --- |
| Cycle period | How often a reminder repeats, e.g. every 45 minutes |
| Duration | How long the break lasts, e.g. 2 minutes standing |
| Snooze / Skip / Missed | Delay the break / decline it / no response in time |
| Quiet hours | Time window with no notifications |
| Eisenhower Matrix | Sorts tasks by urgent and important into 4 quadrants |
| MoSCoW | Must, Should, Could, Won't priority ranking |
| Fallback | Built-in content shown when the AI service fails |

## Change log

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-10 | Prefilled draft. |
| 0.2 | 2026-12-11 | Added Evelyn's decisions from the Q&A: starter reminders and defaults (BR-01), countdown (BR-02), notification buttons (BR-04), several quiet-hour windows (BR-06), water defaults (BR-08), milestone cheer-up notes (BR-10), weight optional (BR-11), note after Done only (BR-13), custom names never sent (BR-15), note language setting (new BR-35), 7-day view confirmed (BR-17), mood check (new BR-36), BR-20 and BR-23 moved to Should, timer starts on Start (BR-22). Rules updated: RU-01 to RU-06, RU-07 (goal only, no limits), RU-08 (user-set period, min 20), RU-10 (four boxes), RU-11, RU-15 (keep 7 days). NFR-04 and NFR-08 clarified. Stakeholder line no longer mentions a proxy. Open questions answered. Later the same day: OBJ-2 target set to 5 of 7 days a week (matches the executive summary); BR-35 and BR-36 confirmed as Should. Reviewers set to Evelyn's friends and colleagues. |
| 0.3 | 2026-12-11 | New BR-37 (log a drink by hand: + amount per drink, or type an amount; Should) and RU-23 (manual drink restarts the water cycle, answers a waiting water reminder as Done, milestone cheer-up note in the popup). |
| 0.4 | 2026-12-11 | New features F9 undo water log (Must; BR-38 to BR-40, RU-24, RU-25), F10 mood check-ins (Should; BR-41 to BR-46, RU-26 to RU-29) and F11 task quick-win sorting (Should; BR-47 to BR-50, RU-30, RU-31), with Evelyn's answers to Q-A1 to Q-C4. Changed: BR-36 replaced by the check-ins; OBJ-4 uses the check-in average; BR-08, BR-09, RU-01 and RU-23 updated for the calculated water amount and the − button; BR-15, NFR-02 and RU-11 now allow today's latest mood (number 1-5) in the AI context; NFR-01 lists mood data; RU-10 sorts inside each box. |
| 0.5 | 2026-12-11 | New feature F12 task countdown (Should; BR-51 to BR-55, RU-32 to RU-36): countdown clock with "over" time, pause/resume (one task at a time), done tasks crossed out until midnight, Redo, and an "Overdue or no due date" list below the boxes. Changed: BR-22 and RU-13 (running time only, no suggestions while paused), BR-49 and RU-10 text. Replaces the Q25a decision of no Pause. |
| 0.6 | 2026-12-11 | New F13 delete a task (Should; BR-56, RU-37) and F14 centred pop-up window (Must; BR-57 to BR-59, RU-38, RU-39). Changed: BR-04 (3 buttons in the window, X = Skip), BR-42 (rate in the window), RU-04, RU-27, and the notifications dependency. Replaces the Q7 decision of a corner notification. |
| 0.7 | 2026-12-11 | New F15 edit an unfinished task (Should; BR-60, RU-40), F16 cheer-up note when a task is finished (Should; BR-61, RU-41, 10 built-in notes), F17 stop counting while Chrome is closed (Must; BR-62, RU-42) and F18 short task names with a details panel (Should; BR-63, RU-43). |
| 0.8 | 2026-12-11 | New BR-64 and RU-44 (F10): rate a missed mood check-in or change a rating from the Summary screen until midnight. Changed: RU-26 (the deadline now only marks a checkpoint as skipped on screen). |
| 0.9 | 2026-12-12 | New F19 30-day water log with stars (Should; BR-65, RU-45), F20 active hours per reminder (Should; BR-66, RU-46), F21 today-only quiet hours (Should; BR-67, RU-47), F22 tasks done per day and week (Should; BR-68, RU-48). Changed: BR-11 and RU-07 (body surface area formula with weight and height), RU-15 (keep 30 days), BR-06 (only-today option). |
| 0.10 | 2026-12-12 | Changed: BR-11 and RU-07 back to 35 ml × body weight (kg), rounded to the nearest 10 ml; height removed (Evelyn's choice). Removed the v0.9 body surface area formula. |
| 0.11 | 2026-12-13 | New F23 away time (Should; BR-69, RU-49): while the PC is locked or not used for 5 minutes, no reminders, quotes or task break suggestions, and nothing recorded as Missed; reminders waiting are dropped; cycles start fresh on return; task clocks keep counting. Needs the Chrome `idle` permission (Evelyn's choices). |
| 0.12 | 2026-12-13 | New F24 sticky notes (Should; BR-70 to BR-74, RU-50 to RU-52): a 5th tab Notes; add, edit (Save button), delete with confirmation, 5 colours (default yellow), pin, search; up to 1,000 characters per note and 100 notes; kept until deleted. Changed: NFR-01 (notes stored on the device). Evelyn's choices. |
