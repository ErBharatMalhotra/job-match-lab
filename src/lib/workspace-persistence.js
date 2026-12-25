// Compare each write with the last value seen by this tab. localStorage has no
// atomic compare-and-swap, so this detects common cross-tab conflicts.
export function createWorkspaceWriter(getStorage, keyFor, keys) {
  const baseline = new Map(), local = new Map(), conflicts = new Set();
  const read = key => getStorage().getItem(keyFor(key));
  for (const key of keys) {
    try { baseline.set(key, read(key)); } catch { /* Storage may be unavailable. */ }
  }
  const status = unavailable => ({ unavailable, conflicts: [...conflicts] });
  const observe = storageKey => {
    let unavailable = false;
    for (const key of keys) {
      if (storageKey !== null && keyFor(key) !== storageKey) continue;
      try {
        const current = read(key);
        // Another tab may have saved exactly this tab's pending value.
        if (local.has(key) && current === local.get(key)) {
          baseline.set(key, current);
          conflicts.delete(key);
        } else if (conflicts.has(key) && local.has(key) && current !== local.get(key)) {
          // The stored value returning to baseline does not save the pending edit.
          conflicts.add(key);
        } else if (baseline.has(key) ? current !== baseline.get(key) : current !== null) conflicts.add(key);
        else conflicts.delete(key);
      } catch { unavailable = true; }
    }
    return status(unavailable);
  };
  const write = values => {
    let unavailable = false;
    for (const key of keys) {
      const text = JSON.stringify(values[key]);
      if (local.get(key) === text && !conflicts.has(key)) continue;
      try {
        const current = read(key);
        if (!baseline.has(key) && current === null) baseline.set(key, null);
        if (current !== text && (!baseline.has(key) || current !== baseline.get(key))) {
          conflicts.add(key);
          local.set(key, text);
          continue;
        }
        if (current !== text) getStorage().setItem(keyFor(key), text);
        baseline.set(key, text);
        local.set(key, text);
        conflicts.delete(key);
      } catch { unavailable = true; }
    }
    return status(unavailable);
  };
  return { write, observe };
}
