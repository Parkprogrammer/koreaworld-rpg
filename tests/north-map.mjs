// Use the same offline integration check in CI and after an atlas rebuild.
import '../scripts/north/verify.mjs';
await import('./north-homes.mjs');
