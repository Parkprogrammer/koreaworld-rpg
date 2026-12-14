// Only the first person to finish boarding at this stop gets an offer.
// Vehicles are pooled. A route number, or even a vehicle alone, is not a trip.
export function createBusSeats({ trip, journal, self, now = Date.now }) {
  let arrivals = new WeakMap(), current, given;
  function board(bus, person) {
    if (!person?.uuid || !person.displayName || person.uuid === self() || bus.doorAt == null || bus.hw) return;
    const prev = arrivals.get(bus);
    if (prev?.stop === bus.doorAt && prev.spawn === bus.spawnN) return;
    arrivals.set(bus, { stop:bus.doorAt, spawn:bus.spawnN, id:person.uuid, name:person.displayName });
  }

  function view() {
    const ride = trip(), bus = ride?.bus;
    if (!bus?.active || ride.spawn !== bus.spawnN) return null;
    if (given?.ride === ride) return given;
    const rider = arrivals.get(bus);
    if (!rider || rider.stop !== bus.doorAt || rider.spawn !== bus.spawnN ||
        rider.id === self() || !(bus.motion[2] > 0)) return null;
    if (current?.ride === ride && current.rider === rider) return current;
    const choice = { ride, rider, name:rider.name, offer() {
      // Recheck the button's passenger, even between two half-second UI polls.
      if (view() !== choice || !journal().apply({type:'seat',id:rider.id,at:now()})) return false;
      arrivals.delete(bus);
      given = { ride, name:rider.name };
      return true;
    }};
    current = choice;
    return current;
  }

  return { board, view, reset() {
    arrivals = new WeakMap();
    current = given = null;
  }};
}
