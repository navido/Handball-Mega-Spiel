// The form of a team in the league career: how its last matches change its strength in the next simulated one.
// No DOM, no Math.random, no clock. See docs/architecture.md, "Form".
//
//   withForm(level, last) -> level          what simulate() gets as `home` or `away`
//     level  strength of the team in this season, 0..1, from levelOf()
//     last   its last matches of this season, the newest first, at most FORM_DAYS: [{ goals, against, home: bool, opponent: level }]
//            opponent = strength of the other team, without form. Empty before the first matchday
//   The result may leave 0..1, because simulate() only looks at the difference.
//   Without matches the level must stay as it is: every season starts fresh.
//
// Each match counts as its points (1, 0.5 or 0) minus the points that were to be expected. So every win helps and every defeat
// hurts, but a strong team gets little for beating a weak one. In the long run form is zero for everybody, strong or weak:
// this is why it brings runs and never a snowball.
//
// Form is computed from the stored results and never stored itself. It counts only in simulated matches: the child always meets
// the strength that levelOf() says.
export const FORM_DAYS = 5;
const WEIGHTS = [5, 4, 3, 2, 1].map((w) => w / 15); // the newest match counts most. One match alone is not yet a run
const FORM = 0.12; // strength for a run of five wins that nobody has expected. A league is 0.35 to 0.4 wide
const STEEP = 7.6; // how clearly strength decides a match of league-sim.js
const HOST = 0.045; // the home advantage there, as strength

const expected = (edge) => 1 / (1 + Math.exp(-STEEP * edge));
const points = ({ goals, against }) => (goals > against ? 1 : goals < against ? 0 : 0.5);

export const withForm = (level, last) => level + FORM * last.slice(0, FORM_DAYS).reduce((sum, match, i) => (
  sum + WEIGHTS[i] * (points(match) - expected(level - match.opponent + (match.home ? HOST : -HOST)))), 0);
