import type {
  LabIngredient,
  LabRecipe,
  LabSettings,
} from '../types/lab';
import { DEFAULT_LAB_SETTINGS } from '../types/lab';
import { SEED_INGREDIENTS } from '../lib/seedIngredients';
import { readStoredAdminToken } from './adminAuth';

const CACHE_INGREDIENTS_KEY = 'oro_purpura_lab_ingredients_cache_v1';
const CACHE_RECIPES_KEY = 'oro_purpura_lab_recipes_cache_v1';
const CACHE_SETTINGS_KEY = 'oro_purpura_lab_settings_cache_v1';

export interface LabApiResult<T> {
  ok: boolean;
  data: T;
  source: 'cloud' | 'local_cache';
  error?: string;
}

function readJsonCache<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonCache<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function buildEndpoints(path: string): string[] {
  return [path, `https://www.tzunki.com${path}`];
}

function buildHeaders(hasBody: boolean): Record<string, string> {
  const headers: Record<string, string> = {};
  if (hasBody) headers['Content-Type'] = 'application/json';
  const token = readStoredAdminToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function requestLabEndpoint<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'; body?: unknown; signal?: AbortSignal } = {},
): Promise<{ ok: true; json: T } | { ok: false; error: string; status?: number }> {
  const method = options.method ?? 'GET';
  const hasBody = options.body !== undefined;
  const headers = buildHeaders(hasBody);
  const endpoints = buildEndpoints(path);

  let lastError = 'Не удалось подключиться к облачной БД Lab';
  let lastStatus: number | undefined;

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method,
        headers,
        credentials: 'include',
        cache: 'no-store',
        signal: options.signal,
        body: hasBody ? JSON.stringify(options.body) : undefined,
      });

      const json = (await res.json().catch(() => ({}))) as T & {
        ok?: boolean;
        error?: string;
      };

      if (res.ok && json.ok !== false) {
        return { ok: true, json };
      }

      lastStatus = res.status;
      lastError = json.error || `HTTP ${res.status}`;
      // On explicit auth/validation/conflict errors, do not retry fallback origin
      if (res.status === 400 || res.status === 401 || res.status === 403 || res.status === 409) {
        break;
      }
    } catch (err) {
      if (options.signal?.aborted) {
        return { ok: false, error: 'aborted' };
      }
      lastError = err instanceof Error ? err.message : 'Network error';
    }
  }

  return { ok: false, error: lastError, status: lastStatus };
}

export async function fetchLabBootstrap(signal?: AbortSignal): Promise<{
  ingredients: LabIngredient[];
  recipes: LabRecipe[];
  settings: LabSettings;
  source: 'cloud' | 'local_cache';
  error?: string;
}> {
  const [ingRes, recRes, setRes] = await Promise.all([
    requestLabEndpoint<{ ok: boolean; ingredients: LabIngredient[] }>(
      '/api/admin/lab/ingredients',
      { signal },
    ),
    requestLabEndpoint<{ ok: boolean; recipes: LabRecipe[] }>('/api/admin/lab/recipes', {
      signal,
    }),
    requestLabEndpoint<{ ok: boolean; settings: LabSettings }>('/api/admin/lab/settings', {
      signal,
    }),
  ]);

  if (ingRes.ok && recRes.ok && setRes.ok) {
    const ingredients =
      Array.isArray(ingRes.json.ingredients) && ingRes.json.ingredients.length > 0
        ? ingRes.json.ingredients
        : [...SEED_INGREDIENTS];
    const recipes = Array.isArray(recRes.json.recipes) ? recRes.json.recipes : [];
    const settings = setRes.json.settings
      ? { ...DEFAULT_LAB_SETTINGS, ...setRes.json.settings }
      : { ...DEFAULT_LAB_SETTINGS };

    writeJsonCache(CACHE_INGREDIENTS_KEY, ingredients);
    writeJsonCache(CACHE_RECIPES_KEY, recipes);
    writeJsonCache(CACHE_SETTINGS_KEY, settings);

    return { ingredients, recipes, settings, source: 'cloud' };
  }

  const cachedIngredients = readJsonCache<LabIngredient[]>(CACHE_INGREDIENTS_KEY, [
    ...SEED_INGREDIENTS,
  ]);
  const cachedRecipes = readJsonCache<LabRecipe[]>(CACHE_RECIPES_KEY, []);
  const cachedSettings = readJsonCache<LabSettings>(CACHE_SETTINGS_KEY, {
    ...DEFAULT_LAB_SETTINGS,
  });

  const firstError =
    (!ingRes.ok && ingRes.error) ||
    (!recRes.ok && recRes.error) ||
    (!setRes.ok && setRes.error) ||
    'Облачная БД недоступна';

  return {
    ingredients: cachedIngredients.length > 0 ? cachedIngredients : [...SEED_INGREDIENTS],
    recipes: cachedRecipes,
    settings: { ...DEFAULT_LAB_SETTINGS, ...cachedSettings },
    source: 'local_cache',
    error: firstError,
  };
}

