// The tiles of the training grounds, read once for the site module (theme.js) and for those who are in the dog parks (countryside/people, countryside/animals)
import { createStore } from '../store.js';
import { unpack } from './format.js';

export const store = createStore('training', unpack);
