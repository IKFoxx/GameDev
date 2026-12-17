import { BALANCE } from '../../src/game/config/balance';
import { Simulation } from '../../src/game/core/simulation';
import { createInitialState } from '../../src/game/core/state';
import { FURNITURE_BY_ID } from '../../src/game/data/furniture';
import { DAILY_QUESTS } from '../../src/game/data/quests';
import { checkPlacement, footprint } from '../../src/game/systems/layout';
import { backgroundIncomePerSec } from '../../src/game/systems/locations';
import { computeOfflineReward } from '../../src/game/systems/progression';
import { dayKey, questViews } from '../../src/game/systems/quests';
import { checkInvariants } from '../../src/game/systems/restaurant';
import { deserialize, serialize } from '../../src/game/systems/save';
import { T0, automatedSim, expectOk, newSim, run } from './helpers';

describe('furniture placement', () => {
  it('validates zones, overlaps, reserved tiles and paths', () => {
    const sim = newSim();
    const f = sim.state.restaurant.furniture;
    expect(checkPlacement(f, 'table-round', 8, 7, 0).ok).toBe(true);
    expect(checkPlacement(f, 'table-round', 4, 7, 0).reason).toMatch(/Overlaps/); // starter table
    expect(checkPlacement(f, 'table-round', 5, 2, 0).reason).toMatch(/dining room/);
    expect(checkPlacement(f, 'oven', 6, 7, 0).reason).toMatch(/back wall of the kitchen/);
    expect(checkPlacement(f, 'oven', 6, 2, 0).ok).toBe(true);
    expect(checkPlacement(f, 'plant-pot', 1, 8, 0).reason).toMatch(/queue/); // queue spot
    expect(checkPlacement(f, 'plant-pot', 8, 5, 0).reason).toMatch(/pass/);
    expect(checkPlacement(f, 'painting-river', 5, 1, 0).ok).toBe(true);
    // rugs don't block and may sit under a table's chairs, but not on another rug
    expect(checkPlacement(f, 'rug-sage', 3, 7, 0).ok).toBe(true);
  });

  it('blocks placements that would wall off a seat', () => {
    const sim = newSim();
    sim.state.currencies.coins = 1e9;
    // the starter table at (4,7) has chairs at (3,7) and (5,7); seal the right chair from every side
    expectOk(sim.placeFurniture('plant-pot', 5, 6, 0));
    expectOk(sim.placeFurniture('plant-pot', 6, 7, 0));
    const res = sim.placeFurniture('plant-pot', 5, 8, 0);
    expect(res.ok).toBe(false);
    expect(res.reason).toMatch(/block a path/);
  });

  it('charges scaled costs, rotates, moves, sells for half and undoes everything', () => {
    const sim = newSim();
    sim.state.currencies.coins = 100_000;
    const c0 = sim.furnitureCost('table-round');
    const placed = sim.placeFurniture('table-round', 8, 7, 0);
    expectOk(placed);
    expect(sim.state.currencies.coins).toBe(100_000 - c0);
    expect(sim.furnitureCost('table-round')).toBe(Math.ceil(c0 * FURNITURE_BY_ID['table-round'].growth));
    expect(sim.layout.seats.length).toBe(4);

    expectOk(sim.moveFurniture(placed.uid!, 9, 8, 1)); // rotated: chairs above and below
    const t = sim.layout.tables.find((x) => x.uid === placed.uid)!;
    expect(t.rot).toBe(1);
    const chairs = sim.layout.seats.filter((s) => s.tableId === t.id).map((s) => s.tile);
    expect(chairs).toEqual(footprint(FURNITURE_BY_ID['table-round'], 9, 8, 1).chairs);

    const beforeSell = sim.state.currencies.coins;
    expectOk(sim.sellFurniture(placed.uid!));
    expect(sim.state.currencies.coins).toBe(beforeSell + Math.floor(c0 / 2));
    // undo the sale, the move, then the purchase: back to the start, fully refunded
    expectOk(sim.undoEdit());
    expectOk(sim.undoEdit());
    expect(sim.state.restaurant.furniture.find((x) => x.uid === placed.uid)).toMatchObject({ x: 8, y: 7, rot: 0 });
    expectOk(sim.undoEdit());
    expect(sim.state.currencies.coins).toBe(100_000);
    expect(sim.undoEdit().ok).toBe(false);
  });

  it('refuses to move or sell pieces in use, and the last table or drinks station', () => {
    const sim = newSim(3);
    expect(sim.sellFurniture(1).reason).toMatch(/at least one table/);
    expect(sim.sellFurniture(2).reason).toMatch(/drinks station/);
    for (let i = 0; i < 400; i++) {
      run(sim, 100);
      if (Object.keys(sim.state.restaurant.seatReservations).length) break;
    }
    sim.state.currencies.coins = 1e6;
    expectOk(sim.placeFurniture('table-round', 8, 9, 0));
    expect(sim.moveFurniture(1, 12, 9, 0).reason).toMatch(/using it/);
  });

  it('refunds do not count as earnings (no prestige farming by buying and selling)', () => {
    const sim = newSim();
    sim.state.currencies.coins = 1e6;
    const r = sim.placeFurniture('lantern', 13, 8, 0);
    const run0 = sim.state.prestige.runCoins;
    expectOk(sim.sellFurniture(r.uid!));
    expect(sim.state.prestige.runCoins).toBe(run0);
    expect(sim.state.stats.lifetimeCoins).toBe(0);
  });

  it('decor and comfort from furniture raise satisfaction', () => {
    const plain = automatedSim(12);
    const fancy = automatedSim(12);
    fancy.state.currencies.coins = 1e9;
    fancy.state.restaurant.level = 10;
    for (const id of ['bookshelf', 'lantern', 'rug-sage', 'rug-blossom', 'painting-river', 'wall-plates', 'lemon-tree']) expectOk(fancy.autoPlace(id));
    expect(fancy.layout.decor).toBeGreaterThan(plain.layout.decor + 15);
    let sumA = 0, sumB = 0, nA = 0, nB = 0;
    plain.bus.on('orderPaid', (e) => { sumA += e.satisfaction; nA++; });
    fancy.bus.on('orderPaid', (e) => { sumB += e.satisfaction; nB++; });
    run(plain, 10 * 60_000);
    run(fancy, 10 * 60_000);
    expect(sumB / nB).toBeGreaterThan(sumA / nA + 5);
  });
});

