import { adminJson } from './client';

export interface NavLink {
  label: string;
  href: string;
  icon?: string;
}

export interface PageHome {
  locale: string;
  hero?: { label: string; filter: string };
  genres?: { title: string; subtitle?: string; viewAllLink: string };
  gameSections?: Array<{ title: string; subtitle: string; filter: string }>;
  catalogCta?: { title: string; subtitle: string; buttonText: string; buttonLink: string; image?: string };
  navigation?: {
    header?: NavLink[];
    platformTabs?: NavLink[];
    footer?: NavLink[];
  };
  seo?: { title: string; description: string; canonical: string };
  [key: string]: unknown;
}

export function getPageHome(locale: string): Promise<PageHome> {
  return adminJson<PageHome>(`/admin/pages/home/${locale}`);
}

export function updatePageHome(locale: string, body: PageHome): Promise<PageHome> {
  return adminJson<PageHome>(`/admin/pages/home/${locale}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}
