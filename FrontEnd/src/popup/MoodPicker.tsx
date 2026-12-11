import { MOOD_EMOJI, MOOD_WORD } from "../lib/mood";

// BR-41: the 5-emoji scale (1 😫 … 5 🤩). Real buttons, keyboard friendly (NFR-07).
export function MoodPicker({ onPick, disabled = false, label }: { onPick: (rating: number) => void; disabled?: boolean; label: string }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-5 gap-1.5">
      {MOOD_EMOJI.map((emoji, i) => (
        <button
          key={emoji}
          type="button"
          disabled={disabled}
          onClick={() => onPick(i + 1)}
          aria-label={`${i + 1} of 5, ${MOOD_WORD[i]}`}
          className="flex h-12 flex-col items-center justify-center rounded-field bg-surface text-2xl leading-none shadow-line hover:bg-pale disabled:opacity-50"
        >
          <span aria-hidden="true">{emoji}</span>
        </button>
      ))}
    </div>
  );
}
