import type { GameState, PlacedFurniture, Vec } from '../core/state';
import type { StationType } from '../data/recipes';
import { COMFORT_CAP, DECOR_CAP, FURNITURE_BY_ID, type FurnitureDef } from '../data/furniture';

/**
 * Café layout, derived from the placed furniture (never saved itself, so it can't drift from the save).
 *
 * Grid (16×12 tiles):
 *   rows 0–1   back wall (wall decor hangs on row 1)
 *   row 2      kitchen appliances (stations); empty spots are plain counters
 *   row 3      where cooks stand
 *   row 4      counter with the pass at x=8 and an opening at x=13–14
 *   rows 5–10  dining room: tables, decor, rugs; queue along x=1
 *   row 11     front wall with the door at x=2
 */
export const GRID_W = 16;
export const GRID_H = 12;
export const DINING = { x0: 1, x1: 14, y0: 5, y1: 10 };
export const KITCHEN_ROW = 2;
export const WALL_ROW = 1;

export interface Seat {
  id: number;
  tableId: number;
  tile: Vec;
  /** where a waiter stands to serve this seat */
  serviceTile: Vec;
  facing: 1 | -1;
}

export interface Table {
  id: number;
  uid: number;
  itemId: string;
  tile: Vec;
  rot: 0 | 1;
}

export interface Station {
  id: number;
  uid: number;
  itemId: string;
  type: StationType;
  speed: number;
  tile: Vec;
  workTile: Vec;
}

export interface Layout {
  w: number;
  h: number;
  blocked: Uint8Array;
  tables: Table[];
  seats: Seat[];
  stations: Station[];
  passTile: Vec;
  passKitchenSide: Vec;
  passDiningSide: Vec;
  door: Vec;
  queueSpots: Vec[];
  idleSpots: Vec[];
  furniture: PlacedFurniture[];
  comfort: number;
  decor: number;
  tipBonus: number;
  /** changes whenever the room changes so renderers can rebuild static layers */
  signature: string;
}

export const tileKey = (x: number, y: number) => y * GRID_W + x;

const QUEUE_SPOTS: Vec[] = [{ x: 1, y: 9 }, { x: 1, y: 8 }, { x: 1, y: 7 }, { x: 1, y: 6 }];
const DOOR: Vec = { x: 2, y: GRID_H - 1 };
const PASS: Vec = { x: 8, y: 4 };
/** dining tiles that must stay free: queue, the walk in from the door, the waiter's side of the pass */
const RESERVED_DINING: Vec[] = [...QUEUE_SPOTS, { x: 1, y: 10 }, { x: 1, y: 5 }, { x: 2, y: 10 }, { x: 2, y: 9 }, { x: 8, y: 5 }];
const IDLE_SPOTS: Vec[] = [{ x: 9, y: 3 }, { x: 7, y: 3 }, { x: 5, y: 3 }, { x: 3, y: 3 }, { x: 13, y: 3 }, { x: 11, y: 3 }, { x: 6, y: 3 }, { x: 10, y: 3 }, { x: 4, y: 3 }];

/** Tiles a piece occupies: its footprint plus, for tables, the two chair tiles. */
export function footprint(def: FurnitureDef, x: number, y: number, rot: 0 | 1): { body: Vec[]; chairs: Vec[] } {
  const w = rot ? def.h : def.w;
  const h = rot ? def.w : def.h;
  const body: Vec[] = [];
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) body.push({ x: x + dx, y: y + dy });
  const chairs: Vec[] = def.kind === 'table' ? (rot ? [{ x, y: y - 1 }, { x, y: y + 1 }] : [{ x: x - 1, y }, { x: x + 1, y }]) : [];
  return { body, chairs };
}

function blocksWalking(def: FurnitureDef): boolean {
  return def.kind === 'table' || def.kind === 'station' || def.kind === 'decor';
}

