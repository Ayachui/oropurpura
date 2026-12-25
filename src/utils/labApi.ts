import type {
  LabChatSessionRecord,
  LabCitation,
  LabEvaluationRecord,
  LabHypothesisRecord,
  LabIngredient,
  LabKnowledgeEntry,
  LabProductFormat,
  LabRecipe,
  LabRulePatchRecord,
  LabSettings,
  LabTriggerSource,
} from '../types/lab';
import { DEFAULT_LAB_SETTINGS } from '../types/lab';
import { SEED_INGREDIENTS } from '../lib/seedIngredients';
import { SEED_KNOWLEDGE } from '../lib/seedKnowledge';
import { readStoredAdminToken } from './adminAuth';

const CACHE_INGREDIENTS_KEY = 'oro_purpura_lab_ingredients_cache_v1';
const CACHE_RECIPES_KEY = 'oro_purpura_lab_recipes_cache_v1';
const CACHE_SETTINGS_KEY = 'oro_purpura_lab_settings_cache_v1';
const CACHE_KNOWLEDGE_KEY = 'oro_purpura_lab_knowledge_cache_v3';
const CACHE_HYPOTHESES_KEY = 'oro_purpura_lab_hypotheses_cache_v3';
const CACHE_EVALUATIONS_KEY = 'oro_purpura_lab_evaluations_cache_v3';
const CACHE_PATCHES_KEY = 'oro_purpura_lab_patches_cache_v3';
const CACHE_CHATS_KEY = 'oro_purpura_lab_chats_cache_v3';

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

/* ==========================================================================
   FLAVOR LAB OS 3.0 — R&D, Knowledge, Hypotheses, Evaluations, Patches, AI
   ========================================================================== */

export interface LabRdBootstrapResult {
  knowledge: LabKnowledgeEntry[];
  hypotheses: LabHypothesisRecord[];
  evaluations: LabEvaluationRecord[];
  patches: LabRulePatchRecord[];
  chatSessions: LabChatSessionRecord[];
  source: 'cloud' | 'local_cache';
  error?: string;
}

const DEFAULT_SEED_KNOWLEDGE_LIST: LabKnowledgeEntry[] = SEED_KNOWLEDGE.map((k) => ({
  ...k,
  created_at: 0,
  updated_at: 0,
}));

export async function fetchLabRdBootstrap(signal?: AbortSignal): Promise<LabRdBootstrapResult> {
  const [kbRes, hypRes, evRes, patchRes, chatRes] = await Promise.all([
    requestLabEndpoint<{ ok: boolean; entries: LabKnowledgeEntry[] }>('/api/admin/lab/knowledge', { signal }),
    requestLabEndpoint<{ ok: boolean; hypotheses: LabHypothesisRecord[] }>('/api/admin/lab/hypotheses', { signal }),
    requestLabEndpoint<{ ok: boolean; evaluations: LabEvaluationRecord[] }>('/api/admin/lab/evaluations', { signal }),
    requestLabEndpoint<{ ok: boolean; patches: LabRulePatchRecord[] }>('/api/admin/lab/patches', { signal }),
    requestLabEndpoint<{ ok: boolean; sessions: LabChatSessionRecord[] }>('/api/admin/lab/chat', { signal }),
  ]);

  if (kbRes.ok && hypRes.ok && evRes.ok && patchRes.ok && chatRes.ok) {
    const knowledge =
      Array.isArray(kbRes.json.entries) && kbRes.json.entries.length > 0
        ? kbRes.json.entries
        : DEFAULT_SEED_KNOWLEDGE_LIST;
    const hypotheses = Array.isArray(hypRes.json.hypotheses) ? hypRes.json.hypotheses : [];
    const evaluations = Array.isArray(evRes.json.evaluations) ? evRes.json.evaluations : [];
    const patches = Array.isArray(patchRes.json.patches) ? patchRes.json.patches : [];
    const chatSessions = Array.isArray(chatRes.json.sessions) ? chatRes.json.sessions : [];

    writeJsonCache(CACHE_KNOWLEDGE_KEY, knowledge);
    writeJsonCache(CACHE_HYPOTHESES_KEY, hypotheses);
    writeJsonCache(CACHE_EVALUATIONS_KEY, evaluations);
    writeJsonCache(CACHE_PATCHES_KEY, patches);
    writeJsonCache(CACHE_CHATS_KEY, chatSessions);

    return { knowledge, hypotheses, evaluations, patches, chatSessions, source: 'cloud' };
  }

  const cachedKnowledge = readJsonCache<LabKnowledgeEntry[]>(CACHE_KNOWLEDGE_KEY, DEFAULT_SEED_KNOWLEDGE_LIST);
  return {
    knowledge: cachedKnowledge.length > 0 ? cachedKnowledge : DEFAULT_SEED_KNOWLEDGE_LIST,
    hypotheses: readJsonCache<LabHypothesisRecord[]>(CACHE_HYPOTHESES_KEY, []),
    evaluations: readJsonCache<LabEvaluationRecord[]>(CACHE_EVALUATIONS_KEY, []),
    patches: readJsonCache<LabRulePatchRecord[]>(CACHE_PATCHES_KEY, []),
    chatSessions: readJsonCache<LabChatSessionRecord[]>(CACHE_CHATS_KEY, []),
    source: 'local_cache',
    error: (!kbRes.ok && kbRes.error) || (!hypRes.ok && hypRes.error) || (!evRes.ok && evRes.error) || undefined,
  };
}

