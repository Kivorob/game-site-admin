import type {
  GameOverviewItem,
  SpecialFeaturesItem,
  GameOverviewStep,
  GameOverviewFaqItem,
  SpecialFeaturesRequirementRow,
  SpecialFeaturesKeyFeatureItem,
  SpecialFeaturesLabelValueItem,
} from '../api/games';
import type { CtaIconOption, KeyFeatureTemplate } from '../api/filters';

type SectionType = 'gameOverview' | 'specialFeatures';
type BlockItem = GameOverviewItem | SpecialFeaturesItem;
type GameOverviewKindBlock = Extract<GameOverviewItem, { kind: string }>;
type SpecialFeaturesKindBlock = Extract<SpecialFeaturesItem, { kind: string }>;

export interface GamePageBlockDefaults {
  sectionHeadingTemplate: string;
  faqTitleTemplate: string;
  systemRequirementsLabel: string;
  minimumLabel: string;
  recommendedLabel: string;
  keyFeaturesLabel: string;
  prosConsLabel: string;
  prosLabel: string;
  consLabel: string;
}

const FALLBACK_DEFAULTS: GamePageBlockDefaults = {
  sectionHeadingTemplate: 'WHAT IS {game.name}?',
  faqTitleTemplate: '{game.name} FAQ',
  systemRequirementsLabel: 'System Requirements',
  minimumLabel: 'MINIMUM',
  recommendedLabel: 'RECOMMENDED',
  keyFeaturesLabel: 'Key Features',
  prosConsLabel: 'PROS & CONS',
  prosLabel: 'PROS',
  consLabel: 'CONS',
};

interface GameOverviewProps {
  section: 'gameOverview';
  blocks: GameOverviewItem[];
  onChange: (next: GameOverviewItem[]) => void;
  ctaIcons: CtaIconOption[];
  keyFeatureTemplates: KeyFeatureTemplate[];
  gameName?: string;
  defaults?: Partial<GamePageBlockDefaults>;
}

interface SpecialFeaturesProps {
  section: 'specialFeatures';
  blocks: SpecialFeaturesItem[];
  onChange: (next: SpecialFeaturesItem[]) => void;
  ctaIcons: CtaIconOption[];
  keyFeatureTemplates: KeyFeatureTemplate[];
  gameName?: string;
  defaults?: Partial<GamePageBlockDefaults>;
}

type Props = GameOverviewProps | SpecialFeaturesProps;

interface CommonProps {
  section: SectionType;
  blocks: BlockItem[];
  onChange: (next: BlockItem[]) => void;
  ctaIcons: CtaIconOption[];
  keyFeatureTemplates: KeyFeatureTemplate[];
  gameName?: string;
  defaults?: Partial<GamePageBlockDefaults>;
}