export function buildLayoutFrom(furniture: PlacedFurniture[], upgrades: Record<string, number> = {}): Layout {
  const blocked = new Uint8Array(GRID_W * GRID_H);
  const block = (x: number, y: number) => (blocked[tileKey(x, y)] = 1);
  for (let x = 0; x < GRID_W; x++) {
    block(x, 0);
    block(x, 1);
    block(x, GRID_H - 1);
    block(x, KITCHEN_ROW);
  }
  for (let y = 0; y < GRID_H; y++) {
    block(0, y);
    block(GRID_W - 1, y);
  }
  for (let x = 1; x <= 12; x++) block(x, 4);
  blocked[tileKey(DOOR.x, DOOR.y)] = 0;

  const tables: Table[] = [];
  const seats: Seat[] = [];
  const stations: Station[] = [];
  let comfort = 0;
  let decor = 0;
  let tipBonus = 0;
  const sorted = [...furniture].sort((a, b) => a.uid - b.uid);
  for (const f of sorted) {
    const def = FURNITURE_BY_ID[f.itemId];
    if (!def) continue;
    const { body } = footprint(def, f.x, f.y, f.rot);
    if (blocksWalking(def)) body.forEach((t) => block(t.x, t.y));
    comfort += def.comfort ?? 0;
    decor += def.decor ?? 0;
    tipBonus += def.tips ?? 0;
    if (def.kind === 'table') tables.push({ id: tables.length, uid: f.uid, itemId: f.itemId, tile: { x: f.x, y: f.y }, rot: f.rot });
    if (def.kind === 'station' && def.station) {
      stations.push({ id: f.uid, uid: f.uid, itemId: f.itemId, type: def.station, speed: def.cookSpeed ?? 1, tile: { x: f.x, y: f.y }, workTile: { x: f.x, y: KITCHEN_ROW + 1 } });
    }
  }
  // chairs are walkable (guests walk onto them); seat ids are stable per table uid
  const isFree = (x: number, y: number) => x > 0 && y > 0 && x < GRID_W - 1 && y < GRID_H - 1 && blocked[tileKey(x, y)] === 0;
  for (const t of tables) {
    const def = FURNITURE_BY_ID[t.itemId];
    const { chairs } = footprint(def, t.tile.x, t.tile.y, t.rot);
    chairs.forEach((c, i) => {
      const options: Vec[] = t.rot ? [{ x: c.x - 1, y: c.y }, { x: c.x + 1, y: c.y }, { x: c.x, y: c.y + (i ? 1 : -1) }] : [{ x: c.x, y: c.y - 1 }, { x: c.x, y: c.y + 1 }, { x: c.x + (i ? 1 : -1), y: c.y }];
      const service = options.find((o) => isFree(o.x, o.y) && !(o.x === t.tile.x && o.y === t.tile.y)) ?? options[0];
      seats.push({ id: t.uid * 2 + i, tableId: t.id, tile: c, serviceTile: service, facing: t.rot ? 1 : i === 0 ? 1 : -1 });
    });
  }

  const sigParts = sorted.map((f) => `${f.itemId}@${f.x},${f.y},${f.rot}`).join(';');
  return {
    w: GRID_W,
    h: GRID_H,
    blocked,
    tables,
    seats,
    stations,
    passTile: PASS,
    passKitchenSide: { x: PASS.x, y: PASS.y - 1 },
    passDiningSide: { x: PASS.x, y: PASS.y + 1 },
    door: DOOR,
    queueSpots: QUEUE_SPOTS,
    idleSpots: IDLE_SPOTS,
    furniture: sorted,
    comfort: Math.min(COMFORT_CAP, comfort),
    decor: Math.min(DECOR_CAP, decor),
    tipBonus,
    signature: `${sigParts}|l${upgrades['fairy-lights'] ?? 0}c${upgrades['cozy-cushions'] ?? 0}`,
  };
}

export function buildLayout(state: GameState): Layout {
  return buildLayoutFrom(state.restaurant.furniture, state.restaurant.upgrades);
}

export function isWalkable(layout: Layout, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= layout.w || y >= layout.h) return false;
  return layout.blocked[tileKey(x, y)] === 0;
}

/** Every interaction tile must be reachable from the door. Returns the unreachable ones. */
export function validateReachability(layout: Layout): Vec[] {
  const seen = new Uint8Array(layout.w * layout.h);
  const queue: Vec[] = [layout.door];
  seen[tileKey(layout.door.x, layout.door.y)] = 1;
  while (queue.length) {
    const c = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = c.x + dx;
      const ny = c.y + dy;
      if (!isWalkable(layout, nx, ny) || seen[tileKey(nx, ny)]) continue;
      seen[tileKey(nx, ny)] = 1;
      queue.push({ x: nx, y: ny });
    }
  }
  const required: Vec[] = [
    ...layout.seats.map((s) => s.tile),
    ...layout.seats.map((s) => s.serviceTile),
    ...layout.stations.map((s) => s.workTile),
    layout.passKitchenSide,
    layout.passDiningSide,
    ...layout.queueSpots,
    ...layout.idleSpots,
  ];
  return required.filter((t) => !isWalkable(layout, t.x, t.y) || !seen[tileKey(t.x, t.y)]);
}

