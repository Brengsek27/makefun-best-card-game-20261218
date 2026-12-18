// KIBERA RISING — Ember Court Duels: card definitions and deck building.
export const SUITS = {
  flame: { id: 'flame', name: 'Flame', icon: '▲', color: '#ff7a3c', deep: '#7a2408', glow: 'rgba(255,122,60,.55)' },
  tide:  { id: 'tide',  name: 'Tide',  icon: '●', color: '#39c6e8', deep: '#0a3d5c', glow: 'rgba(57,198,232,.5)' },
  thorn: { id: 'thorn', name: 'Thorn', icon: '✚', color: '#7ee06b', deep: '#1d4d14', glow: 'rgba(126,224,107,.45)' },
  star:  { id: 'star',  name: 'Star',  icon: '★', color: '#ffd94d', deep: '#6b4d05', glow: 'rgba(255,217,77,.5)' },
};
export const LANES = [
  { id: 'ember', name: 'EMBER COURT', sub: 'Flame burns brighter here', suit: 'flame' },
  { id: 'tide',  name: 'TIDE COURT',  sub: 'The deep remembers', suit: 'tide' },
  { id: 'thorn', name: 'THORN COURT', sub: 'Roots hold the line', suit: 'thorn' },
];
export const ABILITY_TEXT = {
  guard: 'Guard — enemy lane damage hits this first; Pierce cannot pass it.',
  burst: 'Burst — on play, deal 2 damage to the strongest foe in this lane (or 2 to their hero).',
  mend: 'Mend — on play, restore 3 Life to your hero.',
  drain: 'Drain — when this deals combat damage, restore that much Life.',
  surge: 'Surge — on play, draw a card and gain 1 Aether this turn.',
  shield: 'Shield — absorbs the first 3 damage dealt to it each combat.',
  pierce: 'Pierce — its Power strikes the enemy hero directly, ignoring cards (Guard still blocks).',
  none: 'A sworn blade of the Ember Court.',
};
// id, name, suit, cost, power, health, ability, flavor, art glyph
const ROWS = [
  ['ember-squire','Ember Squire','flame',1,2,2,'none','First to the fire, last to leave.','♞'],
  ['cinder-imp','Cinder Imp','flame',1,3,1,'burst','It laughs while the curtains catch.','♟'],
  ['ash-lancer','Ash Lancer','flame',2,3,3,'pierce','Through smoke, through shields, through.','♜'],
  ['pyre-knight','Pyre Knight','flame',3,4,4,'guard','He stands where the fire is worst.','♞'],
  ['magma-brute','Magma Brute','flame',4,6,5,'none','The court floor still remembers him.','♜'],
  ['phoenix-herald','Phoenix Herald','flame',5,5,6,'burst','Every ending is an announcement.','♛'],
  ['kibera-flame','Kibera, First Flame','flame',7,9,9,'drain','The court was built around her temper.','♚'],
  ['tide-acolyte','Tide Acolyte','tide',1,1,3,'surge','She reads tomorrow in the foam.','♟'],
  ['reef-warden','Reef Warden','tide',2,2,5,'guard','The tide breaks; he does not.','♜'],
  ['mist-duelist','Mist Duelist','tide',2,3,2,'pierce','You parry the fog. The blade is elsewhere.','♞'],
  ['deep-oracle','Deep Oracle','tide',3,2,4,'surge','Ask the deep. Bring patience.','♝'],
  ['storm-serpent','Storm Serpent','tide',4,5,5,'burst','Lightning, taught to swim.','♜'],
  ['leviathan','Court Leviathan','tide',6,8,8,'shield','The moat filed a formal complaint.','♚'],
  ['thorn-sprout','Thorn Sprout','thorn',1,1,2,'mend','Small roots, stubborn heart.','♟'],
  ['briar-ranger','Briar Ranger','thorn',2,3,3,'none','Every path here bites back.','♞'],
  ['oak-sentinel','Oak Sentinel','thorn',3,2,7,'guard','A hundred years of standing still, weaponised.','♜'],
  ['venom-bloom','Venom Bloom','thorn',3,4,3,'drain','Beautiful. Do not touch. Do not smell.','♝'],
  ['grove-titan','Grove Titan','thorn',5,6,8,'shield','The forest sends its regards.','♜'],
  ['elderroot','Elderroot, Thorn King','thorn',7,8,11,'mend','Crowns grow here. Slowly.','♚'],
  ['star-page','Star Page','star',1,2,1,'surge','He carries messages between constellations.','♟'],
  ['dawn-archer','Dawn Archer','star',2,3,2,'burst','First light, first arrow.','♞'],
  ['gilded-aegis','Gilded Aegis','star',3,1,6,'shield','Gold remembers every blow for you.','♜'],
  ['comet-rider','Comet Rider','star',4,6,3,'pierce','Late, loud, and already past you.','♞'],
  ['solar-judge','Solar Judge','star',5,6,6,'drain','Verdicts delivered at sunrise.','♝'],
  ['astra-queen','Astra, Star Queen','star',7,9,8,'surge','The court looks up when she speaks.','♛'],
  ['court-duelist','Court Duelist','star',2,2,3,'none','Honour is a contact sport.','♞'],
  ['ember-alchemist','Ember Alchemist','flame',3,3,3,'surge','Bottled lightning, house vintage.','♝'],
  ['tide-mender','Tide Mender','tide',2,1,4,'mend','Salt water fixes almost everything.','♟'],
];
export const CARD_POOL = ROWS.map(([id,name,suit,cost,power,health,ability,flavor,glyph]) =>
  ({ id, name, suit, cost, power, health, ability, flavor, glyph }));
export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

let uidCounter = 1;
export function instantiate(defId) {
  const d = cardById(defId);
  return { uid: uidCounter++, defId, name: d.name, suit: d.suit, cost: d.cost,
    power: d.power, health: d.health, maxHealth: d.health, ability: d.ability,
    flavor: d.flavor, glyph: d.glyph, shieldUp: d.ability === 'shield', justPlayed: false };
}
// Deterministic RNG so ?seed= and screenshots are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function buildDeck(rng, biasSuit = null) {
  const ids = [];
  for (const c of CARD_POOL) { ids.push(c.id); if (c.cost <= 4) ids.push(c.id); }
  // 24-card court deck: weighted sample without replacement by suit bias.
  const deck = [];
  const pool = ids.slice();
  while (deck.length < 24 && pool.length) {
    let pick = Math.floor(rng() * pool.length);
    if (biasSuit && rng() < 0.45) {
      const favoured = pool.map((id, i) => [id, i]).filter(([id]) => cardById(id).suit === biasSuit);
      if (favoured.length) pick = favoured[Math.floor(rng() * favoured.length)][1];
    }
    deck.push(instantiate(pool.splice(pick, 1)[0]));
  }
  return deck;
}
export function shuffle(deck, rng) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
