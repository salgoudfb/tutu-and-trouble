import type { Cake } from './cake.ts';

// Fruit IDs are the columns in snacks.webp, in the same order as the card.
export const fruits = ['erdbeere', 'kirsche', 'zitrone'] as const;
export type ChefLine = 'welcome' | 'which' | 'oops' | 'great' | 'tasty' | 'finish'
  | `${typeof fruits[number]}${number}`;

export function readOrder(game: Cake): ChefLine[] {
  const script: ChefLine[] = [];
  if (game.round === 0) script.push('welcome');
  for (const {fruit, count} of game.totals) script.push(`${fruits[Number(fruit)]!}${count}`);
  if (game.round === 0) script.push('which');
  return script;
}

export const chefTimes = {
  welcome: [0.14, 5.04],
  which: [5.44, 7.54],
  oops: [8.04, 9.24],
  great: [9.64, 11.24],
  tasty: [11.55, 13.34],
  finish: [13.74, 17.34],
  erdbeere1: [17.84, 19.64],
  erdbeere2: [20.00, 21.84],
  erdbeere3: [22.34, 24.14],
  erdbeere4: [24.64, 26.34],
  erdbeere5: [26.84, 28.64],
  kirsche1: [29.14, 30.84],
  kirsche2: [31.34, 33.14],
  kirsche3: [33.64, 35.34],
  kirsche4: [35.84, 37.64],
  kirsche5: [38.14, 39.84],
  zitrone1: [40.34, 42.14],
  zitrone2: [42.64, 44.34],
  zitrone3: [44.84, 46.64],
  zitrone4: [47.14, 48.84],
  zitrone5: [49.34, 51.14],
} as const;
