export type ToolKind = 'convert' | 'pick-color' | 'remove-bg';

export const TOOL_RETENTION_HOURS = 24;
export const TOOL_RETENTION_MS = TOOL_RETENTION_HOURS * 60 * 60 * 1000;

const DB_NAME = 'gamevotri_tools_vault';
const DB_VERSION = 1;
const STORE_NAME = 'temp_files';

export interface TempToolFileRecord {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  tool: ToolKind;
  summary?: string;
  createdAt: number;
  expiresAt: number;
  blob: Blob;
}

const memoryVault = new Map<string, TempToolFileRecord>();

export function buildExpiryTimestamp(createdAt: number = Date.now()): number {
  return createdAt + TOOL_RETENTION_MS;
}

export function isRecordExpired(expiresAt: number, now: number = Date.now()): boolean {
  return expiresAt <= now;
}

export function purgeExpiredRecords<T extends {expiresAt: number}>(
  records: ReadonlyArray<T>,
  now: number = Date.now(),
): {active: T[]; expired: T[]} {
  const active: T[] = [];
  const expired: T[] = [];
  for (const rec of records) {
    if (isRecordExpired(rec.expiresAt, now)) {
      expired.push(rec);
    } else {
      active.push(rec);
    }
  }
  active.sort((a, b) => {
    const aCreated = (a as {createdAt?: number}).createdAt ?? a.expiresAt;
    const bCreated = (b as {createdAt?: number}).createdAt ?? b.expiresAt;
    return bCreated - aCreated;
  });
  return {active, expired};
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, idx);
  return `${idx === 0 ? Math.round(val) : val.toFixed(val >= 100 ? 0 : 1)} ${units[idx]}`;
}

export function formatRemainingTime(expiresAt: number, now: number = Date.now()): string {
  const remaining = expiresAt - now;
  if (remaining <= 0) return 'Đã hết hạn';
  const totalMinutes = Math.ceil(remaining / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 24) return '24g 00p còn lại';
  if (hours > 0) return `${hours}g ${String(minutes).padStart(2, '0')}p còn lại`;
  return `${Math.max(1, minutes)} phút còn lại`;
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {keyPath: 'id'});
        store.createIndex('expiresAt', 'expiresAt', {unique: false});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Không thể mở bộ nhớ tạm trình duyệt'));
  });
}

function createRecordId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tool_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export async function saveTempToolFile(input: {
  fileName: string;
  mimeType: string;
  blob: Blob;
  tool: ToolKind;
  summary?: string;
  now?: number;
}): Promise<TempToolFileRecord> {
  const now = input.now ?? Date.now();
  const record: TempToolFileRecord = {
    id: createRecordId(),
    fileName: input.fileName,
    mimeType: input.mimeType || input.blob.type || 'application/octet-stream',
    size: input.blob.size,
    tool: input.tool,
    summary: input.summary,
    createdAt: now,
    expiresAt: buildExpiryTimestamp(now),
    blob: input.blob,
  };

  if (!hasIndexedDb()) {
    memoryVault.set(record.id, record);
    await listActiveTempToolFiles(now);
    return record;
  }

  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Lưu tệp tạm thất bại'));
    });
    db.close();
  } catch {
    memoryVault.set(record.id, record);
  }

  return record;
}

export async function listActiveTempToolFiles(
  now: number = Date.now(),
): Promise<TempToolFileRecord[]> {
  if (!hasIndexedDb()) {
    const all = Array.from(memoryVault.values());
    const {active, expired} = purgeExpiredRecords(all, now);
    for (const item of expired) {
      memoryVault.delete(item.id);
    }
    return active;
  }

  try {
    const db = await openVaultDb();
    const allRecords = await new Promise<TempToolFileRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as TempToolFileRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });

    const {active, expired} = purgeExpiredRecords(allRecords, now);
    if (expired.length > 0) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        for (const item of expired) {
          store.delete(item.id);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
    db.close();
    return active;
  } catch {
    const all = Array.from(memoryVault.values());
    const {active, expired} = purgeExpiredRecords(all, now);
    for (const item of expired) {
      memoryVault.delete(item.id);
    }
    return active;
  }
}

export async function deleteTempToolFile(id: string): Promise<void> {
  memoryVault.delete(id);
  if (!hasIndexedDb()) return;
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // Ignore storage cleanup errors
  }
}

export async function clearAllTempToolFiles(): Promise<void> {
  memoryVault.clear();
  if (!hasIndexedDb()) return;
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // Ignore storage cleanup errors
  }
}