function asString(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function applyGameNameTemplate(template: string, gameName: string): string {
  return template.split('{game.name}').join(gameName);
}

function defaultBlock(
  section: SectionType,
  kind: string,
  gameName?: string,
  defaults?: Partial<GamePageBlockDefaults>,
): BlockItem | null {
  const d = { ...FALLBACK_DEFAULTS, ...(defaults ?? {}) };
  const safeGameName = (gameName ?? '').trim() || 'Game';
  if (section === 'gameOverview') {
    switch (kind) {
      case 'section_heading':
        return {
          kind,
          heading: applyGameNameTemplate(d.sectionHeadingTemplate, safeGameName).toUpperCase(),
        };
      case 'title_body':
        return { kind, title: '', text: '' };
      case 'paragraph':
        return { kind, text: '' };
      case 'steps_row':
        return { kind, steps: [{ position: 1, label: '', text: '' }] };
      case 'faq_section':
        return {
          kind,
          title: applyGameNameTemplate(d.faqTitleTemplate, safeGameName),
          items: [{ question: '', answer: '' }],
        };
      case 'cta_banner':
        return { kind, title: '', body: '', ctaText: '', ctaUrl: '' };
      case 'bottom_cta':
        return { kind, title: '', captions: [''], ctaText: '', ctaUrl: '' };
      default:
        return null;
    }
  }
  switch (kind) {
    case 'system_requirements':
      return {
        kind,
        label: d.systemRequirementsLabel,
        minimumLabel: d.minimumLabel,
        recommendedLabel: d.recommendedLabel,
        minimum: [{ label: '', value: '' }],
        recommended: [{ label: '', value: '' }],
      };
    case 'key_features_grid':
      return { kind, label: d.keyFeaturesLabel, items: [{ templateSlug: '', iconUrl: '' }] };
    case 'pros_cons':
      return {
        kind,
        label: d.prosConsLabel,
        prosLabel: d.prosLabel,
        consLabel: d.consLabel,
        pros: [{ label: '', value: '' }],
        cons: [{ label: '', value: '' }],
      };
    case 'cta_footer':
      return { kind, title: '', body: '', ctaText: '', ctaUrl: '' };
    default:
      return null;
  }
}

const GO_KINDS = [
  'section_heading',
  'title_body',
  'paragraph',
  'steps_row',
  'faq_section',
  'cta_banner',
  'bottom_cta',
] as const;
const SF_KINDS = [
  'system_requirements',
  'key_features_grid',
  'pros_cons',
  'cta_footer',
] as const;

const KIND_LABELS: Record<string, string> = {
  section_heading: 'Заголовок статьи',
  title_body: 'Блок с заголовком',
  paragraph: 'Текстовый блок',
  steps_row: 'Шаг',
  faq_section: 'FAQ',
  cta_banner: 'CTA с иконкой',
  bottom_cta: 'Нижний CTA',
  system_requirements: 'Системные требования',
  key_features_grid: 'Блок с фичами',
  pros_cons: 'Плюс и минус',
  cta_footer: 'Финальный CTA',
};

function GamePageBlocksEditorInner({
  section,
  blocks,
  onChange,
  ctaIcons,
  keyFeatureTemplates,
  gameName,
  defaults,
}: CommonProps) {
  const kinds = section === 'gameOverview' ? GO_KINDS : SF_KINDS;
  const resolveCtaIconUrl = (slug: string): string | undefined =>
    ctaIcons.find((icon) => icon.slug === slug)?.url;

  const setBlock = (index: number, nextBlock: BlockItem) => {
    const next = [...blocks];
    next[index] = nextBlock;
    onChange(next);
  };

  const addByKind = (kind: string) => {
    const next = defaultBlock(section, kind, gameName, defaults);
    if (!next) return;
    onChange([...blocks, next]);
  };
  const removeAt = (index: number) => onChange(blocks.filter((_, i) => i !== index));

  const renderGoBlock = (block: GameOverviewKindBlock, index: number) => {
    switch (block.kind) {
      case 'section_heading':
        return (
          <input className="form-input" placeholder="Heading" value={block.heading} onChange={(e) => setBlock(index, { ...block, heading: e.target.value })} />
        );
      case 'title_body':
        return (
          <>
            <input className="form-input" placeholder="Title" value={block.title} onChange={(e) => setBlock(index, { ...block, title: e.target.value })} style={{ marginBottom: '0.5rem' }} />
            <textarea className="form-textarea" placeholder="Text" value={block.text} onChange={(e) => setBlock(index, { ...block, text: e.target.value })} rows={5} />
          </>
        );
      case 'paragraph':
        return <textarea className="form-textarea" placeholder="Text" value={block.text} onChange={(e) => setBlock(index, { ...block, text: e.target.value })} rows={5} />;
      case 'steps_row':
        return (
          <>
            {block.steps.map((step: GameOverviewStep, sIdx) => (
              <div key={sIdx} className="card" style={{ marginBottom: '0.5rem', padding: '0.5rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', gap: '0.5rem' }}>
                  <input type="number" className="form-input" value={step.position} onChange={(e) => {
                    const steps = [...block.steps];
                    steps[sIdx] = { ...steps[sIdx], position: Number(e.target.value) };
                    setBlock(index, { ...block, steps });
                  }} />
                  <input className="form-input" placeholder="Label" value={step.label} onChange={(e) => {
                    const steps = [...block.steps];
                    steps[sIdx] = { ...steps[sIdx], label: e.target.value };
                    setBlock(index, { ...block, steps });
                  }} />
                </div>
                <textarea className="form-textarea" placeholder="Text" value={step.text} onChange={(e) => {
                  const steps = [...block.steps];
                  steps[sIdx] = { ...steps[sIdx], text: e.target.value };
                  setBlock(index, { ...block, steps });
                }} rows={3} style={{ marginTop: '0.5rem' }} />
              </div>
            ))}
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setBlock(index, { ...block, steps: [...block.steps, { position: block.steps.length + 1, label: '', text: '' }] })}>+ Ещё шаг</button>
          </>
        );
      case 'faq_section':
        return (
          <>
            <input className="form-input" placeholder="FAQ title" value={block.title} onChange={(e) => setBlock(index, { ...block, title: e.target.value })} style={{ marginBottom: '0.5rem' }} />
            {block.items.map((item: GameOverviewFaqItem, fIdx) => (
              <div key={fIdx} className="card" style={{ marginBottom: '0.5rem', padding: '0.5rem' }}>
                <input className="form-input" placeholder="Question" value={item.question} onChange={(e) => {
                  const items = [...block.items];
                  items[fIdx] = { ...items[fIdx], question: e.target.value };
                  setBlock(index, { ...block, items });
                }} style={{ marginBottom: '0.5rem' }} />
                <textarea className="form-textarea" placeholder="Answer" value={item.answer} onChange={(e) => {
                  const items = [...block.items];
                  items[fIdx] = { ...items[fIdx], answer: e.target.value };
                  setBlock(index, { ...block, items });
                }} rows={3} />
              </div>
            ))}
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setBlock(index, { ...block, items: [...block.items, { question: '', answer: '' }] })}>+ Ещё вопрос</button>
          </>
        );
      case 'cta_banner':
      case 'bottom_cta':
        return (
          <>
            <input className="form-input" placeholder="Title" value={asString(block.title)} onChange={(e) => setBlock(index, { ...block, title: e.target.value })} style={{ marginBottom: '0.5rem' }} />
            {block.kind === 'cta_banner' ? (
              <textarea className="form-textarea" placeholder="Body" value={asString(block.body)} onChange={(e) => setBlock(index, { ...block, body: e.target.value })} rows={3} style={{ marginBottom: '0.5rem' }} />
            ) : (
              <>
                {(block.captions ?? []).map((caption: string, cIdx: number) => (
                  <input key={cIdx} className="form-input" placeholder="Caption" value={caption} onChange={(e) => {
                    const captions = [...(block.captions ?? [])];
                    captions[cIdx] = e.target.value;
                    setBlock(index, { ...block, captions });
                  }} style={{ marginBottom: '0.5rem' }} />
                ))}
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setBlock(index, { ...block, captions: [...(block.captions ?? []), ''] })} style={{ marginBottom: '0.5rem' }}>+ Подпись</button>
              </>
            )}
            <input className="form-input" placeholder="CTA text" value={block.ctaText} onChange={(e) => setBlock(index, { ...block, ctaText: e.target.value })} style={{ marginBottom: '0.5rem' }} />
            <input className="form-input" placeholder="CTA url" value={block.ctaUrl} onChange={(e) => setBlock(index, { ...block, ctaUrl: e.target.value })} style={{ marginBottom: '0.5rem' }} />
            {block.kind === 'cta_banner' ? (
              <input className="form-input" placeholder="Icon URL (optional)" value={block.iconUrl ?? ''} onChange={(e) => setBlock(index, { ...block, iconUrl: e.target.value || undefined })} style={{ marginBottom: '0.5rem' }} />
            ) : null}
            <select
              className="form-select"
              value={block.iconSlug ?? ''}
              onChange={(e) => {
                const nextSlug = e.target.value || undefined;
                if (block.kind === 'cta_banner') {
                  setBlock(index, {
                    ...block,
                    iconSlug: nextSlug,
                    iconUrl: nextSlug ? resolveCtaIconUrl(nextSlug) ?? block.iconUrl : undefined,
                  });
                  return;
                }
                setBlock(index, { ...block, iconSlug: nextSlug });
              }}
            >
              <option value="">Без иконки</option>
              {ctaIcons.map((icon) => <option key={icon.slug} value={icon.slug}>{icon.slug}</option>)}
            </select>
          </>
        );
      default:
        return null;
    }
  };

  const renderSfBlock = (block: SpecialFeaturesKindBlock, index: number) => {
    switch (block.kind) {
      case 'system_requirements':
        return (
          <>
            <input className="form-input" placeholder="Section label" value={block.label ?? ''} onChange={(e) => setBlock(index, { ...block, label: e.target.value || undefined })} style={{ marginBottom: '0.5rem' }} />
            <input className="form-input" placeholder="Minimum label" value={block.minimumLabel ?? ''} onChange={(e) => setBlock(index, { ...block, minimumLabel: e.target.value || undefined })} style={{ marginBottom: '0.5rem' }} />
            <p className="cell-muted">{block.minimumLabel || 'Minimum'}</p>
            {block.minimum.map((row: SpecialFeaturesRequirementRow, rIdx) => (
              <div key={`min-${rIdx}`} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input className="form-input" placeholder="Label" value={row.label} onChange={(e) => {
                  const minimum = [...block.minimum];
                  minimum[rIdx] = { ...minimum[rIdx], label: e.target.value };
                  setBlock(index, { ...block, minimum });
                }} />
                <input className="form-input" placeholder="Value" value={row.value} onChange={(e) => {
                  const minimum = [...block.minimum];
                  minimum[rIdx] = { ...minimum[rIdx], value: e.target.value };
                  setBlock(index, { ...block, minimum });
                }} />
              </div>
            ))}
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setBlock(index, { ...block, minimum: [...block.minimum, { label: '', value: '' }] })}>+ Минимум</button>
            <div style={{ height: '0.5rem' }} />
            <input className="form-input" placeholder="Recommended label" value={block.recommendedLabel ?? ''} onChange={(e) => setBlock(index, { ...block, recommendedLabel: e.target.value || undefined })} style={{ marginBottom: '0.5rem' }} />
            <p className="cell-muted">{block.recommendedLabel || 'Recommended'}</p>
            {(block.recommended ?? []).map((row: SpecialFeaturesRequirementRow, rIdx) => (
              <div key={`rec-${rIdx}`} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input className="form-input" placeholder="Label" value={row.label} onChange={(e) => {
                  const recommended = [...(block.recommended ?? [])];
                  recommended[rIdx] = { ...recommended[rIdx], label: e.target.value };
                  setBlock(index, { ...block, recommended });
                }} />
                <input className="form-input" placeholder="Value" value={row.value} onChange={(e) => {
                  const recommended = [...(block.recommended ?? [])];
                  recommended[rIdx] = { ...recommended[rIdx], value: e.target.value };
                  setBlock(index, { ...block, recommended });
                }} />
              </div>
            ))}
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setBlock(index, { ...block, recommended: [...(block.recommended ?? []), { label: '', value: '' }] })}>+ Рекомендовано</button>
          </>
        );
      case 'key_features_grid':
        return (
          <>
            <input className="form-input" placeholder="Section label" value={block.label ?? ''} onChange={(e) => setBlock(index, { ...block, label: e.target.value || undefined })} style={{ marginBottom: '0.5rem' }} />
            {block.items.map((item: SpecialFeaturesKeyFeatureItem, itemIdx) => (
              <div key={itemIdx} className="card" style={{ marginBottom: '0.5rem', padding: '0.5rem' }}>
                <select className="form-select" value={item.templateSlug} onChange={(e) => {
                  const items = [...block.items];
                  const selected = keyFeatureTemplates.find((x) => x.slug === e.target.value);
                  items[itemIdx] = { ...items[itemIdx], templateSlug: e.target.value, iconUrl: selected?.url ?? items[itemIdx].iconUrl };
                  setBlock(index, { ...block, items });
                }} style={{ marginBottom: '0.5rem' }}>
                  <option value="">Template</option>
                  {keyFeatureTemplates.map((tpl) => <option key={tpl.slug} value={tpl.slug}>{tpl.defaultName} ({tpl.slug})</option>)}
                </select>
                <input className="form-input" placeholder="Icon url" value={item.iconUrl} onChange={(e) => {
                  const items = [...block.items];
                  items[itemIdx] = { ...items[itemIdx], iconUrl: e.target.value };
                  setBlock(index, { ...block, items });
                }} style={{ marginBottom: '0.5rem' }} />
                <input className="form-input" placeholder="Name override (optional)" value={item.name ?? ''} onChange={(e) => {
                  const items = [...block.items];
                  items[itemIdx] = { ...items[itemIdx], name: e.target.value || undefined };
                  setBlock(index, { ...block, items });
                }} />
              </div>
            ))}
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setBlock(index, { ...block, items: [...block.items, { templateSlug: '', iconUrl: '' }] })}>+ Ещё фича</button>
          </>
        );
      case 'pros_cons':
        return (
          <>
            <input className="form-input" placeholder="Section label" value={block.label ?? ''} onChange={(e) => setBlock(index, { ...block, label: e.target.value || undefined })} style={{ marginBottom: '0.5rem' }} />
            <input className="form-input" placeholder="Pros label (optional)" value={block.prosLabel ?? ''} onChange={(e) => setBlock(index, { ...block, prosLabel: e.target.value || undefined })} style={{ marginBottom: '0.5rem' }} />
            {(block.pros ?? []).map((value: SpecialFeaturesLabelValueItem, vIdx: number) => (
              <div key={`p-${vIdx}`} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input className="form-input" placeholder="Pro label" value={value.label} onChange={(e) => {
                  const pros = [...(block.pros ?? [])];
                  pros[vIdx] = { ...pros[vIdx], label: e.target.value };
                  setBlock(index, { ...block, pros });
                }} />
                <input className="form-input" placeholder="Pro value" value={value.value} onChange={(e) => {
                  const pros = [...(block.pros ?? [])];
                  pros[vIdx] = { ...pros[vIdx], value: e.target.value };
                  setBlock(index, { ...block, pros });
                }} />
              </div>
            ))}
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setBlock(index, { ...block, pros: [...(block.pros ?? []), { label: '', value: '' }] })} style={{ marginBottom: '0.5rem' }}>+ Плюс</button>
            <input className="form-input" placeholder="Cons label (optional)" value={block.consLabel ?? ''} onChange={(e) => setBlock(index, { ...block, consLabel: e.target.value || undefined })} style={{ marginBottom: '0.5rem' }} />
            {(block.cons ?? []).map((value: SpecialFeaturesLabelValueItem, vIdx: number) => (
              <div key={`c-${vIdx}`} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input className="form-input" placeholder="Con label" value={value.label} onChange={(e) => {
                  const cons = [...(block.cons ?? [])];
                  cons[vIdx] = { ...cons[vIdx], label: e.target.value };
                  setBlock(index, { ...block, cons });
                }} />
                <input className="form-input" placeholder="Con value" value={value.value} onChange={(e) => {
                  const cons = [...(block.cons ?? [])];
                  cons[vIdx] = { ...cons[vIdx], value: e.target.value };
                  setBlock(index, { ...block, cons });
                }} />
              </div>
            ))}
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setBlock(index, { ...block, cons: [...(block.cons ?? []), { label: '', value: '' }] })}>+ Минус</button>
          </>
        );
      case 'cta_footer':
        return (
          <>
            <input className="form-input" placeholder="Title" value={asString(block.title)} onChange={(e) => setBlock(index, { ...block, title: e.target.value })} style={{ marginBottom: '0.5rem' }} />
            <textarea className="form-textarea" placeholder="Body" value={asString(block.body)} onChange={(e) => setBlock(index, { ...block, body: e.target.value })} rows={3} style={{ marginBottom: '0.5rem' }} />
            <input className="form-input" placeholder="CTA text" value={block.ctaText} onChange={(e) => setBlock(index, { ...block, ctaText: e.target.value })} style={{ marginBottom: '0.5rem' }} />
            <input className="form-input" placeholder="CTA url" value={block.ctaUrl} onChange={(e) => setBlock(index, { ...block, ctaUrl: e.target.value })} style={{ marginBottom: '0.5rem' }} />
            <input className="form-input" placeholder="Icon URL (optional)" value={block.iconUrl ?? ''} onChange={(e) => setBlock(index, { ...block, iconUrl: e.target.value || undefined })} style={{ marginBottom: '0.5rem' }} />
            <select
              className="form-select"
              value={block.iconSlug ?? ''}
              onChange={(e) => {
                const nextSlug = e.target.value || undefined;
                setBlock(index, {
                  ...block,
                  iconSlug: nextSlug,
                  iconUrl: nextSlug ? resolveCtaIconUrl(nextSlug) ?? block.iconUrl : undefined,
                });
              }}
            >
              <option value="">Без иконки</option>
              {ctaIcons.map((icon) => <option key={icon.slug} value={icon.slug}>{icon.slug}</option>)}
            </select>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <>
      {blocks.map((block, index) => (
        <div key={index} className="card" style={{ marginBottom: '0.75rem', padding: '0.75rem' }}>
          {'kind' in block && (
            <div className="cell-muted" style={{ marginBottom: '0.5rem' }}>
              kind: <code>{block.kind}</code>
            </div>
          )}
          {section === 'gameOverview'
            ? renderGoBlock(block as GameOverviewKindBlock, index)
            : renderSfBlock(block as SpecialFeaturesKindBlock, index)}
          <button type="button" className="btn btn-danger btn-sm" onClick={() => removeAt(index)} style={{ marginTop: '0.5rem' }}>Удалить блок</button>
        </div>
      ))}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {kinds.map((kind) => (
          <button key={kind} type="button" className="btn btn-primary" onClick={() => addByKind(kind)}>
            + {KIND_LABELS[kind] ?? kind}
          </button>
        ))}
      </div>
    </>
  );
}

export function GamePageBlocksEditor(props: Props) {
  return (
    <GamePageBlocksEditorInner
      section={props.section}
      blocks={props.blocks}
      onChange={(next) => {
        if (props.section === 'gameOverview') {
          props.onChange(next as GameOverviewItem[]);
        } else {
          props.onChange(next as SpecialFeaturesItem[]);
        }
      }}
      ctaIcons={props.ctaIcons}
      keyFeatureTemplates={props.keyFeatureTemplates}
      gameName={props.gameName}
      defaults={props.defaults}
    />
  );
}
