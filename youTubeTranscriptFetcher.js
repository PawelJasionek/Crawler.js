// import { JSDOM } from 'jsdom';
// import clipboardy from 'clipboardy'

// async function main() {

//         const lang = "en";
//         const YT_INNERTUBE_KEY = 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8';

//         function getId(x) {
//                 const idRx = /^[a-zA-Z0-9_-]{11}$/;
//                 if (idRx.test(x)) return x;
//                 try {
//                         const u = new URL(x);
//                         if (u.hostname === 'youtu.be') return u.pathname.slice(1).split('/')[0];
//                         if (u.searchParams.has('v')) return u.searchParams.get('v');
//                         const m = u.pathname.match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
//                         if (m) return m[1];
//                 } catch { }
//                 throw new Error('Could not parse a YouTube video ID from input');
//         }

//         const videoId = getId(process.argv[2]);

//         function varint(n) {
//                 const out = [];
//                 while (true) {
//                         const b = n & 0x7f;
//                         n >>>= 7;
//                         out.push(n ? (b | 0x80) : b);
//                         if (!n) break;
//                 }
//                 return Uint8Array.from(out);
//         }
//         const tag = (fieldNumber, wireType) => varint((fieldNumber << 3) | wireType);
//         const len = (buf) => (buf instanceof Uint8Array ? buf.length : Buffer.byteLength(buf));
//         const asBytes = (x) => (x instanceof Uint8Array ? x : new TextEncoder().encode(x));

//         function putLenDelim(field, data) {
//                 const bytes = asBytes(data);
//                 return concat(tag(field, 2), varint(bytes.length), bytes);
//         }
//         function putVarint(field, n) {
//                 return concat(tag(field, 0), varint(n));
//         }
//         function concat(...parts) {
//                 const total = parts.reduce((s, p) => s + p.length, 0);
//                 const out = new Uint8Array(total);
//                 let off = 0;
//                 for (const p of parts) {
//                         out.set(p, off);
//                         off += p.length;
//                 }
//                 return out;
//         }


//         function buildTranscriptParams(videoId, lang = 'en') {
//                 // inner language proto = b'\x0a\x00\x12\x02' + 'en' + b'\x1a\x00'  => base64("CgASAmVuGgA=" for "en")
//                 const inner = concat(
//                         Uint8Array.from([0x0a, 0x00]),                     // field 1: empty
//                         Uint8Array.from([0x12, lang.length]),              // field 2: language string
//                         asBytes(lang),
//                         Uint8Array.from([0x1a, 0x00])                      // field 3: empty
//                 );
//                 const innerB64 = btoa(String.fromCharCode(...inner));

//                 const outer = concat(
//                         putLenDelim(1, videoId),
//                         putLenDelim(2, innerB64), // yes: ascii base64 inside the outer proto
//                         putVarint(3, 1),
//                         putLenDelim(5, 'engagement-panel-searchable-transcript-search-panel'),
//                         putVarint(6, 1),
//                         putVarint(7, 1),
//                         putVarint(8, 1)
//                 );

//                 // Final params is base64 of the outer proto
//                 return btoa(String.fromCharCode(...outer));
//         }

//         const params = buildTranscriptParams(videoId, lang);

//         const body = {
//                 context: {
//                         client: {
//                                 hl: 'en',
//                                 gl: 'CH',
//                                 clientName: 'WEB',
//                                 clientVersion: '2.20250101.00.00', // any recent WEB version tends to work
//                                 originalUrl: `https://www.youtube.com/watch?v=${videoId}`
//                         }
//                 },
//                 params
//         };

//         const response = await fetch(`https://www.youtube.com/youtubei/v1/get_transcript?prettyPrint=false&key=${YT_INNERTUBE_KEY}`, {
//                 method: 'POST',
//                 headers: { 'content-type': 'application/json' },
//                 body: JSON.stringify(body)
//         });

//         const data = await response.json();

//         console.dir(data, { depth: null })

//         const texts = data.actions[0].updateEngagementPanelAction.content.transcriptRenderer.content.transcriptSearchPanelRenderer.body.transcriptSegmentListRenderer.initialSegments.map(el => el.transcriptSegmentRenderer?.snippet.runs[0].text);

//         const formattedText = texts.map(el => el?.replace("\n", "")).join("");

//         clipboardy.writeSync(formattedText)
//         console.log()
// }

