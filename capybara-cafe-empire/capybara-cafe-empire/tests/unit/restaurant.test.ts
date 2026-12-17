import type { SimEvents } from '../../src/game/core/context';
import { validateReachability } from '../../src/game/systems/layout';
import { checkInvariants } from '../../src/game/systems/restaurant';
import { automatedSim, expectOk, newSim, run } from './helpers';

describe('restaurant simulation', () => {
  it('serves customers with only the owner and pays only for completed orders', () => {
    const sim = newSim(3);
    const paid: SimEvents['orderPaid'][] = [];
    const created = new Set<number>();
    sim.bus.on('orderCreated', (e) => created.add(e.orderId));
    sim.bus.on('orderPaid', (e) => paid.push(e));
    run(sim, 5 * 60_000);
    expect(paid.length).toBeGreaterThan(3);
    // each payment is for a distinct order that was actually created
    const ids = paid.map((p) => p.orderId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(created.has(id)).toBe(true);
    expect(sim.state.stats.ordersPaid).toBe(paid.length);
    expect(checkInvariants(sim)).toEqual([]);
  });

  it('restaurant revenue equals the sum of paid orders (no phantom income)', () => {
    const sim = automatedSim(11);
    let sum = 0;
    sim.bus.on('orderPaid', (e) => (sum += e.amount + e.tip));
    const before = sim.state.stats.restaurantRevenue;
    run(sim, 10 * 60_000);
    expect(sim.state.stats.restaurantRevenue - before).toBeCloseTo(sum, 6);
  });

  it('never deadlocks and keeps reservations consistent over a long busy service', () => {
    const sim = automatedSim(5);
    sim.state.restaurant.upgrades['marketing-flyers'] = 12; // maximum crowd
    for (let minute = 0; minute < 30; minute++) {
      run(sim, 60_000);
      expect(checkInvariants(sim)).toEqual([]);
      for (const c of sim.state.restaurant.customers) {
        // patience + eating + walking bounds every visit; nobody may be stuck in one state for minutes
        expect(c.stateMs).toBeLessThan(120_000);
      }
    }
    expect(sim.state.stats.ordersPaid).toBeGreaterThan(100);
  });

  it('cancels orders when a customer walks out and never pays for them', () => {
    const sim = newSim(9);
    sim.state.restaurant.upgrades['marketing-flyers'] = 12;
    const walkouts: number[] = [];
    const paidCustomers = new Set<number>();
    sim.bus.on('customerWalkout', (e) => walkouts.push(e.customerId));
    sim.bus.on('orderPaid', (e) => paidCustomers.add(e.customerId));
    // remove the owner's ability to work: everyone waits until patience runs out
    sim.state.restaurant.employees[0].napMs = 10 * 60_000;
    run(sim, 3 * 60_000);
    expect(walkouts.length).toBeGreaterThan(0);
    for (const id of walkouts) expect(paidCustomers.has(id)).toBe(false);
    expect(checkInvariants(sim)).toEqual([]);
  });

  it('handles dismissing an employee in the middle of a task', () => {
    const sim = automatedSim(21);
    let dismissedMidTask = 0;
    for (let i = 0; i < 400 && dismissedMidTask < 3; i++) {
      run(sim, 500);
      const busy = sim.state.restaurant.employees.find((e) => e.role !== 'owner' && e.task);
      if (busy) {
        expect(sim.dismiss(busy.id).ok).toBe(true);
        dismissedMidTask++;
        expect(checkInvariants(sim)).toEqual([]);
        sim.state.currencies.coins += 1e4;
        sim.hire(busy.templateId);
      }
    }
    expect(dismissedMidTask).toBe(3);
    run(sim, 60_000);
    expect(checkInvariants(sim)).toEqual([]);
  });

  it('two employees never claim the same order', () => {
    const sim = automatedSim(8);
    sim.state.restaurant.level = 5;
    sim.state.currencies.coins = 1e7;
    expectOk(sim.hire('trainee-chef'));
    expectOk(sim.hire('trainee-waiter'));
    expectOk(sim.hire('trainee-waiter'));
    for (let i = 0; i < 600; i++) {
      run(sim, 1000);
      const claimed = sim.state.restaurant.employees.filter((e) => e.task).map((e) => e.task!.orderId);
      expect(new Set(claimed).size).toBe(claimed.length);
    }
  });

  it('random furniture placements never break reachability', () => {
    const sim = newSim(99);
    sim.state.currencies.coins = 1e12;
    sim.state.restaurant.level = 10;
    const items = ['table-round', 'table-bistro', 'table-cushioned', 'plant-pot', 'lemon-tree', 'bookshelf', 'lantern', 'rug-sage', 'oven', 'drinks-counter', 'painting-river'];
    let placed = 0;
    for (let i = 0; i < 600; i++) {
      const item = items[Math.floor(sim.random() * items.length)];
      const x = Math.floor(sim.random() * 16);
      const y = Math.floor(sim.random() * 12);
      const rot = (sim.random() < 0.5 ? 0 : 1) as 0 | 1;
      if (sim.placeFurniture(item, x, y, rot).ok) placed++;
      expect(validateReachability(sim.layout)).toEqual([]);
    }
    expect(placed).toBeGreaterThan(10);
    expectOk(sim.hire('bram'));
    expectOk(sim.hire('kees'));
    run(sim, 5 * 60_000);
    expect(checkInvariants(sim)).toEqual([]);
    expect(sim.state.stats.ordersPaid).toBeGreaterThan(5);
  });

  it('manual help speeds up cooking only for orders being cooked', () => {
    const sim = newSim(4);
    for (let i = 0; i < 600; i++) {
      run(sim, 100);
      const cooking = sim.state.restaurant.orders.find((o) => o.state === 'cooking' && o.progressMs > 0);
      if (cooking) {
        const before = cooking.progressMs;
        expect(sim.helpCook(cooking.id)).toBe(true);
        expect(cooking.progressMs).toBeGreaterThan(before);
        expect(sim.helpCook(cooking.id)).toBe(false); // cooldown
        return;
      }
    }
    throw new Error('no cooking order observed');
  });
});
