// The battle engine for Ashen Sigils. Pure state transitions: main.js calls
// these, then renders whatever the state says and animates the events each
// call leaves in combat.events (damage numbers, deaths, blocks, summons).
//
// Turn shape: the keeper plays cards, ends the turn, each drowned thing
// burns (Ember), sheds its Ward, and does the thing its intent promised;
// then a new turn begins — Ward resets, powers stir, energy refills, draw 5.

import { cardDef } from './cards.js';
import { ENEMIES } from './enemies.js';
import { randInt, shuffle } from './rng.js';

let nextUid = 1;

export function livingEnemies(combat) {
  return combat.enemies.filter((e) => e.hp > 0);
}

function makeEnemy(run, kind) {
  const def = ENEMIES[kind];
  const hp = randInt(run.rng, def.hp[0], def.hp[1]);
  return {
    uid: nextUid++,
    kind,
    name: def.name,
    art: def.art,
    scale: def.scale ?? 1,
    elite: !!def.elite,
    boss: !!def.boss,
    hp,
    maxHp: hp,
    block: 0,
    statuses: { ember: 0, cracked: 0, dimmed: 0, strength: 0 },
    intent: null,
    turns: 0,
    cycleOffset: def.cycle ? randInt(run.rng, 0, def.cycle.length - 1) : 0,
    phase2: false,
  };
}

export function rollIntent(run, combat, enemy) {
  const def = ENEMIES[enemy.kind];
  if (def.planIntent) {
    enemy.intent = def.planIntent(enemy, combat);
  } else {
    enemy.intent = def.cycle[(enemy.turns + enemy.cycleOffset) % def.cycle.length];
  }
  return enemy.intent;
}

