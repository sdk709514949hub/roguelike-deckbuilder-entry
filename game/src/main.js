// Ashen Sigils — game flow. Owns the run state, routes between screens
// (title, map, combat, shop, rest, event, victory, defeat), choreographs
// the enemy phase one drowned thing at a time, and turns combat events
// into floating numbers and sound. Rendering lives in render.js, rules in
// combat.js; this file is the conductor.

import { STARTER_DECK, cardDef, poolByRarity } from './cards.js';
import { ENCOUNTERS } from './enemies.js';
import { RELICS, relicIds } from './relics.js';
import { generateMap, nodeById, reachableNodes } from './map.js';
import { makeRng, pick, pickWeighted, randInt, shuffle } from './rng.js';
import {
  startCombat, playCard, beginEnemyPhase, enemyAct, beginPlayerTurn, livingEnemies,
} from './combat.js';
import * as view from './render.js';
import { sfx, setMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const S = {
  screen: 'title',
  run: null,
  combat: null,
  overlay: null, // reward | deck | pile | help | picker
  pileView: null,
  picker: null,
  targeting: null,
  busy: false,
  banner: null,
  reward: null,
  shop: null,
  event: null,
  muted: false,
  endHandled: false,
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ------------------------------------------------------------------ run ---
function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    hp: 75,
    maxHp: 75,
    gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [],
    map: generateMap(rng),
    pos: null,
    floor: 0,
    removals: 0,
    phoenixUsed: false,
    stats: { kills: 0, turns: 0 },
  };
}

function grantRelic(id) {
  if (!id || S.run.relics.includes(id)) return;
  S.run.relics.push(id);
  if (id === 'iron-lantern') {
    S.run.maxHp += 10;
    S.run.hp = Math.min(S.run.maxHp, S.run.hp + 10);
  }
}

function randomRelic() {
  const unowned = relicIds().filter((id) => !S.run.relics.includes(id));
  return unowned.length ? pick(S.run.rng, unowned) : null;
}

function rollRewardCard(elite = false) {
  const rarity = pickWeighted(S.run.rng, elite
    ? [['common', 38], ['uncommon', 42], ['rare', 20]]
    : [['common', 60], ['uncommon', 32], ['rare', 8]]);
  return pick(S.run.rng, poolByRarity(rarity));
}

function rollCardChoices(count, elite = false) {
  const chosen = new Set();
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 60) {
    const id = rollRewardCard(elite);
    if (chosen.has(id)) continue;
    chosen.add(id);
    out.push({ id, up: false });
  }
  return out;
}

// -------------------------------------------------------------- screens ---
function render() {
  const screenEl = document.getElementById('screen');
  let html = '';
  switch (S.screen) {
    case 'title': html = view.titleHtml(S); break;
    case 'map': html = view.mapHtml(S); break;
    case 'combat': html = view.combatHtml(S); break;
    case 'shop': html = view.shopHtml(S); break;
    case 'rest': html = view.restHtml(S); break;
    case 'event': html = view.eventHtml(S); break;
    case 'victory': html = view.endHtml(S, true); break;
    case 'defeat': html = view.endHtml(S, false); break;
    default: html = view.titleHtml(S);
  }
  if (S.overlay === 'reward' && S.reward) html += view.rewardHtml(S);
  if (S.overlay === 'help') html += view.helpHtml();
  if (S.overlay === 'deck') html += view.deckOverlayHtml(S, 'Your sigil ring', sortedDeck(S.run.deck));
  if (S.overlay === 'pile' && S.pileView) {
    html += view.deckOverlayHtml(S, S.pileView.title, sortedDeck(S.pileView.cards));
  }
  if (S.overlay === 'picker' && S.picker) {
    const title = S.picker.mode === 'upgrade' ? 'Choose a sigil to re-ink' : 'Choose a sigil to tear out';
    html += view.deckOverlayHtml(S, title, S.run.deck, `picker-${S.picker.mode}`);
  }
  screenEl.innerHTML = html;
}

