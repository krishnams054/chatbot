export function groupConversationsByDate(conversations, groupLabels) {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOf7DaysAgo = startOfToday - 7 * 24 * 60 * 60 * 1000;

  const buckets = {
    today: [],
    yesterday: [],
    previous7Days: [],
    older: [],
  };

  for (const conv of conversations) {
    const ts = new Date(conv.updatedAt || conv.createdAt || Date.now()).getTime();
    if (ts >= startOfToday) {
      buckets.today.push(conv);
    } else if (ts >= startOfYesterday) {
      buckets.yesterday.push(conv);
    } else if (ts >= startOf7DaysAgo) {
      buckets.previous7Days.push(conv);
    } else {
      buckets.older.push(conv);
    }
  }

  return [
    { key: 'today', label: groupLabels.today, items: buckets.today },
    { key: 'yesterday', label: groupLabels.yesterday, items: buckets.yesterday },
    {
      key: 'previous7Days',
      label: groupLabels.previous7Days,
      items: buckets.previous7Days,
    },
    { key: 'older', label: groupLabels.older, items: buckets.older },
  ].filter((group) => group.items.length > 0);
}

export function createId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function buildAutoTitle(text) {
  const cleaned = (text || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'New Chat';
  return cleaned.length > 44 ? `${cleaned.slice(0, 44)}…` : cleaned;
}

