export type StationType = 'drinks' | 'oven';
export type RecipeCategory = 'drink' | 'bakery' | 'breakfast' | 'soup' | 'dessert';

export interface RecipeDef {
  id: string;
  name: string;
  category: RecipeCategory;
  station: StationType;
  ingredients: string[];
  prepMs: number;
  salePrice: number;
  xp: number;
  /** relative order weight among unlocked recipes */
  popularity: number;
  unlockLevel: number;
  unlockCost: number;
  /** base satisfaction contribution of the dish (0–15) */
  quality: number;
  /** texture key of the generated icon */
  asset: string;
  /** cafés whose menu can include it */
  locations: string[];
}

/** Vertical-slice recipe list (8 of the 40 planned for full release). */
const RIVER = ['riverside'];
const FOREST = ['forest-bakery'];
const BOTH = ['riverside', 'forest-bakery'];

/** 16 of the 40 recipes planned for full release: 9 at the Riverside Café, 9 at the Forest Bakery (2 shared). */
export const RECIPES: RecipeDef[] = [
  { id: 'lemonade', name: 'Lemonade', category: 'drink', station: 'drinks', ingredients: ['lemon', 'water', 'honey'], prepMs: 3_000, salePrice: 8, xp: 2, popularity: 5, unlockLevel: 1, unlockCost: 0, quality: 4, asset: 'icon-lemonade', locations: RIVER },
  { id: 'coffee', name: 'Coffee', category: 'drink', station: 'drinks', ingredients: ['coffee beans', 'water'], prepMs: 4_000, salePrice: 11, xp: 3, popularity: 6, unlockLevel: 1, unlockCost: 900, quality: 6, asset: 'icon-coffee', locations: BOTH },
  { id: 'yuzu-soda', name: 'Yuzu Soda', category: 'drink', station: 'drinks', ingredients: ['yuzu', 'sparkling water', 'mint'], prepMs: 3_500, salePrice: 26, xp: 4, popularity: 5, unlockLevel: 2, unlockCost: 3_500, quality: 7, asset: 'icon-yuzu-soda', locations: RIVER },
  { id: 'berry-muffin', name: 'Berry Muffin', category: 'bakery', station: 'oven', ingredients: ['flour', 'berries', 'butter', 'sugar'], prepMs: 6_500, salePrice: 22, xp: 5, popularity: 5, unlockLevel: 3, unlockCost: 5_000, quality: 8, asset: 'icon-muffin', locations: BOTH },
  { id: 'pancakes', name: 'Fluffy Pancakes', category: 'breakfast', station: 'oven', ingredients: ['flour', 'milk', 'eggs', 'maple syrup'], prepMs: 8_000, salePrice: 42, xp: 8, popularity: 5, unlockLevel: 4, unlockCost: 15_000, quality: 9, asset: 'icon-pancakes', locations: RIVER },
  { id: 'tomato-soup', name: 'Tomato Soup', category: 'soup', station: 'oven', ingredients: ['tomatoes', 'basil', 'cream'], prepMs: 9_000, salePrice: 70, xp: 11, popularity: 4, unlockLevel: 5, unlockCost: 40_000, quality: 10, asset: 'icon-soup', locations: RIVER },
  { id: 'matcha-latte', name: 'Matcha Latte', category: 'drink', station: 'drinks', ingredients: ['matcha', 'oat milk'], prepMs: 5_000, salePrice: 55, xp: 9, popularity: 6, unlockLevel: 7, unlockCost: 150_000, quality: 10, asset: 'icon-matcha', locations: RIVER },
  { id: 'waffles', name: 'Golden Waffles', category: 'breakfast', station: 'oven', ingredients: ['flour', 'eggs', 'butter', 'cream'], prepMs: 10_000, salePrice: 140, xp: 16, popularity: 5, unlockLevel: 9, unlockCost: 600_000, quality: 12, asset: 'icon-waffle', locations: RIVER },
  { id: 'carrot-cake', name: 'Riverside Carrot Cake', category: 'dessert', station: 'oven', ingredients: ['carrots', 'walnuts', 'cream cheese'], prepMs: 12_000, salePrice: 320, xp: 25, popularity: 4, unlockLevel: 12, unlockCost: 3_000_000, quality: 14, asset: 'icon-cake', locations: RIVER },
  // Forest Bakery
  { id: 'pine-honey-tea', name: 'Pine Honey Tea', category: 'drink', station: 'drinks', ingredients: ['pine needles', 'forest honey'], prepMs: 3_500, salePrice: 30, xp: 4, popularity: 5, unlockLevel: 1, unlockCost: 0, quality: 6, asset: 'icon-tea', locations: FOREST },
  { id: 'cinnamon-roll', name: 'Cinnamon Roll', category: 'bakery', station: 'oven', ingredients: ['flour', 'cinnamon', 'brown sugar'], prepMs: 6_000, salePrice: 60, xp: 6, popularity: 6, unlockLevel: 1, unlockCost: 20_000, quality: 8, asset: 'icon-roll', locations: FOREST },
  { id: 'hazelnut-latte', name: 'Hazelnut Latte', category: 'drink', station: 'drinks', ingredients: ['espresso', 'hazelnut', 'milk'], prepMs: 5_000, salePrice: 90, xp: 8, popularity: 6, unlockLevel: 2, unlockCost: 60_000, quality: 9, asset: 'icon-hazelnut', locations: FOREST },
  { id: 'acorn-bread', name: 'Acorn Bread', category: 'bakery', station: 'oven', ingredients: ['acorn flour', 'yeast', 'honey'], prepMs: 8_000, salePrice: 150, xp: 12, popularity: 5, unlockLevel: 3, unlockCost: 180_000, quality: 10, asset: 'icon-bread', locations: FOREST },
  { id: 'mushroom-pie', name: 'Mushroom Pie', category: 'bakery', station: 'oven', ingredients: ['chanterelles', 'thyme', 'pastry'], prepMs: 10_000, salePrice: 300, xp: 18, popularity: 5, unlockLevel: 5, unlockCost: 700_000, quality: 12, asset: 'icon-pie', locations: FOREST },
  { id: 'blackberry-tart', name: 'Blackberry Tart', category: 'dessert', station: 'oven', ingredients: ['blackberries', 'custard', 'pastry'], prepMs: 11_000, salePrice: 600, xp: 26, popularity: 5, unlockLevel: 7, unlockCost: 2_500_000, quality: 13, asset: 'icon-tart', locations: FOREST },
  { id: 'chestnut-cake', name: 'Chestnut Layer Cake', category: 'dessert', station: 'oven', ingredients: ['chestnut cream', 'sponge', 'cocoa'], prepMs: 14_000, salePrice: 1_300, xp: 40, popularity: 4, unlockLevel: 10, unlockCost: 12_000_000, quality: 15, asset: 'icon-chestnut-cake', locations: FOREST },
];

export const RECIPE_BY_ID: Record<string, RecipeDef> = Object.fromEntries(RECIPES.map((r) => [r.id, r]));