describe('second location: Forest Bakery', () => {
  function readySim(): Simulation {
    const sim = automatedSim(17);
    run(sim, 5 * 60_000); // measured income for the riverside café
    sim.state.currencies.reputation = 12 * 12;
    sim.state.currencies.coins = 2e6;
    return sim;
  }

  it('unlocks with stars and coins, then travels with its own menu and furniture', () => {
    const sim = newSim();
    expect(sim.unlockLocation('forest-bakery').reason).toMatch(/Reputation Stars/);
    const s = readySim();
    expectOk(s.unlockLocation('forest-bakery'));
    expect(s.state.currencies.coins).toBe(2e6 - 750_000);
    expect(s.state.recipes.unlocked).toContain('pine-honey-tea');
    expectOk(s.travel('forest-bakery'));
    expect(s.state.restaurant.locationId).toBe('forest-bakery');
    expect(s.layout.stations.some((st) => st.type === 'oven')).toBe(true);
    expect(s.state.restaurant.employees.map((e) => e.role)).toEqual(['owner']);
    run(s, 4 * 60_000);
    expect(checkInvariants(s)).toEqual([]);
    expect(s.state.stats.ordersPaid).toBeGreaterThan(0);
    // forest guests only order forest dishes
    const ordered = new Set<string>();
    s.bus.on('orderCreated', (e) => ordered.add(e.recipeId));
    run(s, 2 * 60_000);
    for (const r of ordered) expect(['pine-honey-tea', 'coffee', 'berry-muffin', 'cinnamon-roll']).toContain(r);
  });

  it('the café you leave earns in the background at 50% of its measured rate, if it has cooks', () => {
    const s = readySim();
    expectOk(s.unlockLocation('forest-bakery'));
    const ema = s.state.stats.restaurantNetPerSecEma;
    expect(ema).toBeGreaterThan(0);
    expectOk(s.travel('forest-bakery'));
    const saved = s.state.locations.saved['riverside'];
    expect(saved.restaurant.customers).toEqual([]); // guests went home
    expect(saved.restaurant.employees.some((e) => e.templateId === 'bram')).toBe(true); // staff stayed
    expect(backgroundIncomePerSec(s.state)).toBeCloseTo(ema * BALANCE.locations.backgroundEfficiency, 6);
    const before = s.state.stats.backgroundCoins;
    run(s, 10_000);
    expect(s.state.stats.backgroundCoins - before).toBeCloseTo(ema * 0.5 * 10, 3);
    // and it is part of offline rewards
    const off = computeOfflineReward(s.state, s.state.meta.lastSeenAt + 3_600_000);
    expect(off.backgroundPerSec).toBeCloseTo(ema * 0.5, 6);
    // travelling back restores the café and its measured rate
    expectOk(s.travel('riverside'));
    expect(s.state.restaurant.employees.some((e) => e.templateId === 'bram')).toBe(true);
    expect(s.state.stats.restaurantNetPerSecEma).toBeCloseTo(ema, 6);
    expect(Object.keys(s.state.locations.saved)).toEqual(['forest-bakery']);
  });

  it('named staff can only work at one café', () => {
    const s = readySim();
    expectOk(s.unlockLocation('forest-bakery'));
    expectOk(s.travel('forest-bakery'));
    expect(s.hire('bram').reason).toMatch(/another café/);
    s.state.restaurant.level = 5;
    expectOk(s.hire('trainee-chef')); // generic hires are per café
  });

  it('switching cafés never pays for unfinished orders', () => {
    const s = readySim();
    expectOk(s.unlockLocation('forest-bakery'));
    let paid = 0;
    s.bus.on('orderPaid', () => paid++);
    const orders = s.state.stats.ordersPaid;
    expectOk(s.travel('forest-bakery'));
    expect(s.state.stats.ordersPaid).toBe(orders);
    expect(paid).toBe(0);
  });

  it('a save with two cafés round-trips', () => {
    const s = readySim();
    expectOk(s.unlockLocation('forest-bakery'));
    expectOk(s.travel('forest-bakery'));
    run(s, 60_000);
    const loaded = deserialize(serialize(s.state, T0));
    expect(loaded.ok).toBe(true);
    const b = new Simulation(loaded.state!);
    expect(b.state.locations.saved['riverside'].restaurant.employees.length).toBe(s.state.locations.saved['riverside'].restaurant.employees.length);
    expectOk(b.travel('riverside'));
    expect(checkInvariants(b)).toEqual([]);
  });
});

