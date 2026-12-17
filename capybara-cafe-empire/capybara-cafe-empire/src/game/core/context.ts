import type { EventBus } from './bus';
import type { ActiveEvent, GameState } from './state';
import type { Layout } from '../systems/layout';

export type IncomeSource = 'click' | 'auto' | 'restaurant' | 'event' | 'offline' | 'quest' | 'background' | 'refund';

export interface ClickResult {
  coins: number;
  crit: boolean;
  combo: number;
}

export interface OfflineSummary {
  elapsedMs: number;
  creditedMs: number;
  coins: number;
  restaurantPerSec: number;
  backgroundPerSec: number;
  autoClickPerSec: number;
  restaurantCounted: boolean;
  capped: boolean;
}

export interface SimEvents {
  coins: { amount: number; source: IncomeSource; seatId?: number; crit?: boolean };
  click: ClickResult;
  purchase: { kind: 'click' | 'restaurant' | 'recipe' | 'hire' | 'train' | 'fire' | 'furniture' | 'location'; id: string };
  orderCreated: { orderId: number; customerId: number; recipeId: string };
  orderPaid: { orderId: number; customerId: number; seatId: number; amount: number; tip: number; satisfaction: number };
  orderReady: { orderId: number };
  customerWalkout: { customerId: number };
  levelUp: { level: number };
  staffLevelUp: { employeeId: number; name: string; level: number };
  achievement: { id: string; name: string; acorns: number };
  eventStarted: { event: ActiveEvent };
  eventEnded: { event: ActiveEvent };
  goldenCaught: { coins: number; acorns: number };
  layoutChanged: { signature: string };
  offline: OfflineSummary;
  prestige: { points: number };
  stateReplaced: Record<string, never>;
  locationChanged: { locationId: string };
  questClaimed: { id: string; coins: number; acorns: number };
  questsReset: { dayKey: string };
  furnitureChanged: { uid: number };
}

/** What every system receives. Systems are plain functions over this context. */
export interface SimContext {
  state: GameState;
  layout: Layout;
  bus: EventBus<SimEvents>;
  random: () => number;
  /** per-second accumulators (runtime only, not saved) */
  runtime: { secRevenue: number; secWages: number; secTimerMs: number; achievementTimerMs: number };
}
