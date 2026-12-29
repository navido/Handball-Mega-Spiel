// Invented teams. look: hairStyle is one of HAIR_STYLES in team.js.
const S = ['#f3c9a5', '#8d5a3b', '#e0a679', '#5d3a26', '#f7d7bd', '#c68a5e', '#a86f48'];
const H = ['#3a2414', '#17120f', '#d9a441', '#17120f', '#b5502a', '#5a3820', '#5a3820'];
const ST = ['short', 'ponytail', 'long', 'curly', 'ponytail', 'short', 'curly'];
const squad = (names, nrs, shift) => names.map((name, i) => ({
  name, nr: nrs[i],
  look: { skin: S[(i + shift) % 7], hair: H[(i * 3 + shift) % 7], hairStyle: ST[(i + shift) % 7] },
}));

// spare: other kits, worn when the child's shirts look too similar (see dressTeams in team.js). Keys other than blitz are countries in world.js.
const LIGHT = ['#f7d7bd', '#f3c9a5', '#e0a679'], WARM = ['#e0a679', '#c68a5e', '#a86f48', '#8d5a3b'], ALL = ['#f3c9a5', '#8d5a3b', '#e0a679', '#5d3a26', '#f7d7bd', '#a86f48'];
const DARK_HAIR = ['#17120f', '#3a2414'], MIXED_HAIR = ['#3a2414', '#d9a441', '#17120f', '#b5502a', '#5a3820'];
// Girls and boys take turns.
const STYLES = ['short', 'ponytail', 'curly', 'long', 'short', 'bun', 'curly'], GIRL_FIRST = ['ponytail', 'short', 'long', 'curly', 'bun', 'short', 'ponytail'];
const group = (names, nrs, skins, hairs, styles = STYLES) => names.map((name, i) => ({ name, nr: nrs[i], look: { skin: skins[i % skins.length], hair: hairs[(i * 2) % hairs.length], hairStyle: styles[i] } }));
const spare = (accent) => ['#ffffff', '#e0313d', '#1f2a5a', '#ffd23f'].map((shirt) => ({ shirt, shorts: '#1f2a5a', accent: shirt === '#ffffff' ? accent : '#ffffff', keeper: '#35c26b' }));
const team = (id, name, short, crest, [shirt, shorts, accent, pattern], players) => ({
  id, name, short, pattern, crest: { shape: crest[0], symbol: crest[1], color: crest[2] },
  colors: { shirt, shorts, accent, keeper: '#35c26b' }, spare: spare(shirt === '#ffffff' ? accent : shirt), players,
});

