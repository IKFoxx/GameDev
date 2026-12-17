import type { GameState } from '../core/state';
import type { StationType } from './recipes';
import type { UnlockCheck } from './upgrades';

/**
 * Furniture catalog. Every placed piece lives in state.restaurant.furniture; the walkable grid,
 * seats and kitchen stations are all derived from it.
 *
 * Zones (see layout.ts):
 *   kitchen  → row 2 only (appliances against the back wall, cooks stand on row 3)
 *   dining   → rows 5–10, x 1–14 (queue column, door approach and pass are reserved)
 *   wall     → row 1, decorative only, never blocks walking
 *   floor    → dining rugs: never block walking, can't overlap other rugs
 */
export type FurnitureKind = 'table' | 'station' | 'decor' | 'wall' | 'rug';
export type Zone = 'kitchen' | 'dining' | 'wall' | 'floor';

export interface FurnitureDef {
  id: string;
  name: string;
  kind: FurnitureKind;
  zone: Zone;
  description: string;
  baseCost: number;
  /** each additional copy at the same location costs baseCost × growth^owned */
  growth: number;
  maxCount: number;
  /** footprint at rotation 0 (rotation 1 swaps w/h). Tables are 1×1 plus two chairs. */
  w: number;
  h: number;
  station?: StationType;
  /** cooking speed multiplier for a station */
  cookSpeed?: number;
  comfort?: number;
  decor?: number;
  /** extra tip fraction, e.g. 0.03 = +3% */
  tips?: number;
  texture: string;
  /** locations that sell it; empty = everywhere */
  locations: string[];
  unlock: (s: GameState) => UnlockCheck;
}

const always = (): UnlockCheck => ({ ok: true, reason: '' });
const level = (n: number) => (s: GameState): UnlockCheck => ({ ok: s.restaurant.level >= n, reason: `Requires café level ${n}` });

