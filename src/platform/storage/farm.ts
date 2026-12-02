import { kv, StorageKeys } from './kv';
import { normalizeSettings } from '../../core/farm/model';
import type { FarmPlan, FarmSettings } from '../../core/farm/types';

export function loadFarmPlans(): FarmPlan[] {
  const raw = kv.get<FarmPlan[]>(StorageKeys.farmPlans, []);
  return Array.isArray(raw) ? raw.filter((p) => p && Array.isArray(p.nodes)) : [];
}

export function saveFarmPlans(plans: FarmPlan[]): void {
  kv.set(StorageKeys.farmPlans, plans);
}

export function loadFarmSettings(): FarmSettings {
  return normalizeSettings(kv.get<Partial<FarmSettings> | null>(StorageKeys.farmSettings, null));
}

export function saveFarmSettings(settings: FarmSettings): void {
  kv.set(StorageKeys.farmSettings, normalizeSettings(settings));
}
