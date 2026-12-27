/**
 * Sliding-window counters for the relay functions. They live in the memory of
 * one warm instance, so they slow a single client down but are not a global
 * limit; a Vercel Firewall rule on /api is the place for that.
 */
export const WINDOW = 10 * 60_000
const MAX_KEYS = 5000

export type Hits = Map<string, number[]>

/** Timestamps for `key` still inside the window. Expired keys are swept once the map grows large. */
export function recent(map: Hits, key: string, now: number): number[] {
  if (map.size >= MAX_KEYS) for (const [k, list] of map) if (now - (list.at(-1) ?? 0) >= WINDOW) map.delete(k)
  const list = (map.get(key) ?? []).filter((t) => now - t < WINDOW)
  map.set(key, list)
  return list
}
