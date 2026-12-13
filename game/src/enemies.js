// The drowned things of the bell tower, and what they mean to do next.
//
// Every enemy telegraphs its next move as an intent the player can plan
// around. Most follow a readable cycle of moves; the elites and the boss
// override with `planIntent` for charge-ups, summons and a second phase.
//
// Move kinds the combat engine understands:
//   attack {dmg, hits}   defend {block}   buff {strength, all}
//   debuff {apply:{dimmed|cracked|ember}}  attackDebuff {dmg, apply}
//   summon {summon}       charge {}        bigAttack {dmg}

export const ENEMIES = {
  'drowned-bell': {
    name: 'Drowned Bell', hp: [40, 46], art: 'bell', scale: 1,
    flavor: 'It tolls for a congregation of fish.',
    cycle: [
      { kind: 'attack', dmg: 7 },
      { kind: 'defend', block: 8 },
      { kind: 'buff', strength: 1 },
      { kind: 'attack', dmg: 9 },
    ],
  },
  'eel-knight': {
    name: 'Eel-Knight', hp: [36, 42], art: 'eel', scale: 1,
    flavor: 'Sworn to a king who drowned first.',
    cycle: [
      { kind: 'attack', dmg: 3, hits: 2 },
      { kind: 'attack', dmg: 9 },
      { kind: 'defend', block: 6 },
    ],
  },
  'moth-priest': {
    name: 'Moth-Priest', hp: [32, 38], art: 'moth', scale: 0.92,
    flavor: 'It preaches to the lantern light.',
    cycle: [
      { kind: 'attack', dmg: 6 },
      { kind: 'buff', strength: 1, all: true },
      { kind: 'debuff', apply: { dimmed: 2 } },
      { kind: 'attack', dmg: 7 },
    ],
  },
  'barnacle-brute': {
    name: 'Barnacle Brute', hp: [56, 64], art: 'brute', scale: 1.12,
    flavor: 'Mostly shell. The rest is temper.',
    cycle: [
      { kind: 'attack', dmg: 12 },
      { kind: 'defend', block: 10 },
      { kind: 'attack', dmg: 8 },
      { kind: 'attack', dmg: 14 },
    ],
  },
  'gutter-crab': {
    name: 'Gutter Crab', hp: [28, 34], art: 'crab', scale: 0.88,
    flavor: 'It guards a drain like a gate.',
    cycle: [
      { kind: 'attack', dmg: 5 },
      { kind: 'defend', block: 9 },
      { kind: 'attack', dmg: 8 },
    ],
  },
  'lantern-wraith': {
    name: 'Lantern Wraith', hp: [34, 40], art: 'wraith', scale: 1,
    flavor: 'A keeper who stayed too long.',
    cycle: [
      { kind: 'debuff', apply: { cracked: 2 } },
      { kind: 'attack', dmg: 8 },
      { kind: 'attackDebuff', dmg: 5, apply: { ember: 2 } },
    ],
  },
  'choir-husk': {
    name: 'Choir Husk', hp: [42, 48], art: 'husk', scale: 1,
    flavor: 'Still singing. Nobody taught it the words.',
    cycle: [
      { kind: 'attack', dmg: 6, hits: 2 },
      { kind: 'buff', strength: 2 },
      { kind: 'attack', dmg: 10 },
    ],
  },
  'tide-serpent': {
    name: 'Tide Serpent', hp: [50, 58], art: 'serpent', scale: 1.1,
    flavor: 'The flood, given a spine.',
    cycle: [
      { kind: 'attack', dmg: 10 },
      { kind: 'attackDebuff', dmg: 6, apply: { ember: 3 } },
      { kind: 'defend', block: 8 },
    ],
  },
  'rust-golem': {
    name: 'Rust Golem', hp: [68, 76], art: 'golem', scale: 1.18,
    flavor: 'Slow as the tide going out. Then it arrives.',
    cycle: [
      { kind: 'defend', block: 14 },
      { kind: 'attack', dmg: 15 },
      { kind: 'defend', block: 14 },
      { kind: 'attack', dmg: 18 },
    ],
  },
  'bell-acolyte': {
    name: 'Bell Acolyte', hp: [26, 32], art: 'acolyte', scale: 0.9,
    flavor: 'Small bell, loud opinions.',
    cycle: [
      { kind: 'attack', dmg: 6 },
      { kind: 'buff', strength: 1, all: true },
      { kind: 'attack', dmg: 7 },
    ],
  },

  // ---- elites ------------------------------------------------------------
  'tollkeeper': {
    name: 'The Tollkeeper', hp: [102, 110], art: 'tollkeeper', scale: 1.45, elite: true,
    flavor: 'Every crossing is paid for. In advance.',
    planIntent(e) {
      const step = e.turns % 4;
      if (step === 0) return { kind: 'attack', dmg: 10 };
      if (step === 1) return { kind: 'defendBuff', block: 12, strength: 1 };
      if (step === 2) return { kind: 'charge', label: 'CHARGING' };
      return { kind: 'bigAttack', dmg: 24, label: 'THE TOLL' };
    },
  },
  'sister-deep': {
    name: 'Sister of the Deep', hp: [92, 100], art: 'sister', scale: 1.4, elite: true,
    flavor: 'She collects keepers the way moths collect light.',
    planIntent(e, combat) {
      const allies = combat.enemies.filter((x) => x.hp > 0 && x.uid !== e.uid).length;
      if (e.turns === 0 && allies === 0) return { kind: 'summon', summon: 'moth-priest', label: 'CALLS' };
      const step = e.turns % 3;
      if (step === 0) return { kind: 'attack', dmg: 7, hits: 2 };
      if (step === 1) return { kind: 'debuff', apply: { dimmed: 2, cracked: 1 } };
      return { kind: 'attack', dmg: 13 };
    },
  },

  // ---- the boss ----------------------------------------------------------
  'mother-bells': {
    name: 'Mother of Bells', hp: [168, 168], art: 'mother', scale: 1.9, boss: true,
    flavor: 'The first bell. The last sound the tower makes.',
    planIntent(e, combat) {
      const enraged = e.hp <= e.maxHp / 2;
      const allies = combat.enemies.filter((x) => x.hp > 0 && x.uid !== e.uid).length;
      if (enraged && !e.phase2) {
        e.phase2 = true;
        return { kind: 'summon', summon: 'drowned-bell', label: 'SHE TOLLS' };
      }
      const cycle = enraged
        ? [
            { kind: 'attack', dmg: 9, hits: 2 },
            { kind: 'charge', label: 'CHARGING' },
            { kind: 'bigAttack', dmg: 30, label: 'FINAL TOLL' },
            { kind: 'debuff', apply: { dimmed: 2, ember: 3 } },
          ]
        : [
            { kind: 'attack', dmg: 12 },
            { kind: 'defendBuff', block: 16, strength: 1 },
            { kind: 'attack', dmg: 8, hits: 2 },
            { kind: 'charge', label: 'CHARGING' },
            { kind: 'bigAttack', dmg: 24, label: 'FINAL TOLL' },
          ];
      if (!enraged && e.turns === 1 && allies === 0) {
        return { kind: 'summon', summon: 'bell-acolyte', label: 'CALLS' };
      }
      return cycle[e.turns % cycle.length];
    },
  },
};

