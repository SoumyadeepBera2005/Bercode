import { RecentScanItem } from '../types';

const STORAGE_KEY = 'ubs_recent_scans';
const DEDUPE_MS = 15_000;

export function getRecentScans(): RecentScanItem[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as RecentScanItem[];
  } catch {
    return [];
  }
}

export function addRecentScan(item: Omit<RecentScanItem, 'scannedAt'>): RecentScanItem[] {
  const existing = getRecentScans();
  const now = Date.now();
  const latest = existing.find((entry) => entry.barcode === item.barcode);
  if (latest && now - new Date(latest.scannedAt).getTime() < DEDUPE_MS) {
    return existing;
  }

  const next: RecentScanItem[] = [
    { ...item, scannedAt: new Date(now).toISOString() },
    ...existing.filter((entry) => entry.barcode !== item.barcode),
  ].slice(0, 20);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, 5)));
    } catch {
      // Ignore storage quota errors so product viewing never crashes
    }
  }
  return next;
}

export function clearRecentScans(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
