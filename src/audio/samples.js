// The recorded sounds in samples/ (sources and licences: samples/CREDITS.md). build.mjs puts them into the bundle as base64.
// Without a build, as in the unit tests, the list is empty and everything uses the synthetic sounds.
/* global __SAMPLES__ */
export const SAMPLES = typeof __SAMPLES__ === 'undefined' ? {} : __SAMPLES__;

// Crowd loops: seconds of the part that repeats. The files have the same sound before and after it, so the MP3 delay does no harm.
export const LOOPS = { calm: 8, loud: 11 };
export const LOOP_START = 0.15;
