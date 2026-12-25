// Demo mode: made-up food kept in the phone's memory, so every screen has something to show.
// demoFetch answers every request itself. Nothing is read from or sent to the real database.
import meal from './assets/demo-meal.jpg';
import produce from './assets/demo-produce.jpg';
import thali from './assets/thali-full.webp';

type Row = Record<string, any>;

const FLAG = 'food4all-demo', ROLE = 'food4all-login-role', SEEN = 'food4all-served-';
const IDS = '00000000-0000-4000-8000-';

// On for this run of the app only. Closing the app, signing out or tapping the demo bar ends it.
export const demoOn = sessionStorage.getItem(FLAG) === '1';
if (demoOn) sessionStorage.setItem(ROLE, 'admin');

function restart(on: boolean) {
  if (on) {
    sessionStorage.setItem(FLAG, '1');
    Object.keys(localStorage).filter(k => k.startsWith(SEEN + IDS)).forEach(k => localStorage.removeItem(k));
  } else {
    sessionStorage.removeItem(FLAG);
    sessionStorage.removeItem(ROLE);
  }
  window.location.hash = '/home';
  window.location.reload();
}
export const startDemo = () => restart(true);
export const leaveDemo = () => restart(false);

const start = Date.now();
const now = () => new Date().toISOString();
const at = (hours: number) => new Date(start + hours * 3.6e6).toISOString();
const uid = (n: number) => IDS + String(n).padStart(12, '0');

const user = {
  id: uid(1), aud: 'authenticated', role: 'authenticated', email: 'demo@example.test',
  app_metadata: {}, user_metadata: {}, created_at: at(-900),
};
const session = {
  access_token: 'demo.demo.demo', refresh_token: 'demo', token_type: 'bearer',
  expires_in: 36e3, expires_at: Math.floor(start / 1000) + 36e3, user,
};
const box: Record<string, string> = { [FLAG]: JSON.stringify(session) };
export const demoStorage = {
  getItem: (k: string) => box[k] ?? null,
  setItem: (k: string, v: string) => { box[k] = v; },
  removeItem: (k: string) => { delete box[k]; },
};

const pics: Record<string, string> = { meal, produce, thali };
export const demoPhoto = (path: string | null | undefined) => (path && pics[path]) || null;

// Made-up places and people. Numbers starting with 1 are not real mobile numbers.
const LAWNS = [
  { id: uid(11), name: 'Shubh Vatika Lawn', address: 'Shubh Vatika Lawn, Ring Road' },
  { id: uid(12), name: 'Mangal Utsav Lawn', address: 'Mangal Utsav Lawn, Station Road' },
];
const profiles: Row[] = [
  { id: user.id, role: 'admin', full_name: 'Demo Admin', approved: true, phone: '1000000001', created_at: at(-900) },
  ...LAWNS.map((l, n) => ({ id: l.id, role: 'donor', full_name: l.name, approved: true, phone: '100000001' + n, created_at: at(-600) })),
];
const ngo = (n: number, org_name: string, status: string, capacity: number, hours: number, person: string, area: string): Row => ({
  id: uid(n), org_name, verification_status: status, city: area, address: area, capacity,
  contact_person: person, contact_phone: '10000000' + n, phone: '10000000' + n, created_at: at(hours),
  verified_at: status === 'verified' ? at(hours + 5) : null, verified_by: status === 'verified' ? user.id : null,
});
const ngos: Row[] = [
  ngo(21, 'Aahar Seva Samiti', 'verified', 200, -500, 'Meera Joshi', 'Old Town'),
  ngo(22, 'Roti Saathi Trust', 'verified', 150, -300, 'Arvind Mishra', 'Station Road'),
  ngo(23, 'Nanhe Kadam Bal Ghar', 'pending', 80, -6, 'Sunita Verma', 'Shivpur'),
  ngo(24, 'Sanjhi Rasoi', 'verified', 260, -420, 'Imran Qureshi', 'Mill Colony'),
  ngo(25, 'Vriddh Aashray Home', 'pending', 60, -20, 'Kamla Devi', 'Civil Lines'),
];

