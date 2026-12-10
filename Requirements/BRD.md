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
| Version | 0.1 (prefilled draft) |
| Date | 2026-12-10 |
| Reviewers | \[TODO\] who will review it (a mentor, a classmate, 2-3 UAT testers) |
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
| OBJ-2 | Keep users hydrated | Days the water goal is hit ÷ active days | 4 of 5 workdays |
| OBJ-3 | Keep users working effectively | % of tasks finished within their estimate | >= 70% |
| OBJ-4 | Keep mental health good | Self-rated mood or energy at end of day (1-5) in the daily summary | average ≥ 3.5 |
| OBJ-5 | Avoid reminder fatigue | % of users who still have reminders on after 7 days | ≥ 80% |

## 4. Stakeholders

| Stakeholder | Role | Interest / what they need |
| --- | --- | --- |
| Evelyn | Product owner, BA, Testers | A clear, testable product for the MoMo AI Talent portfolio |
| Desk workers and students (target users) | End users | Breaks that help, not nag; quick setup; privacy |
| UAT testers (friends, colluages) | Testers | Simple test scripts; a build they can install |
| AI provider (Claude API via proxy) | External service | Gets only anonymous context; usage stays within budget |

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
| F7 | Guided tour on first use | Should | Helps a new user set up a reminder in under 2 minutes (NFR-06) |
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
| Mood | No support during the day | The user's own quotes, shown at most every 90 minutes |
| Work planning | Sticky notes; tasks run over with no break | Tasks with estimates and Eisenhower quadrant; a break is suggested when a task runs over |
| Insight | No record of habits | Daily summary: breaks taken, water total, goal hit or not |

## 7. Business requirements

**F1 Health reminders (Must)**

| ID | Requirement | Priority | Source |
| --- | --- | --- | --- |
| BR-01 | The user can create reminders of type water, stand up, look away and others from screen. | Must | Idea |
| BR-02 | Each reminder has a cycle period (how often), a break duration (how long), and an optional note. | Must | Idea |
| BR-03 | The user can turn each reminder on or off and edit it at any time. | Must | Draft |
| BR-04 | When a reminder fires, the user can mark it Done, Snooze it or Skip it. | Must | Review |
| BR-05 | A reminder with no response is recorded as Missed (see rule RU-03). | Must | Review |
| BR-06 | The user can set quiet hours when no reminders or quotes appear. | Must | Review |
| BR-07 | The system never shows more than the maximum reminders per hour (RU-05). | Must | Review |

