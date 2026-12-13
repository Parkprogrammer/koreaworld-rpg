// Epoch milliseconds in, no browser clock or timers. Day boundaries match Korea.
const day = at => Math.floor((at + 9 * 3600000) / 86400000);
export function restorePromise(q) {
  if (!['offered','agreed','kept','declined'].includes(q?.phase) ||
      !Number.isSafeInteger(q.at) || q.at <= 0 || typeof q.place !== 'string' ||
      !q.place || q.place.length > 64) return;
  const wave = Number.isSafeInteger(q.wave) && q.wave >= q.at ? q.wave : 0;
  return {phase:q.phase, at:q.at, place:q.place, wave};
}

export function promiseState(q, at) {
  if (!q || at < q.at) return '';
  if (q.phase === 'offered') return at - q.at < 600000 ? 'offered' : 'expired';
  if (q.phase !== 'agreed') return q.phase;
  const days = day(at) - day(q.at);
  return days === 0 ? 'today' : days <= 3 ? 'due' : 'expired';
}

export function canWave(q, place, at) {
  if (!q || q.place !== place || day(q.wave) >= day(at)) return false;
  const state = promiseState(q,at);
  return state === 'due' || state === 'kept';
}

// The caller verifies proximity and age. Never send free-form answers with this event.
export function nextPromise(person, action, place, at) {
  if (!person?.visits || !Number.isSafeInteger(at) || at < person.last) return;
  const q = person.promise, state = promiseState(q,at);
  if (action === 'offer') {
    if (person.place !== place || at - person.last < 60000 ||
        (q && (state !== 'expired' || day(at) - day(q.at) < 4))) return;
    return restorePromise({phase:'offered',at,place});
  }
  if (!q || place !== q.place || at < q.wave) return;
  if (action === 'wave' && canWave(q,place,at)) return {...q,wave:at};
  if (action === 'agree' && state === 'offered') return {...q,phase:'agreed',at};
  if (action === 'decline' && ['offered','today','due','kept'].includes(state))
    return {...q,phase:'declined',at,wave:0};
  if (action === 'answer' && state === 'due') return {...q,phase:'kept',at,wave:at};
}
