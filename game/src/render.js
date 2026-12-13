// Rendering for Ashen Sigils: hand-drawn SVG figures and icons (no image
// files, no emoji), and HTML builders for every screen. main.js owns the
// state and the clicks; this file only turns state into what the keeper
// sees — big numbers, legible intents, cards you can read at a glance.

import { cardDef, cardName, describeCard } from './cards.js';
import { RELICS } from './relics.js';
import { NODE_INFO, reachableNodes } from './map.js';
import { intentLabel, intentClass } from './enemies.js';

// ---------------------------------------------------------------- icons ---
const ICON_PATHS = {
  sword: '<path d="M66 10 L88 12 L86 34 L46 74 L28 56 Z"/><path d="M28 56 L14 70"/><path d="M20 62 L38 80"/>',
  shield: '<path d="M50 8 L82 18 V48 C82 72 68 86 50 94 C32 86 18 72 18 48 V18 Z"/><path d="M50 24 V78"/>',
  lantern: '<path d="M38 22 H62 M50 22 V12"/><rect x="34" y="22" width="32" height="52" rx="6"/><path d="M50 38 C58 48 58 58 50 66 C42 58 42 48 50 38 Z"/><path d="M34 84 H66"/>',
  spark: '<path d="M50 6 L60 40 L94 50 L60 60 L50 94 L40 60 L6 50 L40 40 Z"/>',
  fan: '<path d="M14 82 A44 44 0 0 1 86 82 Z"/><path d="M50 82 L50 40 M50 82 L28 52 M50 82 L72 52"/>',
  flame: '<path d="M50 6 C62 26 76 36 76 58 A26 26 0 0 1 24 58 C24 42 34 34 40 22 C44 32 48 36 52 38 C50 26 48 16 50 6 Z"/>',
  wave: '<path d="M6 38 C20 24 34 24 48 38 C62 52 76 52 94 36"/><path d="M6 64 C20 50 34 50 48 64 C62 78 76 78 94 62"/>',
  drop: '<path d="M50 8 C64 30 78 44 78 62 A28 28 0 0 1 22 62 C22 44 36 30 50 8 Z"/>',
  smoke: '<path d="M34 84 C20 70 30 54 44 56 C34 44 44 28 58 32 C50 20 62 8 74 14"/><circle cx="66" cy="66" r="14"/>',
  mirror: '<ellipse cx="50" cy="42" rx="26" ry="34"/><path d="M50 76 V90 M34 90 H66"/><path d="M40 30 L58 52"/>',
  bell: '<path d="M50 14 a8 8 0 0 1 8 8 c14 4 20 16 20 34 l4 14 H18 l4-14 c0-18 6-30 20-34 a8 8 0 0 1 8-8 Z"/><circle cx="50" cy="82" r="7"/>',
  rain: '<path d="M28 52 a18 18 0 0 1 4-35 a24 24 0 0 1 44 6 a16 16 0 0 1 6 29 Z"/><path d="M32 66 l-4 12 M52 66 l-4 12 M72 66 l-4 12"/>',
  flint: '<path d="M24 78 L36 34 L64 22 L82 52 L62 82 Z"/><path d="M36 34 L62 82 M64 22 L44 58"/>',
  heart: '<path d="M50 86 C20 62 12 44 12 30 A19 19 0 0 1 50 22 A19 19 0 0 1 88 30 C88 44 80 62 50 86 Z"/>',
  flare: '<path d="M50 4 L58 34 L88 18 L66 44 L96 50 L66 58 L86 84 L58 68 L50 96 L42 68 L14 84 L34 58 L4 50 L34 44 L12 18 L42 34 Z"/>',
  pyre: '<path d="M50 8 C60 24 70 32 70 48 A20 20 0 0 1 30 48 C30 34 40 26 44 16 C47 24 50 27 53 29 C51 20 50 14 50 8 Z"/><path d="M18 84 L82 70 M18 70 L82 84"/>',
  shatter: '<path d="M50 8 L82 18 V48 C82 72 68 86 50 94 C32 86 18 72 18 48 V18 Z"/><path d="M50 20 L42 42 L58 52 L44 74"/>',
  arc: '<path d="M56 4 L22 54 H46 L38 96 L78 42 H52 Z"/>',
  anchor: '<circle cx="50" cy="16" r="8"/><path d="M50 24 V84 M28 40 H72"/><path d="M14 62 C14 80 30 90 50 90 C70 90 86 80 86 62 M14 62 L8 48 M14 62 L28 56 M86 62 L92 48 M86 62 L72 56"/>',
  burst: '<path d="M50 6 L58 32 L84 16 L68 40 L94 44 L70 56 L88 78 L62 68 L54 94 L44 68 L18 80 L32 56 L6 48 L32 40 L18 16 L42 32 Z"/><circle cx="50" cy="52" r="8"/>',
  stance: '<path d="M50 8 L82 18 V48 C82 72 68 86 50 94 C32 86 18 72 18 48 V18 Z"/><path d="M36 64 L64 36 M58 30 L70 30 L70 42"/>',
  salt: '<path d="M50 12 L72 44 L50 88 L28 44 Z"/><path d="M28 44 H72 M50 12 L40 44 L50 88 M50 12 L60 44"/>',
  nova: '<circle cx="50" cy="50" r="17"/><path d="M50 6 V22 M50 78 V94 M6 50 H22 M78 50 H94 M19 19 L30 30 M70 70 L81 81 M81 19 L70 30 M30 70 L19 81"/>',
  phoenix: '<path d="M50 88 C44 66 46 50 58 36 C56 50 62 56 72 58 C62 64 58 74 60 88"/><path d="M42 84 C28 70 16 66 6 68 C16 54 30 48 44 52 C36 40 38 24 50 12 C48 30 54 42 66 48"/>',
  wick: '<path d="M50 88 V46"/><path d="M50 12 C58 24 62 30 62 38 A12 12 0 0 1 38 38 C38 30 42 24 50 12 Z"/><path d="M28 88 H72"/>',
  jar: '<path d="M34 22 H66 L72 38 V80 a8 8 0 0 1-8 8 H36 a8 8 0 0 1-8-8 V38 Z"/><path d="M50 44 C57 53 57 62 50 68 C43 62 43 53 50 44 Z"/>',
  pearl: '<circle cx="50" cy="56" r="24"/><path d="M16 78 C30 64 70 64 84 78 M24 30 C36 16 64 16 76 30"/>',
  scale: '<path d="M50 14 V78 M26 88 H74"/><path d="M16 30 H84"/><path d="M16 30 L6 54 a12 8 0 0 0 20 0 Z M84 30 L74 54 a12 8 0 0 0 20 0 Z"/>',
  eel: '<path d="M18 78 C40 78 34 44 56 44 C74 44 72 24 86 18"/><circle cx="84" cy="20" r="4"/><path d="M30 62 C38 56 46 56 52 60"/>',
  coin: '<circle cx="50" cy="50" r="36"/><circle cx="50" cy="50" r="24"/><path d="M50 34 V66 M40 42 C40 36 60 36 60 44 C60 52 40 48 40 56 C40 64 60 64 60 58"/>',
  oath: '<path d="M50 8 L82 18 V48 C82 72 68 86 50 94 C32 86 18 72 18 48 V18 Z"/><path d="M34 50 L46 62 L68 36"/>',
  feather: '<path d="M78 12 C48 16 26 40 22 78 L14 88"/><path d="M78 12 C80 44 62 70 30 78"/><path d="M64 30 L44 52 M52 24 L34 44"/>',
  skull: '<path d="M28 78 V52 a22 24 0 0 1 44 0 V78"/><path d="M28 78 H72 M38 78 V66 M50 78 V66 M62 78 V66"/><circle cx="39" cy="50" r="6"/><circle cx="61" cy="50" r="6"/><path d="M50 58 L46 68 H54 Z"/>',
  chest: '<rect x="14" y="40" width="72" height="42" rx="4"/><path d="M14 40 a36 22 0 0 1 72 0"/><rect x="43" y="48" width="14" height="18" rx="3"/>',
  question: '<path d="M34 34 a17 15 0 1 1 24 14 C52 52 50 56 50 64"/><circle cx="50" cy="80" r="4"/>',
  check: '<path d="M18 52 L42 76 L84 24"/>',
  up: '<path d="M50 88 V18 M28 42 L50 16 L72 42"/>',
  hex: '<path d="M50 8 L86 30 V70 L50 92 L14 70 V30 Z"/><circle cx="50" cy="50" r="12"/>',
  deck: '<rect x="24" y="14" width="44" height="64" rx="6"/><path d="M36 26 H56 M36 40 H56 M36 54 H48"/>',
};