export const FURNITURE: FurnitureDef[] = [
  /* ------------------------------------------------------------ tables (each seats two) */
  { id: 'table-round', name: 'Round Table', kind: 'table', zone: 'dining', description: 'A sturdy wooden table with two chairs.', baseCost: 500, growth: 2.5, maxCount: 8, w: 1, h: 1, texture: 'table', locations: [], unlock: always },
  { id: 'table-bistro', name: 'Bistro Table', kind: 'table', zone: 'dining', description: 'Marble top, curly chairs. Guests here tip 4% more.', baseCost: 4_000, growth: 2.4, maxCount: 6, w: 1, h: 1, tips: 0.04, texture: 'table-bistro', locations: ['riverside'], unlock: level(3) },
  { id: 'table-cushioned', name: 'Cushioned Nook', kind: 'table', zone: 'dining', description: 'A low table with big floor cushions. +4 comfort.', baseCost: 12_000, growth: 2.4, maxCount: 6, w: 1, h: 1, comfort: 4, texture: 'table-nook', locations: [], unlock: level(5) },
  { id: 'table-log', name: 'Log Table', kind: 'table', zone: 'dining', description: 'Cut from a fallen oak. Smells like the forest.', baseCost: 2_000, growth: 2.4, maxCount: 8, w: 1, h: 1, decor: 1, texture: 'table-log', locations: ['forest-bakery'], unlock: always },
  { id: 'table-mushroom', name: 'Mushroom Table', kind: 'table', zone: 'dining', description: 'A giant (pretend) toadstool. +3 decor, +3% tips.', baseCost: 25_000, growth: 2.3, maxCount: 6, w: 1, h: 1, decor: 3, tips: 0.03, texture: 'table-mushroom', locations: ['forest-bakery'], unlock: level(4) },

  /* ------------------------------------------------------------ kitchen stations */
  { id: 'drinks-counter', name: 'Drinks Counter', kind: 'station', zone: 'kitchen', description: 'Lemonade, coffee and lattes are made here.', baseCost: 3_000, growth: 3, maxCount: 3, w: 1, h: 1, station: 'drinks', cookSpeed: 1, texture: 'drinks', locations: [], unlock: always },
  { id: 'oven', name: 'Brick Oven', kind: 'station', zone: 'kitchen', description: 'Needed for bakery and hot dishes. Each oven cooks one dish at a time.', baseCost: 2_500, growth: 4, maxCount: 4, w: 1, h: 1, station: 'oven', cookSpeed: 1, texture: 'oven', locations: [], unlock: always },
  { id: 'espresso-bar', name: 'Espresso Bar', kind: 'station', zone: 'kitchen', description: 'A shiny machine that makes drinks 30% faster.', baseCost: 40_000, growth: 3, maxCount: 2, w: 1, h: 1, station: 'drinks', cookSpeed: 1.3, texture: 'espresso', locations: [], unlock: level(6) },
  { id: 'stone-oven', name: 'Stone Hearth', kind: 'station', zone: 'kitchen', description: 'A huge old hearth that bakes 25% faster.', baseCost: 30_000, growth: 3, maxCount: 3, w: 1, h: 1, station: 'oven', cookSpeed: 1.25, texture: 'stone-oven', locations: ['forest-bakery'], unlock: level(3) },

  /* ------------------------------------------------------------ decor (blocks walking) */
  { id: 'plant-pot', name: 'Potted Plant', kind: 'decor', zone: 'dining', description: 'A cheerful leafy friend. +4 decor.', baseCost: 150, growth: 1.8, maxCount: 8, w: 1, h: 1, decor: 4, texture: 'plant', locations: [], unlock: always },
  { id: 'lemon-tree', name: 'Tiny Lemon Tree', kind: 'decor', zone: 'dining', description: 'It even grows real lemons. +6 decor.', baseCost: 2_500, growth: 1.9, maxCount: 4, w: 1, h: 1, decor: 6, texture: 'lemon-tree', locations: ['riverside'], unlock: level(2) },
  { id: 'bookshelf', name: 'Bookshelf', kind: 'decor', zone: 'dining', description: 'Well-thumbed cookbooks and river poems. +5 decor, +2 comfort.', baseCost: 6_000, growth: 2, maxCount: 4, w: 1, h: 1, decor: 5, comfort: 2, texture: 'bookshelf', locations: [], unlock: level(3) },
  { id: 'fountain', name: 'Little Fountain', kind: 'decor', zone: 'dining', description: 'Bubbling water, very soothing. +10 decor.', baseCost: 50_000, growth: 2.5, maxCount: 2, w: 1, h: 1, decor: 10, texture: 'fountain', locations: ['riverside'], unlock: level(6) },
  { id: 'lantern', name: 'Floor Lantern', kind: 'decor', zone: 'dining', description: 'A warm glow for rainy evenings. +3 decor, +2% tips.', baseCost: 1_200, growth: 1.9, maxCount: 6, w: 1, h: 1, decor: 3, tips: 0.02, texture: 'lantern', locations: [], unlock: always },
  { id: 'fern-stump', name: 'Fern Stump', kind: 'decor', zone: 'dining', description: 'Ferns growing from an old stump. +5 decor.', baseCost: 1_500, growth: 1.8, maxCount: 6, w: 1, h: 1, decor: 5, texture: 'fern-stump', locations: ['forest-bakery'], unlock: always },
  { id: 'firewood', name: 'Firewood Stack', kind: 'decor', zone: 'dining', description: 'Neatly stacked logs. Cosy. +3 decor, +3 comfort.', baseCost: 8_000, growth: 2, maxCount: 4, w: 1, h: 1, decor: 3, comfort: 3, texture: 'firewood', locations: ['forest-bakery'], unlock: level(2) },

  /* ------------------------------------------------------------ rugs (never block) */
  { id: 'rug-sage', name: 'Sage Rug', kind: 'rug', zone: 'floor', description: 'Soft under little paws. +3 comfort.', baseCost: 800, growth: 2, maxCount: 4, w: 2, h: 1, comfort: 3, texture: 'rug-sage', locations: [], unlock: always },
  { id: 'rug-blossom', name: 'Blossom Rug', kind: 'rug', zone: 'floor', description: 'Pink and fluffy. +3 comfort, +2 decor.', baseCost: 5_000, growth: 2, maxCount: 4, w: 2, h: 1, comfort: 3, decor: 2, texture: 'rug-blossom', locations: [], unlock: level(3) },
  { id: 'rug-moss', name: 'Moss Mat', kind: 'rug', zone: 'floor', description: 'Springy, green and surprisingly clean. +4 comfort.', baseCost: 3_000, growth: 2, maxCount: 4, w: 2, h: 1, comfort: 4, texture: 'rug-moss', locations: ['forest-bakery'], unlock: always },

  /* ------------------------------------------------------------ wall decor (row 1, never blocks) */
  { id: 'painting-river', name: 'River Painting', kind: 'wall', zone: 'wall', description: 'Capybaras bathing at sunset. +4 decor.', baseCost: 1_000, growth: 1.9, maxCount: 4, w: 1, h: 1, decor: 4, texture: 'painting-river', locations: [], unlock: always },
  { id: 'wall-clock', name: 'Cuckoo Clock', kind: 'wall', zone: 'wall', description: 'Out pops a tiny wooden capybara. +3 decor.', baseCost: 3_500, growth: 2, maxCount: 2, w: 1, h: 1, decor: 3, texture: 'wall-clock', locations: [], unlock: level(2) },
  { id: 'menu-board', name: 'Chalk Menu Board', kind: 'wall', zone: 'wall', description: 'Hand-lettered specials. +2 decor, +3% tips.', baseCost: 7_500, growth: 2.2, maxCount: 2, w: 1, h: 1, decor: 2, tips: 0.03, texture: 'menu-board', locations: [], unlock: level(3) },
  { id: 'wall-plates', name: 'Painted Plates', kind: 'wall', zone: 'wall', description: 'A row of hand-painted plates. +5 decor.', baseCost: 15_000, growth: 2.2, maxCount: 3, w: 1, h: 1, decor: 5, texture: 'wall-plates', locations: [], unlock: level(5) },
  { id: 'antlers-shelf', name: 'Pinecone Shelf', kind: 'wall', zone: 'wall', description: 'Pinecones, jars of honey and a small owl figure. +5 decor.', baseCost: 6_000, growth: 2, maxCount: 3, w: 1, h: 1, decor: 5, texture: 'pinecone-shelf', locations: ['forest-bakery'], unlock: always },
];

export const FURNITURE_BY_ID: Record<string, FurnitureDef> = Object.fromEntries(FURNITURE.map((f) => [f.id, f]));

export function availableAt(def: FurnitureDef, locationId: string): boolean {
  return def.locations.length === 0 || def.locations.includes(locationId);
}

/** Decor counts with diminishing returns so stacking 20 plants doesn't break satisfaction. */
export const DECOR_CAP = 40;
export const COMFORT_CAP = 30;
