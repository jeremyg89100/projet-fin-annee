import { API_ORIGIN } from "../api/client";

const PRODUCT_IMAGE_FILES: Record<string, string> = {
  accumulateur: "accumulateur-artisanal-plomb-acide.webp",
  baume: "baume-cicatrisant-bandages-antiseptiques.webp",
  biscuits: "biscuits-de-soute-au-lichen-gris.webp",
  bocal: "bocal-viande-sechee-racines-saumurees.webp",
  boussole: "boussole-liquide-barometre-de-poche.webp",
  briquet: "briquet-tempete.webp",
  "cache-misere": "cache-misere.webp",
  cartouche: "cartouche-gaz-pressurise-haute-densite.webp",
  absinthe: "elixir-absinthe-des-ruines-plantes-sauvages.webp",
  engrenages: "engrenages-soupapes-recuperation.webp",
  "lampe-torche": "lampe-torche-dynamo-manivelle.webp",
  lunettes: "lunettes-explorateur-verres-ambres.webp",
  manometre: "manometre-tuyau.webp",
  masque: "masque-filtrant-cuir-bouilli-laiton.webp",
  pastilles: "pastilles-sels.webp",
};

const base = import.meta.env.BASE_URL.replace(/\/+$/, "");
const PRODUCT_IMAGE_FOLDER = `${base}/assets/products/`;

function toSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Retourne l'URL de l'image d'un produit.
 * Priorité à l'URL fournie par l'API si elle existe ou sinon on cherche dans public/products.
 */
export function getProductImageUrl(
  name: string,
  imageUrl?: string | null,
): string | null {
  if (imageUrl) {
    if (imageUrl.startsWith("/assets/products/") && API_ORIGIN) {
      return `${API_ORIGIN}${imageUrl}`;
    }
    return imageUrl;
  }

  const slug = toSlug(name);
  const keyword = Object.keys(PRODUCT_IMAGE_FILES).find((key) =>
    slug.includes(key),
  );

  return keyword
    ? `${PRODUCT_IMAGE_FOLDER}${PRODUCT_IMAGE_FILES[keyword]}`
    : null;
}
