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
| Version | 0.3 (manual water logging added, see change log) |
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
| OBJ-4 | Keep mental health good | Self-rated mood or energy at end of day (1-5) in the daily summary | average ≥ 3.5 |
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
| BR-04 | When a reminder fires, a notification shows two buttons: **Start break** (= Done, RU-01) and **Snooze** (RU-02). Closing the notification (X) = Skip (RU-04). Start break opens a small window with the countdown; when it ends, a Done button shows the note (BR-13). | Must | Review |
| BR-05 | A reminder with no response is recorded as Missed (see rule RU-03). | Must | Review |
| BR-06 | The user can set quiet hours when no reminders or quotes appear. The user can add several windows; each repeats every day or on chosen weekdays. There are no default quiet hours. | Must | Review |
| BR-07 | The system never shows more than the maximum reminders per hour (RU-05). | Must | Review |

**F1a / F1b Water tracking (Must / Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-08 | The user sets an amount per drink (ml) and a daily water goal (ml). Defaults: goal 2,000 ml, 250 ml per drink. | Must |
| BR-09 | Each Done on a water reminder adds the amount per drink to today's total. | Must |
| BR-10 | When today's total first reaches 1/4, 1/3 and 1/2 of the goal, and the full goal, the user sees a cheer-up note (each milestone once a day). With a working API key the note is written by AI; otherwise the user's own cheer-up message is shown (set in water settings), or a built-in note if they left it empty. | Must |
| BR-11 | The user can ask for a recommended daily goal from body weight (RU-07) and override it. Weight is optional, but the Recommend button only works once a weight is entered. Without a weight, the goal stays as the user set it (default 2,000 ml). | Should |
| BR-12 | The recommendation is shown with a health disclaimer. | Should |
| BR-37 | The user can log a drink by hand on the Today screen: a "+ [amount per drink]" button adds the amount per drink, and a field lets the user type a different amount (whole ml, more than 0). It adds to today's water total only and is not counted as a Done break, except as described in RU-23. | Should |

**F4 AI-suggested note (Must)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-13 | After the user finishes a break (Done only, not after Snooze or Skip), the system shows a short AI note that fits the context (reminder type, today's progress, time of day). | Must |
| BR-14 | If the AI service is offline or slow, the system shows a note from a built-in list instead. The list has 5 notes per reminder type in English and Vietnamese. | Must |
| BR-15 | No personal data (name, notes, tasks, weight, custom reminder names) is sent to the AI service. A custom reminder is sent only as "custom break". | Must |
| BR-35 | The user can choose the language of AI and built-in notes: English or Vietnamese. Only the notes change; screens and buttons stay in English. The default follows Chrome's language (Vietnamese if Chrome is set to Vietnamese, otherwise English). | Should |

**F5 Daily summary (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-16 | The user can see a daily summary: reminders done, snoozed, skipped and missed; water total vs goal; tasks done. | Should |
| BR-17 | The summary also shows the last 7 days. | Could |
| BR-36 | At the end of the day the user can rate their mood or energy from 1 to 5 in the daily summary (feeds OBJ-4). The rating is stored only on the device. | Should |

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
| BR-22 | The user can start a task timer; when time on a task passes its estimate, the system suggests a break. The timer starts only when the user presses Start. | Should |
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

## 8. Non-functional requirements

| ID | Category | Requirement | Source |
| --- | --- | --- | --- |
| NFR-01 | Privacy | All user data (reminders, water log, tasks, quotes, weight) is stored locally on the device by default. | Review |
| NFR-02 | Privacy | Requests to the AI service carry only anonymous context: reminder type, progress numbers, time of day. | Review |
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
| RU-01 | **Done:** the break is counted as taken. Pressing **Start break** counts as Done straight away, even if the user closes the break window early or never taps Done; the Done tap only closes the countdown and shows the note. For water reminders, the amount per drink is added to today's total. |
| RU-02 | **Snooze:** the reminder returns after 5 minutes by default, or a user-configured interval (must be < full cycle time) for each reminder. A reminder can be snoozed at most 2 times: the 1st snooze brings it back; the 2nd snooze records it as Skipped straight away. |
| RU-03 | **Missed:** a reminder receives no response (no tap, snooze, or skip) within the response window of **5 minutes** and closes itself automatically.  For water reminders, the amount per drink is not added to today's total. |
| RU-04 | **Skipped:** the user actively dismisses the reminder (by closing the notification with X, or by using the 2nd snooze) without completing the break; it is recorded, and the next cycle starts as normal.  For water reminders, the amount per drink is not added to today's total. |
| RU-05 | At most 3 reminders may appear within any 60-minute window. If two reminders are due within 5 minutes of each other, they merge into a single combined break. A merged break uses **one** of the 3 slots, but each reminder in it still shows as its own notification and is started and counted separately. A reminder that would go over the limit waits and shows as soon as a slot is free. |
| RU-06 | No reminders, AI notes, or quotes appear during quiet hours. A reminder due during quiet hours is not shown and not recorded. Cycles resume automatically once quiet hours end, starting fresh from the end time (e.g. quiet hours end at 13:00 and the cycle is 45 min, so the next reminder comes at 13:45). |
| RU-23 | **Manual drink:** after a drink is logged by hand (BR-37), the water reminder's cycle restarts from that moment (e.g. every 45 min, so the next water reminder comes 45 min later). If a water reminder is waiting for an answer, the manual drink answers it: the notification closes and is recorded as Done, and the water is added only once. If the drink reaches a milestone (BR-10), a cheer-up note is shown in the popup: AI note first (counts toward the 20 daily calls, NFR-04), otherwise the user's own message, otherwise a built-in note. No note during quiet hours (RU-06). |

**Water recommendation formula (RU-07)**

```latex
\text{Daily goal (ml)} = 35 \times \text{body weight (kg)}
```

Example: 60 kg gives 2,100 ml a day. Only the daily goal is suggested; the user sets the amount per drink themselves. The user can override the suggested goal. There are no minimum or maximum limits on weight or goal. The app shows this disclaimer: *"This is a general estimate, not medical advice. Needs change with health, activity and weather. Ask a doctor if you have a medical condition."*&#32;

**Quotes**

| ID | Rule | Source |
| --- | --- | --- |
| RU-08 | A quote is shown at most once per period. The user sets the period: default 90 minutes, minimum 20 minutes. | Review, changed by Evelyn |
| RU-09 | Quotes are shown in random order with no repeat until all quotes have been shown once; then the cycle starts again. | Review |

**AI note**

| ID | Rule | Source |
| --- | --- | --- |
| RU-11 | The AI note uses context: reminder type, action taken, today's progress, and time of day. Progress for water is in ml (e.g. "1,500 of 2,100 ml"); for other reminders it is done vs shown today (e.g. "3 of 5 done today"). | Review |
| RU-12 | If no AI reply arrives within the NFR-03 limit, a fallback note for that reminder type is shown. | Review |

**Eisenhower Matrix (RU-10)**

|  | Important | Not important |
| --- | --- | --- |
| **Urgent** | Q1 Do first | Q3 Delegate or keep short |
| **Not urgent** | Q2 Schedule | Q4 Drop or do later |

A task's quadrant comes only from the two yes/no flags the user sets. Tasks are shown in four boxes laid out like the matrix above (one box per quadrant).

**Task and break link**

| ID | Rule | Source |
| --- | --- | --- |
| RU-13 | When time on a task passes its estimate, the system suggests a stand-up or look-away break once, then again every 30 minutes while the task runs. | Review |
| RU-14 | Estimates in days count as 8 working hours per day. | Draft |

**Day and data**

| ID | Rule | Source |
| --- | --- | --- |
| RU-15 | A new day starts at 00:00 local time; daily totals reset then and the summary for the past day is kept. The app keeps 7 days (today and the 6 days before); older days are deleted. | Draft |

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
| Dependency | Chrome notifications must be allowed by the user and the operating system. |

## 11. Risks

| Risk | Impact | Likelihood | Mitigation | Source |
| --- | --- | --- | --- | --- |
| Users find reminders noisy and turn them off | High | High | Max reminders per hour, merging, quiet hours, one-click snooze (RU-02 to RU-06) | Review |
| Water advice is taken as medical advice | High | Medium | Disclaimer and user override (RU-07) | Review |
| AI note is slow, offline or off-tone | Medium | Medium | Time limit plus fallback list (RU-12), safety rules (NFR-08) | Review |
| AI cost grows | Medium | Low | Daily cap per user (NFR-04) | Review |
| Personal data leaks to the AI service | High | Low | Send only anonymous context (NFR-02) | Review |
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
