import { BALANCE } from '../config/balance';
import type { SimContext } from '../core/context';
import { createRestaurant, reputationStars, type GameState, type LocationSnapshot, type RestaurantState } from '../core/state';
import { LOCATION_BY_ID } from '../data/content';
import { earn, trySpend } from './economy';

/*
 * Location policy
 * ---------------
 * Only the café you are at is simulated in full. Every other unlocked café keeps earning in the background at
 * BALANCE.locations.backgroundEfficiency (50%) of its last measured net income per second, but only if it has
 * hired cooking staff (a chef or barista). The same rate feeds offline rewards. Leaving a café sends its guests
 * home (unpaid orders are cancelled) and its staff stay behind; the owner travels with you.
 */

export function hasCooks(r: RestaurantState): boolean {
  return r.employees.some((e) => e.role === 'chef' || e.role === 'barista');
}

export function backgroundRate(snap: LocationSnapshot): number {
  return hasCooks(snap.restaurant) ? Math.max(0, snap.netPerSecEma) * BALANCE.locations.backgroundEfficiency : 0;
}

export function backgroundIncomePerSec(state: GameState): number {
  return Object.values(state.locations.saved).reduce((sum, snap) => sum + backgroundRate(snap), 0);
}

export function tickBackground(ctx: SimContext, dt: number): void {
  const perSec = backgroundIncomePerSec(ctx.state);
  if (perSec > 0) earn(ctx, (perSec * dt) / 1000, 'background');
}

export function canUnlockLocation(state: GameState, id: string): { ok: boolean; reason: string } {
  const def = LOCATION_BY_ID[id];
  if (!def || !def.playable) return { ok: false, reason: 'Not available in this build' };
  if (state.locations.unlocked.includes(id)) return { ok: false, reason: 'Already unlocked' };
  if (reputationStars(state) < def.unlockStars) return { ok: false, reason: `Requires ${def.unlockStars} Reputation Stars` };
  if (state.currencies.coins < def.unlockCost) return { ok: false, reason: 'Not enough coins' };
  return { ok: true, reason: '' };
}

export function unlockLocation(ctx: SimContext, id: string): { ok: boolean; reason?: string } {
  const check = canUnlockLocation(ctx.state, id);
  if (!check.ok) return check;
  const def = LOCATION_BY_ID[id];
  if (!trySpend(ctx.state, def.unlockCost)) return { ok: false, reason: 'Not enough coins' };
  ctx.state.locations.unlocked.push(id);
  for (const r of def.starterRecipes) if (!ctx.state.recipes.unlocked.includes(r)) ctx.state.recipes.unlocked.push(r);
  return { ok: true };
}

/** Pack the active café away: guests go home, staff stop what they were doing, the owner comes along. */
export function packActive(state: GameState): LocationSnapshot {
  const r = state.restaurant;
  const packed: RestaurantState = {
    ...r,
    customers: [],
    orders: [],
    seatReservations: {},
    stationReservations: {},
    employees: r.employees
      .filter((e) => e.role !== 'owner')
      .map((e) => ({ ...e, task: null, path: [], activity: 'idle' as const, napMs: 0, retryMs: 0 })),
    furniture: r.furniture.map((f) => ({ ...f })),
    upgrades: { ...r.upgrades },
    spawnTimerMs: 3_000,
  };
  return { restaurant: packed, netPerSecEma: state.stats.restaurantNetPerSecEma };
}

/** Switch the active café. Returns false when the target is locked or already active. */
export function switchLocation(state: GameState, id: string): boolean {
  if (!state.locations.unlocked.includes(id) || state.restaurant.locationId === id) return false;
  const leaving = packActive(state);
  const arriving = state.locations.saved[id];
  state.locations.saved[state.restaurant.locationId] = leaving;
  delete state.locations.saved[id];
  state.restaurant = arriving ? arriving.restaurant : createRestaurant(id);
  state.stats.restaurantNetPerSecEma = arriving ? arriving.netPerSecEma : 0;
  return true;
}
