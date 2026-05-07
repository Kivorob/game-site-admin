import { Fragment, useMemo, useState } from 'react';
import type { BlogArticleEntity, BlogArticleStatus } from '../api/blog';
import { ImageUploadField } from './ImageUploadField';

function newClientId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `b-${Math.random().toString(36).slice(2, 11)}`;
}

type BlogArticleDraft = Partial<BlogArticleEntity>;

interface Props {
  initial: BlogArticleDraft;
  submitLabel: string;
  slugLocked?: boolean;
  onSubmit: (payload: BlogArticleDraft) => Promise<void>;
}

type ArticleBlockKind =
  | 'heading'
  | 'subheading'
  | 'paragraph'
  | 'videoUrl'
  | 'image'
  | 'imageGallery'
  | 'optionsBlock'
  | 'versusBlock'
  | 'CTA'
  | 'collapseBlock'
  | 'table'
  | 'attentionBlock';

interface UiBlock {
  _clientId?: string;
  kind: ArticleBlockKind;
  value?: string;
  url?: string;
  galleryImages?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  tableMarkdown?: string;
  versusLabel?: string;
  versusLeftTitle?: string;
  versusRightTitle?: string;
  versusLeftPoints?: string;
  versusRightPoints?: string;
}

function normalizeBlocks(initial: BlogArticleDraft): UiBlock[] {
  const blocks = initial.articleBody?.blocks;
  if (!Array.isArray(blocks)) return [];
  return blocks
    .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === 'object'))
    .map((b) => ({
      _clientId: newClientId(),
      kind: String(b.kind ?? 'paragraph') as ArticleBlockKind,
      value: typeof b.value === 'string' ? b.value : undefined,
      url: typeof b.url === 'string' ? b.url : undefined,
      ctaLabel: typeof b.ctaLabel === 'string' ? b.ctaLabel : undefined,
      ctaUrl: typeof b.ctaUrl === 'string' ? b.ctaUrl : undefined,
      tableMarkdown:
        Array.isArray(b.columns) && Array.isArray(b.rows)
          ? (() => {
              const header = `| ${((b.columns as unknown[]).map((x) => String(x ?? '')).join(' | '))} |`;
              const separator = `| ${((b.columns as unknown[]).map(() => '---').join(' | '))} |`;
              const rows = (b.rows as unknown[])
                .map((row) =>
                  `| ${(Array.isArray(row) ? row.map((cell) => String(cell ?? '')).join(' | ') : String(row ?? ''))} |`,
                )
                .join('\n');
              return [header, separator, rows].filter(Boolean).join('\n');
            })()
          : undefined,
      versusLabel: typeof b.vsLabel === 'string' ? b.vsLabel : undefined,
      versusLeftTitle:
        b.leftSide && typeof b.leftSide === 'object' && typeof (b.leftSide as Record<string, unknown>).title === 'string'
          ? String((b.leftSide as Record<string, unknown>).title)
          : undefined,
      versusRightTitle:
        b.rightSide && typeof b.rightSide === 'object' && typeof (b.rightSide as Record<string, unknown>).title === 'string'
          ? String((b.rightSide as Record<string, unknown>).title)
          : undefined,
      versusLeftPoints:
        b.leftSide && typeof b.leftSide === 'object' && Array.isArray((b.leftSide as Record<string, unknown>).points)
          ? (((b.leftSide as Record<string, unknown>).points as Array<Record<string, unknown>>)
              .map((p) => String(p?.value ?? ''))
              .join('\n') || undefined)
          : undefined,
      versusRightPoints:
        b.rightSide && typeof b.rightSide === 'object' && Array.isArray((b.rightSide as Record<string, unknown>).points)
          ? (((b.rightSide as Record<string, unknown>).points as Array<Record<string, unknown>>)
              .map((p) => String(p?.value ?? ''))
              .join('\n') || undefined)
          : undefined,
      galleryImages: Array.isArray(b.images)
        ? (b.images as unknown[]).map((x) => String(x ?? '')).filter(Boolean).join('\n')
        : undefined,
    }));
}

const BLOCK_KIND_OPTIONS: { value: ArticleBlockKind; label: string }[] = [
  { value: 'heading', label: 'heading' },
  { value: 'subheading', label: 'subheading' },
  { value: 'paragraph', label: 'paragraph' },
  { value: 'videoUrl', label: 'videoUrl' },
  { value: 'image', label: 'image' },
  { value: 'imageGallery', label: 'imageGallery' },
  { value: 'optionsBlock', label: 'optionsBlock' },
  { value: 'versusBlock', label: 'versusBlock' },
  { value: 'CTA', label: 'CTA' },
  { value: 'collapseBlock', label: 'collapseBlock' },
  { value: 'table', label: 'table' },
  { value: 'attentionBlock', label: 'attentionBlock' },
];