// main().catch(console.error)



import clipboardy from 'clipboardy';

const YT_INNERTUBE_KEY = 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8'; // public WEB key

const input = process.argv[2];
const lang = process.argv[3] || 'en';
if (!input) {
  console.error('Usage: node transcript.js <youtube-url-or-id> [lang]');
  process.exit(1);
}

function getId(x) {
  const idRx = /^[a-zA-Z0-9_-]{11}$/;
  if (idRx.test(x)) return x;
  try {
    const u = new URL(x);
    if (u.hostname === 'youtu.be') return u.pathname.slice(1).split('/')[0];
    if (u.searchParams.has('v')) return u.searchParams.get('v');
    const m = u.pathname.match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
    if (m) return m[1];
  } catch {}
  throw new Error('Could not parse a YouTube video ID from input');
}

const videoId = getId(input);

/** Minimal varint/protobuf helpers to build the `params` blob **/
function varint(n) {
  const out = [];
  while (true) {
    const b = n & 0x7f;
    n >>>= 7;
    out.push(n ? (b | 0x80) : b);
    if (!n) break;
  }
  return Uint8Array.from(out);
}
const tag = (fieldNumber, wireType) => varint((fieldNumber << 3) | wireType);
const len = (buf) => (buf instanceof Uint8Array ? buf.length : Buffer.byteLength(buf));
const asBytes = (x) => (x instanceof Uint8Array ? x : new TextEncoder().encode(x));

function putLenDelim(field, data) {
  const bytes = asBytes(data);
  return concat(tag(field, 2), varint(bytes.length), bytes);
}
function putVarint(field, n) {
  return concat(tag(field, 0), varint(n));
}
function concat(...parts) {
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

/**
 * Build youtubei get_transcript `params`:
 * field 1: video id (string)
 * field 2: base64 of a tiny inner proto selecting language, e.g. "CgASAmVuGgA="
 * field 3/6/7/8: small flags set to 1
 * field 5: panel name
 */
function buildTranscriptParams(videoId, lang = 'en') {
  // inner language proto = b'\x0a\x00\x12\x02' + 'en' + b'\x1a\x00'  => base64("CgASAmVuGgA=" for "en")
  const inner = concat(
    Uint8Array.from([0x0a, 0x00]),                     // field 1: empty
    Uint8Array.from([0x12, lang.length]),              // field 2: language string
    asBytes(lang),
    Uint8Array.from([0x1a, 0x00])                      // field 3: empty
  );
  const innerB64 = btoa(String.fromCharCode(...inner));

  const outer = concat(
    putLenDelim(1, videoId),
    putLenDelim(2, innerB64), // yes: ascii base64 inside the outer proto
    putVarint(3, 1),
    putLenDelim(5, 'engagement-panel-searchable-transcript-search-panel'),
    putVarint(6, 1),
    putVarint(7, 1),
    putVarint(8, 1)
  );

  // Final params is base64 of the outer proto
  return btoa(String.fromCharCode(...outer));
}

const params = buildTranscriptParams(videoId, lang);

const body = {
  context: {
    client: {
      hl: 'en',
      gl: 'CH',
      clientName: 'WEB',
      clientVersion: '2.20250101.00.00', // any recent WEB version tends to work
      originalUrl: `https://www.youtube.com/watch?v=${videoId}`
    }
  },
  params
};

const res = await fetch(
  `https://www.youtube.com/youtubei/v1/get_transcript?prettyPrint=false&key=${YT_INNERTUBE_KEY}`,
  {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify(body)
  }
);

if (!res.ok) {
  const t = await res.text();
  console.log(t)
  throw new Error(`YouTube returned ${res.status}: ${t.slice(0, 500)}`);
}

const data = await res.json();

// Path to the segments can vary; this covers the common structure
const segments =
  data?.actions?.[0]?.updateEngagementPanelAction?.content?.transcriptRenderer
    ?.content?.transcriptSearchPanelRenderer?.body?.transcriptSegmentListRenderer?.initialSegments;

if (!segments) {
  console.error('No transcript segments found. The video may have no captions for this language.');
  process.exit(2);
}

const text = segments
  .map(s => s.transcriptSegmentRenderer?.snippet?.runs?.[0]?.text || '')
  .join('')
  .replace(/\n/g, '');

await clipboardy.write(text);
console.log(text);
