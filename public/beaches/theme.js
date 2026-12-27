// What stands on the beaches of the mainland, as a theme of the countryside (public/countryside/index.js): drawn by the shared mesh, no draw call of its own.
import { read } from './places.js';

export const id = 'beach';
export const R = 320;

export const load = async env => read(await env.json('country/beaches.json'));
