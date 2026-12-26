// Version from package.json, for example '2.1'. build.mjs fills it in.
export const VERSION = typeof __VERSION__ === 'undefined' ? 'dev' : __VERSION__;
