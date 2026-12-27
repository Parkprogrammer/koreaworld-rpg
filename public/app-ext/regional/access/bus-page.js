// Hash rounded game metres. A lookup needs one page and no directory.
// Always verify the original name and both coordinates inside the page.
export const COUNT = 640;
export function bucket(x, z) {
  return ((Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) >>> 0) % COUNT;
}
