export interface LocalAudioMeta {
  title: string;
  artist: string;
  album: string;
  duration: number;
}

function cleanFileTitle(name: string): { title: string; artist: string } {
  const withoutExt = name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ').trim();
  const dash = withoutExt.match(/^(.+?)\s*-\s*(.+)$/);
  if (dash) {
    return { artist: dash[1].trim(), title: dash[2].trim() };
  }
  return { title: withoutExt || 'Untitled Track', artist: 'Local Device' };
}

function readSynchsafe(view: DataView, offset: number): number {
  return (
    ((view.getUint8(offset) & 0x7f) << 21) |
    ((view.getUint8(offset + 1) & 0x7f) << 14) |
    ((view.getUint8(offset + 2) & 0x7f) << 7) |
    (view.getUint8(offset + 3) & 0x7f)
  );
}

function decodeTextFrame(bytes: Uint8Array): string {
  if (bytes.length < 2) return '';
  const encoding = bytes[0];
  const slice = bytes.slice(1);
  try {
    if (encoding === 1 || encoding === 2) {
      return new TextDecoder('utf-16').decode(slice).replace(/\0/g, '').trim();
    }
    if (encoding === 3) {
      return new TextDecoder('utf-8').decode(slice).replace(/\0/g, '').trim();
    }
    return new TextDecoder('latin1').decode(slice).replace(/\0/g, '').trim();
  } catch {
    return '';
  }
}

async function readId3Tags(file: File): Promise<{ title?: string; artist?: string; album?: string }> {
  try {
    const buf = await file.slice(0, 65536).arrayBuffer();
    const view = new DataView(buf);
    if (view.byteLength < 10) return {};
    const id = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2));
    if (id !== 'ID3') return {};
    const version = view.getUint8(3);
    const size = Math.min(readSynchsafe(view, 6) + 10, view.byteLength);
    let offset = 10;
    const out: { title?: string; artist?: string; album?: string } = {};
    while (offset + 10 < size) {
      const frameId = String.fromCharCode(
        view.getUint8(offset),
        view.getUint8(offset + 1),
        view.getUint8(offset + 2),
        view.getUint8(offset + 3),
      );
      if (!/^[A-Z0-9]{4}$/.test(frameId)) break;
      const frameSize = version === 4 ? readSynchsafe(view, offset + 4) : view.getUint32(offset + 4, false);
      if (frameSize <= 0 || offset + 10 + frameSize > size) break;
      const payload = new Uint8Array(buf, offset + 10, frameSize);
      if (frameId === 'TIT2') out.title = decodeTextFrame(payload);
      else if (frameId === 'TPE1') out.artist = decodeTextFrame(payload);
      else if (frameId === 'TALB') out.album = decodeTextFrame(payload);
      offset += 10 + frameSize;
    }
    return out;
  } catch {
    return {};
  }
}

function probeDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    const done = (val: number) => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(val) && val > 0 ? Math.round(val) : 180);
    };
    const timer = window.setTimeout(() => done(180), 2500);
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      done(audio.duration);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      done(180);
    };
    audio.src = url;
  });
}

export async function extractLocalAudioMeta(file: File): Promise<LocalAudioMeta> {
  const fallback = cleanFileTitle(file.name);
  const [tags, duration] = await Promise.all([readId3Tags(file), probeDuration(file)]);
  return {
    title: tags.title || fallback.title,
    artist: tags.artist || fallback.artist,
    album: tags.album || 'Local Library',
    duration,
  };
}
