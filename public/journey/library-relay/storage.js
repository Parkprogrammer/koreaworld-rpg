import { createJournal } from './journal.js';

// The discovery module owns this slot. Save only the relay field into
// the latest durable city snapshot, and mirror it into the live game
// only after a successful write. Other city progress can change mid-trip.
export function cityJournal(saved, storage) {
  const key = 'koreaCityStamps';
  function snapshot() {
    const raw = storage.getItem(key);
    if (raw == null) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Invalid city record');
    return data;
  }
  return createJournal(
    () => {
      const data = snapshot();
      if (!data && saved?.libraryRelay) throw Error('City save removed');
      return data?.libraryRelay ?? null;
    },
    next => {
      if (!saved || !Object.isExtensible(saved)) return false;
      const data = snapshot() ?? saved;
      storage.setItem(key, JSON.stringify({ ...data, libraryRelay: next }));
      saved.libraryRelay = next;
      return true;
    }
  );
}