function BlockSlotInserter(props: {
  slotIndex: number;
  openInsertAt: number | null;
  setOpenInsertAt: (v: number | null) => void;
  onPickKind: (index: number, kind: ArticleBlockKind) => void;
}) {
  const { slotIndex, openInsertAt, setOpenInsertAt, onPickKind } = props;
  const open = openInsertAt === slotIndex;
  return (
    <div style={{ margin: '0.2rem 0' }}>
      {!open ? (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            aria-label="Добавить блок здесь"
            title="Добавить блок"
            onClick={() => setOpenInsertAt(slotIndex)}
          >
            +
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            gap: '0.5rem',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            padding: '0.65rem',
            border: '1px dashed var(--border)',
            borderRadius: 8,
            background: 'rgba(127,127,127,0.06)',
          }}
        >
          <select
            key={`picker-${slotIndex}-${openInsertAt}`}
            className="form-select"
            style={{ minWidth: 220, maxWidth: '100%' }}
            aria-label="Тип нового блока"
            defaultValue=""
            onChange={(e) => {
              const k = e.target.value as ArticleBlockKind;
              if (!k) return;
              onPickKind(slotIndex, k);
              setOpenInsertAt(null);
            }}
          >
            <option value="" disabled>
              Выберите тип блока…
            </option>
            {BLOCK_KIND_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-sm" onClick={() => setOpenInsertAt(null)}>
            Отмена
          </button>
        </div>
      )}
    </div>
  );
}

function createEmptyBlock(kind: ArticleBlockKind): UiBlock {
  const base: UiBlock = { _clientId: newClientId(), kind, value: '' };
  if (kind === 'CTA') {
    return { ...base, value: undefined, ctaLabel: '', ctaUrl: '' };
  }
  if (kind === 'table') {
    return { ...base, value: undefined, tableMarkdown: '' };
  }
  if (kind === 'versusBlock') {
    return {
      ...base,
      value: undefined,
      versusLabel: 'VS',
      versusLeftTitle: '',
      versusRightTitle: '',
      versusLeftPoints: '',
      versusRightPoints: '',
    };
  }
  if (kind === 'videoUrl' || kind === 'image') {
    return { ...base, value: undefined, url: '' };
  }
  if (kind === 'imageGallery') {
    return { ...base, value: undefined, galleryImages: '' };
  }
  return base;
}

