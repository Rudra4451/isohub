import { StreamingSha256 } from '../lib/sha256';

interface StartMessage {
  type: 'start';
  file: File;
  chunkSize?: number;
}

interface CancelMessage {
  type: 'cancel';
}

type WorkerRequest = StartMessage | CancelMessage;

let cancelled = false;

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;

  if (msg.type === 'cancel') {
    cancelled = true;
    return;
  }

  if (msg.type === 'start') {
    cancelled = false;
    const { file } = msg;
    const chunkSize = msg.chunkSize ?? 4 * 1024 * 1024; // 4 MB chunks
    const hasher = new StreamingSha256();
    const total = file.size;
    let offset = 0;

    try {
      while (offset < total) {
        if (cancelled) {
          self.postMessage({ type: 'cancelled' });
          return;
        }

        const end = Math.min(offset + chunkSize, total);
        const slice = file.slice(offset, end);
        const buffer = await slice.arrayBuffer();

        if (cancelled) {
          self.postMessage({ type: 'cancelled' });
          return;
        }

        hasher.update(new Uint8Array(buffer));
        offset = end;

        self.postMessage({
          type: 'progress',
          processed: offset,
          total,
          percent: total === 0 ? 100 : Math.min(100, Math.round((offset / total) * 100)),
        });
      }

      const hash = hasher.digestHex();
      self.postMessage({ type: 'done', hash, size: total, name: file.name });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to read the selected file.';
      self.postMessage({ type: 'error', message });
    }
  }
};
