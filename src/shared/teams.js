// Invented teams. look: hairStyle is 'short' | 'long' | 'ponytail' | 'curly'.
const S = ['#f3c9a5', '#8d5a3b', '#e0a679', '#5d3a26', '#f7d7bd', '#c68a5e', '#a86f48'];
const H = ['#3a2414', '#17120f', '#d9a441', '#17120f', '#b5502a', '#5a3820', '#2b1a10'];
const ST = ['short', 'ponytail', 'long', 'curly', 'ponytail', 'short', 'curly'];
const squad = (names, nrs, shift) => names.map((name, i) => ({
  name, nr: nrs[i],
  look: { skin: S[(i + shift) % 7], hair: H[(i * 3 + shift) % 7], hairStyle: ST[(i + shift) % 7] },
}));

export const TEAMS = {
  blitz: {
    id: 'blitz', name: 'Blitzfüchse', short: 'BLI',
    colors: { shirt: '#ff7a1a', shorts: '#1f2a5a', accent: '#ffffff', keeper: '#ffd23f' },
    players: squad(['Mia', 'Ben', 'Lina', 'Emir', 'Nora', 'Paul', 'Amara'], [1, 7, 9, 10, 13, 17, 22], 0),
  },
  hafen: {
    id: 'hafen', name: 'Hafenhaie', short: 'HAI',
    colors: { shirt: '#1478d4', shorts: '#0d2f57', accent: '#ffffff', keeper: '#35c26b' },
    players: squad(['Jonas', 'Ida', 'Karim', 'Tilda', 'Oskar', 'Yuna', 'Leo'], [12, 3, 5, 8, 11, 18, 24], 3),
  },
};
