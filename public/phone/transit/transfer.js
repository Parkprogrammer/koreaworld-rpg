import { CHANGE_MINUTES } from '../../app-ext/regional-transit/planner.js';

// The world clock can be paused while a phone trip advances. Keep the
// local service day on the same axis across all legs, including midnight.
export function serviceMinute(start, now) {
  return start + (now - start % 1440 + 1440) % 1440;
}

export function nextBoarding(journey) {
  return journey.legs.find(leg => leg.type === 'bus');
}

export function transferReady(journey, actualArrival) {
  const walk = journey.legs[0];
  const walkTime = walk?.type === 'walk' ? walk.arrive - walk.depart : 0;
  return actualArrival + walkTime + CHANGE_MINUTES;
}

// When the rider intentionally refreshes after alighting, do not ask the
// planner to board at the previous curb or before the simulated arrival.
export function departureContext(state, now) {
  if (!state.transfer) return { from: state.origin, minute: now };
  const minute = Math.max(state.ready, serviceMinute(state.plannedAt, now));
  return { from: state.transferStop, minute };
}

export function beginTransfer(state, arrival) {
  state.transfer = true;
  state.arrival = arrival;
  state.transferStop = nextBoarding(state.journey).from;
  state.ready = transferReady(state.journey, arrival);
  state.footpath = state.journey.legs[0].type === 'walk' ? state.journey.legs[0] : null;
}

export function retainFootpath(state, journey) {
  if (state.transfer && state.footpath && journey.status === 'ok' && journey.legs.length) {
    journey.legs.unshift(state.footpath);
  }
  return journey;
}

// Called when opening a plan or confirming a ride, never on the frame loop.
// Allow for GPS and shelter alignment jitter, while keeping opposite curbs
// distinct even if both would fit inside the ordinary boarding radius.
export function platformStatus(position, target, stops, previous) {
  const distance = Math.hypot(position.x - target.x, position.z - target.z);
  if (distance > 40) return 'far';
  if (distance <= 4) return 'ready';
  const closer = other => other !== target &&
    Math.hypot(position.x - other.x, position.z - other.z) + 4 < distance;
  if (previous && closer(previous)) return 'cross';
  for (const other of stops) {
    if (other.name === target.name && closer(other)) return 'cross';
  }
  return 'ready';
}
