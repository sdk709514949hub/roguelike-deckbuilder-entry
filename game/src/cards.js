// The sigil pool for Ashen Sigils: every card the lantern-keeper can carry.
//
// Cards are data. The combat engine reads these fields:
//   cost, type (attack | skill | power), rarity, target (enemy | all | self)
//   dmg/hits   attack damage (strength, Dimmed and Cracked apply)
//   block      Ward gained        blockNext  Ward gained next turn
//   ember      Ember stacks (burning damage over time, ignores Ward)
//   cracked    takes +50% attack damage    dimmed  deals 25% less
//   draw, energy, heal, strength (Kindled), exhaust
//   power      a named ongoing effect, value in `powerAmt`
//   special    a named one-off the engine resolves by hand
// `up` holds the upgraded (+) overrides; describeCard renders the text from
// the numbers so a card can never promise what it does not do.

export const CARDS = {
  // ---- the starting ring -------------------------------------------------
  'spark-strike': { name: 'Spark Strike', cost: 1, type: 'attack', rarity: 'basic', target: 'enemy', dmg: 6, art: 'sword', up: { dmg: 9 } },
  'ward-sigil': { name: 'Ward Sigil', cost: 1, type: 'skill', rarity: 'basic', target: 'self', block: 6, art: 'shield', up: { block: 9 } },
  'lantern-swing': { name: 'Lantern Swing', cost: 1, type: 'attack', rarity: 'basic', target: 'enemy', dmg: 7, ember: 1, art: 'lantern', up: { dmg: 10, ember: 2 } },

  // ---- common ------------------------------------------------------------
  'twin-sparks': { name: 'Twin Sparks', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', dmg: 4, hits: 2, art: 'spark', up: { dmg: 5 } },
  'cinder-fan': { name: 'Cinder Fan', cost: 1, type: 'attack', rarity: 'common', target: 'all', dmg: 5, ember: 1, art: 'fan', up: { dmg: 7 } },
  'brace-light': { name: 'Brace the Light', cost: 1, type: 'skill', rarity: 'common', target: 'self', block: 9, art: 'shield', up: { block: 12 } },
  'stoke': { name: 'Stoke', cost: 1, type: 'skill', rarity: 'common', target: 'self', energy: 2, art: 'flame', up: { cost: 0 } },
  'read-tide': { name: 'Read the Tide', cost: 1, type: 'skill', rarity: 'common', target: 'self', draw: 2, art: 'wave', up: { draw: 3 } },
  'oil-slick': { name: 'Oil Slick', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', cracked: 2, art: 'drop', up: { cracked: 3 } },
  'smother': { name: 'Smother', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', dimmed: 2, block: 4, art: 'smoke', up: { dimmed: 3, block: 6 } },
  'mirror-ward': { name: 'Mirror Ward', cost: 2, type: 'skill', rarity: 'common', target: 'enemy', block: 8, dmg: 8, art: 'mirror', up: { block: 11, dmg: 11 } },
  'heavy-toll': { name: 'Heavy Toll', cost: 2, type: 'attack', rarity: 'common', target: 'enemy', dmg: 14, art: 'bell', up: { dmg: 19 } },
  'ember-rain': { name: 'Ember Rain', cost: 2, type: 'attack', rarity: 'common', target: 'all', dmg: 4, ember: 3, art: 'rain', up: { ember: 4 } },
  'quick-flint': { name: 'Quick Flint', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', dmg: 3, draw: 1, art: 'flint', up: { dmg: 5 } },
  'second-wind': { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'common', target: 'self', heal: 5, exhaust: true, art: 'heart', up: { heal: 8 } },
  'ashen-ward': { name: 'Ashen Ward', cost: 1, type: 'skill', rarity: 'common', target: 'self', block: 4, blockNext: 4, art: 'shield', up: { block: 6, blockNext: 6 } },
  'flare-up': { name: 'Flare Up', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', dmg: 5, special: 'flare', specialAmt: 2, art: 'flare', up: { dmg: 7, specialAmt: 3 } },
  'bell-ringer': { name: 'Bell Ringer', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', dmg: 7, special: 'bellringer', specialAmt: 6, art: 'bell', up: { dmg: 9, specialAmt: 8 } },
  'wick-guard': { name: 'Wick Guard', cost: 1, type: 'skill', rarity: 'common', target: 'self', block: 5, draw: 1, art: 'shield', up: { block: 8 } },

  // ---- uncommon ----------------------------------------------------------
  'kindling': { name: 'Kindling', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', strength: 1, art: 'flame', up: { strength: 2 } },
  'pyre': { name: 'Pyre', cost: 2, type: 'power', rarity: 'uncommon', target: 'self', power: 'pyre', powerAmt: 2, art: 'pyre', up: { powerAmt: 3 } },
  'tidewall': { name: 'Tidewall', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', block: 14, art: 'wave', up: { block: 18 } },
  'shatter-ward': { name: 'Shatter Ward', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', special: 'shatter', art: 'shatter', up: { cost: 0 } },
  'ember-heart': { name: 'Ember Heart', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', power: 'emberHeart', powerAmt: 2, art: 'heart', up: { powerAmt: 3 } },
  'arc-sparks': { name: 'Arc of Sparks', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 10, special: 'arc', specialAmt: 5, art: 'arc', up: { dmg: 13, specialAmt: 7 } },
  'deep-breath': { name: 'Deep Breath', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', draw: 2, exhaust: true, art: 'wave', up: { draw: 3 } },
  'anchor-drop': { name: 'Anchor Drop', cost: 3, type: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 24, art: 'anchor', up: { dmg: 30 } },
  'lantern-oil': { name: 'Lantern Oil', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', energy: 1, exhaust: true, art: 'lantern', up: { draw: 1 } },
  'detonate': { name: 'Detonate', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', special: 'detonate', specialAmt: 3, art: 'burst', up: { specialAmt: 4 } },
  'echoing-toll': { name: 'Echoing Toll', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 9, cracked: 2, art: 'bell', up: { dmg: 12, cracked: 3 } },
  'keepers-stance': { name: "Keeper's Stance", cost: 2, type: 'power', rarity: 'uncommon', target: 'self', power: 'stance', powerAmt: 4, art: 'stance', up: { powerAmt: 6 } },
  'salt-cinder': { name: 'Salt and Cinder', cost: 1, type: 'attack', rarity: 'uncommon', target: 'all', dmg: 4, dimmed: 1, art: 'salt', up: { dmg: 6 } },

  // ---- rare --------------------------------------------------------------
  'whitefire-nova': { name: 'Whitefire Nova', cost: 3, type: 'attack', rarity: 'rare', target: 'all', dmg: 20, exhaust: true, art: 'nova', up: { dmg: 26 } },
  'everflame': { name: 'Everflame', cost: 2, type: 'power', rarity: 'rare', target: 'self', power: 'everflame', powerAmt: 1, art: 'flame', up: { cost: 1 } },
  'phoenix-sigil': { name: 'Phoenix Sigil', cost: 2, type: 'power', rarity: 'rare', target: 'self', power: 'phoenix', powerAmt: 1, art: 'phoenix', up: { cost: 1 } },
  'inferno-heart': { name: 'Inferno Heart', cost: 3, type: 'power', rarity: 'rare', target: 'self', power: 'inferno', powerAmt: 1, art: 'heart', up: { cost: 2 } },
  'grand-toll': { name: 'The Grand Toll', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', dmg: 16, ember: 4, cracked: 2, draw: 1, art: 'bell', up: { dmg: 20, ember: 5 } },
  'mirror-sea': { name: 'Mirror Sea', cost: 2, type: 'skill', rarity: 'rare', target: 'self', special: 'mirror', exhaust: true, art: 'mirror', up: { cost: 1 } },
};

export const STARTER_DECK = [
  'spark-strike', 'spark-strike', 'spark-strike', 'spark-strike', 'spark-strike',
  'ward-sigil', 'ward-sigil', 'ward-sigil', 'ward-sigil',
  'lantern-swing',
];

export function cardDef(id, upgraded = false) {
  const base = CARDS[id];
  if (!base) throw new Error(`unknown card ${id}`);
  if (!upgraded) return { id, ...base };
  return { id, ...base, ...(base.up ?? {}) };
}

export function cardName(id, upgraded = false) {
  return CARDS[id].name + (upgraded ? '+' : '');
}

const SPECIAL_TEXT = {
  flare: (c) => `Deal ${c.specialAmt} more for each Ember on the target.`,
  bellringer: (c) => `Deal ${c.specialAmt} more if it means to attack.`,
  shatter: () => 'Deal damage equal to your Ward.',
  arc: (c) => `${c.specialAmt} damage arcs to another enemy.`,
  detonate: (c) => `Deal ${c.specialAmt} damage per Ember on the target, then strip its Ember.`,
  mirror: () => 'Double your Ward.',
};

const POWER_TEXT = {
  pyre: (c) => `At the start of your turn, apply ${c.powerAmt} Ember to ALL enemies.`,
  emberHeart: (c) => `Whenever you apply Ember, gain ${c.powerAmt} Ward.`,
  stance: (c) => `At the start of your turn, gain ${c.powerAmt} Ward.`,
  everflame: () => 'Gain 1 extra energy every turn.',
  phoenix: () => 'The first time you would die, return at 30% health.',
  inferno: () => 'Ember burns twice as hot and never fades.',
};

// One description, built from the numbers the engine will use.
export function describeCard(id, upgraded = false) {
  const c = cardDef(id, upgraded);
  const parts = [];
  if (c.dmg) {
    const hits = c.hits ?? 1;
    const who = c.target === 'all' ? ' to ALL enemies' : '';
    parts.push(hits > 1 ? `Deal ${c.dmg} damage ${hits} times${who}.` : `Deal ${c.dmg} damage${who}.`);
  }
  if (c.special && SPECIAL_TEXT[c.special]) parts.push(SPECIAL_TEXT[c.special](c));
  if (c.block) parts.push(`Gain ${c.block} Ward.`);
  if (c.blockNext) parts.push(`Gain ${c.blockNext} Ward next turn.`);
  if (c.ember) parts.push(`Apply ${c.ember} Ember${c.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (c.cracked) parts.push(`Apply ${c.cracked} Cracked.`);
  if (c.dimmed) parts.push(`Apply ${c.dimmed} Dimmed${c.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (c.strength) parts.push(`Gain ${c.strength} Kindled.`);
  if (c.energy) parts.push(`Gain ${c.energy} energy.`);
  if (c.draw) parts.push(`Draw ${c.draw} card${c.draw > 1 ? 's' : ''}.`);
  if (c.heal) parts.push(`Heal ${c.heal} health.`);
  if (c.power && POWER_TEXT[c.power]) parts.push(POWER_TEXT[c.power](c));
  if (c.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export function poolByRarity(rarity) {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity === rarity);
}
