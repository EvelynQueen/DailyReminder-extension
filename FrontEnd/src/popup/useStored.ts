import { useCallback, useEffect, useRef, useState } from "react";
import { getItem, setItem, type StoreKey, type StoreShape } from "../lib/storage";

/** Reads one chrome.storage.local value, keeps it live, and returns a saver. */
export function useStored<K extends StoreKey>(key: K, fallback: StoreShape[K]): [StoreShape[K], (v: StoreShape[K]) => Promise<void>, boolean] {
  const fallbackRef = useRef(fallback);
  const [value, setValue] = useState<StoreShape[K]>(fallback);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    getItem(key).then((v) => {
      if (!alive) return;
      if (v !== undefined) setValue(v);
      setLoaded(true);
    });
    const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && key in changes) setValue((changes[key].newValue as StoreShape[K] | undefined) ?? fallbackRef.current);
    };
    chrome.storage.onChanged.addListener(listener);
    return () => {
      alive = false;
      chrome.storage.onChanged.removeListener(listener);
    };
  }, [key]);

  const save = useCallback(
    async (v: StoreShape[K]) => {
      setValue(v);
      await setItem(key, v);
    },
    [key],
  );

  return [value, save, loaded];
}
