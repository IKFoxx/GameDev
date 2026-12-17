import type { GameState } from '../core/state';
import { reputationStars } from '../core/state';

/* ---------------------------------------------------------------- achievements (30 of 50 planned) */
export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  category: 'clicking' | 'money' | 'service' | 'staff' | 'exploration' | 'prestige';
  acorns: number;
  check: (s: GameState) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-click', name: 'Boop!', description: 'Click the capybara for the first time.', category: 'clicking', acorns: 1, check: (s) => s.stats.totalClicks >= 1 },
  { id: 'clicks-500', name: 'Dedicated Booper', description: 'Click 500 times.', category: 'clicking', acorns: 2, check: (s) => s.stats.totalClicks >= 500 },
  { id: 'clicks-5000', name: 'Paw Workout', description: 'Click 5,000 times.', category: 'clicking', acorns: 5, check: (s) => s.stats.totalClicks >= 5_000 },
  { id: 'combo-25', name: 'In The Zone', description: 'Reach a 25× combo.', category: 'clicking', acorns: 2, check: (s) => s.stats.bestCombo >= 25 },
  { id: 'crit-50', name: 'Lucky Streak', description: 'Land 50 critical clicks.', category: 'clicking', acorns: 3, check: (s) => s.stats.critClicks >= 50 },
  { id: 'coins-1k', name: 'Piggy Bank', description: 'Earn 1,000 coins in total.', category: 'money', acorns: 1, check: (s) => s.stats.lifetimeCoins >= 1_000 },
  { id: 'coins-100k', name: 'Café Capital', description: 'Earn 100,000 coins in total.', category: 'money', acorns: 3, check: (s) => s.stats.lifetimeCoins >= 1e5 },
  { id: 'coins-10m', name: 'Capybara Tycoon', description: 'Earn 10 million coins in total.', category: 'money', acorns: 8, check: (s) => s.stats.lifetimeCoins >= 1e7 },
  { id: 'first-order', name: 'Open For Business', description: 'Get paid for your first order.', category: 'service', acorns: 1, check: (s) => s.stats.ordersPaid >= 1 },
  { id: 'orders-100', name: 'Regulars', description: 'Get paid for 100 orders.', category: 'service', acorns: 3, check: (s) => s.stats.ordersPaid >= 100 },
  { id: 'stars-5', name: 'Five Stars', description: 'Earn 5 Reputation Stars.', category: 'service', acorns: 4, check: (s) => reputationStars(s) >= 5 },
  { id: 'first-hire', name: 'Team Player', description: 'Hire your first employee.', category: 'staff', acorns: 1, check: (s) => s.stats.staffHired >= 1 },
  { id: 'full-team', name: 'The Gang Is Here', description: 'Employ Bram, Kees, Pip and Henk at once.', category: 'staff', acorns: 5, check: (s) => ['bram', 'kees', 'pip', 'henk'].every((t) => s.restaurant.employees.some((e) => e.templateId === t)) },
  { id: 'golden-visit', name: 'Golden Guest', description: 'Catch a Golden Capybara.', category: 'exploration', acorns: 2, check: (s) => s.stats.goldenCapybarasCaught >= 1 },
  { id: 'clicks-50000', name: 'Legendary Booper', description: 'Click 50,000 times.', category: 'clicking', acorns: 10, check: (s) => s.stats.totalClicks >= 50_000 },
  { id: 'combo-50', name: 'Perfect Rhythm', description: 'Reach the maximum 50× combo.', category: 'clicking', acorns: 4, check: (s) => s.stats.bestCombo >= 50 },
  { id: 'coins-1b', name: 'Billionaire Rodent', description: 'Earn 1 billion coins in total.', category: 'money', acorns: 12, check: (s) => s.stats.lifetimeCoins >= 1e9 },
  { id: 'tips-10k', name: 'Generous Guests', description: 'Collect 10,000 coins in tips.', category: 'money', acorns: 3, check: (s) => s.stats.tipsEarned >= 10_000 },
  { id: 'orders-1000', name: 'Kitchen Machine', description: 'Get paid for 1,000 orders.', category: 'service', acorns: 5, check: (s) => s.stats.ordersPaid >= 1_000 },
  { id: 'happy-100', name: 'Delightful', description: 'Delight 100 guests (80+ satisfaction).', category: 'service', acorns: 3, check: (s) => s.stats.happyGuests >= 100 },
  { id: 'stars-20', name: 'Talk Of The River', description: 'Earn 20 Reputation Stars.', category: 'service', acorns: 6, check: (s) => reputationStars(s) >= 20 },
  { id: 'staff-lv5', name: 'Mentor', description: 'Get any staff member to level 5.', category: 'staff', acorns: 3, check: (s) => s.restaurant.employees.some((e) => e.level >= 5) },
  { id: 'staff-lv10', name: 'Master Chef Academy', description: 'Get any staff member to level 10.', category: 'staff', acorns: 6, check: (s) => s.restaurant.employees.some((e) => e.level >= 10) },
  { id: 'furniture-10', name: 'Interior Designer', description: 'Place 10 pieces of furniture.', category: 'exploration', acorns: 3, check: (s) => s.stats.furniturePlaced >= 10 },
  { id: 'second-cafe', name: 'Into The Woods', description: 'Open the Forest Bakery.', category: 'exploration', acorns: 6, check: (s) => s.locations.unlocked.includes('forest-bakery') },
  { id: 'golden-10', name: 'Gold Rush', description: 'Catch 10 golden capybaras.', category: 'exploration', acorns: 5, check: (s) => s.stats.goldenCapybarasCaught >= 10 },
  { id: 'lunch-rush', name: 'Survived The Rush', description: 'Get through a Lunch Rush.', category: 'service', acorns: 2, check: (s) => s.stats.lunchRushes >= 1 },
  { id: 'quests-10', name: 'Busy Bee', description: 'Claim 10 quests.', category: 'exploration', acorns: 4, check: (s) => s.stats.questsClaimed >= 10 },
  { id: 'menu-8', name: 'Full Menu', description: 'Know 8 recipes.', category: 'service', acorns: 4, check: (s) => s.recipes.unlocked.length >= 8 },
  { id: 'first-prestige', name: 'A New Legacy', description: 'Prestige for the first time.', category: 'prestige', acorns: 10, check: (s) => s.prestige.timesPrestiged >= 1 },
];