describe('quests', () => {
  const at = (y: number, m: number, d: number, h: number, min = 0) => new Date(y, m - 1, d, h, min).getTime();

  it('draws three dailies on different metrics and resets at 04:00 local time', () => {
    const sim = newSim(5);
    sim.state.meta.lastSeenAt = at(2026, 12, 17, 10);
    sim.frame(at(2026, 12, 17, 10));
    const first = sim.state.quests.daily.map((d) => d.id);
    expect(first.length).toBe(3);
    const metrics = first.map((id) => DAILY_QUESTS.find((q) => q.id === id)!.metric);
    expect(new Set(metrics).size).toBe(3);
    expect(dayKey(at(2026, 12, 18, 3, 59))).toBe('2026-12-17');
    expect(dayKey(at(2026, 12, 18, 4, 0))).toBe('2026-12-18');
    sim.state.meta.lastSeenAt = at(2026, 12, 18, 3, 59);
    sim.frame(at(2026, 12, 18, 3, 59));
    expect(sim.state.quests.daily.map((d) => d.id)).toEqual(first);
    sim.state.meta.lastSeenAt = at(2026, 12, 18, 4, 0);
    sim.frame(at(2026, 12, 18, 4, 0));
    expect(sim.state.quests.dayKey).toBe('2026-12-18');
  });

  it('daily progress counts from when the quest was drawn, and rewards are granted once', () => {
    const sim = newSim(5);
    sim.state.stats.totalClicks = 5_000; // old clicks must not count
    sim.state.quests.dayKey = '';
    sim.frame(T0);
    sim.state.quests.daily = [{ id: 'd-boop-300', baseline: sim.state.stats.totalClicks, claimed: false, target: 300 }];
    expect(sim.claimQuest('d-boop-300').reason).toMatch(/Not finished/);
    sim.state.stats.totalClicks += 300;
    const coins = sim.state.currencies.coins;
    expectOk(sim.claimQuest('d-boop-300'));
    expect(sim.state.currencies.coins).toBeGreaterThan(coins);
    expect(sim.claimQuest('d-boop-300').reason).toMatch(/Already claimed/);
  });

  it('long-term quests are absolute and claimable once', () => {
    const sim = newSim();
    sim.state.stats.ordersPaid = 60;
    const acorns = sim.state.currencies.goldenAcorns;
    expectOk(sim.claimQuest('l-orders-50'));
    expect(sim.state.currencies.goldenAcorns).toBe(acorns + 1);
    expect(sim.claimQuest('l-orders-50').ok).toBe(false);
    expect(sim.claimQuest('l-orders-500').ok).toBe(false);
    expect(questViews(sim.state).filter((v) => v.kind === 'long').length).toBe(20);
  });
});

