import type { SimContext } from '../core/context';
import type { PlacedFurniture } from '../core/state';
import { FURNITURE_BY_ID, availableAt } from '../data/furniture';
import { scaledCost } from '../core/numbers';
import { checkPlacement, findPlacement, type PlacementCheck } from './layout';
import { trySpend, earn } from './economy';

export const SELL_REFUND = 0.5;

export type EditOp =
  | { kind: 'place'; uid: number; cost: number }
  | { kind: 'move'; uid: number; from: { x: number; y: number; rot: 0 | 1 } }
  | { kind: 'sell'; piece: PlacedFurniture; refund: number };

export interface EditResult {
  ok: boolean;
  reason?: string;
  uid?: number;
}

export function ownedCount(ctx: SimContext, itemId: string): number {
  return ctx.state.restaurant.furniture.filter((f) => f.itemId === itemId).length;
}

export function furnitureCost(ctx: SimContext, itemId: string): number {
  const def = FURNITURE_BY_ID[itemId];
  if (!def) return Infinity;
  return scaledCost(def.baseCost, def.growth, ownedCount(ctx, itemId));
}

export function canBuy(ctx: SimContext, itemId: string): { ok: boolean; reason: string } {
  const def = FURNITURE_BY_ID[itemId];
  if (!def) return { ok: false, reason: 'Unknown item' };
  if (!availableAt(def, ctx.state.restaurant.locationId)) return { ok: false, reason: 'Not sold at this café' };
  if (ownedCount(ctx, itemId) >= def.maxCount) return { ok: false, reason: `You have the maximum (${def.maxCount})` };
  const u = def.unlock(ctx.state);
  if (!u.ok) return u;
  return { ok: true, reason: '' };
}

export function checkPiece(ctx: SimContext, itemId: string, x: number, y: number, rot: 0 | 1, ignoreUid?: number): PlacementCheck {
  return checkPlacement(ctx.state.restaurant.furniture, itemId, x, y, rot, ignoreUid);
}

/** Is a placed piece currently used by a guest or a cook? Such pieces can't be moved or sold. */
export function pieceInUse(ctx: SimContext, uid: number): boolean {
  const r = ctx.state.restaurant;
  const piece = r.furniture.find((f) => f.uid === uid);
  if (!piece) return false;
  const def = FURNITURE_BY_ID[piece.itemId];
  if (def?.kind === 'table') return r.seatReservations[uid * 2] != null || r.seatReservations[uid * 2 + 1] != null;
  if (def?.kind === 'station') return r.stationReservations[uid] != null;
  return false;
}

/** Would removing this piece leave the café unable to work at all? */
function isLastEssential(ctx: SimContext, uid: number): string | null {
  const r = ctx.state.restaurant;
  const piece = r.furniture.find((f) => f.uid === uid);
  const def = piece && FURNITURE_BY_ID[piece.itemId];
  if (!def) return null;
  const others = r.furniture.filter((f) => f.uid !== uid).map((f) => FURNITURE_BY_ID[f.itemId]);
  if (def.kind === 'table' && !others.some((d) => d?.kind === 'table')) return 'Your café needs at least one table';
  if (def.station === 'drinks' && !others.some((d) => d?.station === 'drinks')) return 'Your café needs at least one drinks station';
  return null;
}

export function placeFurniture(ctx: SimContext, itemId: string, x: number, y: number, rot: 0 | 1): { result: EditResult; op?: EditOp } {
  const buy = canBuy(ctx, itemId);
  if (!buy.ok) return { result: { ok: false, reason: buy.reason } };
  const check = checkPiece(ctx, itemId, x, y, rot);
  if (!check.ok) return { result: { ok: false, reason: check.reason } };
  const cost = furnitureCost(ctx, itemId);
  if (!trySpend(ctx.state, cost)) return { result: { ok: false, reason: 'Not enough coins' } };
  const r = ctx.state.restaurant;
  const uid = r.nextId++;
  r.furniture.push({ uid, itemId, x, y, rot, paid: cost });
  ctx.state.stats.furniturePlaced++;
  return { result: { ok: true, uid }, op: { kind: 'place', uid, cost } };
}

export function movePiece(ctx: SimContext, uid: number, x: number, y: number, rot: 0 | 1): { result: EditResult; op?: EditOp } {
  const piece = ctx.state.restaurant.furniture.find((f) => f.uid === uid);
  if (!piece) return { result: { ok: false, reason: 'Unknown piece' } };
  if (pieceInUse(ctx, uid)) return { result: { ok: false, reason: 'Someone is using it right now' } };
  const check = checkPiece(ctx, piece.itemId, x, y, rot, uid);
  if (!check.ok) return { result: { ok: false, reason: check.reason } };
  const from = { x: piece.x, y: piece.y, rot: piece.rot };
  Object.assign(piece, { x, y, rot });
  return { result: { ok: true, uid }, op: { kind: 'move', uid, from } };
}

export function sellPiece(ctx: SimContext, uid: number): { result: EditResult; op?: EditOp } {
  const r = ctx.state.restaurant;
  const piece = r.furniture.find((f) => f.uid === uid);
  if (!piece) return { result: { ok: false, reason: 'Unknown piece' } };
  if (pieceInUse(ctx, uid)) return { result: { ok: false, reason: 'Someone is using it right now' } };
  const essential = isLastEssential(ctx, uid);
  if (essential) return { result: { ok: false, reason: essential } };
  const refund = Math.floor((piece.paid ?? 0) * SELL_REFUND);
  r.furniture = r.furniture.filter((f) => f.uid !== uid);
  if (refund > 0) earn(ctx, refund, 'refund');
  return { result: { ok: true, uid }, op: { kind: 'sell', piece: { ...piece }, refund } };
}

export function undoOp(ctx: SimContext, op: EditOp): EditResult {
  const r = ctx.state.restaurant;
  switch (op.kind) {
    case 'place': {
      if (!r.furniture.some((f) => f.uid === op.uid)) return { ok: false, reason: 'That piece is gone' };
      if (pieceInUse(ctx, op.uid)) return { ok: false, reason: 'Someone is using it right now' };
      if (isLastEssential(ctx, op.uid)) return { ok: false, reason: isLastEssential(ctx, op.uid)! };
      r.furniture = r.furniture.filter((f) => f.uid !== op.uid);
      ctx.state.currencies.coins += op.cost; // full refund: it never happened
      ctx.state.stats.coinsSpent -= op.cost;
      ctx.state.stats.furniturePlaced = Math.max(0, ctx.state.stats.furniturePlaced - 1);
      return { ok: true, uid: op.uid };
    }
    case 'move':
      return movePiece(ctx, op.uid, op.from.x, op.from.y, op.from.rot).result;
    case 'sell': {
      const check = checkPiece(ctx, op.piece.itemId, op.piece.x, op.piece.y, op.piece.rot);
      if (!check.ok) return { ok: false, reason: check.reason };
      if (!trySpend(ctx.state, op.refund)) return { ok: false, reason: 'Not enough coins to buy it back' };
      r.furniture.push({ ...op.piece });
      return { ok: true, uid: op.piece.uid };
    }
  }
}

export function autoPlace(ctx: SimContext, itemId: string): { result: EditResult; op?: EditOp } {
  const spot = findPlacement(ctx.state.restaurant.furniture, itemId);
  if (!spot) return { result: { ok: false, reason: 'No free spot for it' } };
  return placeFurniture(ctx, itemId, spot.x, spot.y, spot.rot);
}
