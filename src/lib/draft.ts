export function saveDraft(key: string, data: unknown) {
  sessionStorage.setItem(key, JSON.stringify(data));
}

export function takeDraft<T>(key: string): T | null {
  const raw = sessionStorage.getItem(key);
  if (!raw) return null;
  sessionStorage.removeItem(key);
  return JSON.parse(raw) as T;
}