// The golf courses and ranges round the player, read once for the ground (theme.js) and for those who play there (public/countryside/people/crews/players)
import { createStore } from '../store.js';
import { decode } from './format.js';

export const store = createStore('golf', decode);
