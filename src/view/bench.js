// A substitute sits on the bench. A suspended player first runs off the court and sits down only when the side line is reached (z = 11).
import { offCourt } from '../shared/constants.js';

export const isSitting = p => offCourt(p) && Math.abs(p.z) > 10.8;
