import { ICacheProvider } from "./iCacheProvider";
import { MemoryCacheProvider } from "./memoryCacheProvider";

export class CacheManager {
  private readonly provider: ICacheProvider;

  constructor(provider: ICacheProvider = new MemoryCacheProvider()) {
    this.provider = provider;
  }

  get<T>(key: string): T | undefined {
    return this.provider.get<T>(key);
  }

  set<T>(key: string, value: T, ttlMs?: number): void {
    this.provider.set<T>(key, value, ttlMs);
  }
}

export default new CacheManager();
