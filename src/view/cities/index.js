// All stadiums of the clubs: 54 German ones with the ids of shared/clubs.js and 14 European ones. This file never changes when a stadium gets built.
import { standard } from '../kit/standard.js';
import magdeburg from './magdeburg.js';
import berlin from './berlin.js';
import kiel from './kiel.js';
import flensburg from './flensburg.js';
import gummersbach from './gummersbach.js';
import kassel from './kassel.js';
import lemgo from './lemgo.js';
import mannheim from './mannheim.js';
import hannover from './hannover.js';
import nuernberg from './nuernberg.js';
import stuttgart from './stuttgart.js';
import eisenach from './eisenach.js';
import hamburg from './hamburg.js';
import goeppingen from './goeppingen.js';
import wetzlar from './wetzlar.js';
import wuppertal from './wuppertal.js';
import bietigheim from './bietigheim.js';
import balingen from './balingen.js';
import leipzig from './leipzig.js';
import dresden from './dresden.js';
import luebeck from './luebeck.js';
import potsdam from './potsdam.js';
import minden from './minden.js';
import hamm from './hamm.js';
import coburg from './coburg.js';
import nordhorn from './nordhorn.js';
import essen from './essen.js';
import hagen from './hagen.js';
import ludwigshafen from './ludwigshafen.js';
import luebbecke from './luebbecke.js';
import dormagen from './dormagen.js';
import huettenberg from './huettenberg.js';
import aschaffenburg from './aschaffenburg.js';
import kreuztal from './kreuztal.js';
import emsdetten from './emsdetten.js';
import dessau from './dessau.js';
import rostock from './rostock.js';
import aue from './aue.js';
import stralsund from './stralsund.js';
import braunschweig from './braunschweig.js';
import oranienburg from './oranienburg.js';
import hildesheim from './hildesheim.js';
import wilhelmshaven from './wilhelmshaven.js';
import aurich from './aurich.js';
import bielefeld from './bielefeld.js';
import krefeld from './krefeld.js';
import saarlouis from './saarlouis.js';
import hanau from './hanau.js';
import gelnhausen from './gelnhausen.js';
import koeln from './koeln.js';
import konstanz from './konstanz.js';
import wuerzburg from './wuerzburg.js';
import heilbronn from './heilbronn.js';
import pforzheim from './pforzheim.js';
import barcelona from './barcelona.js';
import veszprem from './veszprem.js';
import paris from './paris.js';
import aalborg from './aalborg.js';
import lissabon from './lissabon.js';
import szeged from './szeged.js';
import nantes from './nantes.js';
import kielce from './kielce.js';
import trondheim from './trondheim.js';
import bukarest from './bukarest.js';
import zagreb from './zagreb.js';
import athen from './athen.js';
import porto from './porto.js';
import goeteborg from './goeteborg.js';

// The clubs of the Eurotops. They always have the big size
export const EUROPE = ['barcelona', 'veszprem', 'paris', 'aalborg', 'lissabon', 'szeged', 'nantes', 'kielce', 'trondheim', 'bukarest', 'zagreb', 'athen', 'porto', 'goeteborg'];
// The child's own team plays at home in a stadium without a city, in the colours of its shirts
const own = standard({ id: 'own', name: { de: 'Deine Arena', en: 'Your Arena' }, colors: ['#ff7a1a', '#ffffff'] });
export const CITIES = {
  own,
  magdeburg, berlin, kiel, flensburg, gummersbach, kassel, lemgo, mannheim, hannover, nuernberg, stuttgart, eisenach, hamburg, goeppingen, wetzlar,
  wuppertal, bietigheim, balingen, leipzig, dresden, luebeck, potsdam, minden, hamm, coburg, nordhorn, essen, hagen, ludwigshafen, luebbecke,
  dormagen, huettenberg, aschaffenburg, kreuztal, emsdetten, dessau, rostock, aue, stralsund, braunschweig, oranienburg, hildesheim, wilhelmshaven,
  aurich, bielefeld, krefeld, saarlouis, hanau, gelnhausen, koeln, konstanz, wuerzburg, heilbronn, pforzheim,
  barcelona, veszprem, paris, aalborg, lissabon, szeged, nantes, kielce, trondheim, bukarest, zagreb, athen, porto, goeteborg,
};