function sortedDeck(cards) {
  const order = { rare: 0, uncommon: 1, common: 2, basic: 3 };
  return cards.slice().sort((a, b) =>
    (order[cardDef(a.id).rarity] - order[cardDef(b.id).rarity]) ||
    cardDef(a.id).name.localeCompare(cardDef(b.id).name));
}

// ------------------------------------------------------------------- fx ---
function stageScale() {
  const rect = document.getElementById('stage').getBoundingClientRect();
  return rect.width / 1280;
}

function floatText(targetEl, text, cls) {
  if (!targetEl) return;
  const stage = document.getElementById('stage').getBoundingClientRect();
  const rect = targetEl.getBoundingClientRect();
  const scale = stageScale();
  const el = document.createElement('div');
  el.className = `fx-float ${cls}`;
  el.textContent = text;
  el.style.left = `${(rect.left - stage.left) / scale + rect.width / scale / 2 + (Math.random() * 44 - 22)}px`;
  el.style.top = `${(rect.top - stage.top) / scale + rect.height / scale * 0.28}px`;
  document.getElementById('fx').appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

function elementFor(uid) {
  if (uid === 'player') return document.getElementById('player-figure');
  return document.querySelector(`.enemy[data-uid="${uid}"]`);
}

function drainFx() {
  if (!S.combat) return;
  const events = S.combat.events.splice(0);
  for (const ev of events) {
    const el = ev.uid !== undefined ? elementFor(ev.uid) : null;
    switch (ev.type) {
      case 'play': sfx.cardPlay(); break;
      case 'damage':
        if (ev.amount > 0) {
          floatText(el, `-${ev.amount}`, ev.uid === 'player' ? 'fx-hurt' : 'fx-damage');
          if (el) { el.classList.remove('hit-shake'); void el.offsetWidth; el.classList.add('hit-shake'); }
          if (ev.amount >= 15) sfx.bigHit(); else sfx.hit();
        } else if (ev.blocked > 0) {
          floatText(el, 'Warded', 'fx-ward');
          sfx.block();
        }
        break;
      case 'block':
        floatText(el, `+${ev.amount} Ward`, 'fx-ward');
        sfx.block();
        break;
      case 'emberTick':
        floatText(el, `-${ev.amount} Ember`, 'fx-ember');
        sfx.ember();
        break;
      case 'status':
        floatText(el, `${ev.status === 'strength' ? 'Kindled' : ev.status[0].toUpperCase() + ev.status.slice(1)} +${ev.amount}`, 'fx-status');
        break;
      case 'heal':
        floatText(el, `+${ev.amount}`, 'fx-heal');
        sfx.heal();
        break;
      case 'death': sfx.death(); break;
      case 'revive':
        floatText(el, 'The sigil flares!', 'fx-heal');
        sfx.heal();
        break;
      case 'charge':
        floatText(el, 'CHARGING…', 'fx-charge');
        sfx.bell();
        break;
      case 'summon':
        floatText(el, 'It answers the toll!', 'fx-status');
        sfx.bell();
        break;
      case 'power': sfx.turn(); break;
      default: break;
    }
  }
}

// --------------------------------------------------------------- combat ---
function pickEncounter(node) {
  if (node.type === 'boss') return { kinds: ENCOUNTERS.boss[0], kind: 'boss' };
  if (node.type === 'elite') return { kinds: pick(S.run.rng, ENCOUNTERS.elite), kind: 'elite' };
  const table = node.row <= 2 ? ENCOUNTERS.early : node.row <= 5 ? ENCOUNTERS.mid : ENCOUNTERS.late;
  return { kinds: pick(S.run.rng, table), kind: 'battle' };
}

function beginBattle(node) {
  const { kinds, kind } = pickEncounter(node);
  S.combat = startCombat(S.run, kinds, kind);
  S.endHandled = false;
  S.targeting = null;
  S.screen = 'combat';
  S.banner = kind === 'boss' ? 'The Mother of Bells' : kind === 'elite' ? 'An elite guards this floor' : null;
  render();
  drainFx();
  if (kind === 'boss') sfx.bell();
  if (S.banner) setTimeout(() => { S.banner = null; render(); }, 1600);
}

function onCardClick(index) {
  if (S.busy || S.overlay || !S.combat || S.combat.over) return;
  const inst = S.combat.hand[index];
  if (!inst) return;
  const card = cardDef(inst.id, inst.up);
  if (card.cost > S.combat.energy) return;
  if (S.targeting === index) {
    S.targeting = null;
    render();
    return;
  }
  if (card.target === 'enemy' && livingEnemies(S.combat).length > 1) {
    S.targeting = index;
    render();
    return;
  }
  doPlay(index, livingEnemies(S.combat)[0]?.uid ?? null);
}

function doPlay(index, targetUid) {
  if (playCard(S.run, S.combat, index, targetUid)) {
    S.targeting = null;
    render();
    drainFx();
    checkCombatEnd();
  }
}

async function endTurn() {
  if (S.busy || S.overlay || !S.combat || S.combat.over) return;
  S.busy = true;
  S.targeting = null;
  beginEnemyPhase(S.combat);
  render();
  await wait(380);
  for (const enemy of S.combat.enemies.slice()) {
    if (S.combat.over) break;
    if (enemy.hp <= 0) continue;
    enemyAct(S.run, S.combat, enemy);
    render();
    drainFx();
    await wait(560);
  }
  if (!S.combat.over) {
    S.combat.enemies = S.combat.enemies.filter((e) => e.hp > 0);
    beginPlayerTurn(S.run, S.combat);
    S.banner = `Turn ${S.combat.turn}`;
    render();
    drainFx();
    sfx.turn();
    setTimeout(() => { if (S.banner) { S.banner = null; render(); } }, 850);
  }
  S.busy = false;
  render();
  checkCombatEnd();
}

function checkCombatEnd() {
  if (!S.combat || !S.combat.over || S.endHandled) return;
  S.endHandled = true;
  const won = S.combat.over === 'won';
  const kind = S.combat.kind;
  setTimeout(() => {
    if (!won) {
      S.screen = 'defeat';
      sfx.defeat();
      render();
      return;
    }
    if (kind === 'boss') {
      S.screen = 'victory';
      sfx.victory();
      render();
      return;
    }
    // Battle spoils: gold now, a sigil if the keeper wants one.
    let gold = kind === 'elite' ? randInt(S.run.rng, 35, 50) : randInt(S.run.rng, 18, 30);
    if (S.run.relics.includes('drowned-coin')) gold = Math.floor(gold * 1.5);
    S.run.gold += gold;
    if (S.run.relics.includes('salt-charm')) {
      S.run.hp = Math.min(S.run.maxHp, S.run.hp + 6);
    }
    const relic = kind === 'elite' ? randomRelic() : null;
    if (relic) grantRelic(relic);
    S.reward = {
      title: kind === 'elite' ? 'Elite Felled' : 'Victory',
      gold,
      cards: rollCardChoices(3, kind === 'elite'),
      relic,
    };
    S.overlay = 'reward';
    sfx.coin();
    render();
  }, 950);
}

// ---------------------------------------------------------------- nodes ---
function enterNode(id) {
  const node = nodeById(S.run.map, id);
  if (!node || !reachableNodes(S.run.map, S.run.pos).includes(id)) return;
  S.run.pos = id;
  S.run.floor = node.row + 1;
  node.visited = true;
  switch (node.type) {
    case 'battle':
    case 'elite':
    case 'boss':
      beginBattle(node);
      break;
    case 'rest':
      S.screen = 'rest';
      render();
      break;
    case 'shop':
      S.shop = generateShop();
      S.screen = 'shop';
      render();
      break;
    case 'event':
      S.event = generateEvent();
      S.screen = 'event';
      render();
      break;
    case 'treasure': {
      const gold = randInt(S.run.rng, 40, 60);
      const relic = randomRelic();
      S.run.gold += gold;
      if (relic) grantRelic(relic);
      S.reward = { title: 'Treasure Vault', gold, cards: [], relic };
      S.screen = 'map';
      S.overlay = 'reward';
      sfx.coin();
      render();
      break;
    }
    default:
      S.screen = 'map';
      render();
  }
}

function generateShop() {
  const discount = S.run.relics.includes('merchants-scale') ? 0.75 : 1;
  const priceFor = (rarity) => {
    const base = rarity === 'rare' ? randInt(S.run.rng, 140, 175)
      : rarity === 'uncommon' ? randInt(S.run.rng, 68, 92)
      : randInt(S.run.rng, 42, 60);
    return Math.floor(base * discount);
  };
  const cards = rollCardChoices(3).map((inst) => ({
    inst, price: priceFor(cardDef(inst.id).rarity), sold: false,
  }));
  const relics = [];
  const unowned = shuffle(S.run.rng, relicIds().filter((id) => !S.run.relics.includes(id)));
  for (const id of unowned.slice(0, 2)) {
    relics.push({ id, price: Math.floor(randInt(S.run.rng, 145, 185) * discount), sold: false });
  }
  return { cards, relics, removePrice: Math.floor((75 + S.run.removals * 25) * discount) };
}

function generateEvent() {
  const which = pick(S.run.rng, ['shrine', 'gambler', 'library']);
  if (which === 'shrine') {
    return {
      title: 'The Sunken Shrine',
      text: 'A shrine to whatever the tower worshipped before the water. The offering bowl is full of rain that falls upward.',
      result: null,
      choices: [
        { label: 'Pray', detail: `Heal ${Math.floor(S.run.maxHp * 0.25)} health.`, run() {
          const healed = Math.min(S.run.maxHp - S.run.hp, Math.floor(S.run.maxHp * 0.25));
          S.run.hp += healed;
          sfx.heal();
          return `The rain falls upward through you. +${healed} health.`;
        } },
        { label: 'Offer blood', detail: 'Lose 8 health. Gain a relic.', disabled: S.run.hp <= 8, run() {
          S.run.hp -= 8;
          const relic = randomRelic();
          if (relic) grantRelic(relic);
          return relic
            ? `The bowl accepts. You take the ${RELICS[relic].name}.`
            : 'The bowl accepts, and gives nothing back.';
        } },
        { label: 'Leave it be', detail: 'Some bowls are traps.', run: () => 'You climb on, dry and unblessed.' },
      ],
    };
  }
  if (which === 'gambler') {
    return {
      title: 'The Eel Gambler',
      text: 'An eel in a waistcoat deals cards with its tail. "Double or drown, keeper. The house always swims."',
      result: null,
      choices: [
        { label: 'Bet 50 gold', detail: 'Win 130 gold, or lose the stake.', disabled: S.run.gold < 50, run() {
          if (S.run.rng() < 0.5) {
            S.run.gold += 80;
            sfx.coin();
            return 'The eel sighs through its gills and pays out 130 gold.';
          }
          S.run.gold -= 50;
          return 'The eel smiles with too many teeth. Your 50 gold is gone.';
        } },
        { label: 'Buy a mystery sigil', detail: '40 gold for a random uncommon card.', disabled: S.run.gold < 40, run() {
          S.run.gold -= 40;
          const id = pick(S.run.rng, poolByRarity('uncommon'));
          S.run.deck.push({ id, up: false });
          return `The eel slides you a sigil: ${cardDef(id).name}.`;
        } },
        { label: 'Decline', detail: 'Keep your gold dry.', run: () => '"Coward," the eel says, almost fondly.' },
      ],
    };
  }
  return {
    title: 'The Flooded Library',
    text: 'Shelves of ledgers under green water. One page, impossibly, is dry — and it is about you.',
    result: null,
    choices: [
      { label: 'Study the page', detail: 'Upgrade a random card.', run() {
        const plain = S.run.deck.filter((c) => !c.up);
        if (!plain.length) {
          S.run.hp = Math.min(S.run.maxHp, S.run.hp + 10);
          return 'Every sigil already shines. The page mends you instead: +10 health.';
        }
        const card = pick(S.run.rng, plain);
        card.up = true;
        return `You re-ink ${cardDef(card.id).name} in a steadier hand. It is upgraded.`;
      } },
      { label: 'Tear out a page', detail: 'Remove a card from your deck.', run() {
        S.picker = { mode: 'remove', returnTo: 'event' };
        S.overlay = 'picker';
        return 'The page comes away like a held breath.';
      } },
      { label: 'Leave', detail: 'Do not read about yourself.', run: () => 'You climb on, unread.' },
    ],
  };
}

// --------------------------------------------------------------- actions --
function closeReward() {
  S.reward = null;
  S.overlay = null;
  S.combat = null;
  S.screen = 'map';
  render();
}

const ACTIONS = {
  start() {
    S.screen = 'map';
    render();
  },
  again() {
    S.run = newRun(Math.floor(Math.random() * 1e9));
    S.combat = null;
    S.overlay = null;
    S.screen = 'map';
    render();
  },
  help() { S.overlay = 'help'; render(); },
  mute() {
    S.muted = !S.muted;
    setMuted(S.muted);
    render();
  },
  deck() { S.overlay = 'deck'; render(); },
  pile(el) {
    if (!S.combat) return;
    const which = el.dataset.pile;
    const piles = {
      draw: ['Draw pile', S.combat.drawPile],
      discard: ['Discard pile', S.combat.discardPile],
      exhaust: ['Exhausted this battle', S.combat.exhaustPile],
    };
    const [title, cards] = piles[which];
    S.pileView = { title, cards };
    S.overlay = 'pile';
    render();
  },
  'close-overlay'() {
    if (S.overlay === 'picker' && S.picker?.returnTo === 'event') {
      // Backing out of the library page still leaves the event behind.
      S.picker = null;
      S.overlay = null;
      S.screen = 'map';
      render();
      return;
    }
    S.overlay = null;
    S.picker = null;
    render();
  },
  card(el) { onCardClick(Number(el.dataset.i)); },
  enemy(el) {
    if (S.targeting === null || S.busy) return;
    doPlay(S.targeting, Number(el.dataset.uid));
  },
  'end-turn'() { endTurn(); },
  node(el) { enterNode(Number(el.dataset.id)); },
  'reward-card'(el) {
    const inst = S.reward.cards[Number(el.dataset.i)];
    if (inst) S.run.deck.push(inst);
    closeReward();
  },
  'reward-skip'() { closeReward(); },
  leave() {
    S.shop = null;
    S.event = null;
    S.screen = 'map';
    render();
  },
  'rest-heal'() {
    const healed = Math.min(S.run.maxHp - S.run.hp, Math.floor(S.run.maxHp * 0.3));
    S.run.hp += healed;
    sfx.heal();
    S.screen = 'map';
    render();
  },
  'rest-upgrade'() {
    S.picker = { mode: 'upgrade', returnTo: 'map' };
    S.overlay = 'picker';
    render();
  },
  'shop-card'(el) {
    const offer = S.shop.cards[Number(el.dataset.i)];
    if (!offer || offer.sold || S.run.gold < offer.price) return;
    S.run.gold -= offer.price;
    offer.sold = true;
    S.run.deck.push(offer.inst);
    sfx.coin();
    render();
  },
  'shop-relic'(el) {
    const offer = S.shop.relics[Number(el.dataset.i)];
    if (!offer || offer.sold || S.run.gold < offer.price) return;
    S.run.gold -= offer.price;
    offer.sold = true;
    grantRelic(offer.id);
    sfx.coin();
    render();
  },
  'shop-remove'() {
    if (S.run.gold < S.shop.removePrice) return;
    S.picker = { mode: 'remove', returnTo: 'shop' };
    S.overlay = 'picker';
    render();
  },
  'picker-upgrade'(el) {
    const inst = S.run.deck[Number(el.dataset.i)];
    if (!inst || inst.up) return;
    inst.up = true;
    S.picker = null;
    S.overlay = null;
    S.screen = 'map';
    sfx.turn();
    render();
  },
  'picker-remove'(el) {
    const index = Number(el.dataset.i);
    if (!S.run.deck[index]) return;
    const returnTo = S.picker.returnTo;
    S.run.deck.splice(index, 1);
    S.picker = null;
    S.overlay = null;
    if (returnTo === 'shop') {
      S.run.gold -= S.shop.removePrice;
      S.run.removals += 1;
      S.shop.removePrice = Math.floor((75 + S.run.removals * 25) *
        (S.run.relics.includes('merchants-scale') ? 0.75 : 1));
      sfx.coin();
      render();
    } else {
      S.event = null;
      S.screen = 'map';
      render();
    }
  },
  'event-choice'(el) {
    const choice = S.event.choices[Number(el.dataset.i)];
    if (!choice || choice.disabled) return;
    S.event.result = choice.run();
    render();
  },
};

document.getElementById('stage').addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) {
    if (S.targeting !== null) { S.targeting = null; render(); }
    return;
  }
  const action = ACTIONS[el.dataset.action];
  if (action) action(el);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (S.targeting !== null) { S.targeting = null; render(); }
    else if (S.overlay && S.overlay !== 'reward') ACTIONS['close-overlay']();
    return;
  }
  if (S.screen !== 'combat' || S.overlay) return;
  if (event.key === ' ' || event.key === 'e' || event.key === 'E') {
    event.preventDefault();
    endTurn();
  } else if (/^[1-9]$/.test(event.key)) {
    onCardClick(Number(event.key) - 1);
  }
});

