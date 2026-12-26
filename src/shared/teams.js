// Invented teams. look: hairStyle is one of HAIR_STYLES in team.js.
const S = ['#f3c9a5', '#8d5a3b', '#e0a679', '#5d3a26', '#f7d7bd', '#c68a5e', '#a86f48'];
const H = ['#3a2414', '#17120f', '#d9a441', '#17120f', '#b5502a', '#5a3820', '#5a3820'];
const ST = ['short', 'ponytail', 'long', 'curly', 'ponytail', 'short', 'curly'];
const squad = (names, nrs, shift) => names.map((name, i) => ({
  name, nr: nrs[i],
  look: { skin: S[(i + shift) % 7], hair: H[(i * 3 + shift) % 7], hairStyle: ST[(i + shift) % 7] },
}));

// spare: other kits, worn when the child's shirts look too similar (see dressTeams in team.js)
export const TEAMS = {
  blitz: {
    id: 'blitz', name: 'Blitzfüchse', short: 'BLI', pattern: 'sides',
    crest: { shape: 'shield', symbol: 'bolt', color: '#1f2a5a' },
    colors: { shirt: '#ff7a1a', shorts: '#1f2a5a', accent: '#ffffff', keeper: '#ffd23f' },
    players: squad(['Mia', 'Ben', 'Lina', 'Emir', 'Nora', 'Paul', 'Amara'], [1, 7, 9, 10, 13, 17, 22], 0),
  },
  hafen: {
    id: 'hafen', name: 'Hafenhaie', short: 'HAI', pattern: 'sides',
    crest: { shape: 'round', symbol: 'shark', color: '#0d2f57' },
    colors: { shirt: '#1478d4', shorts: '#0d2f57', accent: '#ffffff', keeper: '#35c26b' },
    spare: [
      { shirt: '#ffffff', shorts: '#0d2f57', accent: '#1478d4', keeper: '#35c26b' },
      { shirt: '#e0313d', shorts: '#0d2f57', accent: '#ffffff', keeper: '#35c26b' },
    ],
    players: squad(['Jonas', 'Ida', 'Karim', 'Tilda', 'Oskar', 'Yuna', 'Leo'], [12, 3, 5, 8, 11, 18, 24], 3),
  },
};