export function icon(name, cls = 'icon') {
  const paths = ICON_PATHS[name] ?? ICON_PATHS.spark;
  return `<svg class="${cls}" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

// ------------------------------------------------------------- figures ----
// Silhouette figures for the keeper and the drowned things. Flat ink-teal
// bodies, ember accents, pale lantern eyes — readable at any size.
const INK = '#1e4c5e';
const INK2 = '#2c6a80';
const PALE = '#bfe0d8';
const EMBER = '#ff9a3c';
const EYE = '#ffd27a';

function eyes(x1, x2, y, r = 4.5) {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="${EYE}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${EYE}"/>`;
}

const FIGURES = {
  keeper: `
    <path d="M100 26 C74 26 60 52 60 84 L54 196 L146 196 L140 84 C140 52 126 26 100 26 Z" fill="${INK}"/>
    <path d="M100 40 C82 40 72 58 72 80 C72 102 84 116 100 116 C116 116 128 102 128 80 C128 58 118 40 100 40 Z" fill="#0a212b"/>
    ${eyes(88, 112, 78, 4)}
    <path d="M64 120 C44 132 36 150 38 168" stroke="${INK}" stroke-width="15" fill="none" stroke-linecap="round"/>
    <path d="M136 116 C156 124 164 138 162 154" stroke="${INK}" stroke-width="15" fill="none" stroke-linecap="round"/>
    <circle cx="162" cy="168" r="27" fill="${EMBER}" opacity="0.28"/>
    <rect x="148" y="150" width="28" height="36" rx="5" fill="none" stroke="${EMBER}" stroke-width="5"/>
    <path d="M162 158 C169 166 169 174 162 180 C155 174 155 166 162 158 Z" fill="${EYE}"/>
    <path d="M78 196 L84 150 M122 196 L116 150" stroke="${INK2}" stroke-width="7"/>
    <path d="M60 84 C74 66 126 66 140 84 L136 104 C118 88 82 88 64 104 Z" fill="${INK2}"/>
    <path d="M70 128 C86 120 114 120 130 128" stroke="${EMBER}" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.85"/>`,
  bell: `
    <path d="M100 18 a13 13 0 0 1 13 13 c26 7 40 30 40 66 l7 26 H40 l7-26 c0-36 14-59 40-66 a13 13 0 0 1 13-13 Z" fill="${INK}"/>
    <path d="M40 123 H160 l4 14 H36 Z" fill="${INK2}"/>
    <circle cx="100" cy="152" r="13" fill="${EMBER}"/>
    ${eyes(80, 120, 82, 6)}
    <path d="M64 58 C74 50 88 46 100 46" stroke="${PALE}" stroke-width="5" fill="none" opacity="0.5" stroke-linecap="round"/>
    <path d="M128 96 l8 14 l-10 6" stroke="#0a212b" stroke-width="4" fill="none"/>`,
  eel: `
    <path d="M36 196 C60 150 44 118 74 92 C100 70 96 44 124 30" stroke="${INK}" stroke-width="42" fill="none" stroke-linecap="round"/>
    <path d="M40 192 C62 152 50 122 76 98" stroke="${PALE}" stroke-width="9" fill="none" stroke-linecap="round" opacity="0.55"/>
    <path d="M52 150 L30 132 L44 162 Z" fill="${EMBER}" opacity="0.85"/>
    <path d="M112 16 L142 30 L118 44 Z" fill="${EMBER}"/>
    <circle cx="128" cy="34" r="17" fill="${INK}"/>
    <circle cx="134" cy="30" r="4.5" fill="${EYE}"/>
    <path d="M140 44 l16 4 l-14 8" fill="${PALE}"/>
    <path d="M58 128 L150 66" stroke="${PALE}" stroke-width="5" stroke-linecap="round"/>
    <path d="M150 66 L166 52 L162 74 Z" fill="${PALE}"/>`,
  moth: `
    <ellipse cx="52" cy="86" rx="46" ry="62" fill="${INK2}" transform="rotate(-24 52 86)"/>
    <ellipse cx="148" cy="86" rx="46" ry="62" fill="${INK2}" transform="rotate(24 148 86)"/>
    <circle cx="46" cy="72" r="11" fill="${EMBER}" opacity="0.75"/>
    <circle cx="154" cy="72" r="11" fill="${EMBER}" opacity="0.75"/>
    <circle cx="58" cy="116" r="7" fill="${PALE}" opacity="0.5"/>
    <circle cx="142" cy="116" r="7" fill="${PALE}" opacity="0.5"/>
    <path d="M34 44 C48 66 54 96 52 128 M166 44 C152 66 146 96 148 128" stroke="${INK}" stroke-width="5" fill="none" opacity="0.6"/>
    <path d="M100 52 C86 52 78 78 78 116 L84 196 L116 196 L122 116 C122 78 114 52 100 52 Z" fill="${INK}"/>
    ${eyes(90, 110, 76, 4.5)}
    <path d="M92 54 C82 36 68 28 54 28 M108 54 C118 36 132 28 146 28" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="52" cy="28" r="6" fill="${EMBER}"/><circle cx="148" cy="28" r="6" fill="${EMBER}"/>`,
  brute: `
    <path d="M22 150 C22 84 56 44 100 44 C144 44 178 84 178 150 L166 168 H34 Z" fill="${INK}"/>
    <circle cx="62" cy="86" r="15" fill="${INK2}"/><circle cx="104" cy="66" r="18" fill="${INK2}"/>
    <circle cx="142" cy="92" r="13" fill="${INK2}"/><circle cx="84" cy="116" r="11" fill="${INK2}"/>
    <circle cx="62" cy="86" r="6" fill="#0a212b"/><circle cx="104" cy="66" r="7" fill="#0a212b"/>
    <path d="M34 168 L26 198 M166 168 L174 198" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>
    ${eyes(84, 116, 146, 6)}
    <path d="M78 166 C90 158 110 158 122 166" stroke="${PALE}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  crab: `
    <path d="M30 196 L52 150 M52 198 L66 156 M148 198 L134 156 M170 196 L148 150" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>
    <ellipse cx="100" cy="138" rx="58" ry="40" fill="${INK}"/>
    <path d="M52 128 C70 112 130 112 148 128" stroke="${INK2}" stroke-width="8" fill="none"/>
    <circle cx="30" cy="92" r="26" fill="${INK}"/><circle cx="170" cy="92" r="26" fill="${INK}"/>
    <path d="M30 66 L44 44 L52 70 Z M170 66 L156 44 L148 70 Z" fill="${INK2}"/>
    <path d="M84 104 L80 78 M116 104 L120 78" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
    <circle cx="79" cy="72" r="8" fill="${EYE}"/><circle cx="121" cy="72" r="8" fill="${EYE}"/>`,
  wraith: `
    <path d="M100 20 C66 20 50 56 52 104 L44 196 L66 178 L84 198 L100 180 L118 198 L134 178 L156 196 L148 104 C150 56 134 20 100 20 Z" fill="${INK}" opacity="0.94"/>
    <path d="M100 44 C80 44 70 64 70 88 C70 112 82 128 100 128 C118 128 130 112 130 88 C130 64 120 44 100 44 Z" fill="#07161d"/>
    ${eyes(87, 113, 86, 5)}
    <ellipse cx="100" cy="110" rx="8" ry="12" fill="#07161d" stroke="${INK2}" stroke-width="3"/>
    <circle cx="152" cy="150" r="22" fill="${EMBER}" opacity="0.25"/>
    <rect x="140" y="134" width="24" height="32" rx="4" fill="none" stroke="${EMBER}" stroke-width="4"/>
    <path d="M152 142 C158 149 158 156 152 161 C146 156 146 149 152 142 Z" fill="${EYE}"/>`,
  husk: `
    <path d="M100 30 C78 30 66 54 66 88 L58 196 L142 196 L134 88 C134 54 122 30 100 30 Z" fill="${INK}"/>
    <path d="M68 96 C44 84 30 62 30 38 M132 96 C156 84 170 62 170 38" stroke="${INK}" stroke-width="14" fill="none" stroke-linecap="round"/>
    ${eyes(87, 113, 70, 4.5)}
    <ellipse cx="100" cy="98" rx="11" ry="17" fill="#07161d"/>
    <path d="M76 150 H124 M80 170 H120" stroke="${INK2}" stroke-width="6" stroke-linecap="round"/>`,
  serpent: `
    <path d="M30 196 C30 158 84 158 104 138 C128 114 96 92 116 66" stroke="${INK}" stroke-width="36" fill="none" stroke-linecap="round"/>
    <path d="M44 182 C66 168 92 166 108 148" stroke="${PALE}" stroke-width="7" fill="none" opacity="0.45" stroke-linecap="round"/>
    <path d="M104 44 L136 30 L132 66 L104 76 Z" fill="${INK}"/>
    <circle cx="120" cy="48" r="5" fill="${EYE}"/>
    <path d="M132 62 l18 8 l-20 6 Z" fill="${PALE}"/>
    <path d="M96 52 L72 34 L84 62 Z M92 84 L64 76 L82 100 Z" fill="${EMBER}" opacity="0.8"/>`,
  golem: `
    <rect x="58" y="66" width="84" height="96" rx="12" fill="${INK}"/>
    <rect x="72" y="24" width="56" height="48" rx="9" fill="${INK2}"/>
    <rect x="14" y="76" width="36" height="104" rx="14" fill="${INK}"/>
    <rect x="150" y="76" width="36" height="104" rx="14" fill="${INK}"/>
    <rect x="66" y="162" width="26" height="36" fill="${INK}"/><rect x="108" y="162" width="26" height="36" fill="${INK}"/>
    ${eyes(88, 112, 46, 5)}
    <path d="M100 84 L90 112 L108 126 L96 152" stroke="${EMBER}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="100" cy="112" r="9" fill="${EMBER}"/>`,
  acolyte: `
    <path d="M100 34 a10 10 0 0 1 10 10 c19 5 29 22 29 48 l5 19 H56 l5-19 c0-26 10-43 29-48 a10 10 0 0 1 10-10 Z" fill="${INK2}"/>
    <path d="M56 111 H144 l3 11 H53 Z" fill="${INK}"/>
    <path d="M72 122 L64 196 H136 L128 122 Z" fill="${INK}"/>
    ${eyes(86, 114, 80, 5)}
    <circle cx="100" cy="140" r="10" fill="${EMBER}" opacity="0.85"/>`,
  tollkeeper: `
    <path d="M100 12 a14 14 0 0 1 14 14 c28 8 43 33 43 72 l8 28 H35 l8-28 c0-39 15-64 43-72 a14 14 0 0 1 14-14 Z" fill="${INK}"/>
    <path d="M35 126 H165 l5 16 H30 Z" fill="${INK2}"/>
    <circle cx="100" cy="158" r="14" fill="${EMBER}"/>
    ${eyes(78, 122, 84, 6.5)}
    <path d="M40 104 C20 116 14 136 20 156 M160 104 C182 96 190 76 184 54" stroke="${INK}" stroke-width="16" fill="none" stroke-linecap="round"/>
    <path d="M184 54 L196 22" stroke="${PALE}" stroke-width="7" stroke-linecap="round"/>
    <rect x="176" y="6" width="34" height="20" rx="4" fill="${INK2}" transform="rotate(24 193 16)"/>
    <path d="M58 196 L66 158 M142 196 L134 158" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>`,
  sister: `
    <ellipse cx="44" cy="80" rx="44" ry="66" fill="${INK2}" transform="rotate(-26 44 80)"/>
    <ellipse cx="156" cy="80" rx="44" ry="66" fill="${INK2}" transform="rotate(26 156 80)"/>
    <circle cx="38" cy="62" r="12" fill="${EMBER}" opacity="0.8"/>
    <circle cx="162" cy="62" r="12" fill="${EMBER}" opacity="0.8"/>
    <path d="M100 58 C84 58 76 84 78 118 L62 198 H138 L122 118 C124 84 116 58 100 58 Z" fill="${INK}"/>
    ${eyes(89, 111, 82, 5)}
    <path d="M76 44 L88 22 L100 40 L112 22 L124 44 L116 54 H84 Z" fill="${EMBER}"/>
    <path d="M80 128 C58 138 48 154 50 172 M120 128 C142 138 152 154 150 172" stroke="${INK}" stroke-width="13" fill="none" stroke-linecap="round"/>`,
  mother: `
    <circle cx="100" cy="96" r="88" fill="none" stroke="${EMBER}" stroke-width="4" opacity="0.45"/>
    <path d="M100 16 a15 15 0 0 1 15 15 c30 8 46 36 46 78 l8 30 H31 l8-30 c0-42 16-70 46-78 a15 15 0 0 1 15-15 Z" fill="${INK}"/>
    <path d="M31 139 H169 l5 17 H26 Z" fill="${INK2}"/>
    <circle cx="100" cy="172" r="15" fill="${EMBER}"/>
    ${eyes(76, 124, 88, 7)}
    <path d="M78 118 C90 110 110 110 122 118" stroke="${PALE}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M62 40 l-14-18 M138 40 l14-18 M100 24 V2" stroke="${EMBER}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="44" cy="18" r="9" fill="${INK2}"/><circle cx="156" cy="18" r="9" fill="${INK2}"/><circle cx="100" cy="8" r="0" fill="none"/>
    <path d="M38 116 C14 128 8 150 16 172 M162 116 C186 128 192 150 184 172" stroke="${INK}" stroke-width="17" fill="none" stroke-linecap="round"/>`,
};