export async function createLabKnowledgeApi(
  input: Omit<LabKnowledgeEntry, 'id' | 'is_seed' | 'created_at' | 'updated_at'>,
): Promise<LabApiResult<LabKnowledgeEntry>> {
  const res = await requestLabEndpoint<{ ok: boolean; entry: LabKnowledgeEntry }>(
    '/api/admin/lab/knowledge',
    { method: 'POST', body: input },
  );
  if (res.ok && res.json.entry) {
    const cached = readJsonCache<LabKnowledgeEntry[]>(CACHE_KNOWLEDGE_KEY, DEFAULT_SEED_KNOWLEDGE_LIST);
    writeJsonCache(CACHE_KNOWLEDGE_KEY, [res.json.entry, ...cached.filter((k) => k.id !== res.json.entry.id)]);
    return { ok: true, data: res.json.entry, source: 'cloud' };
  }
  const now = Date.now();
  const local: LabKnowledgeEntry = {
    ...input,
    id: `kb_local_${now.toString(36)}`,
    is_seed: false,
    created_at: now,
    updated_at: now,
  };
  const cached = readJsonCache<LabKnowledgeEntry[]>(CACHE_KNOWLEDGE_KEY, DEFAULT_SEED_KNOWLEDGE_LIST);
  writeJsonCache(CACHE_KNOWLEDGE_KEY, [local, ...cached]);
  return { ok: false, data: local, source: 'local_cache', error: res.ok ? 'Empty response' : res.error };
}

