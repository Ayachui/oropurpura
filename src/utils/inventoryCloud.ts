import type { InventoryData } from '../types/inventory';
import { readStoredAdminToken } from './adminAuth';

export type CloudSyncState = 'loading' | 'synced' | 'empty' | 'saving' | 'error';

export interface CloudInventoryReadResult {
  ok: boolean;
  inventory: InventoryData | null;
  updatedAt?: string;
  updatedBy?: string;
  error?: string;
}

export interface CloudInventorySaveResult {
  ok: boolean;
  inventory?: InventoryData;
  updatedAt?: string;
  updatedBy?: string;
  error?: string;
  status?: number;
}

const INVENTORY_ENDPOINTS = [
  '/api/oropurpura/inventory',
  'https://www.tzunki.com/api/oropurpura/inventory',
];

function isValidInventoryData(value: unknown): value is InventoryData {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return Boolean(obj.config && typeof obj.config === 'object' && Array.isArray(obj.lots));
}

export async function fetchCloudInventory(
  signal?: AbortSignal,
): Promise<CloudInventoryReadResult> {
  let lastError = 'No se pudo conectar con la nube';

  for (const url of INVENTORY_ENDPOINTS) {
    try {
      const sep = url.includes('?') ? '&' : '?';
      const cacheBustedUrl = `${url}${sep}_t=${Date.now()}`;
      const res = await fetch(cacheBustedUrl, {
        method: 'GET',
        cache: 'no-store',
        signal,
      });

      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        inventory?: unknown;
        updatedAt?: string;
        updatedBy?: string;
        error?: string;
      };

      if (res.ok && json.ok !== false) {
        const inv = isValidInventoryData(json.inventory) ? json.inventory : null;
        return {
          ok: true,
          inventory: inv,
          updatedAt: json.updatedAt,
          updatedBy: json.updatedBy,
        };
      }

      lastError = json.error || `HTTP ${res.status}`;
    } catch (err) {
      if (signal?.aborted) {
        return { ok: false, inventory: null, error: 'aborted' };
      }
      lastError = err instanceof Error ? err.message : 'Network error';
    }
  }

  return { ok: false, inventory: null, error: lastError };
}

export async function saveCloudInventory(
  inventory: InventoryData,
): Promise<CloudInventorySaveResult> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = readStoredAdminToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let lastError = 'No se pudo guardar en la nube';
  let lastStatus: number | undefined;

  for (const url of INVENTORY_ENDPOINTS) {
    try {
      const res = await fetch(url, {
        method: 'PUT',
        headers,
        credentials: 'include',
        cache: 'no-store',
        body: JSON.stringify({ inventory }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        inventory?: unknown;
        updatedAt?: string;
        updatedBy?: string;
        error?: string;
      };

      if (res.ok && json.ok !== false) {
        return {
          ok: true,
          inventory: isValidInventoryData(json.inventory) ? json.inventory : inventory,
          updatedAt: json.updatedAt,
          updatedBy: json.updatedBy,
        };
      }

      lastStatus = res.status;
      lastError = json.error || `HTTP ${res.status}`;

      if (res.status === 400 || res.status === 401 || res.status === 403) {
        break;
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Network error';
    }
  }

  return {
    ok: false,
    error: lastError,
    status: lastStatus,
  };
}