export function BlogArticleForm({ initial, submitLabel, slugLocked = false, onSubmit }: Props) {
  const initialHeader = (initial.articleHeader ?? {}) as Record<string, unknown>;
  const initialFooter = (initial.articleFooter ?? {}) as Record<string, unknown>;
  const initialSeo = (initial.seo ?? {}) as Record<string, unknown>;
  const initialBottomCta =
    initialFooter.bottomCTA && typeof initialFooter.bottomCTA === 'object'
      ? (initialFooter.bottomCTA as Record<string, unknown>)
      : {};

  const [form, setForm] = useState<BlogArticleDraft>({
    slug: initial.slug ?? '',
    title: initial.title ?? '',
    description: initial.description ?? '',
    bannerImage: initial.bannerImage ?? '',
    status: initial.status ?? 'draft',
    publishedAt: initial.publishedAt ?? '',
    rating: initial.rating ?? 0,
    reactionsCount: initial.reactionsCount ?? 0,
    readMinutes: initial.readMinutes ?? 5,
    isPrimary: Boolean(initial.isPrimary),
    chip: initial.chip ?? { slug: '', label: '' },
  });
  const [headerTitle, setHeaderTitle] = useState(String(initialHeader.title ?? initial.title ?? ''));
  const [headerSubtitle, setHeaderSubtitle] = useState(String(initialHeader.subtitle ?? ''));
  const [headerImage, setHeaderImage] = useState(String(initialHeader.headerImage ?? initial.bannerImage ?? ''));
  const [faqTitle, setFaqTitle] = useState(
    String((initialFooter.FAQBlock as Record<string, unknown> | undefined)?.title ?? 'FAQ'),
  );
  const [faqText, setFaqText] = useState(
    Array.isArray((initialFooter.FAQBlock as Record<string, unknown> | undefined)?.items)
      ? ((initialFooter.FAQBlock as Record<string, unknown>).items as Array<Record<string, unknown>>)
          .map((item) => `${String(item.question ?? '')}\n${String(item.answer ?? '')}`)
          .join('\n\n')
      : '',
  );
  const [bottomCtaTitle, setBottomCtaTitle] = useState(String(initialBottomCta.title ?? ''));
  const [bottomCtaCaption, setBottomCtaCaption] = useState(
    Array.isArray(initialBottomCta.captions)
      ? String((initialBottomCta.captions as string[])[0] ?? '')
      : '',
  );
  const [bottomCtaText, setBottomCtaText] = useState(String(initialBottomCta.ctaText ?? ''));
  const [bottomCtaUrl, setBottomCtaUrl] = useState(String(initialBottomCta.ctaUrl ?? ''));
  const [seoTitle, setSeoTitle] = useState(String(initialSeo.title ?? ''));
  const [seoDescription, setSeoDescription] = useState(String(initialSeo.description ?? ''));
  const [seoCanonical, setSeoCanonical] = useState(String(initialSeo.canonical ?? ''));
  const [blocks, setBlocks] = useState<UiBlock[]>(normalizeBlocks(initial));
  const [openInsertAt, setOpenInsertAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const uploadSubpath = useMemo(() => {
    const s = String(form.slug ?? '').trim();
    return s || 'draft';
  }, [form.slug]);

  const canSubmit = useMemo(() => !saving && String(form.slug ?? '').trim().length > 0, [saving, form.slug]);

  const updateBlock = (idx: number, patch: Partial<UiBlock>) => {
    setBlocks((prev) => prev.map((block, i) => (i === idx ? { ...block, ...patch } : block)));
  };

  const removeBlock = (idx: number) => {
    setBlocks((prev) => prev.filter((_, i) => i !== idx));
  };

  const insertBlockAt = (index: number, kind: ArticleBlockKind) => {
    const fresh = createEmptyBlock(kind);
    setBlocks((prev) => [...prev.slice(0, index), fresh, ...prev.slice(index)]);
  };

  const moveBlock = (from: number, delta: number) => {
    const to = from + delta;
    if (to < 0 || to >= blocks.length) return;
    setBlocks((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const submit = async () => {
    setError(null);
    const articleBlocks = blocks.map(({ _clientId: _c, ...block }) => {
      if (block.kind === 'CTA') {
        return {
          kind: block.kind,
          ctaLabel: String(block.ctaLabel ?? '').trim(),
          ctaUrl: String(block.ctaUrl ?? '').trim(),
        };
      }
      if (block.kind === 'table') {
        const md = String(block.tableMarkdown ?? '').trim();
        let columns: string[] = [];
        let rows: string[][] = [];
        if (md) {
          const lines = md
            .split('\n')
            .map((x) => x.trim())
            .filter(Boolean);
          const parsed = lines.map((line) =>
            line
              .replace(/^\|/, '')
              .replace(/\|$/, '')
              .split('|')
              .map((x) => x.trim()),
          );
          if (parsed.length >= 1) {
            columns = parsed[0];
            const bodyStart =
              parsed.length >= 2 && parsed[1].every((c) => /^:?-{3,}:?$/.test(c) || c === '')
                ? 2
                : 1;
            rows = parsed.slice(bodyStart).filter((r) => r.length > 0);
          }
        }
        return {
          kind: block.kind,
          columns,
          rows,
        };
      }
      if (block.kind === 'versusBlock') {
        const leftPoints = String(block.versusLeftPoints ?? '')
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean)
          .map((value) => ({ value }));
        const rightPoints = String(block.versusRightPoints ?? '')
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean)
          .map((value) => ({ value }));
        return {
          kind: block.kind,
          vsLabel: String(block.versusLabel ?? 'VS').trim() || 'VS',
          leftSide: {
            title: String(block.versusLeftTitle ?? '').trim(),
            points: leftPoints,
          },
          rightSide: {
            title: String(block.versusRightTitle ?? '').trim(),
            points: rightPoints,
          },
        };
      }
      if (block.kind === 'videoUrl' || block.kind === 'image') {
        return {
          kind: block.kind,
          url: String(block.url ?? '').trim(),
        };
      }
      if (block.kind === 'imageGallery') {
        const images = String(block.galleryImages ?? '')
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean);
        return {
          kind: block.kind,
          images,
        };
      }
      return {
        kind: block.kind,
        value: String(block.value ?? '').trim(),
      };
    });

    const faqItems = faqText
      .split('\n\n')
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const [question, ...answer] = entry.split('\n');
        return { question: question?.trim() ?? '', answer: answer.join('\n').trim() };
      })
      .filter((item) => item.question && item.answer);

    const articleHeader: Record<string, unknown> = {
      title: headerTitle.trim(),
      subtitle: headerSubtitle.trim(),
      headerImage: headerImage.trim(),
      publishedAt: form.publishedAt ? String(form.publishedAt) : undefined,
      readMinutes: Number(form.readMinutes ?? 0),
      rating: Number(form.rating ?? 0),
      reactionsCount: Number(form.reactionsCount ?? 0),
    };
    const articleBody: { blocks?: Array<Record<string, unknown>> } = { blocks: articleBlocks };
    const articleFooter: Record<string, unknown> = {
      FAQBlock: {
        title: faqTitle.trim() || 'FAQ',
        items: faqItems,
      },
      bottomCTA: {
        title: bottomCtaTitle.trim(),
        captions: bottomCtaCaption.trim() ? [bottomCtaCaption.trim()] : [],
        ctaText: bottomCtaText.trim(),
        ctaUrl: bottomCtaUrl.trim(),
      },
    };
    const seo = {
      title: seoTitle.trim(),
      description: seoDescription.trim(),
      canonical: seoCanonical.trim(),
    };

    setSaving(true);
    try {
      await onSubmit({
        ...form,
        slug: String(form.slug ?? '').trim(),
        title: String(form.title ?? '').trim(),
        description: String(form.description ?? '').trim(),
        bannerImage: String(form.bannerImage ?? '').trim(),
        status: (form.status ?? 'draft') as BlogArticleStatus,
        publishedAt: form.publishedAt ? String(form.publishedAt) : undefined,
        rating: Number(form.rating ?? 0),
        reactionsCount: Number(form.reactionsCount ?? 0),
        readMinutes: Number(form.readMinutes ?? 0),
        chip: {
          slug: String(form.chip?.slug ?? '').trim(),
          label: String(form.chip?.label ?? '').trim(),
        },
        articleHeader,
        articleBody,
        articleFooter,
        seo,
      });
    } catch (e) {
      setError(String((e as Error).message ?? e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      {error && <div className="alert alert-error">{error}</div>}
      <div className="form-grid form-grid-cols-3">
        <div className="form-group">
          <label className="form-label">Slug</label>
          <input className="form-input" value={form.slug} disabled={slugLocked} onChange={(e) => setForm((v) => ({ ...v, slug: e.target.value }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Title</label>
          <input className="form-input" value={form.title} onChange={(e) => setForm((v) => ({ ...v, title: e.target.value }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={form.status} onChange={(e) => setForm((v) => ({ ...v, status: e.target.value as BlogArticleStatus }))}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Description</label>
          <input className="form-input" value={form.description} onChange={(e) => setForm((v) => ({ ...v, description: e.target.value }))} />
        </div>
        <ImageUploadField
          label="Banner image"
          gallery="blog"
          subpath={uploadSubpath}
          filenameHint="banner"
          value={form.bannerImage ?? ''}
          onChange={(url) => setForm((v) => ({ ...v, bannerImage: url }))}
          labelHint="Изменения попадут на сервер только после сохранения статьи."
        />
        <div className="form-group">
          <label className="form-label">Published at (ISO)</label>
          <input className="form-input" value={form.publishedAt ?? ''} onChange={(e) => setForm((v) => ({ ...v, publishedAt: e.target.value }))} placeholder="2026-04-28T10:00:00.000Z" />
        </div>
        <div className="form-group">
          <label className="form-label">Chip slug</label>
          <input className="form-input" value={form.chip?.slug ?? ''} onChange={(e) => setForm((v) => ({ ...v, chip: { slug: e.target.value, label: v.chip?.label ?? '' } }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Chip label</label>
          <input className="form-input" value={form.chip?.label ?? ''} onChange={(e) => setForm((v) => ({ ...v, chip: { slug: v.chip?.slug ?? '', label: e.target.value } }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Rating (0..10)</label>
          <input className="form-input" type="number" min={0} max={10} step={0.1} value={form.rating ?? 0} onChange={(e) => setForm((v) => ({ ...v, rating: Number(e.target.value) }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Reactions</label>
          <input className="form-input" type="number" min={0} step={1} value={form.reactionsCount ?? 0} onChange={(e) => setForm((v) => ({ ...v, reactionsCount: Number(e.target.value) }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Read minutes</label>
          <input className="form-input" type="number" min={1} step={1} value={form.readMinutes ?? 5} onChange={(e) => setForm((v) => ({ ...v, readMinutes: Number(e.target.value) }))} />
        </div>
        <div className="form-group">
          <label className="form-label">
            <input type="checkbox" checked={Boolean(form.isPrimary)} onChange={(e) => setForm((v) => ({ ...v, isPrimary: e.target.checked }))} /> Primary article
          </label>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Article header title</label>
        <input className="form-input" value={headerTitle} onChange={(e) => setHeaderTitle(e.target.value)} />
      </div>
      <div className="form-group">
        <label className="form-label">Article header subtitle</label>
        <textarea className="form-textarea" rows={3} value={headerSubtitle} onChange={(e) => setHeaderSubtitle(e.target.value)} />
      </div>
      <ImageUploadField
        label="Article header image"
        gallery="blog"
        subpath={uploadSubpath}
        filenameHint="header"
        value={headerImage}
        onChange={setHeaderImage}
        labelHint="Загрузка только подготавливает URL; сохранение статьи отправляет данные на сервер."
      />
      <div className="form-group">
        <label className="form-label">Article body blocks</label>
        <p className="cell-muted" style={{ marginBottom: '0.5rem', fontSize: '0.875rem' }}>
          Добавление, порядок блоков и загрузки меняют только черновик в браузере — на сервер всё уходит после нажатия «Сохранить» внизу формы. Между блоками нажимайте «+» и выберите тип.
        </p>
        <div style={{ display: 'grid', gap: 0, marginTop: '0.75rem' }}>
          <BlockSlotInserter
            slotIndex={0}
            openInsertAt={openInsertAt}
            setOpenInsertAt={setOpenInsertAt}
            onPickKind={insertBlockAt}
          />
          {blocks.map((block, idx) => (
            <Fragment key={block._clientId ?? `b-${idx}`}>
              <div className="card" style={{ marginBottom: 0, padding: '0.9rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                  <span className="cell-muted" style={{ fontSize: '0.8rem', minWidth: '1.5rem' }}>
                    {idx + 1}.
                  </span>
                  <select
                    className="form-select"
                    style={{ flex: '1', minWidth: 160 }}
                    value={block.kind}
                    onChange={(e) => updateBlock(idx, { kind: e.target.value as ArticleBlockKind })}
                  >
                    {BLOCK_KIND_OPTIONS.map(({ value, label }) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={idx === 0}
                    title="Выше"
                    aria-label="Переместить блок выше"
                    onClick={() => moveBlock(idx, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={idx >= blocks.length - 1}
                    title="Ниже"
                    aria-label="Переместить блок ниже"
                    onClick={() => moveBlock(idx, 1)}
                  >
                    ↓
                  </button>
                  <button className="btn btn-danger btn-sm" type="button" onClick={() => removeBlock(idx)}>
                    Удалить
                  </button>
                </div>
                {block.kind === 'CTA' ? (
                  <div className="form-grid form-grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">CTA label</label>
                      <input className="form-input" value={block.ctaLabel ?? ''} onChange={(e) => updateBlock(idx, { ctaLabel: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">CTA url</label>
                      <input className="form-input" value={block.ctaUrl ?? ''} onChange={(e) => updateBlock(idx, { ctaUrl: e.target.value })} />
                    </div>
                  </div>
                ) : block.kind === 'table' ? (
                  <div className="form-grid form-grid-cols-2">
                    <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                      <label className="form-label">Table (markdown format)</label>
                      <textarea
                        className="form-textarea"
                        rows={8}
                        value={block.tableMarkdown ?? ''}
                        onChange={(e) => updateBlock(idx, { tableMarkdown: e.target.value })}
                        placeholder={'| Rank | Game | Rating |\n| --- | --- | --- |\n| 1 | Rise of Kingdoms | 7/10 |'}
                      />
                    </div>
                  </div>
                ) : block.kind === 'versusBlock' ? (
                  <div className="form-grid form-grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">VS label</label>
                      <input
                        className="form-input"
                        value={block.versusLabel ?? 'VS'}
                        onChange={(e) => updateBlock(idx, { versusLabel: e.target.value })}
                      />
                    </div>
                    <div />
                    <div className="form-group">
                      <label className="form-label">Left title</label>
                      <input
                        className="form-input"
                        value={block.versusLeftTitle ?? ''}
                        onChange={(e) => updateBlock(idx, { versusLeftTitle: e.target.value })}
                        placeholder="Pros"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Right title</label>
                      <input
                        className="form-input"
                        value={block.versusRightTitle ?? ''}
                        onChange={(e) => updateBlock(idx, { versusRightTitle: e.target.value })}
                        placeholder="Cons"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Left points (one per line)</label>
                      <textarea
                        className="form-textarea"
                        rows={5}
                        value={block.versusLeftPoints ?? ''}
                        onChange={(e) => updateBlock(idx, { versusLeftPoints: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Right points (one per line)</label>
                      <textarea
                        className="form-textarea"
                        rows={5}
                        value={block.versusRightPoints ?? ''}
                        onChange={(e) => updateBlock(idx, { versusRightPoints: e.target.value })}
                      />
                    </div>
                  </div>
                ) : block.kind === 'videoUrl' ? (
                  <div className="form-group">
                    <label className="form-label">Media URL</label>
                    <input className="form-input" value={block.url ?? ''} onChange={(e) => updateBlock(idx, { url: e.target.value })} placeholder="https://…" />
                  </div>
                ) : block.kind === 'image' ? (
                  <ImageUploadField
                    label="Изображение (URL или загрузка)"
                    gallery="blog"
                    subpath={uploadSubpath}
                    filenameHint={`body-${idx}`}
                    value={block.url ?? ''}
                    onChange={(url) => updateBlock(idx, { url })}
                  />
                ) : block.kind === 'imageGallery' ? (
                  <div className="form-group">
                    <label className="form-label">Список URL (по одному в строке)</label>
                    <textarea
                      className="form-textarea"
                      rows={5}
                      value={block.galleryImages ?? ''}
                      onChange={(e) => updateBlock(idx, { galleryImages: e.target.value })}
                      placeholder="https://…"
                    />
                    <ImageUploadField
                      label="Загрузить и добавить в конец галереи"
                      gallery="blog"
                      subpath={uploadSubpath}
                      filenameHint={`gallery-${idx}`}
                      appendUpload
                      value={block.galleryImages ?? ''}
                      onChange={(v) => updateBlock(idx, { galleryImages: v })}
                    />
                  </div>
                ) : (
                  <div className="form-group">
                    <label className="form-label">Content</label>
                    <textarea className="form-textarea" rows={4} value={block.value ?? ''} onChange={(e) => updateBlock(idx, { value: e.target.value })} />
                  </div>
                )}
              </div>
              <BlockSlotInserter
                slotIndex={idx + 1}
                openInsertAt={openInsertAt}
                setOpenInsertAt={setOpenInsertAt}
                onPickKind={insertBlockAt}
              />
            </Fragment>
          ))}
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">FAQ title</label>
        <input className="form-input" value={faqTitle} onChange={(e) => setFaqTitle(e.target.value)} />
      </div>
      <div className="form-group">
        <label className="form-label">FAQ items (каждый пункт: вопрос + ответ, разделитель пустая строка)</label>
        <textarea className="form-textarea" rows={10} value={faqText} onChange={(e) => setFaqText(e.target.value)} />
      </div>
      <div className="form-grid form-grid-cols-2">
        <div className="form-group">
          <label className="form-label">Bottom CTA title</label>
          <input className="form-input" value={bottomCtaTitle} onChange={(e) => setBottomCtaTitle(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Bottom CTA caption</label>
          <input className="form-input" value={bottomCtaCaption} onChange={(e) => setBottomCtaCaption(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Bottom CTA text</label>
          <input className="form-input" value={bottomCtaText} onChange={(e) => setBottomCtaText(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Bottom CTA URL</label>
          <input className="form-input" value={bottomCtaUrl} onChange={(e) => setBottomCtaUrl(e.target.value)} />
        </div>
      </div>
      <div className="form-grid form-grid-cols-3">
        <div className="form-group">
          <label className="form-label">SEO title</label>
          <input className="form-input" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">SEO description</label>
          <input className="form-input" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">SEO canonical</label>
          <input className="form-input" value={seoCanonical} onChange={(e) => setSeoCanonical(e.target.value)} />
        </div>
      </div>
      <div className="form-actions">
        <button type="button" className="btn btn-primary" onClick={submit} disabled={!canSubmit}>
          {saving ? 'Сохранение…' : submitLabel}
        </button>
      </div>
    </div>
  );
}
