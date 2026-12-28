import { ROUTES } from './tour-data.js';
import { PHOTO_MASKS } from './photo-tour-data.js';

// Use the existing microdegree pair as an album key so a spelling
// correction or a change of route order preserves the first-photo reward.
export function* tourPhotoRows() {
  for (let i = 0; i < PHOTO_MASKS.length; i++) {
    const row = ROUTES[i];
    for (let mask = PHOTO_MASKS[i], j = 1; mask; mask >>>= 1, j += 4) {
      if (!(mask & 1)) continue;
      const lat = row[j], lon = row[j + 1];
      const id = 't' + lat.toString(36) + '-' + lon.toString(36);
      yield [row[0], id, row[j + 3], row[j + 2] === 'g' ? 'p' : 'l', lat / 1e6, lon / 1e6];
    }
  }
}
