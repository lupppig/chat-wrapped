// lib/share/share.js
// Open the phone's share sheet (WhatsApp Status, a WhatsApp chat, Instagram Stories…).
// Falls back to saving the files where sharing files isn't supported (most laptops).

export function canShareFiles(files) {
  try { return typeof navigator !== 'undefined' && !!navigator.canShare?.({ files }); } catch { return false; }
}

/** @returns {Promise<'shared'|'cancelled'|'downloaded'>} */
export async function shareFiles(files) {
  if (canShareFiles(files)) {
    try {
      await navigator.share({ files });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
    }
  }
  for (const f of files) downloadFile(f);
  return 'downloaded';
}

export function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
