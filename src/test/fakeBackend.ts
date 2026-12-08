/**
 * Ekran testleri için bellek içi sahte Supabase (PostgREST + Auth + Storage, HTTP düzeyinde).
 * Uygulamanın gerçek supabase-js istemcisi kullanılır; yalnız `fetch` bu sahte sunucuya gider.
 * Böylece sorgu kodu (select, filtreler, rpc parametreleri) da testten geçer.
 */

export type Row = Record<string, any>;
export type Db = Record<string, Row[]>;
export type RpcHandler = (args: Record<string, any>, db: Db) => unknown;
export type Call = { method: string; path: string; body: any };

export type FakeUser = { id: string; email: string };

export type FakeBackend = {
  db: Db;
  user: FakeUser | null;
  calls: Call[];
  /** Belirli bir RPC'nin çağrı parametreleri (sırayla). */
  rpcCalls: (name: string) => Record<string, any>[];
  /** Depoya yüklenen dosya yolları. */
  uploads: string[];
  fetch: typeof fetch;
};

const singular = (t: string) => t.replace(/ies$/, 'y').replace(/s$/, '');

function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const c of s) {
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (c === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function project(db: Db, table: string, rows: Row[], select: string | null): Row[] {
  const parts = splitTop(select || '*');
  return rows.map((r) => {
    const o: Row = parts.includes('*') ? { ...r } : {};
    for (const p of parts) {
      const m = p.match(/^(?:(\w+):)?(\w+)(?:!\w+)?\((.*)\)$/);
      if (!m) {
        if (p !== '*') o[p] = r[p];
        continue;
      }
      const [, alias, t, inner] = m;
      const key = alias || t;
      const fk = `${singular(t)}_id`;
      if (fk in r) {
        const row = (db[t] || []).find((x) => x.id === r[fk]);
        o[key] = row ? project(db, t, [row], inner)[0] : null;
      } else {
        const pk = `${singular(table)}_id`;
        o[key] = project(
          db,
          t,
          (db[t] || []).filter((x) => x[pk] === r.id),
          inner,
        );
      }
    }
    return o;
  });
}

function compare(a: any, b: string): number {
  if (a == null) return -1;
  const na = Number(a);
  const nb = Number(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb) && b.trim() !== '') return na - nb;
  return String(a) > b ? 1 : String(a) < b ? -1 : 0;
}

function matches(x: any, op: string, val: string): boolean {
  switch (op) {
    case 'eq':
      return String(x) === val;
    case 'neq':
      return String(x) !== val;
    case 'gt':
      return compare(x, val) > 0;
    case 'gte':
      return compare(x, val) >= 0;
    case 'lt':
      return compare(x, val) < 0;
    case 'lte':
      return compare(x, val) <= 0;
    case 'is':
      return val === 'null' ? x == null : String(x) === val;
    case 'in':
      return val
        .replace(/^\(|\)$/g, '')
        .split(',')
        .map((v) => v.replace(/^"|"$/g, ''))
        .includes(String(x));
    case 'cs':
      return (
        Array.isArray(x) &&
        JSON.parse(val.replace(/^\{/, '[').replace(/\}$/, ']')).every((v: any) => x.includes(v))
      );
    default:
      return true;
  }
}

const RESERVED = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns']);

function applyFilters(rows: Row[], params: URLSearchParams): Row[] {
  let out = rows;
  for (const [k, v] of params) {
    if (RESERVED.has(k)) continue;
    if (k === 'or') continue; // or=(...) filtreleri sahte sunucuda yok sayılır
    let [op, ...rest] = v.split('.');
    let negate = false;
    if (op === 'not') {
      negate = true;
      [op, ...rest] = rest;
    }
    const val = rest.join('.');
    out = out.filter((r) => matches(r[k], op, val) !== negate);
  }
  const order = params.get('order');
  if (order) {
    for (const o of order.split(',').reverse()) {
      const [c, dir] = o.split('.');
      out = [...out].sort((a, b) => {
        const x = a[c];
        const y = b[c];
        const s = x == null ? 1 : y == null ? -1 : x > y ? 1 : x < y ? -1 : 0;
        return dir === 'desc' ? -s : s;
      });
    }
  }
  const offset = Number(params.get('offset') ?? 0);
  const limit = params.get('limit');
  if (offset) out = out.slice(offset);
  if (limit) out = out.slice(0, Number(limit));
  return out;
}

/**
 * Sade yanıt nesnesi. Node'un Response'u gövdeyi akışla okur ve iç zamanlayıcılara dayanır;
 * expo-router testleri sahte zamanlayıcı açtığında bu akış takılır. Bu nesne yalnız Promise kullanır.
 */
function fakeResponse(
  text: string | null,
  status: number,
  headers: Record<string, string> = {},
): Response {
  const h = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  const res = {
    ok: status >= 200 && status < 300,
    status,
    statusText: String(status),
    headers: {
      get: (k: string) => h.get(k.toLowerCase()) ?? null,
      has: (k: string) => h.has(k.toLowerCase()),
      forEach: (cb: (v: string, k: string) => void) => h.forEach(cb),
    },
    text: () => Promise.resolve(text ?? ''),
    json: () => Promise.resolve(text ? JSON.parse(text) : null),
    arrayBuffer: () => Promise.resolve(new TextEncoder().encode(text ?? '').buffer),
    blob: () => Promise.resolve({ size: (text ?? '').length, type: h.get('content-type') ?? '' }),
    clone: () => fakeResponse(text, status, headers),
  };
  return res as unknown as Response;
}

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return fakeResponse(body === undefined ? null : JSON.stringify(body), status, {
    'content-type': 'application/json',
    ...headers,
  });
}