const donations: Row[] = [], donation_events: Row[] = [], deliveries: Row[] = [], surplus_food_register: Row[] = [];
const ORDER = ['available', 'claimed', 'picked_up', 'delivered', 'completed'];
const WHO = ['donor', 'ngo', 'admin', 'ngo', 'ngo'];

function addServing(d: Row, plates: number, people: number, area: string, note: string | null, when: string) {
  deliveries.push({
    id: crypto.randomUUID(), donation_id: d.id, ngo_id: d.claimed_by_ngo, volunteer_id: null, servings_delivered: plates,
    people_reached: people, distribution_area: area, recipient_note: note, proof_photo_url: null, delivered_at: when, created_at: when,
  });
  surplus_food_register.push({
    donation_id: d.id, food_item: d.title, donor_name: d.donor_name, ngo_name: d.ngo_name, donation_date: d.created_at,
    status: 'completed', quantity_donated: d.quantity_desc, servings_distributed: plates, people_served: people,
    distribution_area: area, distribution_date: when,
  });
}

type Batch = { made: number; best: number; steps: number[]; ngo?: number; lawn?: number; pic?: string; storage?: string; people?: number; area?: string; status?: string };
function batch(n: number, title: string, plates: number, b: Batch) {
  const lawn = LAWNS[b.lawn ?? 0], org = b.ngo ? ngos.find(o => o.id === uid(b.ngo!)) : undefined;
  const d: Row = {
    id: uid(100 + n), donor_id: lawn.id, donor_name: lawn.name, donor_org_name: lawn.name, title, food_type: 'veg', description: null, allergens: null,
    is_cooked: b.pic !== 'produce', is_perishable: true, batch_no: null, food_temp_c: null,
    storage_condition: b.storage ?? 'hot_held', quantity_desc: `${plates} plates`, servings_estimate: plates,
    prepared_at: at(b.made), best_before: at(b.best), photo_url: b.pic ?? 'meal',
    status: b.status ?? ORDER[b.steps.length - 1], claimed_by_ngo: org?.id ?? null, ngo_name: org?.org_name ?? null,
    assigned_volunteer: null, pickup_address: lawn.address, pickup_lat: null, pickup_lng: null,
    pickup_window_start: at(b.steps[0]), pickup_window_end: at(b.best),
    created_at: at(b.steps[0]), updated_at: at(b.steps[b.steps.length - 1]),
  };
  donations.push(d);
  b.steps.forEach((h, i) => donation_events.push({
    id: uid(1000 + n * 10 + i), donation_id: d.id, from_status: i ? ORDER[i - 1] : 'draft', to_status: ORDER[i],
    actor_role: WHO[i], reason: null, note: null, created_at: at(h),
  }));
  if (d.status === 'completed') addServing(d, plates, b.people ?? plates, b.area ?? 'Old Town', null, at(b.steps[4]));
}

batch(1, 'Paneer sabzi and roti', 120, { made: -0.8, best: 4.2, steps: [-0.4] });
batch(2, 'Dal, rice and salad', 80, { made: -2.4, best: 1.4, steps: [-1.6, -0.9], ngo: 21, lawn: 1, pic: 'thali' });
batch(3, 'Veg pulao', 60, { made: -2, best: 2.7, steps: [-1.5, -1, -0.3], ngo: 21 });
batch(4, 'Idli and sambar', 90, { made: -2.6, best: 2.1, steps: [-2.2, -1.7, -1.1, -0.2], ngo: 22, lawn: 1 });
batch(5, 'Mixed veg thali', 150, { made: -4, best: 1.2, steps: [-3.6, -3, -2.4, -1.4, -0.1], ngo: 21, pic: 'thali', people: 140, area: 'School Road' });
batch(6, 'Fresh vegetables and fruit', 40, { made: -3, best: 20, steps: [-2.8], lawn: 1, pic: 'produce', storage: 'room' });
batch(7, 'Aloo gobi and puri', 110, { made: -27, best: -22, steps: [-26.5, -26, -25.4, -24.8, -24], ngo: 22, people: 105, area: 'Station Road' });
batch(8, 'Rajma chawal', 95, { made: -51, best: -46, steps: [-50.4, -50, -49.2, -48.7, -48], ngo: 21, lawn: 1, people: 90, area: 'Old Town' });

