const DHAMS = ['yamunotri', 'gangotri', 'kedarnath', 'badrinath'] as const;

export type DhamSlug = (typeof DHAMS)[number];

export function extractDham(text: string): DhamSlug | null {
  const lower = text.toLowerCase();
  return DHAMS.find((d) => lower.includes(d)) ?? null;
}

export function capitalizeDham(dham: string): string {
  return dham.charAt(0).toUpperCase() + dham.slice(1);
}

/** Resolve dham from card data fields */
export function dhamFromCardData(data: Record<string, unknown> = {}): DhamSlug | null {
  if (data.dham) {
    const fromField = extractDham(String(data.dham));
    if (fromField) return fromField;
  }
  const candidates = [data.location, data.temple, data.name].filter(Boolean).map(String);
  for (const text of candidates) {
    const found = extractDham(text);
    if (found) return found;
    if (/^char dham$/i.test(text.trim())) continue;
  }
  return null;
}

/** Scan recent chat messages for the last mentioned dham */
export function resolveDhamFromMessages(
  messages: Array<{ text?: string; user?: { _id?: string | number } }>,
  botId: string | number = 2,
): DhamSlug | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg.user?._id === botId) continue;
    const found = extractDham(msg.text || '');
    if (found) return found;
  }
  return null;
}

/** Turn generic action chip into a dham-specific query */
export function contextualActionQuery(action: string, dham: DhamSlug | null): string {
  const fromAction = extractDham(action);
  if (fromAction) return action;

  if (!dham) return action;
  const place = capitalizeDham(dham);
  const lower = action.toLowerCase();

  if (/darshan|temple timing|timings|opening|aarti/.test(lower)) {
    return `${place} darshan timings`;
  }
  if (/weather|mausam|forecast/.test(lower)) {
    return `${place} weather today`;
  }
  if (/crowd|wait|rush|bheed/.test(lower)) {
    return `${place} crowd status`;
  }
  if (/emergency|112|108|sos/.test(lower)) {
    return `emergency help on ${place} Char Dham route`;
  }
  if (/route guidance|how to reach|travel plan|^route to\b|\broute how to reach\b/i.test(lower)) {
    return `${place} route how to reach`;
  }
  if (/hotel|stay|accommodation|book a hotel/.test(lower)) {
    return `hotels near ${place}`;
  }
  if (/nearby|places/.test(lower)) {
    return `places to visit near ${place}`;
  }
  if (/history|about|significance|temple info/.test(lower)) {
    return `history of ${place} temple`;
  }
  if (/pack|essentials/.test(lower)) {
    return `what to pack for ${place} yatra`;
  }

  return `${place} — ${action}`;
}

export function dedupeActions(actions: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const action of actions) {
    const key = action.trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

export function resolveActionQuery(
  action: string,
  messages: Array<{ text?: string; user?: { _id?: string | number } }>,
  cardData?: Record<string, unknown>,
  cardTitle?: string,
  botId?: string | number,
): string {
  const fromAction = extractDham(action);
  if (fromAction) return action;

  const fromTitle = cardTitle ? extractDham(cardTitle) : null;
  const fromCard = cardData ? dhamFromCardData(cardData) : null;
  const fromChat = resolveDhamFromMessages(messages, botId);
  const dham = fromTitle || fromCard || fromChat;
  return contextualActionQuery(action, dham);
}
