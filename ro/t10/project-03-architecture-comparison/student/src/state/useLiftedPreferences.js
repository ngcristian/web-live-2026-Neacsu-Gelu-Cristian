import { useState } from "react";

const INITIAL_PREFERENCES = Object.freeze({ compact: false, fontSize: 16 });
const ALLOWED_FONT_SIZES = new Set([16, 20, 24]);

export function useLiftedPreferences() {
  const [preferences, setPreferences] = useState(() => ({
    ...INITIAL_PREFERENCES,
  }));

  function toggleLayout() {
    setPreferences((current) => ({
      ...current,
      compact: !current.compact,
    }));
  }

  function setFontSize(value) {
    if (typeof value !== "number" || !ALLOWED_FONT_SIZES.has(value)) {
      return;
    }

    setPreferences((current) =>
      current.fontSize === value ? current : { ...current, fontSize: value }
    );
  }

  function reset() {
    setPreferences({ ...INITIAL_PREFERENCES });
  }

  return { preferences, toggleLayout, setFontSize, reset };
}