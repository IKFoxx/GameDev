import type { GameState } from '../core/state';
import { reputationStars } from '../core/state';

export type QuestMetric =
  | 'clicks'
  | 'crits'
  | 'coinsEarned'
  | 'ordersPaid'
  | 'tipsEarned'
  | 'happyGuests'
  | 'goldenCaught'
  | 'staffHired'
  | 'staffTrained'
  | 'furniturePlaced'
  | 'recipesUnlocked'
  | 'stars'
  | 'cafeLevel'
  | 'locations'
  | 'achievements'
  | 'lunchRushes';

export function metricValue(s: GameState, m: QuestMetric): number {
  switch (m) {
    case 'clicks':
      return s.stats.totalClicks;
    case 'crits':
      return s.stats.critClicks;
    case 'coinsEarned':
      return s.stats.lifetimeCoins;
    case 'ordersPaid':
      return s.stats.ordersPaid;
    case 'tipsEarned':
      return s.stats.tipsEarned;
    case 'happyGuests':
      return s.stats.happyGuests;
    case 'goldenCaught':
      return s.stats.goldenCapybarasCaught;
    case 'staffHired':
      return s.stats.staffHired;
    case 'staffTrained':
      return s.stats.staffTrained;
    case 'furniturePlaced':
      return s.stats.furniturePlaced;
    case 'recipesUnlocked':
      return s.recipes.unlocked.length;
    case 'stars':
      return reputationStars(s);
    case 'cafeLevel':
      return Math.max(s.restaurant.level, ...Object.values(s.locations.saved).map((l) => l.restaurant.level));
    case 'locations':
      return s.locations.unlocked.length;
    case 'achievements':
      return s.achievements.unlocked.length;
    case 'lunchRushes':
      return s.stats.lunchRushes;
  }
}

export interface QuestDef {
  id: string;
  title: string;
  metric: QuestMetric;
  /** daily targets scale with your progress at the moment they are handed out */
  target: (s: GameState, incomePerSec: number) => number;
  /** reward in seconds of your estimated income (min 50 coins) */
  rewardSeconds: number;
  acorns: number;
}

const fixed = (n: number) => () => n;
const ofIncome = (seconds: number, min: number) => (_s: GameState, perSec: number) => Math.max(min, Math.round((perSec * seconds) / 10) * 10);

/** 20 daily quests: three are drawn each day at 04:00 local time. Progress counts from the moment they are drawn. */
export const DAILY_QUESTS: QuestDef[] = [
  { id: 'd-boop-300', title: 'Boop the capybara 300 times', metric: 'clicks', target: fixed(300), rewardSeconds: 120, acorns: 0 },
  { id: 'd-boop-1000', title: 'Boop the capybara 1,000 times', metric: 'clicks', target: fixed(1000), rewardSeconds: 300, acorns: 1 },
  { id: 'd-crit-15', title: 'Land 15 critical boops', metric: 'crits', target: fixed(15), rewardSeconds: 150, acorns: 0 },
  { id: 'd-crit-50', title: 'Land 50 critical boops', metric: 'crits', target: fixed(50), rewardSeconds: 300, acorns: 1 },
  { id: 'd-orders-20', title: 'Serve 20 paid orders', metric: 'ordersPaid', target: fixed(20), rewardSeconds: 180, acorns: 0 },
  { id: 'd-orders-60', title: 'Serve 60 paid orders', metric: 'ordersPaid', target: fixed(60), rewardSeconds: 360, acorns: 1 },
  { id: 'd-orders-150', title: 'Serve 150 paid orders', metric: 'ordersPaid', target: fixed(150), rewardSeconds: 600, acorns: 1 },
  { id: 'd-happy-10', title: 'Delight 10 guests (80+ satisfaction)', metric: 'happyGuests', target: fixed(10), rewardSeconds: 180, acorns: 0 },
  { id: 'd-happy-40', title: 'Delight 40 guests (80+ satisfaction)', metric: 'happyGuests', target: fixed(40), rewardSeconds: 420, acorns: 1 },
  { id: 'd-earn-10m', title: 'Earn 10 minutes of income', metric: 'coinsEarned', target: ofIncome(600, 300), rewardSeconds: 180, acorns: 0 },
  { id: 'd-earn-30m', title: 'Earn 30 minutes of income', metric: 'coinsEarned', target: ofIncome(1800, 1000), rewardSeconds: 420, acorns: 1 },
  { id: 'd-tips-5m', title: 'Collect 5 minutes of income in tips', metric: 'tipsEarned', target: ofIncome(300, 100), rewardSeconds: 240, acorns: 0 },
  { id: 'd-golden-1', title: 'Catch a golden capybara', metric: 'goldenCaught', target: fixed(1), rewardSeconds: 240, acorns: 1 },
  { id: 'd-golden-3', title: 'Catch 3 golden capybaras', metric: 'goldenCaught', target: fixed(3), rewardSeconds: 600, acorns: 2 },
  { id: 'd-train-1', title: 'Train a member of staff', metric: 'staffTrained', target: fixed(1), rewardSeconds: 150, acorns: 0 },
  { id: 'd-train-3', title: 'Train staff 3 times', metric: 'staffTrained', target: fixed(3), rewardSeconds: 300, acorns: 1 },
  { id: 'd-furnish-1', title: 'Place a new piece of furniture', metric: 'furniturePlaced', target: fixed(1), rewardSeconds: 150, acorns: 0 },
  { id: 'd-furnish-3', title: 'Place 3 new pieces of furniture', metric: 'furniturePlaced', target: fixed(3), rewardSeconds: 300, acorns: 1 },
  { id: 'd-rush-1', title: 'Get through a Lunch Rush', metric: 'lunchRushes', target: fixed(1), rewardSeconds: 300, acorns: 1 },
  { id: 'd-hire-1', title: 'Hire someone new', metric: 'staffHired', target: fixed(1), rewardSeconds: 200, acorns: 0 },
];