// Older finished batches, so the register and totals look like a working month.
([
  ['Chole bhature', 130, 21, 0, 124, 'Old Town'], ['Kadhi chawal', 85, 24, 1, 82, 'Mill Colony'], ['Matar paneer and naan', 160, 22, 0, 151, 'Station Road'],
  ['Veg biryani and raita', 140, 24, 1, 138, 'Mill Colony'], ['Poori sabzi and kheer', 175, 21, 0, 168, 'School Road'], ['Dal makhani and rice', 105, 22, 1, 99, 'Shivpur'],
  ['Gulab jamun and pulao', 90, 24, 0, 90, 'Mill Colony'], ['Khichdi and papad', 70, 21, 1, 66, 'Old Town'],
] as const).forEach(([title, plates, org, lawn, people, area], n) => {
  const t = -75 - n * 25;
  batch(9 + n, title, plates, { made: t - 1, best: t + 4, steps: [t, t + 0.5, t + 1.1, t + 1.6, t + 2.3], ngo: org, lawn, people, area, pic: n % 2 ? 'thali' : 'meal' });
});

const tables: Record<string, Row[]> = {
  profiles, ngos, donations, donations_public: donations, donation_events, deliveries, surplus_food_register,
};

// The app asks for fresh data when the demo NGO does something by itself.
let changed = () => {};
export function onDemoChange(run: () => void) { changed = run; return () => { changed = () => {}; }; }

function move(d: Row, to: string, who: string) {
  donation_events.push({ id: crypto.randomUUID(), donation_id: d.id, from_status: d.status, to_status: to, actor_role: who, reason: null, note: null, created_at: now() });
  d.status = to;
  d.updated_at = now();
}

function call(name: string, p: Row): unknown {
  const d = donations.find(row => row.id === p.p_id);
  if (name === 'public_impact') return [{
    donations_completed: deliveries.length, meals_served: deliveries.reduce((sum, v) => sum + v.servings_delivered, 0),
    active_volunteers: 0, partner_ngos: ngos.filter(o => o.verification_status === 'verified').length, missed_expired: 0,
  }];
  if (!d) return undefined;
  if (name === 'public_trace') return [d];
  if (name === 'public_trace_events') return donation_events.filter(e => e.donation_id === d.id);
  if (name === 'admin_collect') {
    move(d, 'picked_up', 'admin');
    // The demo NGO then receives and serves the food, so the whole journey can be watched.
    setTimeout(() => { if (d.status === 'picked_up') { move(d, 'delivered', 'ngo'); changed(); } }, 9e3);
    setTimeout(() => {
      if (d.status !== 'delivered') return;
      addServing(d, d.servings_estimate, d.servings_estimate, 'Old Town', null, now());
      move(d, 'completed', 'ngo');
      changed();
    }, 18e3);
    return d;
  }
  if (name === 'transition_donation') { move(d, p.p_to, 'admin'); return d; }
  return undefined;
}

const answer = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

const value = (v: unknown): any =>
  typeof v === 'number' ? v : /^\d{4}-\d\d-\d\d/.test(String(v)) ? Date.parse(String(v)) : v !== '' && Number.isFinite(Number(v)) ? Number(v) : String(v);

