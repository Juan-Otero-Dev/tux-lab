// What this browser remembers: the code somebody wrote and what they have learned. Nothing is sent anywhere.
const KEY = 'tux-lab', EMPTY = { record: {}, code: {}, done: {} };
const plain = x => typeof x === 'object' && x !== null && !Array.isArray(x);

export function load(storage) {
  try {
    const saved = JSON.parse(storage.getItem(KEY));
    return Object.fromEntries(Object.keys(EMPTY).map(k => [k, plain(saved?.[k]) ? saved[k] : {}]));
  } catch { return structuredClone(EMPTY); }                  // damaged, or the browser doesn't allow it
}

/** False when the browser wouldn't keep it. */
export function save(storage, state) {
  try { storage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