/** 20 long-term quests: absolute goals, each claimable once. */
export const LONG_QUESTS: QuestDef[] = [
  { id: 'l-boop-1k', title: 'Boop 1,000 times', metric: 'clicks', target: fixed(1_000), rewardSeconds: 120, acorns: 1 },
  { id: 'l-boop-10k', title: 'Boop 10,000 times', metric: 'clicks', target: fixed(10_000), rewardSeconds: 600, acorns: 3 },
  { id: 'l-orders-50', title: 'Get paid for 50 orders', metric: 'ordersPaid', target: fixed(50), rewardSeconds: 120, acorns: 1 },
  { id: 'l-orders-500', title: 'Get paid for 500 orders', metric: 'ordersPaid', target: fixed(500), rewardSeconds: 600, acorns: 2 },
  { id: 'l-orders-3000', title: 'Get paid for 3,000 orders', metric: 'ordersPaid', target: fixed(3_000), rewardSeconds: 1800, acorns: 5 },
  { id: 'l-tips-1k', title: 'Collect 1,000 coins in tips', metric: 'tipsEarned', target: fixed(1_000), rewardSeconds: 180, acorns: 1 },
  { id: 'l-tips-250k', title: 'Collect 250K coins in tips', metric: 'tipsEarned', target: fixed(250_000), rewardSeconds: 900, acorns: 3 },
  { id: 'l-happy-50', title: 'Delight 50 guests', metric: 'happyGuests', target: fixed(50), rewardSeconds: 240, acorns: 1 },
  { id: 'l-happy-1000', title: 'Delight 1,000 guests', metric: 'happyGuests', target: fixed(1_000), rewardSeconds: 1200, acorns: 4 },
  { id: 'l-hire-3', title: 'Hire 3 staff', metric: 'staffHired', target: fixed(3), rewardSeconds: 240, acorns: 1 },
  { id: 'l-train-10', title: 'Train staff 10 times', metric: 'staffTrained', target: fixed(10), rewardSeconds: 600, acorns: 2 },
  { id: 'l-furnish-5', title: 'Place 5 pieces of furniture', metric: 'furniturePlaced', target: fixed(5), rewardSeconds: 240, acorns: 1 },
  { id: 'l-furnish-20', title: 'Place 20 pieces of furniture', metric: 'furniturePlaced', target: fixed(20), rewardSeconds: 900, acorns: 3 },
  { id: 'l-recipes-5', title: 'Know 5 recipes', metric: 'recipesUnlocked', target: fixed(5), rewardSeconds: 300, acorns: 1 },
  { id: 'l-recipes-12', title: 'Know 12 recipes', metric: 'recipesUnlocked', target: fixed(12), rewardSeconds: 1200, acorns: 3 },
  { id: 'l-stars-5', title: 'Earn 5 Reputation Stars', metric: 'stars', target: fixed(5), rewardSeconds: 300, acorns: 1 },
  { id: 'l-stars-20', title: 'Earn 20 Reputation Stars', metric: 'stars', target: fixed(20), rewardSeconds: 1200, acorns: 4 },
  { id: 'l-level-10', title: 'Grow a café to level 10', metric: 'cafeLevel', target: fixed(10), rewardSeconds: 900, acorns: 2 },
  { id: 'l-forest', title: 'Open the Forest Bakery', metric: 'locations', target: fixed(2), rewardSeconds: 1200, acorns: 5 },
  { id: 'l-golden-5', title: 'Catch 5 golden capybaras', metric: 'goldenCaught', target: fixed(5), rewardSeconds: 600, acorns: 2 },
];

export const DAILY_BY_ID: Record<string, QuestDef> = Object.fromEntries(DAILY_QUESTS.map((q) => [q.id, q]));
export const LONG_BY_ID: Record<string, QuestDef> = Object.fromEntries(LONG_QUESTS.map((q) => [q.id, q]));
