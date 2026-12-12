// lib/share/link.js
// "Send the story": a link that opens the full, playable story on someone else's phone.
//
// There is no server and no database, so the story travels inside the link itself, after the "#".
// Browsers never send that part of a link to any server. What goes in is the stats only (the same
// numbers the story shows). No message text ever exists in the stats. Without Spicy, the private
// parts (most used words, After dark) are taken out before the link is made.
//
//   https://site/#w=z.<base64url of deflated JSON>
//   https://site/#w=j.<base64url of JSON>   (browsers without CompressionStream)

const PREFIX = '#w=';
const VERSION = 1;

const toB64url = (bytes) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64url = (s) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

async function pipe(bytes, stream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}

/** Strip what the receiver must not see unless the sender chose Spicy. */
function shareable(stats, spicy) {
  if (spicy) return stats;
  // The words themselves are the private part. The After dark screen is hidden on the receiving
  // end (the counts behind it also drive the public vibe check, so they stay).
  return { ...stats, signatureWords: [] };
}

/**
 * Build the link.
 * @param {{ stats: object, modeId: string, chatName?: string, me?: string|null, spicy?: boolean, origin: string }} o
 */
export async function makeStoryLink({ stats, modeId, chatName, me, spicy = false, origin }) {
  const sender = stats.people.find((p) => p.key === me) ?? null;
  const payload = { v: VERSION, m: modeId, c: chatName ?? null, s: !!spicy, f: sender ? { k: sender.key, n: sender.name } : null, d: shareable(stats, spicy) };
  const json = new TextEncoder().encode(JSON.stringify(payload));
  let data;
  if (typeof CompressionStream !== 'undefined') {
    try { data = `z.${toB64url(await pipe(json, new CompressionStream('deflate-raw')))}`; } catch { data = null; }
  }
  data ??= `j.${toB64url(json)}`;
  return `${origin.replace(/\/$/, '')}/${PREFIX}${data}`;
}

/** True when the current address carries a shared story. */
export const hasStoryLink = (hash) => typeof hash === 'string' && hash.startsWith(PREFIX);

/**
 * Read a shared story from location.hash.
 * @returns {Promise<{ stats: object, modeId: string, chatName: string|null, spicy: boolean, from: {k:string,n:string}|null } | null>}
 */
export async function readStoryLink(hash) {
  if (!hasStoryLink(hash)) return null;
  try {
    const raw = hash.slice(PREFIX.length);
    const kind = raw.slice(0, 2);
    let bytes = fromB64url(raw.slice(2));
    if (kind === 'z.') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    else if (kind !== 'j.') return null;
    const p = JSON.parse(new TextDecoder().decode(bytes));
    if (p.v !== VERSION || !p.d?.people || !p.d?.totals) return null;
    return { stats: p.d, modeId: p.m, chatName: p.c, spicy: !!p.s, from: p.f };
  } catch {
    return null;
  }
}
