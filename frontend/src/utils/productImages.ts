// Correspondance entre un mot distinctif du nom du produit et son image dans public/products.
const PRODUCT_IMAGE_FILES: Record<string, string> = {
  accumulateur: 'accumulateur-artisanal-plomb-acide.webp',
  baume: 'baume-cicatrisant-bandages-antiseptiques.webp',
  biscuits: 'biscuits-de-soute-au-lichen-gris.webp',
  bocal: 'bocal-viande-sechee-racines-saumurees.webp',
  boussole: 'boussole-liquide-barometre-de-poche.webp',
  briquet: 'briquet-tempete.webp',
  'cache-misere': 'cache-misere.webp',
  cartouche: 'cartouche-gaz-pressurise-haute-densite.webp',
  absinthe: 'elixir-absinthe-des-ruines-plantes-sauvages.webp',
  engrenages: 'engrenages-soupapes-recuperation.webp',
  'lampe-torche': 'lampe-torche-dynamo-manivelle.webp',
  lunettes: 'lunettes-explorateur-verres-ambres.webp',
  manometre: 'manometre-tuyau.webp',
  masque: 'masque-filtrant-cuir-bouilli-laiton.webp',
  pastilles: 'pastilles-sels.webp',
};

const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
const PRODUCT_IMAGE_FOLDER = `${base}/assets/products/`;

function toSlug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function getLocalProductImage(name: string): string | null {
  const slug = toSlug(name);
  const keyword = Object.keys(PRODUCT_IMAGE_FILES).find((key) => slug.includes(key));

  return keyword ? `${PRODUCT_IMAGE_FOLDER}${PRODUCT_IMAGE_FILES[keyword]}` : null;
}

/**
 * Liste des images à essayer, dans l'ordre :
 * l'URL fournie par l'API (si elle existe), puis l'image locale de public/products.
 */
export function getProductImageSources(name: string, imageUrl?: string | null): string[] {
  const sources = [imageUrl, getLocalProductImage(name)].filter(
    (source): source is string => Boolean(source),
  );

  return [...new Set(sources)];
}
