// The TV intro before a match, in seconds. The view flies, the ui shows the texts, main starts the match.
export const INTRO = { seconds: 9, inside: 6, calm: 4.5 }; // inside: the camera enters the stadium. calm: length without a flight

// What the ui shows at time t. wipe: -1..1 while a coloured band hides the cut into a closed hall, otherwise null.
export function introStage(t, open) {
  const wipe = (t - INTRO.inside) / 0.5;
  return { card: t < 0.5 ? null : t < 4.2 ? 'place' : 'teams', outside: t < INTRO.inside, wipe: !open && Math.abs(wipe) < 1 ? wipe : null };
}
