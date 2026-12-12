// lib/worker/analyze.worker.js
// Module Web Worker. Holds the chat text in memory only while the user is on the page,
// parses it, and posts back counts. Nothing here touches the network.
import { detectFormat, createParser } from '../parse/parseChat.js';
import { unzipFile } from '../parse/unzip.js';
import { createScan, createStats, chatNameFromFile } from '../stats/engine.js';

let text = null;
let fileName = '';

function* lines(str) {
  let start = 0;
  if (str.charCodeAt(0) === 0xfeff) start = 1;
  for (;;) {
    const nl = str.indexOf('\n', start);
    if (nl === -1) { if (start < str.length) yield str.slice(start); return; }
    yield str.slice(start, nl);
    start = nl + 1;
  }
}

function run(dateOrder, sink, progressType) {
  const parser = createParser({ dateOrder, utcOffsetMinutes: 0, onRecord: sink.push });
  const total = text.length;
  let seen = 0, n = 0;
  for (const line of lines(text)) {
    parser.push(line);
    seen += line.length + 1;
    if (++n % 20000 === 0) postMessage({ type: 'progress', stage: progressType, pct: Math.min(99, Math.round((seen / total) * 100)) });
  }
  return parser.end();
}

async function load(file) {
  fileName = file.name || '';
  if (/\.zip$/i.test(fileName) || file.type === 'application/zip') {
    const entries = await unzipFile(file);
    if (!entries.length) throw new Error('NO_TXT_IN_ZIP');
    const chat = entries.find((e) => /(^|\/)_?chat\.txt$/i.test(e.name)) ?? entries.sort((a, b) => b.content.length - a.content.length)[0];
    text = chat.content;
  } else {
    text = await file.text();
  }
  const head = [];
  for (const l of lines(text)) { head.push(l); if (head.length >= 3000) break; }
  const format = detectFormat(head);
  if (!format.found) throw new Error('NOT_A_CHAT');
  const samples = head.filter((l) => /^\[?‎?\d/.test(l)).slice(0, 3).map((l) => l.slice(0, 24));
  return { format, samples, chatName: chatNameFromFile(fileName) };
}

self.onmessage = async (e) => {
  const { type, payload } = e.data;
  try {
    if (type === 'load') {
      postMessage({ type: 'loaded', ...(await load(payload.file)) });
    } else if (type === 'scan') {
      const scan = createScan();
      const parseStats = run(payload.dateOrder, scan, 'scan');
      postMessage({ type: 'scanned', scan: scan.result(), parse: { messages: parseStats.messages, outOfOrderOverDay: parseStats.outOfOrderOverDay } });
    } else if (type === 'analyze') {
      const stats = createStats({ year: payload.year });
      run(payload.dateOrder, stats, 'analyze');
      postMessage({ type: 'result', stats: stats.result() });
    } else if (type === 'forget') {
      text = null;
    }
  } catch (err) {
    postMessage({ type: 'error', code: err.message || 'FAILED' });
  }
};
