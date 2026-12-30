import '@fontsource/alegreya/latin-500.css';
import '@fontsource/alegreya/latin-500-italic.css';
import '@fontsource/alegreya/latin-700.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/caveat/latin-600.css';
import './style.css';
import { Game } from './game.js';
import { UI } from './ui.js';
import { Sound } from './audio.js';
import { loadOptions } from './options.js';
import { fresh } from './core/state.js';
import home from './places/home.js';
import street from './places/street.js';
import road from './places/road.js';
import { forest, later } from './places/forest.js';
import { title, dusk } from './places/viewpoint.js';
import { arrive, downpour } from './places/toamasina.js';
import { quay, night, tendays } from './places/port.js';
import { grove } from './places/vanilleraie.js';
import { yard, trace, lamps, moons } from './places/cour.js';
import { ebb, mud, flood, palaver, spring } from './places/mangrove.js';
import { dust, giants, hollow, sheet, shoots } from './places/menabe.js';
import { cove, blues, reef, silence, nightsea, sails, moorings } from './places/nosybe.js';
import { gate, maze, crack, heights, chamber, reply } from './places/tsingy.js';

const PLACES = { home, street, road, forest, later, dusk, arrive, quay, downpour, night, tendays, grove, yard, trace, lamps, moons, ebb, mud, flood, palaver, spring, dust, giants, hollow, sheet, shoots, gate, maze, crack, heights, chamber, reply, cove, blues, reef, silence, nightsea, sails, moorings };
const query = new URLSearchParams(location.search);
const opt = loadOptions();
const audio = new Sound(opt);
const ui = new UI(opt, audio);
ui.onTape = (id) => {
  audio.start();
  ({ answer: () => audio.stoneTape(), whistle: () => audio.whistle(null), reef7: () => audio.reefTape(), giants: () => audio.giantsTape(), slack: () => audio.slack(), signal: () => { for (let i = 0; i < 7; i++) setTimeout(() => audio.echo(i), i * 900); }, drop: () => { for (let i = 0; i < 3; i++) setTimeout(() => audio.drop(null), i * 800); }, bamboo: () => { for (let i = 0; i < 9; i++) setTimeout(() => audio.bamboo(null), i * 260); }, indri: () => audio.indri(null, 0.9), voice: () => { for (let i = 0; i < 12; i++) setTimeout(() => audio.murmur('Voix enregistrée'), i * 130); }, quay: () => { for (let i = 0; i < 3; i++) audio.heave(audio.bus?.nature, i, { t: i * 2.4 }); }, hands: () => audio.hands(null, 6) })[id]?.();
};
const tape = ui.onTape;

async function main() {
  let G;
  try {
    G = new Game({ canvas: document.getElementById('view'), ui, audio, opt, debug: query.has('debug') && query.get('debug') !== 'real' });
  } catch (e) {
    ui.fade(1, 0);
    ui.card('<h2>La 3D n’a pas pu démarrer</h2><p>Active l’accélération matérielle dans les réglages du navigateur, puis recharge la page.</p>');
    throw e;
  }
  if (query.has('debug')) Object.assign(window, { G, PLACES });
  await document.fonts?.ready;
  for (;;) {
    ui.onTape = tape;
    G.begin(0, fresh());
    const back = G.play(title, 'title').catch((e) => { console.error(e); });
    const { slot, state } = await ui.menu({ onChange: () => G.quality() });
    audio.start();
    G.lock(true);
    ui.fade(1, 0.6);
    await new Promise((r) => setTimeout(r, 650));
    G.leave();
    await back;
    G.begin(slot, state ?? fresh());
    let scene = PLACES[G.state.scene] ? G.state.scene : 'home';
    if (G.state.scene === 'end') scene = 'arrive'; // le chapitre 1 est fini : la suite
    if (G.state.scene === 'end2') scene = 'grove'; // et le chapitre 2 aussi
    if (G.state.scene === 'end3') scene = 'ebb';
    if (G.state.scene === 'end4') scene = 'dust';
    if (G.state.scene === 'end5') scene = 'gate';
    if (G.state.scene === 'end6') scene = 'cove';
    if (G.state.scene === 'end7') scene = 'moorings';
    while (scene) scene = await G.play(PLACES[scene], scene);
    G.unlock();
  }
}
main();
