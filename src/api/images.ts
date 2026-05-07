import { getBaseUrl, getAdminHeaders } from './client';
import { clearToken } from './auth';

const base = () => getBaseUrl().replace(/\/$/, '');

function checkAuth(res: Response): void {
  if (res.status === 401) {
    clearToken();
    window.location.replace('/login');
    throw new Error('Session expired');
  }
}

export type GalleryId =
  | 'games'
  | 'games/screenshots'
  | 'icons'
  | 'categories'
  | 'categories/banners'
  | 'pages/home'
  | 'locales'
  | 'blog';

export interface UploadResult {
  path: string;
  url: string;
}

export interface ImageFile {
  path: string;
  name: string;
}

export async function uploadImage(
  gallery: GalleryId,
  file: File,
  subpath?: string,
  filename?: string,
): Promise<UploadResult> {
  const form = new FormData();
  form.append('file', file);
  const params = new URLSearchParams({ gallery });
  if (subpath) params.set('subpath', subpath);
  if (filename) params.set('filename', filename);
  const url = `${base()}/admin/images?${params.toString()}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: getAdminHeaders(),
    body: form,
  });
  checkAuth(res);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text || res.statusText}`);
  }
  return res.json() as Promise<UploadResult>;
}

export async function listImages(gallery: GalleryId, subpath?: string): Promise<ImageFile[]> {
  const params = new URLSearchParams({ gallery });
  if (subpath) params.set('subpath', subpath);
  const res = await fetch(`${base()}/admin/images?${params.toString()}`, {
    headers: getAdminHeaders(),
  });
  checkAuth(res);
  if (!res.ok) throw new Error(await res.text() || String(res.status));
  const data = (await res.json()) as { files: ImageFile[] };
  return data.files || [];
}

export async function deleteImage(path: string): Promise<void> {
  const res = await fetch(`${base()}/admin/images`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
    body: JSON.stringify({ path }),
  });
  checkAuth(res);
  if (!res.ok) throw new Error(await res.text() || String(res.status));
}
