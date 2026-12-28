// Better-Me: sends the daily reminder to phones and computers (Web Push).
// Called by the cron job in push.sql with a secret header, so "Verify JWT" must be OFF for this function.
const enc = new TextEncoder();
const SITE = 'https://shirlin-art.github.io/Better-Me/';
// Only the browsers' own push services: a stored address can never make this server call anything else.
const PUSH_HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const join = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) { out.set(p, i); i += p.length; }
  return out;
};
const hmac = async (key: Uint8Array, data: Uint8Array) =>
  new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), data));

export async function newVapid() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { publicKey: b64(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))), privateKey: await crypto.subtle.exportKey('jwk', pair.privateKey) };
}
export async function vapidHeader(endpoint: string, publicKey: string, privateKey: JsonWebKey) {
  const key = await crypto.subtle.importKey('jwk', privateKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const part = (o: unknown) => b64(enc.encode(JSON.stringify(o)));
  const head = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SITE });
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head)));
  return `vapid t=${head}.${b64(sig)}, k=${publicKey}`;
}
// Message encryption for Web Push: RFC 8291 with aes128gcm (RFC 8188).
export async function encrypt(text: string, p256dh: string, auth: string) {
  const theirs = unb64(p256dh), salt = crypto.getRandomValues(new Uint8Array(16));
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const theirKey = await crypto.subtle.importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirKey }, pair.privateKey, 256));
  const one = new Uint8Array([1]);
  const ikm = await hmac(await hmac(unb64(auth), shared), join(enc.encode('WebPush: info\0'), theirs, ours, one));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, join(enc.encode('Content-Encoding: aes128gcm\0'), one))).slice(0, 16);
  const nonce = (await hmac(prk, join(enc.encode('Content-Encoding: nonce\0'), one))).slice(0, 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, join(enc.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, sealed);
}
export function message(lang: string | null, left: number) {
  const l = lang === 'en' ? 1 : lang === 'ms' ? 2 : 0;
  const body = left
    ? [`今天还有 ${left} 项任务没完成。`, `Still to do today: ${left}.`, `Belum siap hari ini: ${left}.`][l]
    : ['今天的感恩日记还没写完。', 'Today’s gratitude journal is not finished yet.', 'Jurnal syukur hari ini belum siap.'][l];
  return { title: 'Better-Me', body, page: left ? 'tasks' : 'gratitude' };
}

export async function handle(req: Request, env: { url: string; key: string }) {
  const api = async (path: string, init: RequestInit = {}) => {
    const r = await fetch(`${env.url}/rest/v1/${path}`, { ...init, headers: { apikey: env.key, Authorization: `Bearer ${env.key}`, 'Content-Type': 'application/json', Prefer: 'return=representation' } });
    if (!r.ok) throw new Error(`${path.split('?')[0]}: ${r.status} ${await r.text()}`);
    return r.json();
  };
  let [config] = await api('push_config?select=*');
  if (!config || req.headers.get('x-reminder-secret') !== config.secret) return new Response('forbidden', { status: 403 });
  if (!config.vapid_public) {
    const v = await newVapid();
    await api('push_config?vapid_public=is.null', { method: 'PATCH', body: JSON.stringify({ vapid_public: v.publicKey, vapid_private: v.privateKey }) });
    [config] = await api('push_config?select=*'); // re-read: another run may have been first
  }
  const due = await api('rpc/claim_reminders', { method: 'POST', body: '{}' });
  const results = await Promise.allSettled(due.map(async (d: { endpoint: string; p256dh: string; auth: string; lang: string | null; tasks_left: number }) => {
    const remove = () => api('push_subscriptions?endpoint=eq.' + encodeURIComponent(d.endpoint), { method: 'DELETE' });
    const u = new URL(d.endpoint);
    if (u.protocol !== 'https:' || !PUSH_HOSTS.test(u.hostname)) { await remove(); throw new Error('unknown push service'); }
    const r = await fetch(d.endpoint, {
      method: 'POST',
      headers: { TTL: '3600', Urgency: 'high', 'Content-Type': 'application/octet-stream', 'Content-Encoding': 'aes128gcm', Authorization: await vapidHeader(d.endpoint, config.vapid_public, config.vapid_private) },
      body: await encrypt(JSON.stringify(message(d.lang, d.tasks_left)), d.p256dh, d.auth),
    });
    if (r.status === 404 || r.status === 410) await remove(); // the device turned notifications off
    if (!r.ok) throw new Error(`${u.hostname}: ${r.status} ${await r.text()}`);
  }));
  const failed = results.flatMap((r) => r.status === 'rejected' ? [String(r.reason)] : []);
  const retry = results.flatMap((r, i) => r.status === 'rejected' ? [due[i].endpoint] : []);
  if (failed.length) {
    console.error(failed);
    // A transient provider/network error should be retried on the next cron minute.
    try { await api('rpc/release_reminders', { method: 'POST', body: JSON.stringify({ p_endpoints: retry }) }); }
    catch (e) { console.error('Could not release failed reminders for retry:', e); }
  }
  return Response.json({ due: due.length, failed: failed.length });
}

// @ts-ignore: Deno exists only on Supabase
if (typeof Deno !== 'undefined') Deno.serve((req: Request) => handle(req, { url: Deno.env.get('SUPABASE_URL')!, key: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')! }));
