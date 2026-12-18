// KIBERA RISING — Ember Court Duels: game state, turns, combat, screens.
import { SUITS, LANES, instantiate, buildDeck, shuffle, makeRng } from './cards.js';
import { DIFFICULTIES, chooseAiPlays, aiTaunt } from './ai.js';
import { $, renderBoard, renderHand, renderHud, showBanner, centerOf } from './render.js';
import { startEmberBackdrop, spawnFloatingText, burstSparks, shakeStage } from './effects.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const els = {
  stage: $('#stage'), board: $('#board'), hand: $('#hand'), enemyHand: $('#enemy-hand'),
  enemyHandCount: $('#enemy-hand-count'), banner: $('#banner'), fx: $('#fx-layer'),
  playerLife: $('#player-life'), enemyLife: $('#enemy-life'),
  playerLifeBar: $('#player-life-bar'), enemyLifeBar: $('#enemy-life-bar'),
  playerAether: $('#player-aether'), enemyAether: $('#enemy-aether'),
  playerAetherNum: $('#player-aether-num'), enemyAetherNum: $('#enemy-aether-num'),
  playerDeck: $('#player-deck'), enemyDeck: $('#enemy-deck'),
  playerDiscard: $('#player-discard'), enemyDiscard: $('#enemy-discard'),
  turnCounter: $('#turn-counter'), phaseLabel: $('#phase-label'), log: $('#log'),
  endTurn: $('#end-turn'), taunt: $('#taunt'), comboText: $('#combo-text'),
  selectedInfo: $('#selected-info'), enemyDiff: $('#enemy-diff'),
  titleOverlay: $('#title-overlay'), helpOverlay: $('#help-overlay'), endOverlay: $('#end-overlay'),
};
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const seed = Number(params.get('seed') || 7);
const sleep = (ms) => new Promise((r) => setTimeout(r, shotMode ? Math.min(ms, 30) : ms));
let rng = makeRng(seed);
let state = null;
let selectedUid = null;
let busy = false;

