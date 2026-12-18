// Opponent brain: evaluates lethal, blocks, trades and removal value.
// Not random play — difficulty changes decision quality, not just stats.
export const DIFFICULTIES = {
  story:  { id: 'story',  name: 'Story',  enemyLife: 26, bonusAether: 0, noise: 7.5, holdsRemoval: false,
            blurb: 'A gentle courtier. Forgiving trades, 26 Life.' },
  adept:  { id: 'adept',  name: 'Adept',  enemyLife: 30, bonusAether: 0, noise: 2.6, holdsRemoval: true,
            blurb: 'A seasoned duelist. Blocks lanes, saves Burst. 30 Life.' },
  warden: { id: 'warden', name: 'Warden', enemyLife: 34, bonusAether: 1, noise: 0.6, holdsRemoval: true,
            blurb: 'The Ember Warden. +1 Aether, 34 Life, near-perfect lines.' },
};
export const lanePower = (cards) => cards.reduce((sum, c) => sum + c.power, 0);
export const boardPower = (side) => side.board.reduce((sum, lane) => sum + lanePower(lane), 0);

function burstValue(card, foeLane, diff) {
  if (card.ability !== 'burst') return 0;
  const targets = foeLane.filter((c) => c.health <= 2);
  if (targets.length) {
    const best = Math.max(...targets.map((c) => c.power + c.cost));
    return 6 + best; // removal that kills a real threat
  }
  if (foeLane.length) return 2.5; // chip damage
  return diff.holdsRemoval ? -3.5 : 1.5; // skilled AI refuses to waste Burst on the hero early
}
export function evaluatePlay(state, card, laneIdx) {
  const diff = DIFFICULTIES[state.difficulty] || DIFFICULTIES.adept;
  const me = state.enemy, foe = state.player;
  const myLane = me.board[laneIdx], foeLane = foe.board[laneIdx];
  const foeThreat = lanePower(foeLane);
  const myThreat = lanePower(myLane);
  let score = card.power * 1.6 + card.health * 1.05 - card.cost * 0.55; // raw efficiency
  // Lethal: pushing total board power past the player's Life wins the duel.
  const totalAfter = boardPower(me) + card.power;
  if (totalAfter >= foe.life) score += 60;
  else if (totalAfter >= foe.life - 4) score += 14;
  // Block: a lane where the player threatens big hero damage needs bodies.
  if (foeThreat > myThreat) score += Math.min(11, (foeThreat - myThreat) * 1.5);
  if (card.ability === 'guard' && foeThreat >= 4) score += 7;
  if (card.ability === 'shield' && foeThreat >= 3) score += 3.5;
  // Favourable trade: our power kills their best card while surviving the swing.
  const foeBest = foeLane.reduce((a, c) => Math.max(a, c.power), 0);
  if (foeLane.length && myThreat + card.power >= Math.max(...foeLane.map((c) => c.health))) score += 4;
  if (card.health > foeThreat && foeThreat > 0) score += 2.5; // survives to attack again
  if (foeBest >= 6 && card.health <= 2) score -= 3; // do not feed a titan
  // Pierce wants an open lane; Guard on their side shuts it down.
  if (card.ability === 'pierce') score += foeLane.some((c) => c.ability === 'guard') ? -5 : 5;
  if (card.ability === 'drain') score += me.life <= 14 ? 6 : 2.5;
  if (card.ability === 'mend') score += me.life <= 16 ? 6.5 : 1;
  if (card.ability === 'surge') score += me.hand.length <= 2 ? 5 : 2.5;
  score += burstValue(card, foeLane, diff);
  // Suit synergy: chaining the same suit triggers the combo buff.
  if (state.enemySuitsThisTurn?.includes(card.suit)) score += 4.5;
  // Curve discipline: prefer spending Aether fully rather than floating it.
  if (card.cost === me.aether) score += 2;
  return score;
}
// Returns an ordered plan [{uid, lane}] the caller executes with animation delays.
// Simulates Aether and lane capacity so the plan is always legal.
export function chooseAiPlays(state, rng = Math.random) {
  const diff = DIFFICULTIES[state.difficulty] || DIFFICULTIES.adept;
  const plan = [];
  const sim = JSON.parse(JSON.stringify({
    enemy: { ...state.enemy, hand: state.enemy.hand, board: state.enemy.board },
    player: state.player, difficulty: state.difficulty,
    enemySuitsThisTurn: [...(state.enemySuitsThisTurn || [])],
  }));
  for (let guard = 0; guard < 8; guard++) {
    let best = null;
    sim.enemy.hand.forEach((card) => {
      if (card.cost > sim.enemy.aether) return;
      for (let lane = 0; lane < 3; lane++) {
        if (sim.enemy.board[lane].length >= 3) continue;
        const jitter = (rng() - 0.5) * 2 * diff.noise;
        const score = evaluatePlay(sim, card, lane) + jitter;
        if (!best || score > best.score) best = { card, lane, score };
      }
    });
    if (!best || best.score < 1.2) break; // hold weak plays rather than donate them
    plan.push({ uid: best.card.uid, lane: best.lane });
    sim.enemy.aether -= best.card.cost;
    if (best.card.ability === 'surge') sim.enemy.aether += 1;
    sim.enemy.hand = sim.enemy.hand.filter((c) => c.uid !== best.card.uid);
    sim.enemy.board[best.lane].push({ ...best.card });
    sim.enemySuitsThisTurn.push(best.card.suit);
  }
  return plan;
}
export function aiTaunt(state) {
  const foe = state.player.life, me = state.enemy.life;
  if (me <= 8) return '“The court… flickers. Impressive.”';
  if (foe <= 8) return '“Kneel, and the embers may spare you.”';
  if (boardPower(state.enemy) >= boardPower(state.player) + 6) return '“The court leans my way.”';
  if (boardPower(state.player) >= boardPower(state.enemy) + 6) return '“Bold. The court enjoys bold.”';
  return '“Your move, challenger.”';
}