function fits(row: Row, key: string, rule: string): boolean {
  if (rule.startsWith('not.')) return !fits(row, key, rule.slice(4));
  const dot = rule.indexOf('.'), op = rule.slice(0, dot), want = rule.slice(dot + 1), have = row[key];
  if (op === 'eq') return String(have) === want;
  if (op === 'neq') return String(have) !== want;
  if (op === 'is') return want === 'null' ? have == null : String(have) === want;
  if (op === 'in') return want.slice(1, -1).split(',').map(v => v.replace(/^"|"$/g, '')).includes(String(have));
  if (have == null) return false;
  if (op === 'gte') return value(have) >= value(want);
  if (op === 'gt') return value(have) > value(want);
  if (op === 'lte') return value(have) <= value(want);
  if (op === 'lt') return value(have) < value(want);
  return true;
}

const NOT_FILTERS = new Set(['select', 'order', 'limit', 'offset', 'columns', 'on_conflict', 'or', 'and']);

function rest(name: string, q: URLSearchParams, method: string, headers: Headers, body: any) {
  const rows = tables[name];
  if (!rows) return answer({ message: 'This part is not in the demo.' }, 404);
  const matching = () => rows.filter(row => [...q].every(([k, rule]) => NOT_FILTERS.has(k) || fits(row, k, rule)));
  const prefer = headers.get('prefer') || '', single = (headers.get('accept') || '').includes('vnd.pgrst.object');
  let out: Row[], total = 0;
  if (method === 'POST') {
    out = [body].flat().map((b: Row) => ({ id: crypto.randomUUID(), created_at: now(), updated_at: now(), status: 'draft', ...b }));
    rows.push(...out);
  } else if (method === 'PATCH') {
    out = matching();
    out.forEach(row => Object.assign(row, body, { updated_at: now() }));
  } else if (method === 'DELETE') {
    out = matching();
    out.forEach(row => rows.splice(rows.indexOf(row), 1));
  } else {
    const keys = (q.get('order') || '').split(',').filter(Boolean).map(k => k.split('.'));
    out = matching().sort((a, b) => {
      for (const [k, way] of keys) {
        const x = value(a[k]), y = value(b[k]);
        if (x !== y) return (x > y ? 1 : -1) * (way === 'desc' ? -1 : 1);
      }
      return 0;
    });
    total = out.length;
    const from = Number(q.get('offset') || 0);
    out = out.slice(from, from + Number(q.get('limit') || 1000));
    const range = { 'content-range': `${out.length ? `${from}-${from + out.length - 1}` : '*'}/${prefer.includes('count=') ? total : '*'}` };
    if (method === 'HEAD') return new Response(null, { status: 200, headers: range });
    if (!single) return answer(out, 200, range);
  }
  if (method !== 'GET' && !prefer.includes('return=representation')) return answer(null, 204);
  if (!single) return answer(out, method === 'POST' ? 201 : 200);
  return out.length === 1 ? answer(out[0]) : answer({ code: 'PGRST116', details: `The result contains ${out.length} rows`, hint: null, message: 'Not found in the demo.' }, 406);
}

export const demoFetch: typeof fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
  const method = (init?.method || 'GET').toUpperCase(), headers = new Headers(init?.headers), raw = init?.body;
  const body = typeof raw === 'string' && raw ? JSON.parse(raw) : {};
  const [, area, , ...parts] = url.pathname.split('/');
  if (area === 'auth') {
    if (parts[0] === 'user') return answer(user);
    if (parts[0] === 'token') return answer(session);
    if (parts[0] === 'logout') { setTimeout(leaveDemo); return answer(null, 204); }
  }
  if (area === 'rest' && parts[0] === 'rpc') {
    const result = call(parts[1], body);
    return result === undefined ? answer({ message: 'This part is not in the demo.' }, 404) : answer(result);
  }
  if (area === 'rest') return rest(parts[0], url.searchParams, method, headers, body);
  if (area === 'storage' && raw instanceof FormData) {
    const file = [...raw.values()].find(v => v instanceof Blob) as Blob | undefined, path = decodeURIComponent(parts.slice(2).join('/'));
    if (file) pics[path] = URL.createObjectURL(file);
    return answer({ Key: path, Id: crypto.randomUUID() });
  }
  return answer({ message: 'This part is not in the demo.' }, 404);
};
