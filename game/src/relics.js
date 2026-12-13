// Relics: passive keepsakes the keeper fishes out of the flood. Each one is
// a small rule that bends a run — the engine checks for them by id at the
// moment they matter (combat start, battle end, shop prices, death).

export const RELICS = {
  'brass-wick': {
    name: 'Brass Wick', art: 'wick',
    text: 'Start each battle with 1 extra energy.',
  },
  'ember-jar': {
    name: 'Ember Jar', art: 'jar',
    text: 'At the start of each battle, apply 2 Ember to ALL enemies.',
  },
  'salt-charm': {
    name: 'Salt Charm', art: 'salt',
    text: 'Heal 6 health after each battle.',
  },
  'tide-pearl': {
    name: 'Tide Pearl', art: 'pearl',
    text: 'Draw 2 extra cards on the first turn of each battle.',
  },
  'iron-lantern': {
    name: 'Iron Lantern', art: 'lantern',
    text: 'Gain 10 max health when picked up.',
  },
  'merchants-scale': {
    name: "Merchant's Scale", art: 'scale',
    text: 'Shop prices are 25% lower.',
  },
  'glass-eel': {
    name: 'Glass Eel', art: 'eel',
    text: 'Your first attack each battle deals 6 extra damage.',
  },
  'drowned-coin': {
    name: 'Drowned Coin', art: 'coin',
    text: 'Battles pay 50% more gold.',
  },
  'keepers-oath': {
    name: "Keeper's Oath", art: 'oath',
    text: 'Start each battle with 8 Ward.',
  },
  'phoenix-feather': {
    name: 'Phoenix Feather', art: 'feather',
    text: 'The first time you would die, return at half health instead.',
  },
  'bell-fragment': {
    name: 'Bell Fragment', art: 'bell',
    text: 'Gain 1 Kindled in elite and boss battles.',
  },
};

export function relicIds() {
  return Object.keys(RELICS);
}
