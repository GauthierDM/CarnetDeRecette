export type ShareResult = 'shared' | 'cancelled' | 'blocked' | 'unsupported';

/** Ouvre le menu de partage du téléphone (WhatsApp, SMS, mail, Drive…). */
export async function share(data: ShareData): Promise<ShareResult> {
  if (!('share' in navigator) || !navigator.canShare(data)) return 'unsupported';
  try {
    await navigator.share(data);
    return 'shared';
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'blocked';
  }
}

export function download(file: File): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
