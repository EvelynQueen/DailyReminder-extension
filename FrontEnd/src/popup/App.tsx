import { useEffect, useState } from "react";
import { shouldAutoStartTour } from "../lib/tour";
import { useStored } from "./useStored";
import { TodayTab } from "./TodayTab";
import { RemindersTab } from "./RemindersTab";
import { TasksTab } from "./TasksTab";
import { SummaryTab } from "./SummaryTab";
import { NotesTab } from "./NotesTab";
import { QuotesTab } from "./QuotesTab";
import { SettingsTab } from "./SettingsTab";
import { Tour } from "./Tour";
import { Icon } from "./ui";

// Design 1 "Horizon": 5 bottom tabs (Today, Breaks, Tasks, Summary, Notes [F24]); Settings behind the gear on Today;
// My quotes inside Settings. Same screens and features as before, only arranged and styled like the design.
const TABS = [
  { id: "today", label: "Today", icon: "sunny" },
  { id: "breaks", label: "Breaks", icon: "notifications_active" },
  { id: "tasks", label: "Tasks", icon: "checklist" },
  { id: "summary", label: "Summary", icon: "insights" },
  { id: "notes", label: "Notes", icon: "sticky_note_2" }, // F24 / BR-70
] as const;
type Tab = (typeof TABS)[number]["id"];
type View = Tab | "settings" | "quotes";

export function App() {
  const [view, setView] = useState<View>("today");
  const [tour, , tourLoaded] = useStored("tour", { completed: false });
  const [showTour, setShowTour] = useState(false);

  // BR-27 / RU-19: start the tour by itself only until it has been finished or skipped once.
  useEffect(() => {
    if (tourLoaded && shouldAutoStartTour(tour)) setShowTour(true);
  }, [tourLoaded, tour]);

  return (
    <div className="flex h-[var(--popup-height)] w-[var(--popup-width)] flex-col overflow-hidden bg-page text-ink">
      {showTour ? (
        <Tour onClose={() => setShowTour(false)} />
      ) : (
        <>
          <main className="flex min-h-0 flex-1 flex-col">
            {view === "today" && <TodayTab onOpenSettings={() => setView("settings")} />}
            {view === "breaks" && <RemindersTab />}
            {view === "tasks" && <TasksTab />}
            {view === "summary" && <SummaryTab />}
            {view === "notes" && <NotesTab />}
            {view === "settings" && (
              <SettingsTab onReplayTour={() => setShowTour(true)} onBack={() => setView("today")} onOpenQuotes={() => setView("quotes")} />
            )}
            {view === "quotes" && <QuotesTab onBack={() => setView("settings")} />}
          </main>
          {view !== "settings" && view !== "quotes" && (
            <nav aria-label="Main" className="grid grid-cols-5 border-t border-line bg-surface px-2.5 pb-2.5 pt-2">
              {TABS.map((t) => {
                const active = view === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => setView(t.id)}
                    className={`flex flex-col items-center gap-[3px] text-[11px] ${active ? "font-extrabold text-deep" : "font-bold text-subtle"}`}
                  >
                    <Icon name={t.icon} fill={active} className={`rounded-pill px-4 py-1 text-[20px] ${active ? "bg-pale" : ""}`} />
                    {t.label}
                  </button>
                );
              })}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