// Encounter tables by how deep into the tower the keeper has climbed.
export const ENCOUNTERS = {
  early: [
    ['gutter-crab', 'gutter-crab'],
    ['drowned-bell'],
    ['eel-knight', 'bell-acolyte'],
    ['moth-priest', 'gutter-crab'],
  ],
  mid: [
    ['eel-knight', 'drowned-bell'],
    ['lantern-wraith', 'choir-husk'],
    ['barnacle-brute', 'bell-acolyte'],
    ['moth-priest', 'eel-knight', 'gutter-crab'],
    ['tide-serpent'],
  ],
  late: [
    ['rust-golem', 'bell-acolyte'],
    ['choir-husk', 'lantern-wraith', 'moth-priest'],
    ['tide-serpent', 'eel-knight'],
    ['barnacle-brute', 'drowned-bell'],
  ],
  elite: [['tollkeeper'], ['sister-deep']],
  boss: [['mother-bells']],
};

export function intentLabel(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack':
    case 'attackDebuff':
      return intent.hits > 1 ? `ATK ${intent.dmg}×${intent.hits}` : `ATK ${intent.dmg}`;
    case 'bigAttack': return `${intent.label ?? 'ATK'} ${intent.dmg}`;
    case 'defend': return `DEF ${intent.block}`;
    case 'defendBuff': return `DEF ${intent.block} +PWR`;
    case 'buff': return intent.all ? 'BUFF ALL' : 'BUFF';
    case 'debuff': return 'HEX';
    case 'summon': return intent.label ?? 'CALLS';
    case 'charge': return intent.label ?? 'CHARGING';
    default: return intent.kind.toUpperCase();
  }
}

export function intentClass(intent) {
  if (!intent) return '';
  if (intent.kind === 'attack' || intent.kind === 'attackDebuff' || intent.kind === 'bigAttack') return 'intent-attack';
  if (intent.kind === 'charge') return 'intent-charge';
  if (intent.kind === 'debuff') return 'intent-hex';
  return 'intent-calm';
}