export async function createLabIngredientApi(
  input: Omit<LabIngredient, 'id' | 'is_system' | 'created_at' | 'updated_at'>,
): Promise<LabApiResult<LabIngredient>> {
  const res = await requestLabEndpoint<{ ok: boolean; ingredient: LabIngredient }>(
    '/api/admin/lab/ingredients',
    { method: 'POST', body: input },
  );

  if (res.ok && res.json.ingredient) {
    const cached = readJsonCache<LabIngredient[]>(CACHE_INGREDIENTS_KEY, [...SEED_INGREDIENTS]);
    const next = [...cached.filter((i) => i.id !== res.json.ingredient.id), res.json.ingredient];
    writeJsonCache(CACHE_INGREDIENTS_KEY, next);
    return { ok: true, data: res.json.ingredient, source: 'cloud' };
  }

  const now = Date.now();
  const slug = input.name_en
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  const localRecord: LabIngredient = {
    ...input,
    id: `custom_${slug || 'ing'}_${now.toString(36)}`,
    is_system: false,
    created_at: now,
    updated_at: now,
  };
  const cached = readJsonCache<LabIngredient[]>(CACHE_INGREDIENTS_KEY, [...SEED_INGREDIENTS]);
  writeJsonCache(CACHE_INGREDIENTS_KEY, [...cached, localRecord]);
  return {
    ok: false,
    data: localRecord,
    source: 'local_cache',
    error: res.ok ? 'Пустой ответ сервера' : res.error,
  };
}

export async function updateLabIngredientApi(
  id: string,
  patch: Partial<LabIngredient>,
  current: LabIngredient,
): Promise<LabApiResult<LabIngredient>> {
  const res = await requestLabEndpoint<{ ok: boolean; ingredient: LabIngredient }>(
    `/api/admin/lab/ingredients/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: patch },
  );

  if (res.ok && res.json.ingredient) {
    const cached = readJsonCache<LabIngredient[]>(CACHE_INGREDIENTS_KEY, [...SEED_INGREDIENTS]);
    const next = cached.map((item) => (item.id === id ? res.json.ingredient : item));
    writeJsonCache(CACHE_INGREDIENTS_KEY, next);
    return { ok: true, data: res.json.ingredient, source: 'cloud' };
  }

  const localUpdated: LabIngredient = {
    ...current,
    ...patch,
    id: current.id,
    is_system: current.is_system,
    updated_at: Date.now(),
  };
  const cached = readJsonCache<LabIngredient[]>(CACHE_INGREDIENTS_KEY, [...SEED_INGREDIENTS]);
  writeJsonCache(
    CACHE_INGREDIENTS_KEY,
    cached.map((item) => (item.id === id ? localUpdated : item)),
  );
  return {
    ok: false,
    data: localUpdated,
    source: 'local_cache',
    error: res.ok ? 'Пустой ответ сервера' : res.error,
  };
}

export async function deleteLabIngredientApi(
  id: string,
): Promise<{ ok: boolean; source: 'cloud' | 'local_cache'; error?: string }> {
  const res = await requestLabEndpoint<{ ok: boolean; id: string }>(
    `/api/admin/lab/ingredients/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );

  const cached = readJsonCache<LabIngredient[]>(CACHE_INGREDIENTS_KEY, [...SEED_INGREDIENTS]);
  writeJsonCache(
    CACHE_INGREDIENTS_KEY,
    cached.filter((item) => item.id !== id),
  );

  if (res.ok) return { ok: true, source: 'cloud' };
  return { ok: false, source: 'local_cache', error: res.error };
}

