import { itinerarySearch } from './itinerary-search.js';
import { connections, normalizeTripOptions, prepareNodes, timetable } from './market-network.js';

// A beam bounds the working set even when many markets trade on the same date.
// This recommends a promising sequence, not a proof of the shortest route.
const FRONTIER = 72;
function better(a, b) {
  return a.repeated - b.repeated ||
    a.last - b.last ||
    a.transfer - b.transfer ||
    a.distance - b.distance ||
    a.first - b.first ||
    (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
}

function extend(prefix, node, transfer, slot, maxKm) {
  const distance = (prefix?.distance ?? 0) + node.km + transfer;
  if (distance > maxKm) return null;
  return {
    previous: prefix,
    node,
    slot,
    legTransfer: transfer,
    key: prefix ? prefix.key + '/' + node.job.id : node.job.id,
    repeated: (prefix?.repeated ?? 0) + node.repeated,
    first: prefix?.first ?? slot.first,
    last: slot.last,
    distance,
    transfer: (prefix?.transfer ?? 0) + transfer,
  };
}

function seen(state, candidate) {
  for (let leg = state; leg; leg = leg.previous) {
    if (candidate === leg.node) return true;
  }
  return false;
}

function itinerary(best, requested) {
  const legs = [];
  for (let state = best; state; state = state.previous) {
    const { node, slot, legTransfer, previous } = state;
    legs.push({
      route: node.job,
      pickupDate: slot.pickup,
      deliveryDate: slot.delivery,
      transferKm: legTransfer,
      cargoKm: node.km,
      idleDays: previous ? slot.first - previous.last - 1 : slot.first,
    });
  }
  return {
    legs: legs.reverse(),
    complete: legs.length === requested,
    totalKm: best?.distance ?? 0,
    transferKm: best?.transfer ?? 0,
    daysUsed: best ? best.last + 1 : 0,
    newTrips: legs.length - (best?.repeated ?? 0),
  };
}

// When the player picks the first job, a discarded stamped leg may be the
// only way to avoid another stamp or a long wait on the last day. Search
// from that single pickup before falling back to the general shortlist.
// Reuse one record per depth, retaining a copy only for a winning path.
function fromPickup(first, settings, after, nextSlot) {
  const { trips, totalKm, days } = settings;
  const path = [first];
  for (let i = 1; i < trips; i++) path.push({ previous: path[i - 1], first: first.first });
  let best = first, length = 1;
  // Keep a hard ceiling even if a future pack has hundreds of colocated
  // jobs. Count rejected edges as well as valid continuations.
  let remaining = 32000;

  function visit(depth) {
    const prefix = path[depth - 1], next = path[depth];
    const links = after(prefix.node);
    for (let i = 0; i < links.length; i++) {
      if (!remaining--) return false;
      const { node, km } = links[i];
      const repeated = prefix.repeated + node.repeated;
      if (length === trips && repeated > best.repeated) continue;
      const distance = prefix.distance + node.km + km;
      if (distance > totalKm || seen(prefix, node)) continue;
      const slot = nextSlot(prefix.last + 1, node.pickup[4], node.delivery[4]);
      if (!slot) continue;
      const transfer = prefix.transfer + km;
      // Each following pickup needs at least one more calendar day.
      // Transfers and the number of repeated jobs can never decrease.
      const earliest = slot.last + Math.max(0, length - depth - 1);
      if (earliest >= days) continue;
      if (length === trips && repeated === best.repeated &&
          (earliest > best.last || earliest === best.last && transfer > best.transfer)) continue;

      next.node = node;
      next.slot = slot;
      next.legTransfer = km;
      next.repeated = repeated;
      next.last = slot.last;
      next.distance = distance;
      next.transfer = transfer;
      next.key = prefix.key + '/' + node.job.id;
      if (depth + 1 > length || depth + 1 === length && better(next, best) < 0) {
        length = depth + 1;
        best = first;
        for (let j = 1; j < length; j++) {
          best = extend(best, path[j].node, path[j].legTransfer, path[j].slot, totalKm);
        }
      }
      if (depth + 1 < trips && slot.last + 1 < days && !visit(depth + 1)) return false;
    }
    return true;
  }
  const complete = visit(1);
  return { best, length, complete };
}

/**
 * Suggest consecutive challenges using only the packed pickup and delivery dates.
 * The next job begins no earlier than the day after the preceding handoff.
 * Tries to fill the trip count, then favours new jobs, early finish and short transfers.
 * Pass a saved startId to plan onward from a selected job.
 */
export function planDeliveries(routes, options = {}) {
  const settings = normalizeTripOptions(options);
  const nodes = prepareNodes(routes, settings);
  const nextSlot = timetable(settings.now, settings.days);
  const after = connections(nodes, settings.transferKm);
  const { trips, startId, totalKm } = settings;
  function* starts() {
    for (const node of nodes) {
      if (startId && node.job.id !== startId) continue;
      const slot = nextSlot(0, node.pickup[4], node.delivery[4]);
      if (slot) yield extend(null, node, node.approach, slot, totalKm);
    }
  }
  function advance(state, {node, km}) {
    if (state.distance + node.km + km > totalKm || seen(state, node)) return null;
    const slot = nextSlot(state.last + 1, node.pickup[4], node.delivery[4]);
    return slot && extend(state, node, km, slot, totalKm);
  }
  const links = state => state.last + 1 >= settings.days ? [] : after(state.node);
  let branch;
  if (startId && trips >= 4) {
    const first = starts().next().value;
    if (!first || first.last + 1 >= settings.days) return itinerary(first, trips);
    branch = fromPickup(first, settings, after, nextSlot);
    if (branch.complete) return itinerary(branch.best, trips);
  }
  const best = itinerarySearch(starts(), trips, FRONTIER, better, links, advance);
  if (branch) {
    let length = 0;
    for (let state = best; state; state = state.previous) length++;
    if (branch.length > length || branch.length === length && better(branch.best, best) < 0) {
      return itinerary(branch.best, trips);
    }
  }
  return itinerary(best, trips);
}