export function figure(art, cls = 'figure') {
  const body = FIGURES[art] ?? FIGURES.bell;
  return `<svg class="${cls}" viewBox="0 0 200 200" aria-hidden="true">${body}</svg>`;
}

// ---------------------------------------------------------------- cards ---
export function cardHtml(inst, opts = {}) {
  const c = cardDef(inst.id, inst.up);
  const classes = ['card', `rarity-${c.rarity}`, `type-${c.type}`];
  if (opts.playable) classes.push('playable');
  if (opts.dim) classes.push('dim');
  if (opts.selected) classes.push('selected');
  if (opts.mini) classes.push('mini');
  const style = opts.style ? ` style="${opts.style}"` : '';
  const action = opts.action ? ` data-action="${opts.action}" data-i="${opts.index}"` : '';
  return `<div class="${classes.join(' ')}"${action}${style}>
    <div class="card-cost">${c.cost}</div>
    <div class="card-name">${cardName(inst.id, inst.up)}</div>
    <div class="card-art">${icon(c.art, 'card-icon')}</div>
    <div class="card-type">${c.type}</div>
    <div class="card-text">${describeCard(inst.id, inst.up)}</div>
  </div>`;
}

function statusChips(statuses, block = 0) {
  const chips = [];
  if (block > 0) chips.push(`<span class="chip chip-ward">${icon('shield', 'chip-icon')}${block}</span>`);
  if (statuses.ember > 0) chips.push(`<span class="chip chip-ember">${icon('flame', 'chip-icon')}Ember ${statuses.ember}</span>`);
  if (statuses.cracked > 0) chips.push(`<span class="chip chip-cracked">${icon('shatter', 'chip-icon')}Cracked ${statuses.cracked}</span>`);
  if (statuses.dimmed > 0) chips.push(`<span class="chip chip-dimmed">${icon('smoke', 'chip-icon')}Dimmed ${statuses.dimmed}</span>`);
  if (statuses.strength > 0) chips.push(`<span class="chip chip-strength">${icon('up', 'chip-icon')}Kindled ${statuses.strength}</span>`);
  return chips.length ? `<div class="status-row">${chips.join('')}</div>` : '<div class="status-row"></div>';
}

