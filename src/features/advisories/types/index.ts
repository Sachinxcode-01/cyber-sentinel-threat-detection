export interface OfficialResourceItem {
  id: string;
  name: string;
  channel: string;
  href: string;
  type: 'phone' | 'portal';
  availability: string;
  description: string;
}

export interface OfficialResourcesCatalog {
  india: OfficialResourceItem[];
  international: OfficialResourceItem[];
  disclaimers: string[];
}
