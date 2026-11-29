import { mediaUrl } from '../media/url';
import type { StorefrontCategoryDropdown, StorefrontMenuProduct } from '../storefront/models';

export const CATEGORY_MENU_SQL = `
SELECT
  c.slug AS category_slug,
  c.name AS category_name,
  p.name AS product_name,
  p.slug AS product_slug,
  p.image_key AS image_key,
  COALESCE((
    SELECT pi.image_key
      FROM product_images pi
     WHERE pi.product_id = p.id
     ORDER BY pi.position DESC, pi.id DESC
     LIMIT 1
  ), p.image_key) AS icon_key,
  COALESCE((
    SELECT SUM(oi.quantity)
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
     WHERE oi.product_id = p.id AND o.status = 'paid'
  ), 0) AS sold_count
FROM categories c
LEFT JOIN product_categories pc ON pc.category_id = c.id
LEFT JOIN products p ON p.id = pc.product_id AND p.active = 1
WHERE c.slug IN ('licencias-digitales', 'creditos-de-servidor')
ORDER BY c.slug, sold_count DESC, p.id ASC
`;

export interface CategoryMenuRow {
  category_slug: string;
  category_name: string;
  product_name: string | null;
  product_slug: string | null;
  image_key: string | null;
  icon_key: string | null;
  sold_count: number;
}

const DEFAULT_GROUPS: ReadonlyArray<{ slug: string; label: string }> = [
  { slug: 'licencias-digitales', label: 'Licencias Digitales' },
  { slug: 'creditos-de-servidor', label: 'Créditos de Servidor' },
];

function resolveToolIcon(productSlug: string, imageKey: string | null, imageBaseUrl: string): string {
  // Use dedicated crisp vector/icon asset when available for known GSM tools
  if (productSlug.startsWith('unlocktool')) {
    return '/brand/unlocktool-icon.svg';
  }
  if (imageKey) {
    return mediaUrl(imageKey, imageBaseUrl);
  }
  return '/favicon.svg';
}

export function buildCategoryMenus(
  rows: CategoryMenuRow[],
  imageBaseUrl = '',
): StorefrontCategoryDropdown[] {
  const bySlug = new Map<string, { label: string; items: StorefrontMenuProduct[] }>();
  for (const group of DEFAULT_GROUPS) {
    bySlug.set(group.slug, { label: group.label, items: [] });
  }

  for (const row of rows) {
    const bucket = bySlug.get(row.category_slug);
    if (!bucket) continue;
    if (row.category_name) bucket.label = row.category_name;
    if (row.product_name && row.product_slug) {
      bucket.items.push({
        name: row.product_name,
        href: `/products/${row.product_slug}`,
        iconSrc: resolveToolIcon(row.product_slug, row.image_key, imageBaseUrl),
        soldCount: Number(row.sold_count) || 0,
      });
    }
  }

  for (const bucket of bySlug.values()) {
    bucket.items.sort((a, b) => b.soldCount - a.soldCount || a.name.localeCompare(b.name, 'es-MX'));
  }

  return DEFAULT_GROUPS.map((g) => {
    const bucket = bySlug.get(g.slug)!;
    return {
      slug: g.slug,
      label: bucket.label,
      items: bucket.items,
    };
  });
}
