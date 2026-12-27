import { MAX_ROWS, PAGE_BYTES, compact } from '../../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../../src/road-name-roman.js';

function bounds(rows) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const [, x, z] of rows) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, z);
    bottom = Math.max(bottom, z);
  }
  return [left, top, right, bottom];
}

function fits(rows) {
  return rows.length <= MAX_ROWS && Buffer.byteLength(JSON.stringify(rows)) + 1 <= PAGE_BYTES;
}

// Median splits bound memory even in dense cities. Actual bounding boxes
// also let offshore searches discard empty ocean without a grid walk.
export function spatialLeaves(rows, emit) {
  const boxes = [];
  function split(points) {
    const box = bounds(points);
    if (fits(points)) {
      emit(boxes.length, points);
      boxes.push(box);
      return;
    }
    if (points.length === 1) throw Error('Oversize point');
    const axis = box[2] - box[0] > box[3] - box[1] ? 1 : 2;
    points.sort((a, b) => a[axis] - b[axis]);
    const pivot = points.length >> 1;
    split(points.slice(0, pivot));
    split(points.slice(pivot));
  }
  if (rows.length) split(rows.slice());
  return boxes;
}

export function nameLeaves(rows, latin, emit) {
  const pairs = [];
  for (const row of rows) {
    const key = compact(latin ? romanizeKo(row[0]) : row[0]);
    if (!key || (!latin && !/[가-힣]/.test(key))) continue;
    pairs.push({ key, row });
  }
  pairs.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  const ranges = [];
  for (let i = 0; i < pairs.length;) {
    let end = Math.min(i + MAX_ROWS, pairs.length);
    let page = pairs.slice(i, end).map(p => p.row);
    while (!fits(page)) {
      if (page.length === 1) throw Error('Oversize name');
      end = (i + end) >> 1;
      page = pairs.slice(i, end).map(p => p.row);
    }
    emit(ranges.length, page);
    ranges.push([pairs[i].key, pairs[end - 1].key]);
    i = end;
  }
  return ranges;
}