export async function saveLabRecipeApi(
  recipePayload: Omit<LabRecipe, 'id' | 'created_at' | 'updated_at'>,
  existingId?: string,
): Promise<LabApiResult<LabRecipe>> {
  if (existingId) {
    const res = await requestLabEndpoint<{ ok: boolean; recipe: LabRecipe }>(
      `/api/admin/lab/recipes/${encodeURIComponent(existingId)}`,
      { method: 'PATCH', body: recipePayload },
    );
    if (res.ok && res.json.recipe) {
      const cached = readJsonCache<LabRecipe[]>(CACHE_RECIPES_KEY, []);
      const exists = cached.some((r) => r.id === res.json.recipe.id);
      const next = exists
        ? cached.map((r) => (r.id === res.json.recipe.id ? res.json.recipe : r))
        : [res.json.recipe, ...cached];
      writeJsonCache(CACHE_RECIPES_KEY, next);
      return { ok: true, data: res.json.recipe, source: 'cloud' };
    }

    const now = Date.now();
    const cached = readJsonCache<LabRecipe[]>(CACHE_RECIPES_KEY, []);
    const prev = cached.find((r) => r.id === existingId);
    const localUpdated: LabRecipe = {
      ...recipePayload,
      id: existingId,
      created_at: prev?.created_at ?? now,
      updated_at: now,
    };
    const next = prev
      ? cached.map((r) => (r.id === existingId ? localUpdated : r))
      : [localUpdated, ...cached];
    writeJsonCache(CACHE_RECIPES_KEY, next);
    return {
      ok: false,
      data: localUpdated,
      source: 'local_cache',
      error: res.ok ? 'Пустой ответ сервера' : res.error,
    };
  }

  const res = await requestLabEndpoint<{ ok: boolean; recipe: LabRecipe }>(
    '/api/admin/lab/recipes',
    { method: 'POST', body: recipePayload },
  );
  if (res.ok && res.json.recipe) {
    const cached = readJsonCache<LabRecipe[]>(CACHE_RECIPES_KEY, []);
    writeJsonCache(CACHE_RECIPES_KEY, [res.json.recipe, ...cached]);
    return { ok: true, data: res.json.recipe, source: 'cloud' };
  }

  const now = Date.now();
  const localId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `local-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const localCreated: LabRecipe = {
    ...recipePayload,
    id: localId,
    created_at: now,
    updated_at: now,
  };
  const cached = readJsonCache<LabRecipe[]>(CACHE_RECIPES_KEY, []);
  writeJsonCache(CACHE_RECIPES_KEY, [localCreated, ...cached]);
  return {
    ok: false,
    data: localCreated,
    source: 'local_cache',
    error: res.ok ? 'Пустой ответ сервера' : res.error,
  };
}

export async function deleteLabRecipeApi(
  id: string,
): Promise<{ ok: boolean; source: 'cloud' | 'local_cache'; error?: string }> {
  const res = await requestLabEndpoint<{ ok: boolean; id: string }>(
    `/api/admin/lab/recipes/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
  const cached = readJsonCache<LabRecipe[]>(CACHE_RECIPES_KEY, []);
  writeJsonCache(
    CACHE_RECIPES_KEY,
    cached.filter((r) => r.id !== id),
  );
  if (res.ok) return { ok: true, source: 'cloud' };
  return { ok: false, source: 'local_cache', error: res.error };
}

export async function linkLabRecipeToLotApi(
  recipeId: string,
  lotId: string,
): Promise<{ ok: boolean; recipe?: LabRecipe; source: 'cloud' | 'local_cache'; error?: string }> {
  const patch = { linked_lot_id: lotId, status: 'linked_to_lot' as const };
  const res = await requestLabEndpoint<{ ok: boolean; recipe: LabRecipe }>(
    `/api/admin/lab/recipes/${encodeURIComponent(recipeId)}`,
    { method: 'PATCH', body: patch },
  );

  const cached = readJsonCache<LabRecipe[]>(CACHE_RECIPES_KEY, []);
  if (res.ok && res.json.recipe) {
    const next = cached.map((r) => (r.id === recipeId ? res.json.recipe : r));
    writeJsonCache(CACHE_RECIPES_KEY, next);
    return { ok: true, recipe: res.json.recipe, source: 'cloud' };
  }

  const next = cached.map((r) =>
    r.id === recipeId ? { ...r, ...patch, updated_at: Date.now() } : r,
  );
  writeJsonCache(CACHE_RECIPES_KEY, next);
  return { ok: false, source: 'local_cache', error: res.ok ? undefined : res.error };
}

export async function saveLabSettingsApi(
  patch: Partial<LabSettings>,
  current: LabSettings,
): Promise<LabApiResult<LabSettings>> {
  const res = await requestLabEndpoint<{ ok: boolean; settings: LabSettings }>(
    '/api/admin/lab/settings',
    { method: 'PUT', body: patch },
  );
  if (res.ok && res.json.settings) {
    const merged = { ...DEFAULT_LAB_SETTINGS, ...res.json.settings };
    writeJsonCache(CACHE_SETTINGS_KEY, merged);
    return { ok: true, data: merged, source: 'cloud' };
  }
  const localMerged: LabSettings = {
    ...DEFAULT_LAB_SETTINGS,
    ...current,
    ...patch,
    updated_at: Date.now(),
  };
  writeJsonCache(CACHE_SETTINGS_KEY, localMerged);
  return {
    ok: false,
    data: localMerged,
    source: 'local_cache',
    error: res.ok ? 'Пустой ответ сервера' : res.error,
  };
}