function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div><span>${hp} / ${maxHp}</span></div>`;
}

// -------------------------------------------------------------- top bar ---
export function topBarHtml(S) {
  const { run } = S;
  const relics = run.relics.map((id) => {
    const r = RELICS[id];
    return `<span class="relic" title="${r.name} — ${r.text}">${icon(r.art, 'relic-icon')}</span>`;
  }).join('');
  const floor = run.floor > 0 ? `Floor ${run.floor} of 9` : 'The flooded gate';
  return `<div class="topbar">
    <div class="top-left">
      <span class="top-hp">${icon('heart', 'top-icon')} ${run.hp} / ${run.maxHp}</span>
      <span class="top-gold">${icon('coin', 'top-icon')} ${run.gold}</span>
      <span class="top-floor">${floor}</span>
    </div>
    <div class="top-relics">${relics}</div>
    <div class="top-right">
      <button class="top-btn" data-action="deck" title="Your deck">${icon('deck', 'top-icon')} ${run.deck.length}</button>
      <button class="top-btn" data-action="mute" title="Sound on/off">${S.muted ? 'Muted' : 'Sound'}</button>
      <button class="top-btn" data-action="help" title="How to play">?</button>
    </div>
  </div>`;
}

// --------------------------------------------------------------- combat ---
function enemyHtml(S, enemy) {
  const dead = enemy.hp <= 0;
  const targeting = S.targeting !== null && !dead;
  const intent = dead ? '' : `<div class="intent ${intentClass(enemy.intent)}">${intentLabel(enemy.intent)}</div>`;
  const size = Math.min(330, Math.round(192 * enemy.scale));
  return `<div class="enemy ${dead ? 'dead' : ''} ${targeting ? 'targetable' : ''}" data-action="enemy" data-uid="${enemy.uid}">
    ${intent}
    <div class="enemy-figure" style="width:${size}px;height:${size}px">${figure(enemy.art)}</div>
    <div class="enemy-name">${enemy.name}${enemy.boss ? ' · BOSS' : enemy.elite ? ' · ELITE' : ''}</div>
    ${hpBar(enemy.hp, enemy.maxHp)}
    ${statusChips(enemy.statuses, enemy.block)}
  </div>`;
}

function playerHtml(S) {
  const { run, combat } = S;
  const powers = combat.powersActive.map((p) => {
    const c = cardDef(p.id, p.up);
    return `<span class="power-chip" title="${cardName(p.id, p.up)} — ${describeCard(p.id, p.up)}">${icon(c.art, 'chip-icon')}${cardName(p.id, p.up)}</span>`;
  }).join('');
  return `<div class="player" id="player-figure">
    <div class="player-figure">${figure('keeper')}</div>
    <div class="enemy-name">The Keeper</div>
    ${hpBar(run.hp, run.maxHp, 'player-hp')}
    ${statusChips(combat.playerStatuses, combat.playerBlock)}
    ${powers ? `<div class="powers-row">${powers}</div>` : ''}
  </div>`;
}

function handHtml(S) {
  const { combat } = S;
  const n = combat.hand.length;
  const cards = combat.hand.map((inst, i) => {
    const c = cardDef(inst.id, inst.up);
    const affordable = c.cost <= combat.energy && !combat.over && !S.busy;
    const mid = (n - 1) / 2;
    const rot = (i - mid) * 3.4;
    const lift = Math.abs(i - mid) * 6;
    return cardHtml(inst, {
      index: i,
      action: 'card',
      playable: affordable,
      dim: !affordable,
      selected: S.targeting === i,
      style: `--rot:${rot}deg;--lift:${lift}px;z-index:${10 + i}`,
    });
  }).join('');
  const overlap = n <= 5 ? -20 : n === 6 ? -30 : n === 7 ? -38 : -48;
  return `<div class="hand" style="--overlap:${overlap}px">${cards}</div>`;
}

export function combatHtml(S) {
  const { combat } = S;
  const enemies = combat.enemies.map((e) => enemyHtml(S, e)).join('');
  const banner = S.banner ? `<div class="turn-banner">${S.banner}</div>` : '';
  const hint = S.targeting !== null
    ? '<div class="target-hint">Choose a target — Esc to cancel</div>'
    : '';
  return `<div class="screen combat-screen">
    ${topBarHtml(S)}
    <div class="battlefield">
      <div class="battle-bg"></div>
      ${playerHtml(S)}
      <div class="enemies">${enemies}</div>
      ${banner}${hint}
    </div>
    <div class="combat-bottom">
      <div class="pile-col">
        <button class="pile" data-action="pile" data-pile="draw" title="Draw pile">
          <span class="pile-count">${combat.drawPile.length}</span><span class="pile-label">Draw</span>
        </button>
        <div class="energy-orb" title="Energy"><span>${combat.energy}</span><small>/ ${combat.maxEnergy + combat.powers.everflame}</small></div>
      </div>
      ${handHtml(S)}
      <div class="pile-col right">
        <button class="end-turn" data-action="end-turn" ${S.busy || combat.over ? 'disabled' : ''}>END<br>TURN</button>
        <button class="pile" data-action="pile" data-pile="discard" title="Discard pile">
          <span class="pile-count">${combat.discardPile.length}</span><span class="pile-label">Discard</span>
        </button>
        <button class="pile small" data-action="pile" data-pile="exhaust" title="Exhausted">
          <span class="pile-count">${combat.exhaustPile.length}</span><span class="pile-label">Gone</span>
        </button>
      </div>
    </div>
  </div>`;
}

// ------------------------------------------------------------------ map ---
export function mapHtml(S) {
  const { run } = S;
  const map = run.map;
  const reachable = new Set(reachableNodes(map, run.pos));
  // Row heights leave the boss room to loom over the rest ledge.
  const ROW_TOPS = [94, 84.5, 75, 65.5, 56, 46.5, 37, 26, 11.5];
  const posOf = (node) => ({
    left: 6 + node.x * 88,
    top: ROW_TOPS[node.row],
  });
  let edges = '';
  for (const node of map.nodes) {
    const a = posOf(node);
    for (const nextId of node.next) {
      const target = map.nodes.find((n) => n.id === nextId);
      const b = posOf(target);
      const walked = node.visited && target.visited;
      const open = run.pos === node.id && reachable.has(nextId);
      edges += `<line x1="${a.left * 10}" y1="${a.top * 6.2}" x2="${b.left * 10}" y2="${b.top * 6.2}" class="edge ${walked ? 'walked' : ''} ${open ? 'open' : ''}"/>`;
    }
  }
  const nodes = map.nodes.map((node) => {
    const p = posOf(node);
    const info = NODE_INFO[node.type];
    const classes = ['map-node', `node-${node.type}`];
    if (node.visited) classes.push('visited');
    if (run.pos === node.id) classes.push('current');
    if (reachable.has(node.id)) classes.push('reachable');
    if (node.type === 'boss') classes.push('boss-node');
    return `<button class="${classes.join(' ')}" data-action="node" data-id="${node.id}"
      style="left:${p.left}%;top:${p.top}%" title="${info.label}">
      ${icon(info.glyph, 'node-icon')}
      <span class="node-label">${info.label}</span>
    </button>`;
  }).join('');
  const legend = ['battle', 'elite', 'rest', 'shop', 'event', 'treasure', 'boss']
    .map((t) => `<span class="legend-item node-${t}">${icon(NODE_INFO[t].glyph, 'legend-icon')}${NODE_INFO[t].label}</span>`)
    .join('');
  return `<div class="screen map-screen">
    ${topBarHtml(S)}
    <div class="map-title">The Drowned Bell Tower <span>— choose your climb</span></div>
    <div class="map-area">
      <svg class="map-edges" viewBox="0 0 1000 620" preserveAspectRatio="none">${edges}</svg>
      ${nodes}
    </div>
    <div class="map-legend">${legend}</div>
  </div>`;
}

// ------------------------------------------------------- other screens ----
export function titleHtml(S) {
  return `<div class="screen title-screen">
    <div class="title-tower">${figure('mother', 'title-bell')}</div>
    <div class="title-keeper">${figure('keeper')}</div>
    <h1 class="game-title">ASHEN<br>SIGILS</h1>
    <p class="title-sub">A lantern-keeper climbs a drowned bell tower.<br>
    Your deck is a ring of sigils. The bells are listening.</p>
    <div class="title-buttons">
      <button class="big-btn primary" data-action="start">Begin the climb</button>
      <button class="big-btn" data-action="help">How to play</button>
    </div>
    <p class="title-seed">Seed ${S.run.seed} · add ?seed= to the address for a different tower</p>
  </div>`;
}

export function rewardHtml(S) {
  const r = S.reward;
  const cards = r.cards.map((inst, i) =>
    cardHtml(inst, { index: i, action: 'reward-card', playable: true })).join('');
  const relic = r.relic
    ? `<div class="reward-relic">${icon(RELICS[r.relic].art, 'relic-icon big')}
       <div><strong>${RELICS[r.relic].name}</strong><br>${RELICS[r.relic].text}</div></div>`
    : '';
  return `<div class="overlay">
    <div class="panel reward-panel">
      <h2>${r.title}</h2>
      <p class="reward-gold">${icon('coin', 'top-icon')} +${r.gold} gold</p>
      ${relic}
      ${r.cards.length ? '<p class="reward-prompt">Take one sigil for your ring:</p>' : ''}
      <div class="reward-cards">${cards}</div>
      <button class="big-btn" data-action="reward-skip">${r.cards.length ? 'Take none' : 'Climb on'}</button>
    </div>
  </div>`;
}

export function shopHtml(S) {
  const shop = S.shop;
  const cards = shop.cards.map((offer, i) => `
    <div class="shop-item ${offer.sold ? 'sold' : ''}">
      ${cardHtml(offer.inst, { mini: true })}
      <button class="price-btn" data-action="shop-card" data-i="${i}" ${offer.sold || S.run.gold < offer.price ? 'disabled' : ''}>
        ${offer.sold ? 'Sold' : `${offer.price} gold`}</button>
    </div>`).join('');
  const relics = shop.relics.map((offer, i) => `
    <div class="shop-item relic-offer ${offer.sold ? 'sold' : ''}">
      <span class="relic big-relic">${icon(RELICS[offer.id].art, 'relic-icon big')}</span>
      <div class="relic-offer-name">${RELICS[offer.id].name}</div>
      <div class="relic-offer-text">${RELICS[offer.id].text}</div>
      <button class="price-btn" data-action="shop-relic" data-i="${i}" ${offer.sold || S.run.gold < offer.price ? 'disabled' : ''}>
        ${offer.sold ? 'Sold' : `${offer.price} gold`}</button>
    </div>`).join('');
  return `<div class="screen shop-screen">
    ${topBarHtml(S)}
    <h2 class="screen-heading">The Flooded Shop</h2>
    <p class="screen-flavor">An eel in a waistcoat counts your coins with its tail.</p>
    <div class="shop-row">${cards}${relics}</div>
    <div class="shop-actions">
      <button class="big-btn" data-action="shop-remove" ${S.run.gold < shop.removePrice ? 'disabled' : ''}>
        Tear out a sigil — ${shop.removePrice} gold</button>
      <button class="big-btn primary" data-action="leave">Climb on</button>
    </div>
  </div>`;
}

export function restHtml(S) {
  const heal = Math.floor(S.run.maxHp * 0.3);
  return `<div class="screen rest-screen">
    ${topBarHtml(S)}
    <h2 class="screen-heading">A Rest Ledge</h2>
    <p class="screen-flavor">Dry stone, a brazier, and a moment where nothing is tolling.</p>
    <div class="choice-row">
      <button class="choice-card" data-action="rest-heal">
        ${icon('heart', 'choice-icon')}
        <strong>Rest</strong>
        <span>Heal ${heal} health (30% of max).</span>
      </button>
      <button class="choice-card" data-action="rest-upgrade">
        ${icon('up', 'choice-icon')}
        <strong>Re-ink a sigil</strong>
        <span>Upgrade one card in your deck, permanently.</span>
      </button>
    </div>
  </div>`;
}

export function eventHtml(S) {
  const ev = S.event;
  const choices = ev.choices.map((choice, i) =>
    `<button class="event-choice" data-action="event-choice" data-i="${i}" ${choice.disabled ? 'disabled' : ''}>
       <strong>${choice.label}</strong><span>${choice.detail}</span>
     </button>`).join('');
  return `<div class="screen event-screen">
    ${topBarHtml(S)}
    <div class="panel event-panel">
      <h2>${ev.title}</h2>
      <p class="event-text">${ev.text}</p>
      ${ev.result ? `<p class="event-result">${ev.result}</p>` : `<div class="event-choices">${choices}</div>`}
      ${ev.result ? '<button class="big-btn primary" data-action="leave">Climb on</button>' : ''}
    </div>
  </div>`;
}

export function endHtml(S, won) {
  const { run } = S;
  return `<div class="screen end-screen">
    <div class="end-figure">${figure(won ? 'keeper' : 'wraith')}</div>
    <h1 class="end-title">${won ? 'THE TOWER FALLS SILENT' : 'THE LANTERN GOES OUT'}</h1>
    <p class="end-flavor">${won
      ? 'The Mother of Bells cracks like a held breath let go. Below, the water begins, very slowly, to give the tower back.'
      : 'Somewhere below, a bell tolls once for the keeper. The sigils scatter like sparks on black water.'}</p>
    <div class="end-stats">
      <span>Floor reached <strong>${run.floor} / 9</strong></span>
      <span>Drowned things felled <strong>${run.stats.kills}</strong></span>
      <span>Turns taken <strong>${run.stats.turns}</strong></span>
      <span>Sigils in ring <strong>${run.deck.length}</strong></span>
      <span>Relics <strong>${run.relics.length}</strong></span>
      <span>Gold <strong>${run.gold}</strong></span>
    </div>
    <button class="big-btn primary" data-action="again">Climb again</button>
  </div>`;
}

// -------------------------------------------------------------- overlays ---
export function deckOverlayHtml(S, title, cards, action = null) {
  const grid = cards.map((inst, i) => {
    const clickable = action && !(action === 'picker-upgrade' && inst.up);
    return cardHtml(inst, {
      mini: true,
      index: i,
      action: clickable ? action : null,
      playable: !!clickable,
      dim: action === 'picker-upgrade' && inst.up,
    });
  }).join('');
  return `<div class="overlay">
    <div class="panel deck-panel">
      <h2>${title} <span class="deck-count">(${cards.length})</span></h2>
      <div class="deck-grid">${grid || '<p class="empty-note">Nothing here.</p>'}</div>
      <button class="big-btn" data-action="close-overlay">Close</button>
    </div>
  </div>`;
}

export function helpHtml() {
  return `<div class="overlay">
    <div class="panel help-panel">
      <h2>How to play</h2>
      <div class="help-cols">
        <div>
          <h3>The climb</h3>
          <p>Pick a glowing room on the map and climb. Battles pay gold and a
          choice of new sigils; elites guard relics; rest ledges heal or
          upgrade a card; the shop sells cards, relics, and removal. The
          Mother of Bells waits at the top — beat her to win the run.</p>
          <h3>Your turn</h3>
          <p>You draw 5 cards and get 3 energy each turn. Click a card to
          play it; targeted sigils then ask you to click an enemy. Number
          keys 1–9 pick a card, Space ends your turn, Esc cancels aiming.
          Click a pile to look inside it.</p>
        </div>
        <div>
          <h3>Reading intents</h3>
          <p>The badge over each enemy is its next move: <b>ATK 12</b> hits
          for 12, <b>ATK 4×3</b> hits three times, <b>DEF</b> gains Ward,
          <b>BUFF</b> grows stronger, <b>HEX</b> curses you, and
          <b>CHARGING</b> means something enormous next turn. Plan your
          Ward around them.</p>
          <h3>Sigil words</h3>
          <p><b>Ward</b> blocks damage and fades each turn. <b>Ember</b>
          burns at the start of the victim's turn, ignoring Ward, then
          fades by 1. <b>Cracked</b> takes +50% attack damage.
          <b>Dimmed</b> deals 25% less. <b>Kindled</b> adds attack damage.
          <b>Exhaust</b> removes a card for the rest of the battle.</p>
        </div>
      </div>
      <button class="big-btn primary" data-action="close-overlay">Back to the tower</button>
    </div>
  </div>`;
}
