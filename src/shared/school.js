// The training for new players: the lessons, their stars and what is saved. Every lesson can be repeated at any time.
//
// Saved form: { stars: { lessonId: 1..3 }, asked: bool }   asked = the welcome card has been shown
// The last lesson is a short real match. The others are drills, see DRILLS in sim/drills.js.

import { played } from './league.js';

// hints: which finger hints help in this lesson, see ui/hints.js.
export const LESSONS = [
  { id: 'move', hints: ['move'] },
  { id: 'pass', hints: ['pass'] },
  { id: 'shoot', hints: ['shoot'] },
  { id: 'defend', hints: ['defend'] },
  { id: 'save', hints: ['save'] },
  { id: 'seven', hints: ['shoot', 'save'] },
  { id: 'match', hints: null }, // the normal hints
];
export const PRACTICE = 'match';
export const PRACTICE_HALF = 40; // seconds
export const MAX_SCHOOL_STARS = LESSONS.length * 3;
export const lessonOf = (id) => LESSONS.find((l) => l.id === id) || null;

// A player who has played nothing yet: no lesson, no match of the world trip, no matchday of the league career. Such a player is asked once.
export const isNewPlayer = (school, progress, careers) => !school.asked
  && !Object.keys({ ...school.stars, ...progress.stars, ...progress.losses }).length
  && !careers.slots.some((c) => c && (played(c) > 0 || c.history.length > 0));

export function cleanSchool(raw) {
  const stars = {};
  for (const { id } of LESSONS) {
    const n = raw?.stars?.[id];
    if (Number.isInteger(n) && n > 0) stars[id] = Math.min(3, n);
  }
  return { stars, asked: raw?.asked === true };
}
// The first lesson without a star, or null when the child has done all of them.
export const nextLesson = (school) => LESSONS.find((l) => !school.stars[l.id])?.id ?? null;
export const schoolStars = (school) => Object.values(school.stars).reduce((a, b) => a + b, 0);

// Every finished drill gives a star. drill: state.drill at its end.
export function drillStars({ id, misses, t }) {
  if (id === 'move') return t <= 16 ? 3 : t <= 30 ? 2 : 1;
  return misses <= 1 ? 3 : misses <= 3 ? 2 : 1;
}

// The tasks of the practice match. They count the events of the match.
const TASKS = [
  { id: 'pass', need: 3, on: ['pass'] },
  { id: 'shoot', need: 1, on: ['goal'] },
  { id: 'defend', need: 1, on: ['steal', 'block', 'intercept'] },
  { id: 'save', need: 1, on: ['save'] },
];
export function createTasks() {
  const list = TASKS.map(({ id, need }) => ({ id, need, done: 0 }));
  return {
    list,
    event(ev) {
      if (ev.team !== 0) return;
      TASKS.forEach((task, i) => { if (task.on.includes(ev.type)) list[i].done = Math.min(task.need, list[i].done + 1); });
    },
    get stars() {
      const n = list.filter((task) => task.done >= task.need).length;
      return n === list.length ? 3 : n >= 2 ? 2 : 1;
    },
  };
}

// -> { school, stars: of this try, next: lesson without a star | null, finished: this was the last missing lesson }
export function recordLesson(school, id, stars) {
  const before = nextLesson(school);
  const after = { ...school, stars: { ...school.stars, [id]: Math.max(school.stars[id] || 0, stars) } };
  const next = nextLesson(after);
  return { school: after, stars, next, finished: before !== null && next === null };
}