export function startCombat(run, kinds, kind = 'battle') {
  const combat = {
    kind,
    turn: 1,
    energy: 3,
    maxEnergy: 3,
    playerBlock: 0,
    blockNextTurn: 0,
    playerStatuses: { strength: 0, dimmed: 0, cracked: 0, ember: 0 },
    powers: { pyre: 0, emberHeart: 0, stance: 0, everflame: 0, inferno: 0, phoenix: 0 },
    powersActive: [],
    enemies: kinds.map((k) => makeEnemy(run, k)),
    drawPile: shuffle(run.rng, run.deck.map((c) => ({ uid: nextUid++, id: c.id, up: !!c.up }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    events: [],
    over: null,
    firstAttackDone: false,
    cardsPlayed: 0,
  };
  const has = (id) => run.relics.includes(id);
  if (has('keepers-oath')) combat.playerBlock += 8;
  if (has('brass-wick')) combat.energy += 1;
  if (has('bell-fragment') && kind !== 'battle') combat.playerStatuses.strength += 1;
  if (has('ember-jar')) {
    for (const e of combat.enemies) e.statuses.ember += 2;
  }
  for (const e of combat.enemies) rollIntent(run, combat, e);
  drawCards(run, combat, 5 + (has('tide-pearl') ? 2 : 0));
  return combat;
}

export function drawCards(run, combat, count) {
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = shuffle(run.rng, combat.discardPile);
      combat.discardPile = [];
      combat.events.push({ type: 'reshuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

// Attack damage after Kindled, Dimmed and Cracked have had their say.
function attackDamage(base, attackerStatuses, defenderStatuses) {
  let dmg = base + (attackerStatuses.strength ?? 0);
  if (attackerStatuses.dimmed > 0) dmg = Math.floor(dmg * 0.75);
  if (defenderStatuses && defenderStatuses.cracked > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function damageEnemy(run, combat, enemy, amount, { ignoreBlock = false } = {}) {
  if (enemy.hp <= 0 || amount <= 0) return 0;
  let remaining = amount;
  let blocked = 0;
  if (!ignoreBlock && enemy.block > 0) {
    blocked = Math.min(enemy.block, remaining);
    enemy.block -= blocked;
    remaining -= blocked;
  }
  enemy.hp -= remaining;
  combat.events.push({ type: 'damage', uid: enemy.uid, amount: remaining, blocked });
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    combat.events.push({ type: 'death', uid: enemy.uid });
    run.stats.kills += 1;
    if (livingEnemies(combat).length === 0) combat.over = 'won';
  }
  return remaining;
}

function damagePlayer(run, combat, amount, { ignoreBlock = false } = {}) {
  if (amount <= 0 || combat.over) return 0;
  let remaining = amount;
  let blocked = 0;
  if (!ignoreBlock && combat.playerBlock > 0) {
    blocked = Math.min(combat.playerBlock, remaining);
    combat.playerBlock -= blocked;
    remaining -= blocked;
  }
  run.hp -= remaining;
  combat.events.push({ type: 'damage', uid: 'player', amount: remaining, blocked });
  if (run.hp <= 0) {
    if (combat.powers.phoenix > 0) {
      combat.powers.phoenix -= 1;
      run.hp = Math.ceil(run.maxHp * 0.3);
      combat.events.push({ type: 'revive', uid: 'player', amount: run.hp });
    } else if (run.relics.includes('phoenix-feather') && !run.phoenixUsed) {
      run.phoenixUsed = true;
      run.hp = Math.ceil(run.maxHp * 0.5);
      combat.events.push({ type: 'revive', uid: 'player', amount: run.hp });
    } else {
      run.hp = 0;
      combat.over = 'lost';
    }
  }
  return remaining;
}

function gainWard(combat, amount) {
  if (amount <= 0) return;
  combat.playerBlock += amount;
  combat.events.push({ type: 'block', uid: 'player', amount });
}

function applyEmber(combat, enemy, stacks) {
  if (stacks <= 0 || enemy.hp <= 0) return;
  enemy.statuses.ember += stacks;
  combat.events.push({ type: 'status', uid: enemy.uid, status: 'ember', amount: stacks });
  if (combat.powers.emberHeart > 0) gainWard(combat, combat.powers.emberHeart);
}

export function canPlay(combat, handIndex) {
  const inst = combat.hand[handIndex];
  if (!inst || combat.over) return false;
  return cardDef(inst.id, inst.up).cost <= combat.energy;
}

// Play the card at handIndex. targetUid matters only for enemy-targeted
// cards; returns false (and changes nothing) if the play is not legal.
export function playCard(run, combat, handIndex, targetUid = null) {
  const inst = combat.hand[handIndex];
  if (!inst || combat.over) return false;
  const card = cardDef(inst.id, inst.up);
  if (card.cost > combat.energy) return false;

  let targets = [];
  if (card.target === 'enemy') {
    const t = combat.enemies.find((e) => e.uid === targetUid && e.hp > 0) ?? livingEnemies(combat)[0];
    if (!t) return false;
    targets = [t];
  } else if (card.target === 'all') {
    targets = livingEnemies(combat);
  }

  combat.hand.splice(handIndex, 1);
  combat.energy -= card.cost;
  combat.cardsPlayed += 1;
  combat.events.push({ type: 'play', cardId: inst.id });

  // The keeper's side of the card first.
  if (card.block) gainWard(combat, card.block);
  if (card.blockNext) combat.blockNextTurn += card.blockNext;
  if (card.strength) {
    combat.playerStatuses.strength += card.strength;
    combat.events.push({ type: 'status', uid: 'player', status: 'strength', amount: card.strength });
  }
  if (card.power) {
    combat.powers[card.power] += card.powerAmt;
    combat.powersActive.push({ id: inst.id, up: inst.up });
    combat.events.push({ type: 'power', cardId: inst.id });
  }
  if (card.energy) combat.energy += card.energy;
  if (card.heal) {
    const healed = Math.min(run.maxHp - run.hp, card.heal);
    run.hp += healed;
    if (healed > 0) combat.events.push({ type: 'heal', uid: 'player', amount: healed });
  }
  if (card.special === 'mirror') gainWard(combat, combat.playerBlock);
  if (card.draw) drawCards(run, combat, card.draw);

  // Then the violence. Specials read the board as it stands right now.
  const isAttack = card.type === 'attack' || card.dmg;
  if (isAttack && (card.dmg || card.special)) {
    let glassBonus = 0;
    if (!combat.firstAttackDone && run.relics.includes('glass-eel')) glassBonus = 6;
    combat.firstAttackDone = true;
    for (const target of targets) {
      if (target.hp <= 0) continue;
      let base = card.dmg ?? 0;
      if (card.special === 'flare') base += card.specialAmt * target.statuses.ember;
      if (card.special === 'bellringer' && target.intent && target.intent.kind.startsWith('attack')) {
        base += card.specialAmt;
      }
      if (card.special === 'shatter') base = combat.playerBlock;
      if (card.special === 'detonate') {
        const stacks = target.statuses.ember;
        target.statuses.ember = 0;
        damageEnemy(run, combat, target, card.specialAmt * stacks);
        continue;
      }
      const hits = card.hits ?? 1;
      for (let h = 0; h < hits && target.hp > 0; h++) {
        const extra = h === 0 ? glassBonus : 0;
        glassBonus = 0;
        const dmg = attackDamage(base + extra, combat.playerStatuses, target.statuses);
        damageEnemy(run, combat, target, dmg);
      }
      if (card.special === 'arc' && combat.over !== 'won') {
        const others = livingEnemies(combat).filter((e) => e.uid !== target.uid);
        if (others.length) {
          const victim = others[Math.floor(run.rng() * others.length)];
          damageEnemy(run, combat, victim, card.specialAmt);
        }
      }
    }
  }

  // Statuses land after damage, so Flare Up reads yesterday's Ember.
  for (const target of targets) {
    if (target.hp <= 0) continue;
    if (card.ember) applyEmber(combat, target, card.ember);
    if (card.cracked) {
      target.statuses.cracked += card.cracked;
      combat.events.push({ type: 'status', uid: target.uid, status: 'cracked', amount: card.cracked });
    }
    if (card.dimmed) {
      target.statuses.dimmed += card.dimmed;
      combat.events.push({ type: 'status', uid: target.uid, status: 'dimmed', amount: card.dimmed });
    }
  }

  if (card.exhaust || card.type === 'power') combat.exhaustPile.push(inst);
  else combat.discardPile.push(inst);
  return true;
}

// The keeper's turn ends: hand discarded, their own hexes fade a step.
export function beginEnemyPhase(combat) {
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  if (combat.playerStatuses.dimmed > 0) combat.playerStatuses.dimmed -= 1;
  if (combat.playerStatuses.cracked > 0) combat.playerStatuses.cracked -= 1;
}

// One enemy's moment: burn, shed Ward, do what the intent promised, then
// telegraph the next move. Returns after that single enemy so the UI can
// animate them one at a time.
export function enemyAct(run, combat, enemy) {
  if (enemy.hp <= 0 || combat.over) return;
  enemy.block = 0;

  if (enemy.statuses.ember > 0) {
    const burn = enemy.statuses.ember * (combat.powers.inferno > 0 ? 2 : 1);
    combat.events.push({ type: 'emberTick', uid: enemy.uid, amount: burn });
    if (combat.powers.inferno === 0) enemy.statuses.ember -= 1;
    damageEnemy(run, combat, enemy, burn, { ignoreBlock: true });
    if (enemy.hp <= 0 || combat.over) return;
  }

  const intent = enemy.intent;
  if (intent) {
    switch (intent.kind) {
      case 'attack':
      case 'bigAttack':
      case 'attackDebuff': {
        const hits = intent.hits ?? 1;
        for (let h = 0; h < hits && !combat.over; h++) {
          const dmg = attackDamage(intent.dmg, enemy.statuses, combat.playerStatuses);
          damagePlayer(run, combat, dmg);
        }
        if (intent.apply && !combat.over) applyToPlayer(combat, intent.apply);
        break;
      }
      case 'defend':
        enemy.block += intent.block;
        combat.events.push({ type: 'block', uid: enemy.uid, amount: intent.block });
        break;
      case 'defendBuff':
        enemy.block += intent.block;
        enemy.statuses.strength += intent.strength;
        combat.events.push({ type: 'block', uid: enemy.uid, amount: intent.block });
        combat.events.push({ type: 'status', uid: enemy.uid, status: 'strength', amount: intent.strength });
        break;
      case 'buff': {
        const who = intent.all ? livingEnemies(combat) : [enemy];
        for (const e of who) {
          e.statuses.strength += intent.strength;
          combat.events.push({ type: 'status', uid: e.uid, status: 'strength', amount: intent.strength });
        }
        break;
      }
      case 'debuff':
        applyToPlayer(combat, intent.apply);
        break;
      case 'summon': {
        if (livingEnemies(combat).length < 4) {
          const summoned = makeEnemy(run, intent.summon);
          combat.enemies.push(summoned);
          rollIntent(run, combat, summoned);
          combat.events.push({ type: 'summon', uid: summoned.uid });
        } else {
          damagePlayer(run, combat, attackDamage(8, enemy.statuses, combat.playerStatuses));
        }
        break;
      }
      case 'charge':
        combat.events.push({ type: 'charge', uid: enemy.uid });
        break;
      default:
        break;
    }
  }

  enemy.turns += 1;
  if (enemy.hp > 0 && !combat.over) rollIntent(run, combat, enemy);
}

function applyToPlayer(combat, apply) {
  for (const [status, amount] of Object.entries(apply ?? {})) {
    combat.playerStatuses[status] = (combat.playerStatuses[status] ?? 0) + amount;
    combat.events.push({ type: 'status', uid: 'player', status, amount });
  }
}

// A new turn for the keeper.
export function beginPlayerTurn(run, combat) {
  combat.turn += 1;
  run.stats.turns += 1;

  for (const e of combat.enemies) {
    if (e.statuses.cracked > 0) e.statuses.cracked -= 1;
    if (e.statuses.dimmed > 0) e.statuses.dimmed -= 1;
  }

  combat.playerBlock = 0;
  if (combat.powers.stance > 0) gainWard(combat, combat.powers.stance);
  if (combat.blockNextTurn > 0) {
    gainWard(combat, combat.blockNextTurn);
    combat.blockNextTurn = 0;
  }

  if (combat.playerStatuses.ember > 0 && !combat.over) {
    const burn = combat.playerStatuses.ember;
    combat.playerStatuses.ember -= 1;
    combat.events.push({ type: 'emberTick', uid: 'player', amount: burn });
    damagePlayer(run, combat, burn, { ignoreBlock: true });
    if (combat.over) return;
  }

  if (combat.powers.pyre > 0) {
    for (const e of livingEnemies(combat)) applyEmber(combat, e, combat.powers.pyre);
  }

  combat.energy = combat.maxEnergy + combat.powers.everflame;
  drawCards(run, combat, 5);
  combat.events.push({ type: 'turn', amount: combat.turn });
}