describe('save v2 → v3 migration', () => {
  it('turns slot upgrades into placed furniture and keeps staff', () => {
    const v3 = createInitialState(T0);
    const v2: Record<string, any> = JSON.parse(JSON.stringify(v3));
    v2.version = 2;
    v2.upgrades = { click: { 'better-paws': 4 }, restaurant: { 'extra-table': 2, oven: 1, 'potted-plants': 2, 'cozy-cushions': 3 } };
    delete v2.restaurant.furniture;
    delete v2.restaurant.upgrades;
    delete v2.locations;
    delete v2.quests;
    v2.restaurant.employees = [{ id: 7, templateId: 'bram', name: 'Bram', role: 'chef', personality: 'sleepy', level: 3, xp: 0, pos: { x: 5.5, y: 3.5 }, path: [], activity: 'cooking', task: { kind: 'cook', orderId: 99, stationId: 200, phase: 'cooking' }, napMs: 0, retryMs: 0, tasksDone: 12 }];
    v2.restaurant.customers = [{ id: 98 }];
    const text = JSON.stringify({ format: 'capybara-cafe-empire-save', version: 2, savedAt: T0, state: v2 });
    const res = deserialize(text.replace(/"checksum":"[^"]*",?/, ''));
    expect(res.ok).toBe(true);
    const s = res.state!;
    expect(s.version).toBe(3);
    const ids = s.restaurant.furniture.map((f) => f.itemId).sort();
    expect(ids).toEqual(['drinks-counter', 'oven', 'plant-pot', 'plant-pot', 'table-round', 'table-round', 'table-round']);
    expect(s.restaurant.upgrades).toEqual({ 'cozy-cushions': 3 });
    expect(s.upgrades.click['better-paws']).toBe(4);
    expect(s.restaurant.employees[0].task).toBeNull();
    const sim = new Simulation(s);
    expect(sim.layout.seats.length).toBe(6);
    run(sim, 2 * 60_000);
    expect(checkInvariants(sim)).toEqual([]);
  });
});
