import { adminJson } from './client';

export interface ContentBlock {
  title: string;
  text: string;
}

export interface GameOverviewSectionHeadingBlock {
  kind: 'section_heading';
  heading: string;
}

export interface GameOverviewTitleBodyBlock {
  kind: 'title_body';
  title: string;
  text: string;
}

export interface GameOverviewParagraphBlock {
  kind: 'paragraph';
  text: string;
}

export interface GameOverviewStep {
  position: number;
  label: string;
  text: string;
}

export interface GameOverviewStepsRowBlock {
  kind: 'steps_row';
  steps: GameOverviewStep[];
}

export interface GameOverviewFaqItem {
  question: string;
  answer: string;
}

export interface GameOverviewFaqSectionBlock {
  kind: 'faq_section';
  title: string;
  items: GameOverviewFaqItem[];
}

export interface GameOverviewCtaBannerBlock {
  kind: 'cta_banner';
  title?: string;
  body?: string;
  ctaText: string;
  ctaUrl: string;
  iconSlug?: string;
  iconUrl?: string;
}

export interface GameOverviewBottomCtaBlock {
  kind: 'bottom_cta';
  title?: string;
  captions?: string[];
  ctaText: string;
  ctaUrl: string;
  iconSlug?: string;
}

export type GameOverviewItem =
  | GameOverviewSectionHeadingBlock
  | GameOverviewTitleBodyBlock
  | GameOverviewParagraphBlock
  | GameOverviewStepsRowBlock
  | GameOverviewFaqSectionBlock
  | GameOverviewCtaBannerBlock
  | GameOverviewBottomCtaBlock;

export interface SpecialFeaturesRequirementRow {
  label: string;
  value: string;
}

export interface SpecialFeaturesSystemRequirementsBlock {
  kind: 'system_requirements';
  label?: string;
  minimumLabel?: string;
  recommendedLabel?: string;
  minimum: SpecialFeaturesRequirementRow[];
  recommended?: SpecialFeaturesRequirementRow[];
}

export interface SpecialFeaturesKeyFeatureItem {
  templateSlug: string;
  iconUrl: string;
  name?: string;
}

export interface SpecialFeaturesKeyFeaturesGridBlock {
  kind: 'key_features_grid';
  label?: string;
  items: SpecialFeaturesKeyFeatureItem[];
}

export interface SpecialFeaturesLabelValueItem {
  label: string;
  value: string;
}

export interface SpecialFeaturesProsConsBlock {
  kind: 'pros_cons';
  label?: string;
  prosLabel?: string;
  consLabel?: string;
  pros: SpecialFeaturesLabelValueItem[];
  cons: SpecialFeaturesLabelValueItem[];
}

export interface SpecialFeaturesCtaFooterBlock {
  kind: 'cta_footer';
  title?: string;
  body?: string;
  ctaText: string;
  ctaUrl: string;
  iconSlug?: string;
  iconUrl?: string;
}

export type SpecialFeaturesItem =
  | SpecialFeaturesSystemRequirementsBlock
  | SpecialFeaturesKeyFeaturesGridBlock
  | SpecialFeaturesProsConsBlock
  | SpecialFeaturesCtaFooterBlock;

export interface LocalizationJob {
  id: string;
  type: 'translations' | 'filters' | 'game' | 'home' | 'genres';
  status: 'queued' | 'running' | 'done' | 'failed';
  progress: number;
  sourceLocale: string;
  targetLocale: string;
  sourceSlug?: string;
  genreSlug?: string | null;
  filterImportSlug?: string | null;
  filterBlocks?: Array<'platforms' | 'features' | 'settings' | 'tags' | 'promo-icons' | 'key-feature-templates'> | null;
  result?: { path: string };
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GameEntity {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  cardImage: string;
  bannerImage: string;
  genres: string[];
  platforms: string[];
  features: string[];
  settings?: string[];
  tags: string[];
  ctaType: string;
  ctaText: string;
  categories?: string[];
  priority?: number;
  isActive?: boolean;
  screenshots?: string[];
  videoUrl?: string | null;
  gameOverviewTitle?: string;
  gameOverview?: GameOverviewItem[];
  facts?: ContentBlock[];
  specialFeatures?: SpecialFeaturesItem[];
  trackingLink?: string;
  relatedGameSlugs?: string[];
  seo?: { title: string; description: string; canonical: string };
  promo?: {
    isPromo: boolean;
    iconSlugs: string[];
    rating: number;
    votesAmount: number;
  };
  [key: string]: unknown;
}

export function listGames(locale: string): Promise<GameEntity[]> {
  return adminJson<GameEntity[]>(`/admin/games/${locale}`);
}

export function getGame(locale: string, slug: string): Promise<GameEntity> {
  return adminJson<GameEntity>(`/admin/games/${locale}/${encodeURIComponent(slug)}`);
}

export function updateGame(locale: string, slug: string, body: Partial<GameEntity>): Promise<GameEntity> {
  return adminJson<GameEntity>(`/admin/games/${locale}/${encodeURIComponent(slug)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export function createGame(locale: string, body: GameEntity): Promise<GameEntity> {
  return adminJson<GameEntity>(`/admin/games/${locale}`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function deleteGame(locale: string, slug: string): Promise<void> {
  return adminJson<void>(`/admin/games/${locale}/${encodeURIComponent(slug)}`, { method: 'DELETE' });
}

export function startGameLocalization(
  sourceLocale: string,
  targetLocale: string,
  slug: string,
  options?: { promptOverride?: string; customInstructions?: string },
): Promise<{ jobId: string; status: string; sourceLocale: string; targetLocale: string; slug?: string }> {
  return adminJson<{ jobId: string; status: string; sourceLocale: string; targetLocale: string; slug?: string }>('/admin/localization/games/start', {
    method: 'POST',
    body: JSON.stringify({ sourceLocale, targetLocale, slug, ...options }),
  });
}

export function getLocalizationJob(jobId: string): Promise<LocalizationJob> {
  return adminJson<LocalizationJob>(`/admin/localization/jobs/${encodeURIComponent(jobId)}`);
}
