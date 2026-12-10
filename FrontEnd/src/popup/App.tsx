import { useEffect, useState } from "react";
import { greeting } from "../lib/greeting";
import { shouldAutoStartTour } from "../lib/tour";
import { useStored } from "./useStored";
import { TodayTab } from "./TodayTab";
import { RemindersTab } from "./RemindersTab";
import { TasksTab } from "./TasksTab";
import { QuotesTab } from "./QuotesTab";
import { SettingsTab } from "./SettingsTab";
import { Tour } from "./Tour";

const TABS = ["Today", "Reminders", "Tasks", "Quotes", "Settings"] as const;
type Tab = (typeof TABS)[number];

export function App() {
  const [tab, setTab] = useState<Tab>("Today");
  const [profile] = useStored("profile", { name: null });
  const [tour, , tourLoaded] = useStored("tour", { completed: false });
  const [showTour, setShowTour] = useState(false);

  // BR-27 / RU-19: start the tour by itself only until it has been finished or skipped once.
  useEffect(() => {
    if (tourLoaded && shouldAutoStartTour(tour)) setShowTour(true);
  }, [tourLoaded, tour]);

  if (showTour) return <Tour onClose={() => setShowTour(false)} />;

  return (
    <div className="flex w-[380px] flex-col gap-3 p-3">
      {/* BR-25 / RU-16: greet the user each time the extension opens. */}
      <header>
        <p className="text-lg font-semibold text-slate-900">{greeting(profile.name, new Date())}</p>
        <p className="text-xs text-slate-600">Healthy breaks that keep you productive.</p>
      </header>
      <nav role="tablist" aria-label="Sections" className="flex gap-1 border-b border-slate-300">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`rounded-t-md px-2 py-1 text-sm ${tab === t ? "bg-teal-700 text-white" : "text-slate-800 hover:bg-slate-100"}`}
          >
            {t}
          </button>
        ))}
      </nav>
      <main role="tabpanel" aria-label={tab}>
        {tab === "Today" && <TodayTab />}
        {tab === "Reminders" && <RemindersTab />}
        {tab === "Tasks" && <TasksTab />}
        {tab === "Quotes" && <QuotesTab />}
        {tab === "Settings" && <SettingsTab onReplayTour={() => setShowTour(true)} />}
      </main>
    </div>
  );
}
