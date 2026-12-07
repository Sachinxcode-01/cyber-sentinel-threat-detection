export interface CacheEntry<T> {
  value: T;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface CacheProvider<T> {
  get(key: string, nowMs?: number): T | undefined;
  set(key: string, value: T, ttlMs: number, nowMs?: number): void;
  delete(key: string): void;
  clear(): void;
  size(): number;
  purgeExpired(nowMs?: number): number;
  coalesce(key: string, factory: () => Promise<T>): Promise<T>;
}
