// Server only. Reads the full clinic data set produced by scripts/prepare-data.mjs.
// Used at build time to pre-render clinic pages and area guides, so visitors and
// search engines receive complete HTML without downloading the 22 MB file.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Hospital } from '@/types';

let cache: { list: Hospital[]; byId: Map<string, Hospital> } | null = null;

function load() {
  if (!cache) {
    const file = path.join(process.cwd(), 'public', 'data', 'clinics.json');
    const list = JSON.parse(readFileSync(file, 'utf8')) as Hospital[];
    cache = { list, byId: new Map(list.map(h => [h.id, h])) };
  }
  return cache;
}

export function allClinics(): Hospital[] {
  return load().list;
}

export function clinicById(id: string): Hospital | null {
  return load().byId.get(id) ?? null;
}
