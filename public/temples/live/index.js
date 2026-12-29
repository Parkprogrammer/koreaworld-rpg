// Who and what is at the temple the player is near. Made by ../theme.js at the first temple.
export function createLive() {
  let here = null;
  return {
    get here() { return here; },
    part: () => undefined,
    visit(place) { here = place; },
  };
}