// ------------------------------------------------------------ shot mode ---
// Deterministic mid-run states for screenshots: real game state, rendered
// by the game's own code, rich enough to show the whole loop at a glance.
function richRun() {
  const run = newRun(1);
  run.hp = 52;
  run.gold = 137;
  run.deck = [
    'spark-strike', 'spark-strike', 'spark-strike', 'ward-sigil', 'ward-sigil',
    'lantern-swing', 'twin-sparks', 'cinder-fan', 'read-tide', 'flare-up',
    'ember-rain', 'tidewall', 'kindling', 'ember-heart', 'echoing-toll', 'grand-toll',
  ].map((id) => ({ id, up: id === 'ward-sigil' }));
  run.relics = ['brass-wick', 'ember-jar', 'tide-pearl', 'keepers-oath'];
  return run;
}

function rigHand(combat, ids) {
  combat.hand = ids.map((entry) => {
    const up = entry.endsWith('+');
    return { uid: Math.floor(Math.random() * 1e9), id: up ? entry.slice(0, -1) : entry, up };
  });
}

function shotCombat() {
  S.run = richRun();
  S.run.floor = 5;
  S.combat = startCombat(S.run, ['eel-knight', 'drowned-bell', 'moth-priest'], 'battle');
  const c = S.combat;
  c.turn = 3;
  c.energy = 3;
  c.playerBlock = 9;
  c.playerStatuses.strength = 1;
  c.powers.emberHeart = 2;
  c.powersActive = [{ id: 'ember-heart', up: false }];
  const [eel, bell, moth] = c.enemies;
  eel.hp -= 9; eel.statuses.ember = 3;
  eel.intent = { kind: 'attack', dmg: 4, hits: 2 };
  bell.block = 8; bell.statuses.cracked = 2; bell.statuses.ember = 2;
  bell.intent = { kind: 'attack', dmg: 9 };
  moth.statuses.strength = 1;
  moth.intent = { kind: 'buff', strength: 1, all: true };
  rigHand(c, ['grand-toll', 'twin-sparks', 'ward-sigil+', 'flare-up', 'read-tide']);
  c.drawPile = c.drawPile.slice(0, 8);
  c.discardPile = [
    { uid: 1, id: 'spark-strike', up: false },
    { uid: 2, id: 'cinder-fan', up: false },
    { uid: 3, id: 'ward-sigil', up: false },
  ];
  c.exhaustPile = [{ uid: 4, id: 'lantern-oil', up: false }];
  S.screen = 'combat';
}

