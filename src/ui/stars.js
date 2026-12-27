// The stars of a win, everywhere in the menus. n: 0..3, and 4 = a win in the mode "legend": all three stars in the legend colour.
import { t } from '../shared/i18n.js';
import { ICONS } from './icons.js';

export const starRow = (n) => [1, 2, 3].map((i) => ICONS.star.replace('<svg', `<svg class="${i <= n ? (n > 3 ? 'on leg' : 'on') : ''}"`)).join('');
export const starText = (n) => (n > 3 ? t('legend.stars') : t('end.stars', { n }));
