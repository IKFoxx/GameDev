import { BALANCE } from '../config/balance';
import type { SimContext } from '../core/context';
import type { GameState } from '../core/state';
import { DAILY_BY_ID, DAILY_QUESTS, LONG_QUESTS, metricValue, type QuestDef } from '../data/quests';
import { earn } from './economy';
import { estimatedIncomePerSec } from './progression';

/**
 * Daily reset policy: dailies belong to a local calendar day that starts at 04:00 (so a late-evening session
 * isn't split in two). A new set of three is drawn on the first frame of a new day. Unclaimed dailies from the
 * previous day expire; each daily can be claimed at most once.
 */
export function dayKey(nowWall: number): string {
  const d = new Date(nowWall - BALANCE.quests.resetHour * 3_600_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export interface QuestView {
  def: QuestDef;
  kind: 'daily' | 'long';
  progress: number;
  target: number;
  done: boolean;
  claimed: boolean;
}

/** Daily targets are fixed when drawn: stored as baseline + target in the quest entry. */
function dailyTarget(state: GameState, q: QuestDef): number {
  return q.target(state, estimatedIncomePerSec(state));
}

export function tickQuests(ctx: SimContext, nowWall: number): boolean {
  const { state } = ctx;
  const key = dayKey(nowWall);
  if (state.quests.dayKey === key) return false;
  state.quests.dayKey = key;
  const pool = [...DAILY_QUESTS];
  const picked: QuestDef[] = [];
  while (picked.length < BALANCE.quests.dailyCount && pool.length) {
    const i = Math.floor(ctx.random() * pool.length);
    const q = pool.splice(i, 1)[0];
    // never two quests on the same metric on one day
    if (picked.some((p) => p.metric === q.metric)) continue;
    picked.push(q);
  }
  state.quests.daily = picked.map((q) => ({ id: q.id, baseline: metricValue(state, q.metric), claimed: false, target: dailyTarget(state, q) }));
  return true;
}

export function questViews(state: GameState): QuestView[] {
  const daily: QuestView[] = state.quests.daily.map((d) => {
    const def = DAILY_BY_ID[d.id];
    const target = d.target ?? dailyTarget(state, def);
    const progress = Math.max(0, metricValue(state, def.metric) - d.baseline);
    return { def, kind: 'daily', progress: Math.min(progress, target), target, done: progress >= target, claimed: d.claimed };
  });
  const long: QuestView[] = LONG_QUESTS.map((def) => {
    const target = def.target(state, 0);
    const progress = metricValue(state, def.metric);
    return { def, kind: 'long', progress: Math.min(progress, target), target, done: progress >= target, claimed: state.quests.claimedLong.includes(def.id) };
  });
  return [...daily, ...long];
}

export function questReward(state: GameState, def: QuestDef): number {
  return Math.max(50, estimatedIncomePerSec(state) * def.rewardSeconds);
}

export function claimQuest(ctx: SimContext, id: string): { ok: boolean; reason?: string; coins?: number; acorns?: number } {
  const { state } = ctx;
  const view = questViews(state).find((v) => v.def.id === id);
  if (!view) return { ok: false, reason: 'Unknown quest' };
  if (view.claimed) return { ok: false, reason: 'Already claimed' };
  if (!view.done) return { ok: false, reason: 'Not finished yet' };
  if (view.kind === 'daily') state.quests.daily.find((d) => d.id === id)!.claimed = true;
  else state.quests.claimedLong.push(id);
  const coins = earn(ctx, questReward(state, view.def), 'quest');
  state.currencies.goldenAcorns += view.def.acorns;
  state.stats.questsClaimed++;
  return { ok: true, coins, acorns: view.def.acorns };
}

