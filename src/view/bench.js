// A suspended player first runs off the court and sits down only when the side line is reached (z = 11).
export const isSitting = p => p.out > 0 && Math.abs(p.z) > 10.8;
