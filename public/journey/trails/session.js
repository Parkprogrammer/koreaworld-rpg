import { continuation } from './continuation.js';
import { begin, record, step, heading } from './walk.js';
import { distance } from './line.js';
import { readJournal, saveLeg } from './journal.js';

import { activeTrip, register } from './active.js';
export { activeTrip };
export function startTrip(ctx, line, chain = []) {
  if (ctx.current?.() === false) return null;
  const actor = ctx.active(), { key, name, run, part } = line.row;
  const previous = activeTrip(ctx);
  if (previous?.line === line) return previous;
  previous?.stop();
  const book = readJournal(actor);
  if (!book) return null;
  const entry = book.legs[key];
  const state = begin(line, entry);
  if (state.day !== null) return null;
  let release = () => {};
  let saved = state.at, off = () => {}, stopped = false, lastTurn = -Infinity, absent = 0;
  const current = () => !stopped && ctx.active() === actor && ctx.current?.() !== false;
  const follow = continuation(ctx, line, chain, current);
  const trip = { line, state, stop, current, render: null, advance: null, continuous: chain.length > 1 };
  function store() {
    if (!current()) return false;
    if (saveLeg(actor, key, record(line, trip.state), entry?.revision)) {
      saved = trip.state.at;
      return true;
    }
    ctx.notify(ctx.t('기록을 저장할 수 없어 걷기를 멈췄어요.'));
    stop(false);
    return false;
  }
  function suspend() {
    if (!current() || !globalThis.document?.hidden) return;
    if (trip.state.at > saved && !store()) return;
    follow.cancel();
    trip.state = { ...trip.state, last: null, reason: 'waiting', excursion: false };
  }
  function stop(flush = true) {
    if (stopped) return;
    if (flush && current() && trip.state.at > saved && !store()) return;
    stopped = true;
    globalThis.document?.removeEventListener?.('visibilitychange', suspend);
    follow.cancel();
    off();
    release();
    trip.render?.();
    trip.render = trip.advance = null;
  }
  function update() {
    if (!current()) return stop(false);
    if (globalThis.document?.hidden) return;
    const pos = ctx.position(), mode = ctx.mode(), time = performance.now();
    const prev = trip.state;
    // No need to project a stationary traveller or update a hidden profile.
    // Keep the sample clock fresh, even after several minutes at a rest stop.
    if (prev.last && pos && mode === prev.last.mode &&
        pos.lat === prev.last.lat && pos.lon === prev.last.lon) {
      prev.last.time = time;
      return;
    }
    const date = ctx.now();
    const next = trip.state = step(line, prev, {
      pos, mode, time,
      day: Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000)
    });
    if (next.last) next.last.mode = mode;
    const found = next.seen.length > prev.seen.length;
    if ((next.at - saved >= 60 || next.day !== null || found || prev.last && !next.last) && !store()) return;
    if (next.day !== null) {
      ctx.arrived?.('trails', key);
      ctx.stamp?.('trails', name + ' ' + run + '-' + part, key);
      const onward = follow.take(), show = trip.advance;
      stop(false);
      if (onward && startTrip(ctx, onward, chain)) {
        ctx.notify(ctx.t('완주했어요. 이어지는 구간을 기록해요.'));
        show?.(onward.row);
        return;
      }
      ctx.notify(ctx.t('구간 완주를 여행 도감에 남겼어요.'));
      return;
    }
    follow.approach(next);
    // Give approaching travellers time to use the handset's transfer action.
    absent = next.reason !== 'retrace' && (!pos || distance(pos, line.point(next.at)) > 700) ? absent + 1 : 0;
    if (absent >= 20) {
      ctx.notify(ctx.t('멀리 떠나서 기록을 잠시 멈췄어요.'));
      return stop();
    }
    if (next.reason === 'retrace' && prev.reason !== 'retrace') ctx.notify(ctx.t('걸었던 구간으로 돌아왔어요.'));
    else if (found) ctx.notify(ctx.t('전망대를 발견했어요.'));
    else if (prev.last && !next.last) ctx.notify(ctx.t('경로 기록이 멈췄어요. 마지막 지점으로 돌아오세요.'));
    else if (next.last && !prev.last) ctx.notify(ctx.t('경로를 따라 기록하고 있어요.'));
    else if (next.last && next.at - lastTurn >= 50 && next.at > prev.at) {
      const turn = heading(line, next.at).turn;
      if (turn && turn.in <= 35) {
        lastTurn = next.at;
        const text = turn.side === 'back' ? '급하게 굽은 길' : turn.side === 'left' ? '왼쪽으로' : '오른쪽으로';
        ctx.notify(turn.in + ' m, ' + ctx.t(text));
      }
    }
    if (prev.at !== next.at || prev.reason !== next.reason || found || !next.last) trip.render?.();
  }
  if (!store()) return null;
  release = register(ctx.game, trip);
  off = ctx.track(update, stop);
  globalThis.document?.addEventListener?.('visibilitychange', suspend);
  update();
  return trip;
}