function shotMap() {
  S.run = richRun();
  const map = S.run.map;
  // Walk a plausible path up the first four floors.
  let node = map.rows[0][0];
  node.visited = true;
  for (let row = 1; row <= 3; row++) {
    const nextId = node.next[Math.min(1, node.next.length - 1)];
    node = nodeById(map, nextId);
    node.visited = true;
  }
  S.run.pos = node.id;
  S.run.floor = 4;
  S.screen = 'map';
}

function shotReward() {
  shotCombat();
  S.reward = {
    title: 'Elite Felled',
    gold: 44,
    cards: [
      { id: 'whitefire-nova', up: false },
      { id: 'pyre', up: false },
      { id: 'echoing-toll', up: false },
    ],
    relic: 'glass-eel',
  };
  S.overlay = 'reward';
}

function shotBoss() {
  S.run = richRun();
  S.run.hp = 41;
  S.run.maxHp = 80;
  S.run.gold = 203;
  S.run.floor = 9;
  S.run.relics = ['brass-wick', 'ember-jar', 'salt-charm', 'keepers-oath', 'bell-fragment'];
  S.combat = startCombat(S.run, ['mother-bells', 'drowned-bell'], 'boss');
  const c = S.combat;
  c.turn = 6;
  c.energy = 3;
  c.playerBlock = 14;
  c.playerStatuses.strength = 2;
  c.powers.pyre = 2;
  c.powers.stance = 4;
  c.powersActive = [{ id: 'pyre', up: false }, { id: 'keepers-stance', up: false }];
  const [mother, bell] = c.enemies;
  mother.hp = 121;
  mother.phase2 = true;
  mother.statuses.ember = 5;
  mother.statuses.strength = 2;
  mother.intent = { kind: 'bigAttack', dmg: 30, label: 'FINAL TOLL' };
  bell.hp = 30;
  bell.statuses.ember = 4;
  bell.intent = { kind: 'attack', dmg: 9 };
  rigHand(c, ['whitefire-nova', 'shatter-ward', 'tidewall', 'twin-sparks', 'lantern-oil']);
  c.drawPile = c.drawPile.slice(0, 9);
  c.discardPile = [
    { uid: 1, id: 'spark-strike', up: false },
    { uid: 2, id: 'ember-rain', up: false },
    { uid: 3, id: 'ward-sigil', up: true },
    { uid: 4, id: 'read-tide', up: false },
  ];
  S.screen = 'combat';
}

// ----------------------------------------------------------------- boot ---
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  document.getElementById('stage').style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener('resize', fitStage);

const seedParam = Number(params.get('seed'));
S.run = newRun(Number.isFinite(seedParam) && seedParam > 0 ? seedParam : Math.floor(Math.random() * 1e9));

const shot = params.get('shot');
if (shot === 'combat') shotCombat();
else if (shot === 'map') shotMap();
else if (shot === 'reward') shotReward();
else if (shot === 'boss') shotBoss();

fitStage();
render();

// A handle for headless testing and curious keepers.
window.ASHEN = { S, enterNode, endTurn, onCardClick };
