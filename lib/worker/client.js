// lib/worker/client.js
// Small promise wrapper around the analysis worker.

export function createAnalyzer() {
  const worker = new Worker(new URL('./analyze.worker.js', import.meta.url), { type: 'module' });
  let onProgress = () => {};

  const call = (type, payload, expect) => new Promise((resolve, reject) => {
    const handler = (e) => {
      const msg = e.data;
      if (msg.type === 'progress') { onProgress(msg); return; }
      worker.removeEventListener('message', handler);
      if (msg.type === 'error') reject(new Error(msg.code));
      else if (msg.type === expect) resolve(msg);
      else reject(new Error(`UNEXPECTED_${msg.type}`));
    };
    worker.addEventListener('message', handler);
    worker.postMessage({ type, payload });
  });

  return {
    set onProgress(fn) { onProgress = fn || (() => {}); },
    load: (file) => call('load', { file }, 'loaded'),
    scan: (dateOrder) => call('scan', { dateOrder }, 'scanned'),
    analyze: (dateOrder, year) => call('analyze', { dateOrder, year }, 'result'),
    forget: () => worker.postMessage({ type: 'forget' }),
    terminate: () => worker.terminate(),
  };
}
