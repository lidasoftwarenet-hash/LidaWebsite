const cache = new Map<string, string>();

export function getCachedCoverUrl(key: string): string | undefined {
  return cache.get(key);
}

export function setCachedCoverUrl(key: string, url: string): void {
  cache.set(key, url);
}

export function clearCachedCoverUrl(key: string): void {
  const url = cache.get(key);
  if (url) URL.revokeObjectURL(url);
  cache.delete(key);
}
