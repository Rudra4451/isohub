export interface SearchItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  category: string;
  keywords: string;
}

export function filterSearchItems(items: SearchItem[], rawQuery: string): SearchItem[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return items;

  const tokens = q.split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    const haystack = `${item.title} ${item.subtitle} ${item.category} ${item.keywords}`.toLowerCase();
    return tokens.every((tok) => haystack.includes(tok));
  });
}
