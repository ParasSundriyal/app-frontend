const memoryStore: Record<string, { lastIntent: string }> = {};

function resolveUserKey(userId?: string): string {
  if (!userId) return 'anonymous';
  return userId;
}

export function getLastIntent(userId?: string): string | null {
  const key = resolveUserKey(userId);
  return memoryStore[key]?.lastIntent || null;
}

export function setLastIntent(userId: string | undefined, intent: string): void {
  const key = resolveUserKey(userId);
  memoryStore[key] = { lastIntent: intent };
}
