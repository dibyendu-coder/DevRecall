import type { RecordData } from '../contracts/memory.js';
import type { ActiveIdentity } from '../contracts/project.js';
import type { Receipts } from '../verification/receipts.js';

export class MemoryError extends Error {
  constructor(readonly statusCode: number, readonly code: string) {
    super(code);
  }
}

export type Hit = { recordId: string; sourceId: string };
export type SearchCoverage = {
  returned: number;
  limitReached: boolean;
  invalid: number;
  conflicts: Hit[];
  truncated?: boolean;
};
type Metadata = Hit & {
  provider: string;
  processing: 'reading' | 'waiting' | 'failed' | 'learned' | 'stored';
  providerReview: string;
  imported?: boolean;
};
export type Source = Metadata & {
  state: 'retrievable'; trust: string; record: RecordData; revision: string;
};
type Page<T> = { items: (Metadata & T & { timestamp?: string })[]; truncated: boolean };
export type Capabilities = {
  credentials: boolean; fullText?: boolean; export?: boolean; import?: boolean;
  deletion?: 'synthetic'; briefing?: boolean;
};

export interface ProjectMemory {
  readonly identity: ActiveIdentity;
  readonly receipts: Receipts;
  readonly capabilities: Capabilities;
  connect(): Promise<{ connectivity: string; space?: string; restricted?: boolean; capabilities?: Capabilities }>;
  get(id: string): Promise<Source>;
  find(id: string): Promise<Source | null>;
  status(id: string): Promise<Metadata>;
  recentIncidents(): Promise<Page<{ kind?: string }>>;
  listHandoffs(incident?: string): Promise<Page<{ incidentId: string; parent?: string }> & { trust: string }>;
  search(query: string, report?: (coverage: SearchCoverage) => void): Promise<(Hit & { trust: string })[]>;
  saveApproved(record: RecordData, revision?: string): Promise<Metadata & { state: 'accepted' }>;
  remove?(id: string, revision: string): Promise<{ recordId: string; state: 'deleted' }>;
  briefing?(query: string): Promise<{ text: string; trust: string }>;
  exportRecords?(): string;
  importRecords?(text: string, digest?: string): { digest: string; preview?: unknown; imported?: number };
  close?(): void;
}
