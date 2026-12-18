// DOM rendering for the Ember Court table. Pure view: state in, pixels out.
import { SUITS, LANES } from './cards.js';

const SHORT_ABILITY_TEXT = {
  guard: 'Lane damage hits this first.',
  burst: 'On play: deal 2 in its lane.',
  mend: 'On play: heal your hero 3.',
  drain: 'Heals you for damage dealt.',
  surge: 'On play: draw 1, +1 Aether.',
  shield: 'Absorbs first 3 damage.',
  pierce: 'Power strikes hero directly.',
};

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function cardElement(card, { size = 'board', selected = false, playable = false, dimmed = false } = {}) {
  const suit = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = `card card-${size} suit-${card.suit}${selected ? ' card-selected' : ''}${playable ? ' card-playable' : ''}${dimmed ? ' card-dimmed' : ''}${card.justPlayed ? ' card-just-played' : ''}`;
  el.dataset.uid = card.uid;
  el.style.setProperty('--suit', suit.color);
  el.style.setProperty('--suit-deep', suit.deep);
  el.style.setProperty('--suit-glow', suit.glow);
  const abilityLabel = card.ability === 'none' ? '' : card.ability.toUpperCase();
  el.innerHTML = `
    <div class="card-foil"></div>
    <div class="card-cost" title="Aether cost">${card.cost}</div>
    <div class="card-suit" title="${suit.name}">${suit.icon}</div>
    <div class="card-art"><span class="card-glyph">${card.glyph}</span><span class="card-art-ring"></span></div>
    <div class="card-name">${card.name}</div>
    ${abilityLabel ? `<div class="card-ability">${abilityLabel}${card.ability === 'shield' && card.shieldUp ? ' ◆' : ''}</div>` : '<div class="card-ability card-ability-none">SWORN</div>'}
    <div class="card-text">${size === 'hand' ? (card.ability === 'none' ? card.flavor : SHORT_ABILITY_TEXT[card.ability]) : card.flavor}</div>
    <div class="card-power" title="Power">${card.power}</div>
    <div class="card-health${card.health < card.maxHealth ? ' card-health-hurt' : ''}" title="Health">${card.health}</div>`;
  return el;
}
export function cardBackElement(index = 0) {
  const el = document.createElement('div');
  el.className = 'card card-back';
  el.style.setProperty('--fan', index);
  el.innerHTML = '<div class="card-back-crest">♚</div><div class="card-back-name">KIBERA</div>';
  return el;
}
function laneSlots(cards, side, laneIdx) {
  const wrap = document.createElement('div');
  wrap.className = `lane-side lane-side-${side}`;
  wrap.dataset.lane = laneIdx; wrap.dataset.side = side;
  if (!cards.length) {
    const ghost = document.createElement('div');
    ghost.className = 'lane-ghost';
    ghost.textContent = side === 'player' ? 'play here' : '—';
    wrap.appendChild(ghost);
  }
  cards.forEach((card) => wrap.appendChild(cardElement(card, { size: 'board' })));
  return wrap;
}
export function renderBoard(state, els, { selectedUid = null, targetable = false } = {}) {
  els.board.innerHTML = '';
  LANES.forEach((lane, i) => {
    const col = document.createElement('section');
    col.className = `lane lane-${lane.id}${targetable ? ' lane-targetable' : ''}`;
    col.dataset.lane = i;
    const head = document.createElement('div');
    head.className = 'lane-head';
    head.innerHTML = `<span class="lane-key">${'QWE'[i]}</span> ${lane.name}
      <span class="lane-power lane-power-enemy">${state.enemy.board[i].reduce((s, c) => s + c.power, 0)}⚔</span>
      <span class="lane-power lane-power-player">${state.player.board[i].reduce((s, c) => s + c.power, 0)}⚔</span>`;
    col.appendChild(head);
    col.appendChild(laneSlots(state.enemy.board[i], 'enemy', i));
    const divider = document.createElement('div');
    divider.className = 'lane-divider';
    divider.innerHTML = `<span>${lane.sub}</span>`;
    col.appendChild(divider);
    col.appendChild(laneSlots(state.player.board[i], 'player', i));
    els.board.appendChild(col);
  });
  void selectedUid;
}
export function renderHand(state, els, { selectedUid = null, interactive = true } = {}) {
  els.hand.innerHTML = '';
  state.player.hand.forEach((card, i) => {
    const playable = interactive && card.cost <= state.player.aether && state.phase === 'player';
    const el = cardElement(card, { size: 'hand', selected: card.uid === selectedUid, playable, dimmed: interactive && !playable });
    el.dataset.handIndex = i;
    el.style.setProperty('--fan', i - (state.player.hand.length - 1) / 2);
    const key = document.createElement('div');
    key.className = 'card-key'; key.textContent = i + 1;
    el.appendChild(key);
    els.hand.appendChild(el);
  });
  els.enemyHand.innerHTML = '';
  state.enemy.hand.forEach((_, i) => els.enemyHand.appendChild(cardBackElement(i)));
  els.enemyHandCount.textContent = `${state.enemy.hand.length} cards`;
}
function aetherPips(current, max) {
  let html = '';
  for (let i = 0; i < Math.max(max, current); i++) {
    html += `<span class="pip${i < current ? ' pip-full' : ''}"></span>`;
  }
  return html;
}
export function renderHud(state, els) {
  els.playerLife.textContent = state.player.life;
  els.enemyLife.textContent = state.enemy.life;
  els.playerLifeBar.style.width = `${Math.max(0, (state.player.life / state.player.maxLife) * 100)}%`;
  els.enemyLifeBar.style.width = `${Math.max(0, (state.enemy.life / state.enemy.maxLife) * 100)}%`;
  els.playerAether.innerHTML = aetherPips(state.player.aether, state.player.maxAether);
  els.enemyAether.innerHTML = aetherPips(state.enemy.aether, state.enemy.maxAether);
  els.playerAetherNum.textContent = `${state.player.aether}/${state.player.maxAether}`;
  els.enemyAetherNum.textContent = `${state.enemy.aether}/${state.enemy.maxAether}`;
  els.playerDeck.textContent = state.player.deck.length;
  els.enemyDeck.textContent = state.enemy.deck.length;
  els.playerDiscard.textContent = state.player.discard.length;
  els.enemyDiscard.textContent = state.enemy.discard.length;
  els.turnCounter.textContent = `TURN ${state.turn}`;
  els.phaseLabel.textContent = state.phase === 'player' ? 'YOUR MOVE' : state.phase === 'enemy' ? 'WARDEN MOVES' : state.phase.toUpperCase();
  els.log.innerHTML = state.log.slice(-7).map((line) => `<div class="log-line">${line}</div>`).join('');
  els.endTurn.disabled = state.phase !== 'player';
  els.endTurn.textContent = state.phase === 'player' ? 'END TURN ⏎' : '…';
}
export function showBanner(els, title, sub = '', kind = 'combo') {
  els.banner.className = `banner banner-${kind} banner-show`;
  els.banner.innerHTML = `<div class="banner-title">${title}</div>${sub ? `<div class="banner-sub">${sub}</div>` : ''}`;
  clearTimeout(showBanner._t);
  showBanner._t = setTimeout(() => els.banner.classList.remove('banner-show'), 1750);
}
export function centerOf(el, layer) {
  const a = el.getBoundingClientRect(); const b = layer.getBoundingClientRect();
  const scaleX = layer.offsetWidth / b.width || 1;
  const scaleY = layer.offsetHeight / b.height || 1;
  return { x: (a.left + a.width / 2 - b.left) * scaleX, y: (a.top + a.height / 2 - b.top) * scaleY };
}
