import type {
  FieldConfig,
  MonthlyPreset,
  StoredSignature,
  StoredTemplate,
  TemplateSlot,
} from '../types';

const DB_NAME = 'gsa-certificate-studio-db';
const DB_VERSION = 1;
const STORE_KV = 'kv';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KV, 'readonly');
    const req = tx.objectStore(STORE_KV).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KV, 'readwrite');
    tx.objectStore(STORE_KV).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KV, 'readwrite');
    tx.objectStore(STORE_KV).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

const TEMPLATE_KEY = (slot: TemplateSlot) => `template:${slot}`;
const SIGNATURE_KEY = 'signature:default';
const LAYOUTS_KEY = 'layouts:v2';
const PRESETS_KEY = 'monthly-presets:v1';

export async function saveTemplate(template: StoredTemplate): Promise<void> {
  await idbSet(TEMPLATE_KEY(template.slot), template);
}

export async function loadTemplate(slot: TemplateSlot): Promise<StoredTemplate | undefined> {
  return idbGet<StoredTemplate>(TEMPLATE_KEY(slot));
}

export async function deleteTemplate(slot: TemplateSlot): Promise<void> {
  await idbDelete(TEMPLATE_KEY(slot));
}

export async function loadAllTemplates(): Promise<Partial<Record<TemplateSlot, StoredTemplate>>> {
  const slots: TemplateSlot[] = ['trial-participant', 'trial-winner', 'understanding'];
  const entries = await Promise.all(slots.map(async (slot) => [slot, await loadTemplate(slot)] as const));
  const result: Partial<Record<TemplateSlot, StoredTemplate>> = {};
  for (const [slot, tpl] of entries) {
    if (tpl) result[slot] = tpl;
  }
  return result;
}

export async function saveSignature(sig: StoredSignature): Promise<void> {
  await idbSet(SIGNATURE_KEY, sig);
}

export async function loadSignature(): Promise<StoredSignature | undefined> {
  return idbGet<StoredSignature>(SIGNATURE_KEY);
}

export async function deleteSignature(): Promise<void> {
  await idbDelete(SIGNATURE_KEY);
}

export async function saveLayouts(layouts: Record<TemplateSlot, FieldConfig[]>): Promise<void> {
  await idbSet(LAYOUTS_KEY, layouts);
}

export async function loadLayouts(): Promise<Record<TemplateSlot, FieldConfig[]> | undefined> {
  return idbGet<Record<TemplateSlot, FieldConfig[]>>(LAYOUTS_KEY);
}

export async function loadMonthlyPresets(): Promise<MonthlyPreset[]> {
  return (await idbGet<MonthlyPreset[]>(PRESETS_KEY)) ?? [];
}

export async function saveMonthlyPresets(presets: MonthlyPreset[]): Promise<void> {
  await idbSet(PRESETS_KEY, presets);
}