export interface PlacementCheck {
  ok: boolean;
  reason: string;
  tiles: Vec[];
}

/**
 * Can `itemId` go at (x, y, rot) given the other furniture? `ignoreUid` lets a piece be moved onto
 * (part of) its own old spot. Checks zone, room bounds, overlaps, reserved tiles and reachability.
 */
export function checkPlacement(furniture: PlacedFurniture[], itemId: string, x: number, y: number, rot: 0 | 1, ignoreUid?: number): PlacementCheck {
  const def = FURNITURE_BY_ID[itemId];
  if (!def) return { ok: false, reason: 'Unknown item', tiles: [] };
  const { body, chairs } = footprint(def, x, y, rot);
  const tiles = [...body, ...chairs];
  const fail = (reason: string): PlacementCheck => ({ ok: false, reason, tiles });

  const inZone = (t: Vec) => {
    switch (def.zone) {
      case 'kitchen':
        return t.y === KITCHEN_ROW && t.x >= 1 && t.x <= GRID_W - 2;
      case 'wall':
        return t.y === WALL_ROW && t.x >= 1 && t.x <= GRID_W - 2;
      default:
        return t.x >= DINING.x0 && t.x <= DINING.x1 && t.y >= DINING.y0 && t.y <= DINING.y1;
    }
  };
  if (!tiles.every(inZone)) {
    return fail(def.zone === 'kitchen' ? 'Kitchen equipment goes against the back wall of the kitchen' : def.zone === 'wall' ? 'Wall decor goes on the back wall' : 'Must be inside the dining room');
  }
  if (def.zone === 'dining' || def.zone === 'floor') {
    if (def.zone === 'dining' && tiles.some((t) => RESERVED_DINING.some((r) => r.x === t.x && r.y === t.y))) return fail('Keep the entrance, the queue and the pass clear');
  }

  // overlap with other pieces in the same "layer"
  const others = furniture.filter((f) => f.uid !== ignoreUid);
  const layerOf = (d: FurnitureDef) => (d.zone === 'floor' ? 'floor' : d.zone === 'wall' ? 'wall' : 'solid');
  for (const o of others) {
    const od = FURNITURE_BY_ID[o.itemId];
    if (!od || layerOf(od) !== layerOf(def)) continue;
    const ofp = footprint(od, o.x, o.y, o.rot);
    const otiles = [...ofp.body, ...ofp.chairs];
    if (tiles.some((t) => otiles.some((u) => u.x === t.x && u.y === t.y))) return fail(`Overlaps the ${od.name}`);
  }

  // reachability with the piece in place
  const candidate: PlacedFurniture = { uid: ignoreUid ?? 1e9, itemId, x, y, rot };
  const layout = buildLayoutFrom([...others, candidate]);
  const unreachable = validateReachability(layout);
  if (unreachable.length) return fail('That would block a path guests or staff need');
  return { ok: true, reason: '', tiles };
}

/** First valid spot for an item, scanning the room row by row (used by auto-place and the simulator). */
export function findPlacement(furniture: PlacedFurniture[], itemId: string): { x: number; y: number; rot: 0 | 1 } | null {
  const def = FURNITURE_BY_ID[itemId];
  if (!def) return null;
  const rows = def.zone === 'kitchen' ? [KITCHEN_ROW] : def.zone === 'wall' ? [WALL_ROW] : [7, 9, 6, 8, 10, 5];
  const cols = def.kind === 'table' ? [4, 8, 12, 6, 10, 3, 5, 7, 9, 11, 13] : def.zone === 'kitchen' ? [4, 6, 2, 12, 8, 10, 3, 5, 7, 9, 11, 13, 1, 14] : [14, 13, 12, 3, 5, 7, 9, 11, 6, 10, 4, 2, 1];
  for (const rot of [0, 1] as const) {
    for (const y of rows) for (const x of cols) if (checkPlacement(furniture, itemId, x, y, rot).ok) return { x, y, rot };
  }
  return null;
}