function freshSide(life) {
  return { life, maxLife: life, aether: 3, maxAether: 3, hand: [], deck: [], discard: [], board: [[], [], []] };
}
function logLine(html) { state.log.push(html); if (state.log.length > 30) state.log.shift(); }
function newGame(difficulty = 'adept', gameSeed = seed) {
  rng = makeRng(gameSeed);
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.adept;
  state = {
    difficulty, turn: 1, phase: 'player', log: [], winner: null,
    player: freshSide(30), enemy: freshSide(diff.enemyLife),
    playerSuitsThisTurn: [], enemySuitsThisTurn: [],
    comboFlags: { player: {}, enemy: {} },
    stats: { damageDealt: 0, combos: 0, cardsPlayed: 0, cardsKilled: 0 },
  };
  state.player.deck = shuffle(buildDeck(rng, 'flame'), rng);
  state.enemy.deck = shuffle(buildDeck(rng, 'star'), rng);
  state.enemy.maxAether = 3 + diff.bonusAether;
  state.enemy.aether = state.enemy.maxAether;
  for (let i = 0; i < 5; i++) { drawCard('player', true); drawCard('enemy', true); }
  els.enemyDiff.textContent = diff.name.toUpperCase();
  logLine('⚔ The duel begins. <b>Your move</b> — 3 Aether, three courts.');
  logLine('Chain suits: <b>2 of a suit</b> +1/+1 · <b>3 suits</b> draw + heal.');
  selectedUid = null; busy = false;
  els.titleOverlay.classList.remove('overlay-show');
  els.endOverlay.classList.remove('overlay-show');
  renderAll();
  return state;
}
function drawCard(sideKey, silent = false) {
  const side = state[sideKey];
  if (!side.deck.length) {
    side.life -= 2;
    logLine(`☠ ${sideKey === 'player' ? 'You suffer' : 'The Warden suffers'} <b>2 fatigue</b> — empty deck!`);
    return null;
  }
  const card = side.deck.pop();
  if (side.hand.length < 8) side.hand.push(card); else side.discard.push(card);
  if (!silent && sideKey === 'player') sfx.deal();
  return card;
}
function renderAll() {
  renderBoard(state, els, { selectedUid, targetable: selectedUid !== null && state.phase === 'player' });
  renderHand(state, els, { selectedUid, interactive: state.phase === 'player' && !busy });
  renderHud(state, els);
  els.taunt.textContent = aiTaunt(state);
  const suits = state.playerSuitsThisTurn;
  els.comboText.innerHTML = suits.length
    ? `Played this turn: ${suits.map((s) => `<b style="color:${SUITS[s].color}">${SUITS[s].icon} ${SUITS[s].name}</b>`).join(' · ')}<br>2 of a suit → +1/+1 · 3 suits → draw 1, heal 2.`
    : 'Play 2 cards of one suit: +1/+1. Play 3 different suits: draw 1, heal 2.';
  const sel = state.player.hand.find((c) => c.uid === selectedUid);
  els.selectedInfo.textContent = sel ? `${sel.name} selected — click a court (Q/W/E)` : '';
}
function floatAtCard(uid, text, kind) {
  const el = els.board.querySelector(`[data-uid="${uid}"]`) || els.hand.querySelector(`[data-uid="${uid}"]`);
  if (!el) return;
  const p = centerOf(el, els.stage);
  spawnFloatingText(els.fx, p.x, p.y - 18, text, kind);
  burstSparks(els.fx, p.x, p.y, kind === 'heal' ? '#6bf08a' : kind === 'buff' ? '#ffd94d' : '#ffb36b');
}
function floatAtHero(sideKey, text, kind = 'hero') {
  const el = $(sideKey === 'player' ? '#player-panel' : '#enemy-panel');
  const p = centerOf(el, els.stage);
  spawnFloatingText(els.fx, p.x + 40, p.y, text, kind);
}
function checkCombo(sideKey, card) {
  const suits = sideKey === 'player' ? state.playerSuitsThisTurn : state.enemySuitsThisTurn;
  suits.push(card.suit);
  const flags = state.comboFlags[sideKey];
  const sameCount = suits.filter((s) => s === card.suit).length;
  const distinct = new Set(suits).size;
  if (sameCount === 2 && !flags.same) {
    flags.same = true;
    card.power += 1; card.health += 1; card.maxHealth += 1;
    if (sideKey === 'player') { state.stats.combos++; sfx.combo(); }
    showBanner(els, 'COMBO!', `${SUITS[card.suit].icon} ${SUITS[card.suit].name} chain — ${card.name} gains +1/+1`, 'combo');
    logLine(`✦ <b>COMBO</b> ${SUITS[card.suit].name} chain: ${card.name} +1/+1.`);
    setTimeout(() => floatAtCard(card.uid, '+1/+1', 'buff'), 60);
  } else if (distinct === 3 && !flags.rainbow) {
    flags.rainbow = true;
    const side = state[sideKey];
    side.life = Math.min(side.maxLife, side.life + 2);
    drawCard(sideKey, true);
    if (sideKey === 'player') { state.stats.combos++; sfx.combo(); }
    showBanner(els, 'COURT COMBO!', 'Three suits united — draw 1, heal 2', 'combo');
    logLine('✦ <b>COURT COMBO</b> three suits: draw 1, heal 2.');
    floatAtHero(sideKey, '+2 ♥', 'heal');
  }
}
function applyOnPlayAbility(sideKey, card, laneIdx) {
  const me = state[sideKey];
  const foeKey = sideKey === 'player' ? 'enemy' : 'player';
  const foe = state[foeKey];
  if (card.ability === 'burst') {
    const targets = foe.board[laneIdx].slice().sort((a, b) => b.power - a.power);
    if (targets.length) {
      const t = targets[0];
      dealDamageToCard(foeKey, laneIdx, t, 2);
      logLine(`▲ <b>Burst</b>: ${card.name} scorches ${t.name} for 2.`);
      setTimeout(() => floatAtCard(t.uid, '-2', 'damage'), 60);
    } else {
      foe.life -= 2;
      if (sideKey === 'player') state.stats.damageDealt += 2;
      logLine(`▲ <b>Burst</b>: ${card.name} blasts the ${foeKey === 'enemy' ? 'Warden' : 'challenger'} for 2.`);
      floatAtHero(foeKey, '-2');
    }
    sfx.hit();
  } else if (card.ability === 'mend') {
    me.life = Math.min(me.maxLife, me.life + 3);
    logLine(`✚ <b>Mend</b>: ${card.name} restores 3 Life.`);
    floatAtHero(sideKey, '+3 ♥', 'heal'); sfx.heal();
  } else if (card.ability === 'surge') {
    me.aether += 1;
    drawCard(sideKey, true);
    logLine(`★ <b>Surge</b>: ${card.name} draws a card, +1 Aether.`);
    setTimeout(() => floatAtCard(card.uid, '+1 ◆', 'buff'), 60);
  }
}
function dealDamageToCard(sideKey, laneIdx, card, amount) {
  let dmg = amount;
  if (card.ability === 'shield' && card.shieldUp && dmg > 0) {
    const absorbed = Math.min(3, dmg);
    dmg -= absorbed; card.shieldUp = false;
    logLine(`◆ <b>Shield</b> absorbs ${absorbed} for ${card.name}.`);
  }
  card.health -= dmg;
  if (card.health <= 0) {
    const side = state[sideKey];
    side.board[laneIdx] = side.board[laneIdx].filter((c) => c.uid !== card.uid);
    side.discard.push(card);
    if (sideKey === 'enemy') state.stats.cardsKilled++;
    logLine(`☠ ${card.name} falls in the ${LANES[laneIdx].name}.`);
  }
  return dmg;
}
function playCard(sideKey, uid, laneIdx) {
  const side = state[sideKey];
  const idx = side.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return false;
  const card = side.hand[idx];
  if (card.cost > side.aether || side.board[laneIdx].length >= 3) { if (sideKey === 'player') sfx.error(); return false; }
  side.hand.splice(idx, 1);
  side.aether -= card.cost;
  card.justPlayed = true;
  side.board[laneIdx].push(card);
  if (sideKey === 'player') { state.stats.cardsPlayed++; sfx.play(); }
  logLine(`${SUITS[card.suit].icon} ${sideKey === 'player' ? 'You play' : 'Warden plays'} <b>${card.name}</b> (${card.power}/${card.health}) → ${LANES[laneIdx].name}.`);
  renderAll();
  applyOnPlayAbility(sideKey, card, laneIdx);
  checkCombo(sideKey, card);
  renderAll();
  setTimeout(() => { card.justPlayed = false; }, 500);
  checkGameEnd();
  return true;
}
// One lane attacks: Pierce slips past cards (Guard stops it), the rest of the
// lane's Power chews through defenders Guard-first, overflow hits the hero.
async function resolveLaneCombat(attackerKey, laneIdx) {
  const foeKey = attackerKey === 'player' ? 'enemy' : 'player';
  const attackers = state[attackerKey].board[laneIdx];
  if (!attackers.length) return 0;
  const foe = state[foeKey];
  foe.board[laneIdx].forEach((c) => { if (c.ability === 'shield') c.shieldUp = true; });
  const hasGuard = foe.board[laneIdx].some((c) => c.ability === 'guard');
  let heroDamage = 0, pool = 0, drainPower = 0;
  for (const card of attackers) {
    if (card.ability === 'drain') drainPower += card.power;
    if (card.ability === 'pierce' && !hasGuard) heroDamage += card.power;
    else pool += card.power;
  }
  const laneEl = els.board.children[laneIdx];
  if (laneEl) { const p = centerOf(laneEl, els.stage); burstSparks(els.fx, p.x, p.y + (attackerKey === 'player' ? -70 : 70), '#ffb36b', 18); }
  const order = foe.board[laneIdx].slice().sort((a, b) => (b.ability === 'guard') - (a.ability === 'guard'));
  for (const defender of order) {
    if (pool <= 0) break;
    const dealt = Math.min(pool, defender.health + (defender.ability === 'shield' && defender.shieldUp ? 3 : 0));
    floatAtCard(defender.uid, `-${dealt}`, 'damage');
    dealDamageToCard(foeKey, laneIdx, defender, dealt);
    pool -= dealt;
    renderAll();
    await sleep(210);
  }
  heroDamage += pool;
  if (heroDamage > 0) {
    foe.life -= heroDamage;
    if (attackerKey === 'player') state.stats.damageDealt += heroDamage;
    floatAtHero(foeKey, `-${heroDamage}`);
    logLine(`⚔ ${LANES[laneIdx].name}: <b>${heroDamage} damage</b> to the ${foeKey === 'enemy' ? 'Warden' : 'challenger'}!`);
    sfx.heroHit(); shakeStage(els.stage);
  } else if (order.length) {
    logLine(`⚔ ${LANES[laneIdx].name}: the line holds.`);
    sfx.hit();
  }
  if (drainPower > 0 && (heroDamage > 0 || order.length)) {
    const me = state[attackerKey];
    const healed = Math.min(drainPower, me.maxLife - me.life);
    if (healed > 0) { me.life += healed; floatAtHero(attackerKey, `+${healed} ♥`, 'heal'); logLine(`✚ <b>Drain</b> restores ${healed} Life.`); }
  }
  renderAll();
  await sleep(240);
  return heroDamage;
}
async function resolveCombatPhase(attackerKey) {
  showBanner(els, attackerKey === 'player' ? 'ATTACK!' : 'WARDEN ATTACKS', 'Every court strikes its lane', 'attack');
  sfx.turn();
  await sleep(420);
  for (let lane = 0; lane < 3; lane++) {
    await resolveLaneCombat(attackerKey, lane);
    if (checkGameEnd()) return true;
  }
  return false;
}
function checkGameEnd() {
  if (!state || state.winner) return !!state?.winner;
  if (state.enemy.life <= 0 && state.player.life > 0) return endGame('player');
  if (state.player.life <= 0) return endGame('enemy');
  return false;
}
function endGame(winner) {
  state.winner = winner;
  state.phase = 'over';
  renderAll();
  if (winner === 'player') showWinScreen(); else showLossScreen();
  return true;
}
function fillEndScreen(title, subtitle, flavor) {
  $('#end-title').textContent = title;
  $('#end-subtitle').textContent = subtitle;
  $('#end-flavor').textContent = flavor;
  $('#stat-turns').textContent = state.turn;
  $('#stat-damage').textContent = state.stats.damageDealt;
  $('#stat-combos').textContent = state.stats.combos;
  $('#stat-cards').textContent = state.stats.cardsPlayed;
  els.endOverlay.classList.add('overlay-show');
}
function showWinScreen() {
  $('#end-crest').textContent = '♚';
  fillEndScreen('VICTORY', 'THE EMBER COURT IS YOURS',
    `The Warden bows as the embers settle. ${state.stats.cardsKilled} of his cards fell across ${state.turn} turns — Kibera rises, and the court rises with her.`);
  sfx.win();
}
function showLossScreen() {
  $('#end-crest').textContent = '♟';
  fillEndScreen('DEFEAT', 'THE EMBERS CLAIM ANOTHER',
    `The Warden's court holds — this time. You dealt ${state.stats.damageDealt} damage and chained ${state.stats.combos} combos. Shuffle up and duel again.`);
  sfx.lose();
}
function showTitleScreen() {
  els.titleOverlay.classList.add('overlay-show');
  els.endOverlay.classList.remove('overlay-show');
}
async function runEnemyTurn() {
  state.phase = 'enemy';
  state.enemySuitsThisTurn = [];
  state.comboFlags.enemy = {};
  const diff = DIFFICULTIES[state.difficulty];
  state.enemy.maxAether = Math.min(8, 2 + state.turn) + diff.bonusAether;
  state.enemy.aether = state.enemy.maxAether;
  drawCard('enemy', true);
  logLine(`♚ <b>Warden's turn</b> — ${state.enemy.aether} Aether.`);
  renderAll();
  await sleep(650);
  const plan = chooseAiPlays(state, rng);
  for (const step of plan) {
    playCard('enemy', step.uid, step.lane);
    renderAll();
    await sleep(680);
    if (state.winner) return;
  }
  if (await resolveCombatPhase('enemy')) return;
  state.turn++;
  state.phase = 'player';
  state.playerSuitsThisTurn = [];
  state.comboFlags.player = {};
  state.player.maxAether = Math.min(8, 2 + state.turn);
  state.player.aether = state.player.maxAether;
  drawCard('player');
  logLine(`♞ <b>Turn ${state.turn}</b> — your move, ${state.player.aether} Aether.`);
  sfx.turn();
  busy = false;
  renderAll();
  checkGameEnd();
}
async function endPlayerTurn() {
  if (!state || state.phase !== 'player' || busy || state.winner) return;
  busy = true; selectedUid = null;
  state.phase = 'combat';
  renderAll();
  if (await resolveCombatPhase('player')) { busy = false; return; }
  await runEnemyTurn();
}
// ---------- input (click) ----------
els.hand.addEventListener('click', (ev) => {
  const el = ev.target.closest('.card-hand');
  if (!el || state.phase !== 'player' || busy) return;
  const uid = Number(el.dataset.uid);
  const card = state.player.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (card.cost > state.player.aether) { sfx.error(); showBanner(els, 'NOT ENOUGH AETHER', `${card.name} costs ${card.cost} ◆`, 'attack'); return; }
  selectedUid = selectedUid === uid ? null : uid;
  sfx.select();
  renderAll();
});
els.board.addEventListener('click', (ev) => {
  const laneEl = ev.target.closest('.lane');
  if (!laneEl || selectedUid === null || state.phase !== 'player' || busy) return;
  const lane = Number(laneEl.dataset.lane);
  if (state.player.board[lane].length >= 3) { sfx.error(); showBanner(els, 'COURT FULL', 'Max 3 cards per court', 'attack'); return; }
  const uid = selectedUid; selectedUid = null;
  playCard('player', uid, lane);
});
els.endTurn.addEventListener('click', endPlayerTurn);
let chosenDifficulty = 'adept';
$('#difficulty-row').addEventListener('click', (ev) => {
  const btn = ev.target.closest('.difficulty-btn');
  if (!btn) return;
  chosenDifficulty = btn.dataset.difficulty;
  document.querySelectorAll('.difficulty-btn').forEach((b) => b.classList.toggle('chosen', b === btn));
  sfx.select();
});
$('#play-btn').addEventListener('click', () => { newGame(chosenDifficulty, seed); sfx.turn(); });
$('#again-btn').addEventListener('click', () => { newGame(state?.difficulty || chosenDifficulty, seed + Math.floor(Math.random() * 9999)); });
// ---------- stage scaling ----------
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  els.stage.style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();
startEmberBackdrop($('#embers'));
// ---------- deterministic screenshot states (built by the game's own code) ----------
function place(sideKey, lane, defId, tweak = {}) {
  const card = instantiate(defId);
  Object.assign(card, tweak);
  if (tweak.health !== undefined && tweak.maxHealth === undefined) card.maxHealth = Math.max(card.maxHealth, tweak.health);
  state[sideKey].board[lane].push(card);
  return card;
}
function dressMidBattle() {
  newGame('adept', 7);
  state.turn = 6;
  state.player.life = 24; state.enemy.life = 21;
  state.player.maxAether = 7; state.player.aether = 6;
  state.enemy.maxAether = 7; state.enemy.aether = 2;
  place('enemy', 0, 'pyre-knight'); place('enemy', 0, 'cinder-imp');
  place('enemy', 1, 'reef-warden'); place('enemy', 1, 'storm-serpent', { health: 3 }); place('enemy', 1, 'tide-acolyte');
  place('enemy', 2, 'oak-sentinel'); place('enemy', 2, 'venom-bloom');
  place('player', 0, 'ash-lancer'); place('player', 0, 'ember-squire'); place('player', 0, 'phoenix-herald', { health: 4 });
  place('player', 1, 'mist-duelist'); place('player', 1, 'deep-oracle');
  place('player', 2, 'briar-ranger'); place('player', 2, 'gilded-aegis'); place('player', 2, 'dawn-archer', { health: 1 });
  state.player.hand = ['kibera-flame', 'comet-rider', 'tide-mender', 'solar-judge', 'thorn-sprout'].map(instantiate);
  state.enemy.hand = state.enemy.hand.slice(0, 4);
  state.player.deck = state.player.deck.slice(0, 11);
  state.enemy.deck = state.enemy.deck.slice(0, 12);
  state.player.discard = [instantiate('ember-alchemist'), instantiate('star-page')];
  state.enemy.discard = [instantiate('court-duelist')];
  state.playerSuitsThisTurn = ['flame'];
  state.stats = { damageDealt: 17, combos: 3, cardsPlayed: 9, cardsKilled: 5 };
  state.log = [
    '▲ <b>Burst</b>: Phoenix Herald scorches Storm Serpent for 2.',
    '✦ <b>COMBO</b> Flame chain: Ash Lancer +1/+1.',
    '⚔ EMBER COURT: <b>5 damage</b> to the Warden!',
    '♚ <b>Warden</b> plays Oak Sentinel → THORN COURT.',
    '♞ <b>Turn 6</b> — your move, 6 Aether.',
  ];
  renderAll();
}
function setupShot(name) {
  if (name === 'title') { dressMidBattle(); showTitleScreen(); }
  else if (name === 'cover') {
    dressMidBattle();
    selectedUid = state.player.hand[1].uid;
    renderAll();
    showBanner(els, 'YOUR MOVE', 'Turn 6 · 6 Aether · chain a suit for COMBO', 'combo');
  } else if (name === 'combo') {
    dressMidBattle();
    state.playerSuitsThisTurn = ['flame', 'flame'];
    renderAll();
    showBanner(els, 'COMBO!', '▲ Flame chain — Phoenix Herald gains +1/+1', 'combo');
    setTimeout(() => {
      floatAtCard(state.player.board[0][2].uid, '+1/+1', 'buff');
      floatAtCard(state.enemy.board[1][1].uid, '-2', 'damage');
      floatAtHero('enemy', '-5');
      floatAtHero('player', '+3 ♥', 'heal');
    }, 520);
  } else if (name === 'win') {
    dressMidBattle();
    state.enemy.life = 0; state.turn = 9;
    state.stats = { damageDealt: 34, combos: 5, cardsPlayed: 16, cardsKilled: 11 };
    renderAll();
    showWinScreen();
  } else { newGame('adept', seed); showTitleScreen(); }
}
if (shotMode) setupShot(shotMode);
else { newGame('adept', seed); showTitleScreen(); }
// ---------- keyboard, help, mute, restart (polish layer) ----------
function restartGame() {
  newGame(state?.difficulty || chosenDifficulty, seed + Math.floor(Math.random() * 9999));
  sfx.turn();
}
function toggleHelp(force) {
  const show = force !== undefined ? force : !els.helpOverlay.classList.contains('overlay-show');
  els.helpOverlay.classList.toggle('overlay-show', show);
}
function refreshMuteButton() {
  $('#mute-btn').textContent = isMuted() ? '🔇 MUTED (M)' : '🔊 SOUND (M)';
}
$('#help-btn').addEventListener('click', () => toggleHelp());
$('#help-close').addEventListener('click', () => toggleHelp(false));
$('#mute-btn').addEventListener('click', () => { toggleMute(); refreshMuteButton(); });
$('#restart-btn').addEventListener('click', restartGame);
addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'h') { toggleHelp(); return; }
  if (key === 'm') { toggleMute(); refreshMuteButton(); return; }
  if (key === 'r') { restartGame(); return; }
  if (els.titleOverlay.classList.contains('overlay-show')) {
    if (key === ' ' || key === 'enter') { ev.preventDefault(); newGame(chosenDifficulty, seed); }
    return;
  }
  if (!state || state.phase !== 'player' || busy || state.winner) return;
  if (key >= '1' && key <= '5') {
    const card = state.player.hand[Number(key) - 1];
    if (!card) return;
    if (card.cost > state.player.aether) { sfx.error(); showBanner(els, 'NOT ENOUGH AETHER', `${card.name} costs ${card.cost} ◆`, 'attack'); return; }
    selectedUid = selectedUid === card.uid ? null : card.uid;
    sfx.select(); renderAll();
  } else if (key === 'q' || key === 'w' || key === 'e') {
    const lane = 'qwe'.indexOf(key);
    if (selectedUid === null) return;
    if (state.player.board[lane].length >= 3) { sfx.error(); showBanner(els, 'COURT FULL', 'Max 3 cards per court', 'attack'); return; }
    const uid = selectedUid; selectedUid = null;
    playCard('player', uid, lane);
  } else if (key === ' ' || key === 'enter') {
    ev.preventDefault();
    endPlayerTurn();
  } else if (key === 'escape') {
    selectedUid = null; renderAll();
  }
});
refreshMuteButton();
// Debug/testing hook: lets automated playthroughs drive real game state.
window.__kibera = {
  get state() { return state; },
  newGame, playCard, endPlayerTurn, setupShot,
  forceWin() { state.enemy.life = 0; checkGameEnd(); },
  forceLoss() { state.player.life = 0; checkGameEnd(); },
  selectFirstPlayable() {
    const card = state.player.hand.find((c) => c.cost <= state.player.aether);
    if (card) { selectedUid = card.uid; renderAll(); }
    return card ? card.uid : null;
  },
};