/* ---------------------------------------------------------------- locations (2 of 8 playable in this build) */
export interface LocationDef {
  id: string;
  name: string;
  theme: string;
  modifier: string;
  unlockText: string;
  playable: boolean;
  unlockCost: number;
  unlockStars: number;
  /** price multiplier per recipe category */
  priceBonus: Partial<Record<string, number>>;
  /** accessories guests wear here */
  accessories: readonly string[];
  /** recipes granted for free on arrival */
  starterRecipes: string[];
  /** customer patience multiplier */
  patience?: number;
}

export const LOCATIONS: LocationDef[] = [
  { id: 'riverside', name: 'Riverside Café', theme: 'Willow trees, reeds and a lazy river.', modifier: 'A balanced starter café.', unlockText: 'Starting location', playable: true, unlockCost: 0, unlockStars: 0, priceBonus: {}, accessories: ['none', 'beret', 'scarf', 'glasses'], starterRecipes: ['lemonade'] },
  { id: 'forest-bakery', name: 'Forest Bakery', theme: 'Mossy beams, mushroom lamps and a giant oven.', modifier: 'Bakery dishes sell for 25% more. Guests are a little more patient.', unlockText: '12 Reputation Stars and 750K coins', playable: true, unlockCost: 750_000, unlockStars: 12, priceBonus: { bakery: 1.25 }, accessories: ['none', 'mushroom', 'leaf', 'glasses'], starterRecipes: ['pine-honey-tea'], patience: 1.2 },
  { id: 'tropical-juice-bar', name: 'Tropical Juice Bar', theme: 'Palm leaves, surf boards, fruit stands.', modifier: 'Drinks cook 30% faster.', unlockText: '20 Reputation Stars', playable: false, unlockCost: 0, unlockStars: 20, priceBonus: {}, accessories: [], starterRecipes: [] },
  { id: 'mountain-tea-house', name: 'Mountain Tea House', theme: 'Paper lanterns and a misty valley view.', modifier: 'Customers are more patient.', unlockText: '35 Reputation Stars', playable: false, unlockCost: 0, unlockStars: 35, priceBonus: {}, accessories: [], starterRecipes: [] },
  { id: 'city-bistro', name: 'City Capybara Bistro', theme: 'Brick walls, neon sign, busy street.', modifier: 'Double arrivals, lower patience.', unlockText: '50 Reputation Stars', playable: false, unlockCost: 0, unlockStars: 50, priceBonus: {}, accessories: [], starterRecipes: [] },
  { id: 'sakura-garden', name: 'Sakura Garden Restaurant', theme: 'Blossom petals over a koi pond.', modifier: 'Decor counts double.', unlockText: '70 Reputation Stars', playable: false, unlockCost: 0, unlockStars: 70, priceBonus: {}, accessories: [], starterRecipes: [] },
  { id: 'royal-palace', name: 'Royal Capybara Palace', theme: 'Velvet, chandeliers, tiny crowns.', modifier: 'Huge tips, picky guests.', unlockText: '1 Capybara Legacy prestige', playable: false, unlockCost: 0, unlockStars: 0, priceBonus: {}, accessories: [], starterRecipes: [] },
  { id: 'moonlight-cafe', name: 'Moonlight Café', theme: 'A night café under the stars.', modifier: 'Open only at night; mystery guests.', unlockText: '3 Capybara Legacy prestiges', playable: false, unlockCost: 0, unlockStars: 0, priceBonus: {}, accessories: [], starterRecipes: [] },
];

export const LOCATION_BY_ID: Record<string, LocationDef> = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));

/* ---------------------------------------------------------------- customers: 5 fur colours × 4 accessories per café */
export const FUR_COLORS = [0xa86b3c, 0x8a5a33, 0xc48a55, 0x6e4a2e, 0xd2a679] as const;
export const CUSTOMER_VARIANTS = FUR_COLORS.length * 4;

export function variantParts(variant: number, locationId = 'riverside'): { fur: number; furIndex: number; accessory: string } {
  const v = ((variant % CUSTOMER_VARIANTS) + CUSTOMER_VARIANTS) % CUSTOMER_VARIANTS;
  const furIndex = v % FUR_COLORS.length;
  const acc = (LOCATION_BY_ID[locationId] ?? LOCATIONS[0]).accessories;
  return { fur: FUR_COLORS[furIndex], furIndex, accessory: acc[Math.floor(v / FUR_COLORS.length)] ?? 'none' };
}
