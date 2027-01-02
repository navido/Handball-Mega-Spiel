// The form of a team in the league career: how its last matches change its strength in the next simulated one.
// No DOM, no Math.random, no clock. STUB of the base: form changes nothing yet. See docs/architecture.md, "Form".
//
//   withForm(level, last) -> level          what simulate() gets as `home` or `away`
//     level  strength of the team in this season, 0..1, from levelOf()
//     last   its last matches of this season, the newest first, at most FORM_DAYS: [{ goals, against, home: bool, opponent: level }]
//            opponent = strength of the other team, without form. Empty before the first matchday
//   The result may leave 0..1, because simulate() only looks at the difference.
//   Without matches the level must stay as it is: every season starts fresh.
//
// Form is computed from the stored results and never stored itself. It counts only in simulated matches: the child always meets
// the strength that levelOf() says.
export const FORM_DAYS = 5;

export const withForm = (level /* , last */) => level;