const empty = (status: number, headers: Record<string, string> = {}) =>
  fakeResponse(null, status, headers);

function headerOf(init: RequestInit | undefined, name: string): string {
  const h = init?.headers as any;
  if (!h) return '';
  if (typeof h.get === 'function') return h.get(name) ?? '';
  if (Array.isArray(h)) return h.find(([k]) => k.toLowerCase() === name)?.[1] ?? '';
  const key = Object.keys(h).find((k) => k.toLowerCase() === name);
  return key ? String(h[key]) : '';
}

let idSeq = 0;
export const newId = () => `00000000-0000-4000-8000-${String(++idSeq).padStart(12, '0')}`;

export function createFakeBackend(
  opts: { db?: Db; user?: FakeUser | null; rpc?: Record<string, RpcHandler> } = {},
): FakeBackend {
  const db: Db = opts.db ?? {};
  const rpc = opts.rpc ?? {};
  const calls: Call[] = [];
  const uploads: string[] = [];
  const backend: FakeBackend = {
    db,
    user: opts.user === undefined ? { id: 'user-1', email: 'kisi@ornek.test' } : opts.user,
    calls,
    uploads,
    rpcCalls: (name) =>
      calls.filter((c) => c.path === `/rest/v1/rpc/${name}`).map((c) => c.body ?? {}),
    fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
      // Cihazdaki dosyayı okuma (dekont yükleme): küçük sahte içerik
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (/^(file|content|ph):/.test(raw)) return fakeResponse('sahte-dosya', 200);
      const url = new URL(raw);
      const path = url.pathname;
      const method = (
        init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')
      ).toUpperCase();
      let body: any = null;
      if (method !== 'GET' && method !== 'HEAD' && init?.body != null) {
        const text = typeof init.body === 'string' ? init.body : null;
        if (text === null) body = init.body;
        else
          try {
            body = text ? JSON.parse(text) : null;
          } catch {
            body = text;
          }
      }
      calls.push({ method, path: path + (method === 'GET' ? url.search : ''), body });

      // --- Auth ---
      if (path.startsWith('/auth/v1/user')) {
        return backend.user
          ? jsonResponse({ ...backend.user, aud: 'authenticated', role: 'authenticated' })
          : jsonResponse({ message: 'not signed in' }, 401);
      }
      if (path.startsWith('/auth/v1/logout')) return empty(204);
      if (path.startsWith('/auth/v1/')) return jsonResponse({});

      // --- Storage ---
      if (path.startsWith('/storage/v1/object/sign/')) {
        const p = path.replace('/storage/v1/object/sign/', '');
        return jsonResponse({ signedURL: `/object/sign/${p}?token=t` });
      }
      if (path.startsWith('/storage/v1/object/')) {
        const p = path.replace(/^\/storage\/v1\/object\/[^/]+\//, '');
        uploads.push(decodeURIComponent(p));
        return jsonResponse({ Key: p, Id: newId() });
      }

      // --- RPC ---
      if (path.startsWith('/rest/v1/rpc/')) {
        const name = path.replace('/rest/v1/rpc/', '');
        const handler = rpc[name];
        try {
          const result = handler ? await handler(body ?? {}, db) : null;
          return jsonResponse(result ?? null);
        } catch (e: any) {
          return jsonResponse({ code: 'P0001', message: e?.message ?? String(e) }, 400);
        }
      }

      // --- Tablolar ---
      if (path.startsWith('/rest/v1/')) {
        const table = path.replace('/rest/v1/', '');
        const rows = (db[table] ??= []);
        const accept = headerOf(init, 'accept');
        const prefer = headerOf(init, 'prefer');
        const wantsObject = accept.includes('vnd.pgrst.object');

        if (method === 'POST') {
          const items = (Array.isArray(body) ? body : [body]).map((b: Row) => ({
            id: newId(),
            created_at: new Date().toISOString(),
            ...b,
          }));
          rows.push(...items);
          const out = project(db, table, items, url.searchParams.get('select'));
          if (!prefer.includes('return=representation')) return empty(201);
          return jsonResponse(wantsObject ? out[0] : out, 201);
        }
        if (method === 'PATCH') {
          const hit = applyFilters(rows, url.searchParams);
          hit.forEach((r) => Object.assign(r, body));
          const out = project(db, table, hit, url.searchParams.get('select'));
          if (!prefer.includes('return=representation')) return empty(204);
          if (wantsObject) return out.length === 1 ? jsonResponse(out[0]) : jsonResponse(null);
          return jsonResponse(out);
        }
        if (method === 'DELETE') {
          const hit = new Set(applyFilters(rows, url.searchParams));
          db[table] = rows.filter((r) => !hit.has(r));
          return empty(204);
        }

        const all = applyFilters(rows, url.searchParams);
        const range = { 'content-range': `0-${Math.max(0, all.length - 1)}/${all.length}` };
        if (method === 'HEAD') return empty(200, range);
        const out = project(db, table, all, url.searchParams.get('select'));
        if (wantsObject) {
          if (out.length !== 1)
            return jsonResponse(
              {
                code: 'PGRST116',
                message: 'JSON object requested, multiple (or no) rows returned',
                details: `${out.length} rows`,
              },
              406,
            );
          return jsonResponse(out[0], 200, range);
        }
        return jsonResponse(out, 200, range);
      }
      return jsonResponse({ message: `sahte sunucuda yok: ${method} ${path}` }, 404);
    }) as typeof fetch,
  };
  return backend;
}
