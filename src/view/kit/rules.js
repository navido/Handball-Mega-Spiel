// What every stadium of a club must keep: free places and budgets. The tests, the preview and the kit read the same numbers.
// The reasons are in "Stadiums of the clubs" in docs/architecture.md.
export const SIZES = [1, 2, 3]; // small hall (league 3), hall (league 2), arena (league 1). European clubs: always 3
export const sizeOf = (league) => 4 - Math.min(3, Math.max(1, league));

// Edges of the stands, see stands.js: the long sides begin at z = +-FZ, the far side at x = FX. X0..X1 and +-HALF = their length.
export const EDGE = { FX: 25.18, FZ: 15.18, X0: -16, X1: 25, HALF: 15.1 };
// Free air over court, boards, benches and camera. Only the roof may begin above `up`.
export const AIR = { x0: -60, x1: 25.1, z: 15.1, up: 11.5 };
// Inner size of the hall: far wall, side walls, height. [least, most] for each size
export const ROOM = { x: [[27, 33], [31, 39], [36, 45]], z: [[17, 24], [20, 29], [25, 35]], h: [[13, 16], [13, 19], [14, 26]] };
// The building from outside stays in this box, landmark and trees stay out of the box of size 3
export const PLOT = { x0: -50, x1: [41, 49, 57], z: [31, 37, 43], h: [30, 38, 50] };
// The way of the fans to the door, free up to 5 m. Poles with the flags of both teams stand beside it at z = +-20
export const WAY = { x0: -138, x1: -44, z: 5, up: 5 };
export const FLAGS = { x0: -88, x1: -50, z: [18.5, 22], up: 14 };
export const LOW = { outside: -1.05, inside: -0.1 }; // nothing stands deeper. The ground and the court have no depth, so what lies below them shines through
export const FLY = 2.5; // metres between the camera of the TV flight and everything else

export const BUDGET = {
  seats: [[120, 420], [330, 800], [700, 1350]], // places in the stands, [least, most] for each size
  inside: [60000, 85000, 105000], // triangles in a match: stands + 2 x room (the floor mirrors it) + full crowd. Players and the rest need up to 140000 more
  outside: 50000, // triangles in the TV flight: building, land and landmark
  landmark: 15000, // of them the landmark
  file: 10000, // bytes of the file after minifying, without comments and spaces
};
export const PICTURE = { menu: 0.02, flight: 0.008, break: [0.03, 0, 0] }; // least part of the screen that the wall picture fills: behind the menus, when the flight comes in, in a fast break for each size
export const SEEN = { time: 1.8, size: 0.14, top: 0.96 }; // seconds of the flight with the landmark well in the picture, its size there, and how high its top may stand. 1 = upper edge
export const NEAR = 4.4; // metres behind the front edge: fans further back have simpler bodies
export const FILL = [0.12, 0.97]; // part of the places that are taken with fill 0 and fill 1
export const TEXT = { name: 22, hello: 14, landmark: 40 }; // most letters