export async function updateLabKnowledgeApi(
  id: string,
  patch: Partial<LabKnowledgeEntry>,
  current: LabKnowledgeEntry,
): Promise<LabApiResult<LabKnowledgeEntry>> {
  const res = await requestLabEndpoint<{ ok: boolean; entry: LabKnowledgeEntry }>(
    `/api/admin/lab/knowledge/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: patch },
  );
  if (res.ok && res.json.entry) {
    const cached = readJsonCache<LabKnowledgeEntry[]>(CACHE_KNOWLEDGE_KEY, DEFAULT_SEED_KNOWLEDGE_LIST);
    writeJsonCache(CACHE_KNOWLEDGE_KEY, cached.map((k) => (k.id === id ? res.json.entry : k)));
    return { ok: true, data: res.json.entry, source: 'cloud' };
  }
  const local: LabKnowledgeEntry = { ...current, ...patch, updated_at: Date.now() };
  return { ok: false, data: local, source: 'local_cache', error: res.ok ? 'Empty response' : res.error };
}

export async function deleteLabKnowledgeApi(id: string): Promise<{ ok: boolean; error?: string }> {
  const res = await requestLabEndpoint<{ ok: boolean }>(`/api/admin/lab/knowledge/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  const cached = readJsonCache<LabKnowledgeEntry[]>(CACHE_KNOWLEDGE_KEY, DEFAULT_SEED_KNOWLEDGE_LIST);
  writeJsonCache(CACHE_KNOWLEDGE_KEY, cached.filter((k) => k.id !== id));
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}

export async function createLabHypothesisApi(
  input: Partial<LabHypothesisRecord> & { title: string },
): Promise<LabApiResult<LabHypothesisRecord>> {
  const res = await requestLabEndpoint<{ ok: boolean; hypothesis: LabHypothesisRecord }>(
    '/api/admin/lab/hypotheses',
    { method: 'POST', body: input },
  );
  if (res.ok && res.json.hypothesis) {
    const cached = readJsonCache<LabHypothesisRecord[]>(CACHE_HYPOTHESES_KEY, []);
    writeJsonCache(CACHE_HYPOTHESES_KEY, [res.json.hypothesis, ...cached]);
    return { ok: true, data: res.json.hypothesis, source: 'cloud' };
  }
  const now = Date.now();
  const local: LabHypothesisRecord = {
    id: `hyp_local_${now.toString(36)}`,
    title: input.title,
    pillar_tags: input.pillar_tags ?? ['synergy'],
    status: input.status ?? 'proposed',
    trigger_source: input.trigger_source ?? 'manual',
    trigger_summary: input.trigger_summary ?? '',
    hypothesis_statement: input.hypothesis_statement ?? '',
    control_spec: input.control_spec ?? '',
    variant_spec: input.variant_spec ?? '',
    metrics_to_measure: input.metrics_to_measure ?? [],
    expected_outcome: input.expected_outcome ?? '',
    linked_recipe_id: input.linked_recipe_id ?? null,
    almacen_batch_id: input.almacen_batch_id ?? null,
    external_citations: input.external_citations ?? [],
    conclusion: input.conclusion,
    created_at: now,
    updated_at: now,
  };
  const cached = readJsonCache<LabHypothesisRecord[]>(CACHE_HYPOTHESES_KEY, []);
  writeJsonCache(CACHE_HYPOTHESES_KEY, [local, ...cached]);
  return { ok: false, data: local, source: 'local_cache', error: res.ok ? 'Empty response' : res.error };
}

export async function updateLabHypothesisApi(
  id: string,
  patch: Partial<LabHypothesisRecord>,
  current: LabHypothesisRecord,
): Promise<LabApiResult<LabHypothesisRecord>> {
  const res = await requestLabEndpoint<{ ok: boolean; hypothesis: LabHypothesisRecord }>(
    `/api/admin/lab/hypotheses/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: patch },
  );
  if (res.ok && res.json.hypothesis) {
    const cached = readJsonCache<LabHypothesisRecord[]>(CACHE_HYPOTHESES_KEY, []);
    writeJsonCache(CACHE_HYPOTHESES_KEY, cached.map((h) => (h.id === id ? res.json.hypothesis : h)));
    return { ok: true, data: res.json.hypothesis, source: 'cloud' };
  }
  const local: LabHypothesisRecord = { ...current, ...patch, updated_at: Date.now() };
  return { ok: false, data: local, source: 'local_cache', error: res.ok ? 'Empty response' : res.error };
}

export async function deleteLabHypothesisApi(id: string): Promise<{ ok: boolean; error?: string }> {
  const res = await requestLabEndpoint<{ ok: boolean }>(`/api/admin/lab/hypotheses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  const cached = readJsonCache<LabHypothesisRecord[]>(CACHE_HYPOTHESES_KEY, []);
  writeJsonCache(CACHE_HYPOTHESES_KEY, cached.filter((h) => h.id !== id));
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}

export async function createLabEvaluationApi(
  payload: Record<string, unknown>,
): Promise<{
  ok: boolean;
  evaluation?: LabEvaluationRecord;
  suggestedPatches?: LabRulePatchRecord[];
  suggestedHypotheses?: LabHypothesisRecord[];
  error?: string;
}> {
  const res = await requestLabEndpoint<{
    ok: boolean;
    evaluation: LabEvaluationRecord;
    suggestedPatches: LabRulePatchRecord[];
    suggestedHypotheses: LabHypothesisRecord[];
  }>('/api/admin/lab/evaluations', { method: 'POST', body: payload });
  if (res.ok) {
    const cachedEv = readJsonCache<LabEvaluationRecord[]>(CACHE_EVALUATIONS_KEY, []);
    writeJsonCache(CACHE_EVALUATIONS_KEY, [res.json.evaluation, ...cachedEv]);
    if (res.json.suggestedPatches?.length) {
      const cachedP = readJsonCache<LabRulePatchRecord[]>(CACHE_PATCHES_KEY, []);
      writeJsonCache(CACHE_PATCHES_KEY, [...res.json.suggestedPatches, ...cachedP]);
    }
    if (res.json.suggestedHypotheses?.length) {
      const cachedH = readJsonCache<LabHypothesisRecord[]>(CACHE_HYPOTHESES_KEY, []);
      writeJsonCache(CACHE_HYPOTHESES_KEY, [...res.json.suggestedHypotheses, ...cachedH]);
    }
    return {
      ok: true,
      evaluation: res.json.evaluation,
      suggestedPatches: res.json.suggestedPatches,
      suggestedHypotheses: res.json.suggestedHypotheses,
    };
  }
  return { ok: false, error: res.error };
}

export async function createLabPatchApi(
  input: Partial<LabRulePatchRecord> & { title: string },
): Promise<LabApiResult<LabRulePatchRecord>> {
  const res = await requestLabEndpoint<{ ok: boolean; patch: LabRulePatchRecord }>(
    '/api/admin/lab/patches',
    { method: 'POST', body: input },
  );
  if (res.ok && res.json.patch) {
    const cached = readJsonCache<LabRulePatchRecord[]>(CACHE_PATCHES_KEY, []);
    writeJsonCache(CACHE_PATCHES_KEY, [res.json.patch, ...cached]);
    return { ok: true, data: res.json.patch, source: 'cloud' };
  }
  const now = Date.now();
  const local: LabRulePatchRecord = {
    id: `patch_local_${now.toString(36)}`,
    status: 'pending',
    source_type: input.source_type ?? 'manual',
    source_id: input.source_id ?? null,
    title: input.title,
    rationale: input.rationale ?? '',
    evidence_summary: input.evidence_summary ?? '',
    target_type: input.target_type ?? 'guardrail_note',
    target_id: input.target_id ?? 'general',
    payload: input.payload ?? {},
    created_at: now,
  };
  return { ok: false, data: local, source: 'local_cache', error: res.ok ? 'Empty response' : res.error };
}

export async function decideLabPatchApi(
  id: string,
  decision: 'approve' | 'reject' | 'revert',
): Promise<{
  ok: boolean;
  patch?: LabRulePatchRecord;
  settings?: LabSettings;
  knowledgeEntry?: LabKnowledgeEntry;
  error?: string;
}> {
  const res = await requestLabEndpoint<{
    ok: boolean;
    patch: LabRulePatchRecord;
    settings?: LabSettings;
    knowledgeEntry?: LabKnowledgeEntry;
  }>(`/api/admin/lab/patches/${encodeURIComponent(id)}/decision`, {
    method: 'POST',
    body: { decision },
  });
  if (!res.ok) return { ok: false, error: res.error };
  if (res.json.settings) {
    writeJsonCache(CACHE_SETTINGS_KEY, { ...DEFAULT_LAB_SETTINGS, ...res.json.settings });
  }
  return {
    ok: true,
    patch: res.json.patch,
    settings: res.json.settings,
    knowledgeEntry: res.json.knowledgeEntry,
  };
}

export async function sendLabChatApi(payload: {
  sessionId?: string;
  message: string;
  recipeId?: string | null;
  recipeContext?: Record<string, unknown> | null;
  evaluationContext?: Record<string, unknown> | null;
  almacenLotContext?: Record<string, unknown> | null;
  useExternalSearch?: boolean;
  pubmedQuery?: string;
}): Promise<{
  ok: boolean;
  session?: LabChatSessionRecord;
  error?: string;
}> {
  const res = await requestLabEndpoint<{ ok: boolean; session: LabChatSessionRecord }>(
    '/api/admin/lab/chat',
    { method: 'POST', body: payload },
  );
  if (!res.ok) return { ok: false, error: res.error };
  const cached = readJsonCache<LabChatSessionRecord[]>(CACHE_CHATS_KEY, []);
  writeJsonCache(CACHE_CHATS_KEY, [
    res.json.session,
    ...cached.filter((s) => s.id !== res.json.session.id),
  ]);
  return { ok: true, session: res.json.session };
}

export async function deleteLabChatSessionApi(id: string): Promise<{ ok: boolean; error?: string }> {
  const res = await requestLabEndpoint<{ ok: boolean }>(`/api/admin/lab/chat/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  const cached = readJsonCache<LabChatSessionRecord[]>(CACHE_CHATS_KEY, []);
  writeJsonCache(CACHE_CHATS_KEY, cached.filter((s) => s.id !== id));
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}

export async function submitLabVoiceEvaluateApi(params: {
  audioBlob?: Blob;
  text?: string;
  recipeId: string;
  recipeName: string;
  productFormat: LabProductFormat;
  predictedRadar?: Record<string, number>;
  recipeContext?: Record<string, unknown>;
}): Promise<{
  ok: boolean;
  parsed?: {
    transcript: string;
    scores: Record<string, number>;
    liquid_tested?: string;
    operator_notes: string;
    ai_summary: string;
    suggested_patches?: Array<Record<string, unknown>>;
  };
  error?: string;
}> {
  const token = readStoredAdminToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let body: BodyInit;
  if (params.audioBlob) {
    const fd = new FormData();
    fd.append('audio', params.audioBlob, 'tasting.webm');
    if (params.text) fd.append('text', params.text);
    fd.append('recipeId', params.recipeId);
    fd.append('recipeName', params.recipeName);
    fd.append('productFormat', params.productFormat);
    if (params.predictedRadar) fd.append('predictedRadarJson', JSON.stringify(params.predictedRadar));
    if (params.recipeContext) fd.append('recipeJson', JSON.stringify(params.recipeContext));
    body = fd;
    // IMPORTANT: do NOT set Content-Type for FormData so browser sets multipart boundary
  } else {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify({
      text: params.text || '',
      recipeId: params.recipeId,
      recipeName: params.recipeName,
      productFormat: params.productFormat,
      predictedRadar: params.predictedRadar,
      recipeContext: params.recipeContext,
    });
  }

  let lastError = 'Ошибка голосового разбора';
  for (const url of buildEndpoints('/api/admin/lab/voice-evaluate')) {
    try {
      const res = await fetch(url, { method: 'POST', headers, credentials: 'include', body });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        parsed?: {
          transcript: string;
          scores: Record<string, number>;
          liquid_tested?: string;
          operator_notes: string;
          ai_summary: string;
          suggested_patches?: Array<Record<string, unknown>>;
        };
        error?: string;
      };
      if (res.ok && json.ok && json.parsed) {
        return { ok: true, parsed: json.parsed };
      }
      lastError = json.error || `HTTP ${res.status}`;
      if (res.status === 400 || res.status === 401 || res.status === 403 || res.status === 503) break;
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Network error';
    }
  }
  return { ok: false, error: lastError };
}

export async function proposeLabResearchApi(payload: {
  triggerSource: LabTriggerSource;
  recipeId?: string | null;
  recipeName?: string;
  productFormat?: LabProductFormat;
  cacaoPct?: number;
  items?: Array<{ ingredientId: string; weightPct?: number; amountGrams?: number }>;
  almacenLot?: {
    sourceBatchId?: string;
    altitudeM?: number;
    mucilageBrix?: number;
    finalMoisturePercent?: number;
    community?: string;
  } | null;
  useAi?: boolean;
}): Promise<{ ok: boolean; hypotheses?: LabHypothesisRecord[]; error?: string }> {
  const res = await requestLabEndpoint<{ ok: boolean; hypotheses: LabHypothesisRecord[] }>(
    '/api/admin/lab/propose-research',
    { method: 'POST', body: payload },
  );
  if (!res.ok) return { ok: false, error: res.error };
  const cached = readJsonCache<LabHypothesisRecord[]>(CACHE_HYPOTHESES_KEY, []);
  writeJsonCache(CACHE_HYPOTHESES_KEY, [...res.json.hypotheses, ...cached]);
  return { ok: true, hypotheses: res.json.hypotheses };
}

export interface ExternalResearchResult {
  query: string;
  briefRu: string;
  papers: Array<{
    pmid: string;
    title: string;
    authors: string;
    journal: string;
    year: string;
    url: string;
    snippet: string;
  }>;
  citations: LabCitation[];
}

export async function searchLabLiteratureApi(
  query: string,
  pubmedQuery?: string,
): Promise<{ ok: boolean; data?: ExternalResearchResult; error?: string }> {
  const res = await requestLabEndpoint<{ ok: boolean } & ExternalResearchResult>(
    '/api/admin/lab/research-search',
    { method: 'POST', body: { query, pubmedQuery } },
  );
  if (!res.ok) return { ok: false, error: res.error };
  return {
    ok: true,
    data: {
      query: res.json.query,
      briefRu: res.json.briefRu,
      papers: res.json.papers ?? [],
      citations: res.json.citations ?? [],
    },
  };
}

