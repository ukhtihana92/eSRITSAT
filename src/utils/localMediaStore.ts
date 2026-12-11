import type { LeadershipCard, SchoolBranding } from '../types';
import { DEFAULT_SCHOOL_BRANDING, INITIAL_LEADERSHIP_CARDS } from '../data/seedData';

const DB_NAME = 'esritsat_media_store_v1';
const STORE_NAME = 'kv';
const KEY_CARDS = 'leadership_cards';
const KEY_BRANDING = 'school_branding';
const KEY_PENDING_SYNC = 'sritsat_pending_cloud_sync_v1';

// Legacy localStorage keys (migrated seamlessly if present)
const LEGACY_CARDS_KEY = 'sritsat_local_leadership_v1';
const LEGACY_BRANDING_KEY = 'sritsat_local_branding_v1';

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB tidak disokong'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB'));
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openMediaDb();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbSet<T>(key: string, value: T): Promise<boolean> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    return false;
  }
}

export function mergeWithDefaultLineup(incoming: LeadershipCard[]): LeadershipCard[] {
  const byId = new Map<string, LeadershipCard>();
  incoming.forEach((item) => {
    if (item && item.id) {
      byId.set(item.id, item);
    }
  });
  return INITIAL_LEADERSHIP_CARDS.map((def) => {
    const existing = byId.get(def.id);
    if (!existing) return { ...def };
    const frameStyle: LeadershipCard['frameStyle'] =
      existing.frameStyle === 'framed' ? 'framed' : 'cutout';
    return {
      ...def,
      displayName: existing.displayName || def.displayName,
      roleTitle: existing.roleTitle || def.roleTitle,
      photoUrl: existing.photoUrl || '',
      frameStyle,
      published: true,
    };
  }).sort((a, b) => a.slotOrder - b.slotOrder);
}

export function hasPendingCloudSync(): boolean {
  try {
    return window.localStorage.getItem(KEY_PENDING_SYNC) === '1';
  } catch {
    return false;
  }
}

export function setPendingCloudSync(pending: boolean): void {
  try {
    if (pending) {
      window.localStorage.setItem(KEY_PENDING_SYNC, '1');
    } else {
      window.localStorage.removeItem(KEY_PENDING_SYNC);
    }
  } catch {
    // Ignore storage access errors
  }
}

export async function loadLocalMediaState(): Promise<{
  cards: LeadershipCard[] | null;
  branding: SchoolBranding | null;
}> {
  let storedCards = await idbGet<LeadershipCard[]>(KEY_CARDS);
  let storedBranding = await idbGet<SchoolBranding>(KEY_BRANDING);

  // Seamless fallback / migration from legacy localStorage keys
  if (!storedCards) {
    try {
      const raw = window.localStorage.getItem(LEGACY_CARDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          storedCards = parsed as LeadershipCard[];
        }
      }
    } catch {
      // Ignore
    }
  }

  if (!storedBranding) {
    try {
      const raw = window.localStorage.getItem(LEGACY_BRANDING_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          storedBranding = {
            id: 'main',
            schoolName: String(parsed.schoolName || DEFAULT_SCHOOL_BRANDING.schoolName),
            crestUrl: String(parsed.crestUrl || ''),
            bannerBgUrl: String(parsed.bannerBgUrl || ''),
            published: true,
          };
        }
      }
    } catch {
      // Ignore
    }
  }

  return {
    cards: storedCards ? mergeWithDefaultLineup(storedCards) : null,
    branding: storedBranding,
  };
}

export async function saveLocalMediaState(
  cards: LeadershipCard[],
  branding: SchoolBranding,
  pendingCloud: boolean
): Promise<boolean> {
  const okCards = await idbSet(KEY_CARDS, cards);
  const okBranding = await idbSet(KEY_BRANDING, branding);
  setPendingCloudSync(pendingCloud);

  if (okCards && okBranding) {
    return true;
  }

  // Fallback to localStorage if IndexedDB is unavailable
  try {
    window.localStorage.setItem(LEGACY_CARDS_KEY, JSON.stringify(cards));
    window.localStorage.setItem(LEGACY_BRANDING_KEY, JSON.stringify(branding));
    return true;
  } catch {
    return false;
  }
}
