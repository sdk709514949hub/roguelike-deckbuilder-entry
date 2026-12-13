// The tower climb: a branching map of rooms from the flooded gate to the
// Mother of Bells. Eight floors of choices, a rest ledge before the top,
// and paths the keeper can read at a glance — every node shows what it is,
// and the road not taken stays visible.

import { pickWeighted, randInt } from './rng.js';

export const NODE_INFO = {
  battle: { label: 'Battle', glyph: 'sword' },
  elite: { label: 'Elite', glyph: 'skull' },
  rest: { label: 'Rest', glyph: 'flame' },
  shop: { label: 'Shop', glyph: 'coin' },
  event: { label: 'Event', glyph: 'question' },
  treasure: { label: 'Treasure', glyph: 'chest' },
  boss: { label: 'Mother of Bells', glyph: 'bell' },
};

const ROW_SIZES = [1, 3, 3, 4, 3, 4, 3, 1, 1]; // last two: rest ledge, boss

function rollNodeType(rng, row) {
  if (row === 0) return 'battle';
  if (row === ROW_SIZES.length - 2) return 'rest';
  if (row === ROW_SIZES.length - 1) return 'boss';
  return pickWeighted(rng, [
    ['battle', row >= 3 ? 40 : 52],
    ['elite', row >= 3 ? 14 : 0],
    ['rest', 12],
    ['shop', 10],
    ['event', 16],
    ['treasure', 6],
  ]);
}

export function generateMap(rng) {
  const rows = [];
  let nextId = 0;
  for (let row = 0; row < ROW_SIZES.length; row++) {
    const count = ROW_SIZES[row];
    const nodes = [];
    for (let col = 0; col < count; col++) {
      nodes.push({
        id: nextId++,
        row,
        col,
        type: rollNodeType(rng, row),
        // x in 0..1 across the tower, jittered so paths feel hand-drawn
        x: count === 1 ? 0.5 : (col + 0.5) / count + (rng() - 0.5) * 0.06,
        next: [],
        visited: false,
      });
    }
    rows.push(nodes);
  }

  // Guarantee the run offers a shop and a treasure somewhere in the middle.
  const middle = rows.slice(2, 7).flat();
  const ensure = (type) => {
    if (middle.some((n) => n.type === type)) return;
    const candidates = middle.filter((n) => n.type === 'battle' || n.type === 'event');
    if (candidates.length) candidates[randInt(rng, 0, candidates.length - 1)].type = type;
  };
  ensure('shop');
  ensure('treasure');

  // Wire paths upward: each node reaches its nearest neighbours above, and
  // every node above is reachable from somewhere below.
  for (let row = 0; row < rows.length - 1; row++) {
    const below = rows[row];
    const above = rows[row + 1];
    for (const node of below) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1].id);
    }
    for (const target of above) {
      const reached = below.some((n) => n.next.includes(target.id));
      if (!reached) {
        const nearest = below.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
    for (const node of below) node.next = [...new Set(node.next)];
  }

  return { rows, nodes: rows.flat() };
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id) ?? null;
}

// Which nodes the keeper may step to next: the first floor at the start,
// then whatever the current node connects to.
export function reachableNodes(map, posId) {
  if (posId === null || posId === undefined) return map.rows[0].map((n) => n.id);
  return nodeById(map, posId)?.next ?? [];
}