export const TEAMS = {
  blitz: {
    id: 'blitz', name: 'Blitzfüchse', short: 'BLI', pattern: 'sides',
    crest: { shape: 'shield', symbol: 'bolt', color: '#1f2a5a' },
    colors: { shirt: '#ff7a1a', shorts: '#1f2a5a', accent: '#ffffff', keeper: '#ffd23f' },
    players: squad(['Mia', 'Ben', 'Lina', 'Emir', 'Nora', 'Paul', 'Amara'], [1, 7, 9, 10, 13, 17, 22], 0),
  },
  germany: {
    id: 'germany', name: 'Hafenhaie', short: 'HAI', pattern: 'sides',
    crest: { shape: 'round', symbol: 'shark', color: '#0d2f57' },
    colors: { shirt: '#1478d4', shorts: '#0d2f57', accent: '#ffffff', keeper: '#35c26b' }, spare: spare('#1478d4'),
    players: squad(['Jonas', 'Ida', 'Karim', 'Tilda', 'Oskar', 'Yuna', 'Leo'], [12, 3, 5, 8, 11, 18, 24], 3),
  },
  australia: team('australia', 'Kängurukrallen', 'KÄN', ['round', 'boomerang', '#ffd23f'], ['#12805c', '#0b4a36', '#ffd23f', 'sides'],
    group(['Jack', 'Ruby', 'Noah', 'Matilda', 'Koa', 'Zara', 'Finn'], [1, 4, 6, 9, 14, 20, 23], ALL, MIXED_HAIR)),
  usa: team('usa', 'Büffelbande', 'BÜF', ['shield', 'star', '#1f2a5a'], ['#b3263a', '#1f2a5a', '#ffffff', 'stars'],
    group(['Jayden', 'Emma', 'Mateo', 'Ava', 'Tyler', 'Maya', 'Jamal'], [16, 2, 5, 10, 15, 21, 33], ALL, MIXED_HAIR)),
  japan: team('japan', 'Turbokraniche', 'TUR', ['round', 'crane', '#d92a3a'], ['#ffffff', '#d92a3a', '#d92a3a', 'sash'],
    group(['Haruto', 'Yui', 'Sota', 'Hina', 'Ren', 'Aoi', 'Kenji'], [1, 3, 7, 8, 11, 19, 25], LIGHT, DARK_HAIR)),
  brazil: team('brazil', 'Dschungeljaguare', 'JAG', ['hexagon', 'paw', '#1f9d55'], ['#ffd23f', '#1478d4', '#1f9d55', 'sides'],
    group(['Pedro', 'Julia', 'Davi', 'Luana', 'Caio', 'Bia', 'Rafael'], [12, 4, 9, 10, 17, 20, 27], [...WARM, '#5d3a26'], DARK_HAIR)),
  kenya: team('kenya', 'Löwenläufer', 'LÖW', ['shield', 'lion', '#ffb52e'], ['#8a1f3a', '#2b2b33', '#ffd23f', 'checks'],
    group(['Kip', 'Amani', 'Juma', 'Wanjiru', 'Otieno', 'Zawadi', 'Baraka'], [1, 4, 7, 10, 12, 18, 21], ['#8d5a3b', '#5d3a26', '#a86f48'], DARK_HAIR)),
  egypt: team('egypt', 'Wüstenfalken', 'WÜS', ['banner', 'pyramid', '#e0a030'], ['#2b2b33', '#2b2b33', '#e0a030', 'hoops'],
    group(['Omar', 'Nour', 'Youssef', 'Salma', 'Hassan', 'Malak', 'Ziad'], [1, 5, 8, 11, 13, 22, 30], WARM, DARK_HAIR)),
  india: team('india', 'Tigertrommler', 'TIG', ['round', 'lotus', '#0f7f7a'], ['#e83e8c', '#5a2a82', '#ffd23f', 'sash'],
    group(['Priya', 'Arjun', 'Anaya', 'Rohan', 'Diya', 'Kabir', 'Meera'], [12, 5, 7, 9, 16, 20, 23], WARM, DARK_HAIR, GIRL_FIRST)),
  iceland: team('iceland', 'Lavaponys', 'LAV', ['hexagon', 'volcano', '#d8362e'], ['#1f3fae', '#ffffff', '#ff5a3a', 'half'],
    group(['Björn', 'Katla', 'Aron', 'Freyja', 'Gunnar', 'Saga', 'Elías'], [16, 2, 6, 8, 13, 17, 25], LIGHT, ['#d9a441', '#b5502a', '#5a3820'])),
  norway: team('norway', 'Fjordfüchse', 'FJO', ['shield', 'fox', '#1f2a5a'], ['#7fd0f0', '#1f2a5a', '#ffffff', 'zigzag'],
    group(['Ingrid', 'Magnus', 'Sigrid', 'Lars', 'Astrid', 'Olav', 'Tuva'], [16, 3, 7, 9, 14, 18, 26], ALL, ['#d9a441', '#5a3820', '#b5502a', '#17120f', '#d9a441'], GIRL_FIRST)),
  france: team('france', 'Pariser Panther', 'PAR', ['shield', 'tower', '#2b1a55'], ['#7a3fc4', '#2b1a55', '#ffd23f', 'sash'],
    group(['Hugo', 'Chloé', 'Moussa', 'Inès', 'Louis', 'Aminata', 'Théo'], [12, 2, 6, 10, 13, 17, 28], ALL, MIXED_HAIR)),
  denmark: team('denmark', 'Wikingerwale', 'WIK', ['round', 'helmet', '#7a1420'], ['#c8202e', '#ffffff', '#ffffff', 'half'],
    group(['Mikkel', 'Freja', 'Emil', 'Sofie', 'Rasmus', 'Asta', 'Malthe'], [1, 4, 8, 11, 15, 19, 24], ALL, MIXED_HAIR)),
};
