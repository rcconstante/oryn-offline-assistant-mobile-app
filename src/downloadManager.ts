import * as FileSystem from 'expo-file-system/legacy';

export type DownloadState = 'idle' | 'downloading' | 'paused' | 'done' | 'error';

interface DownloadInfo {
  resumable: FileSystem.DownloadResumable;
  state: DownloadState;
  progress: number;
  url: string;
  dest: string;
  filename: string;
}

const downloads: Record<string, DownloadInfo> = {};
const listeners = new Set<(modelId: string) => void>();

function notify(modelId: string) {
  listeners.forEach((cb) => cb(modelId));
}

export function subscribe(listener: (modelId: string) => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getStatus(modelId: string): { state: DownloadState; progress: number } {
  const d = downloads[modelId];
  if (!d) return { state: 'idle', progress: 0 };
  return { state: d.state, progress: d.progress };
}

export function getAllStatus(): Record<string, { state: DownloadState; progress: number }> {
  return Object.fromEntries(
    Object.entries(downloads).map(([id, d]) => [id, { state: d.state, progress: d.progress }])
  );
}

export async function startDownload(
  modelId: string,
  url: string,
  dest: string,
  filename: string
): Promise<void> {
  const existing = downloads[modelId];
  if (existing?.state === 'downloading') return;

  // Resume if paused
  if (existing?.state === 'paused' && existing.resumable) {
    existing.state = 'downloading';
    notify(modelId);
    try {
      await existing.resumable.resumeAsync();
      existing.state = 'done';
      existing.progress = 1;
      notify(modelId);
    } catch {
      existing.state = 'error';
      notify(modelId);
    }
    return;
  }

  const resumable = FileSystem.createDownloadResumable(
    url,
    dest,
    { headers: { Accept: 'application/octet-stream', 'User-Agent': 'Oryn/1.0' } },
    (downloadProgress) => {
      const total = downloadProgress.totalBytesExpectedToWrite;
      const written = downloadProgress.totalBytesWritten;
      const ratio = total > 0 ? Math.min(written / total, 1) : 0;
      const d = downloads[modelId];
      if (d) {
        d.progress = ratio;
        notify(modelId);
      }
    }
  );

  downloads[modelId] = {
    resumable,
    state: 'downloading',
    progress: 0,
    url,
    dest,
    filename,
  };
  notify(modelId);

  try {
    await resumable.downloadAsync();
    const info = await FileSystem.getInfoAsync(dest);
    if (info.exists) {
      downloads[modelId].state = 'done';
      downloads[modelId].progress = 1;
    } else {
      downloads[modelId].state = 'error';
    }
  } catch {
    downloads[modelId].state = 'error';
  }
  notify(modelId);
}

export async function pauseDownload(modelId: string): Promise<void> {
  const d = downloads[modelId];
  if (!d || d.state !== 'downloading') return;
  try {
    await d.resumable.pauseAsync();
    d.state = 'paused';
  } catch {
    d.state = 'error';
  }
  notify(modelId);
}

export function resetDownload(modelId: string) {
  delete downloads[modelId];
  notify(modelId);
}