**F1a / F1b Water tracking (Must / Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-08 | The user sets an amount per drink (ml) and a daily water goal (ml). | Must |
| BR-09 | Each Done on a water reminder adds the amount per drink to today's total. | Must |
| BR-10 | When today's total reaches the goal, the user sees a cheer-up note (AI-gen or User note) | Must |
| BR-11 | The user can ask for a recommended daily goal from body weight (RU-07) and override it. | Should |
| BR-12 | The recommendation is shown with a health disclaimer. | Should |

**F4 AI-suggested note (Must)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-13 | After the user acts on a reminder, the system shows a short AI note that fits the context (reminder type, today's progress, time of day). | Must |
| BR-14 | If the AI service is offline or slow, the system shows a note from a built-in list instead. | Must |
| BR-15 | No personal data (name, notes, tasks, weight) is sent to the AI service. | Must |

**F5 Daily summary (Should)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-16 | The user can see a daily summary: reminders done, snoozed, skipped and missed; water total vs goal; tasks done. | Should |
| BR-17 | The summary also show the last 7 days? | Could |

**F3 Personal quotes (Could, light)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-18 | The user can add, edit and delete their own quotes. | Could |
| BR-19 | The system shows one random quote after a set period, following RU-08 and RU-09. | Could |

**F2 Task list with estimates (Could, health-linked)**

| ID | Requirement | Priority |
| --- | --- | --- |
| BR-20 | The user can add a task with a time estimate in minutes, hours or days. | Could |
| BR-21 | The user marks each task urgent or not and important or not; the system places it in an Eisenhower quadrant (RU-10). | Could |
| BR-22 | The user can start a task timer; when time on a task passes its estimate, the system suggests a break. | Should |
| BR-23 | The user can mark a task done. | Could |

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
| NFR-04 | Cost | Each user uses their own AI API key and pays for their own calls. The app caps AI calls at 20 per day to protect the user's budget. No developer key ships inside the extension. | Review |
| NFR-05 | Reliability | Reminders keep working after the browser restarts. | Draft |
| NFR-06 | Usability | A new user sets up their first reminder in under 2 minutes without help. | Draft |
| NFR-07 | Accessibility | All controls work by keyboard; text contrast meets WCAG AA. | Draft |
| NFR-08 | AI safety | AI notes are short  ≤ 30 words positive, and never give medical advice. | Review |

## 9. Business rules

Business rules are the exact policies the product must follow. Numbers marked \[TODO\] are suggestions for you to confirm.

**Reminder behaviour**

| ID | Rule |
| --- | --- |
| RU-01 | **Done:** the break is counted as taken. For water reminders, the amount per drink is added to today's total. |
| RU-02 | **Snooze:** the reminder returns after 5 minutes by default, or a user-configured interval (must be < full cycle time) for each reminder. A reminder can be snoozed at most 2 times; after the limit is reached, it is recorded as Skipped. |
| RU-03 | **Missed:** a reminder receives no response (no tap, snooze, or skip) within the response window and closes itself automatically.  For water reminders, the amount per drink is not added to today's total. |
| RU-04 | **Skipped:** the user actively dismisses the reminder (via a "Skip" action, or by exhausting all allowed snoozes) without completing the break; it is recorded, and the next cycle starts as normal.  For water reminders, the amount per drink is notadded to today's total. |
| RU-05 | At most 3 reminders may appear within any 60-minute window. If two reminders are due within 5 minutes of each other, they merge into a single combined break. |
| RU-06 | No reminders, AI notes, or quotes appear during quiet hours. Cycles resume automatically once quiet hours end. |

**Water recommendation formula (RU-07)**

```latex
\text{Daily goal (ml)} = 35 \times \text{body weight (kg)}
```

```latex
\text{Amount per drink (ml)} = \frac{\text{Daily goal}}{\text{Number of water reminders in active hours}}
```

Example: 60 kg gives 2,100 ml a day; with 8 water reminders that is about 260 ml per drink. The user can override both values. The app shows this disclaimer: *"This is a general estimate, not medical advice. Needs change with health, activity and weather. Ask a doctor if you have a medical condition."*&#32;

**Quotes**

| ID | Rule | Source |
| --- | --- | --- |
| RU-08 | A quote is shown at most once every 90 minutes. | Review |
| RU-09 | Quotes are shown in random order with no repeat until all quotes have been shown once; then the cycle starts again. | Review |

**AI note**

| ID | Rule | Source |
| --- | --- | --- |
| RU-11 | The AI note uses context: reminder type, action taken, today's progress (e.g. "1,500 of 2,100 ml"), and time of day. | Review |
| RU-12 | If no AI reply arrives within the NFR-03 limit, a fallback note for that reminder type is shown. | Review |

**Eisenhower Matrix (RU-10)**

|  | Important | Not important |
| --- | --- | --- |
| **Urgent** | Q1 Do first | Q3 Delegate or keep short |
| **Not urgent** | Q2 Schedule | Q4 Drop or do later |

A task's quadrant comes only from the two yes/no flags the user sets. \[TODO\] Should the list sort Q1, Q2, Q3, Q4? Should Q4 tasks be hidden by default?

**Task and break link**

| ID | Rule | Source |
| --- | --- | --- |
| RU-13 | When time on a task passes its estimate, the system suggests a stand-up or look-away break once, then again every 30 minutes while the task runs. | Review |
| RU-14 | Estimates in days count as 8 working hours per day. | Draft |

**Day and data**

| ID | Rule | Source |
| --- | --- | --- |
| RU-15 | A new day starts at 00:00 local time; daily totals reset then and the summary for the past day is kept. | Draft |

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
| Dependency | Each user's own AI API key (Claude). The extension calls the AI provider directly from the user's device; there is no shared server. |
| Dependency | Chrome notifications must be allowed by the user and the operating system. |

## 11. Risks

| Risk | Impact | Likelihood | Mitigation | Source |
| --- | --- | --- | --- | --- |
| Users find reminders noisy and turn them off | High | High | Max reminders per hour, merging, quiet hours, one-click snooze (RU-02 to RU-06) | Review |
| Water advice is taken as medical advice | High | Medium | Disclaimer, user override, min/max limits (RU-07) | Review |
| AI note is slow, offline or off-tone | Medium | Medium | Time limit plus fallback list (RU-12), safety rules (NFR-08) | Review |
| AI cost grows | Medium | Low | Daily cap per user (NFR-04) | Review |
| Personal data leaks to the AI service | High | Low | Send only anonymous context (NFR-02) | Review |
| Too many features for one day | High | High | MoSCoW: ship F1, F1a and F4 first; cut Could items | Review |
| Task list pulls focus away from health | Medium | Medium | Keep F2 only where it triggers a break (BR-22) | Review |
| Non-technical users can't get or don't want to pay for an API key | Medium | High | App fully works without a key using fallback notes (BR-33); help link (BR-34) | Draft |
| User's API key is exposed on the device | High | Low | Local-only storage, masked display, never logged (RU-21); advise a key with a spending limit | Draft |

## 12. Open questions, glossary and sign-off

**Open questions for you to decide**

- [ ] Snooze length and max snoozes (RU-02), and the Missed timeout (RU-03)?
- [ ] Max reminders per hour and the merge window (RU-05)?
- [ ] Default quiet hours (RU-06)?
- [ ] Is weight optional? If the user skips it, what default goal applies (e.g. 2,000 ml)?
- [ ] How long is "a period" before a quote shows, beyond the 90-minute minimum?
- [ ] Does the AI note show after every reminder, or only after Done?
- [ ] Should the task timer start automatically or only when the user presses Start?
- [ ] Should the daily summary include a 1-5 mood check (for OBJ-4)?
- [ ] AI note language: English, Vietnamese, or the user's choice?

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
