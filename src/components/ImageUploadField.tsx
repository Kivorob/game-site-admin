import { useRef, useState } from 'react';
import { uploadImage, type GalleryId } from '../api/images';
import { getBaseUrl } from '../api/client';
import { FieldHint } from './FieldHint';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  gallery: GalleryId;
  subpath?: string;
  filenameHint?: string;
  labelHint?: string;
  /** If true, upload appends a new line to the current value instead of replacing it. */
  appendUpload?: boolean;
}

const baseUrl = () => getBaseUrl().replace(/\/api\/?$/, '');

function imageSrc(value: string): string {
  if (!value) return '';
  if (value.startsWith('http://') || value.startsWith('https://')) return value;
  const base = baseUrl();
  return value.startsWith('/') ? base + value : base + '/' + value;
}

export function ImageUploadField({
  label,
  value,
  onChange,
  gallery,
  subpath,
  filenameHint,
  labelHint,
  appendUpload = false,
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const result = await uploadImage(gallery, file, subpath, filenameHint);
      if (appendUpload) {
        const next = [String(value ?? '').trim(), result.path].filter(Boolean).join('\n');
        onChange(next);
      } else {
        onChange(result.path);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="form-group">
      {label && (
        <label className="form-label label-with-hint">
          {label}
          {labelHint && <FieldHint text={labelHint} />}
        </label>
      )}
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <input
          type="text"
          className="form-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/images/..."
          style={{ flex: '1', minWidth: '200px' }}
        />
        <input
          type="file"
          accept="image/*,.svg"
          style={{ display: 'none' }}
          ref={fileInputRef}
          onChange={handleFile}
        />
        <button
          type="button"
          className="btn btn-secondary"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          {uploading ? 'Uploading…' : 'Upload'}
        </button>
      </div>
      {value && (
        <p style={{ marginTop: '0.375rem', marginBottom: 0 }}>
          <img src={imageSrc(value)} alt="" style={{ maxWidth: '120px', maxHeight: '80px', objectFit: 'contain', border: '1px solid var(--border)', borderRadius: '4px' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
        </p>
      )}
      {error && <p className="cell-muted" style={{ marginTop: '0.25rem', marginBottom: 0, color: 'var(--danger)' }}>{error}</p>}
    </div>
  );
}
