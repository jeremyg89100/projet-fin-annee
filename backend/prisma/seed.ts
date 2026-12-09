import { prisma } from "../src/lib/prisma.js";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

async function main() {
  const now = new Date();

  const rawProducts = [
    // 1. Nourriture et Boissons de Survie
    {
      stockQuantity: 45,
      name: "Biscuits de Soute au Lichen Gris",
      description:
        "Galettes denses à base d'avoine concassée et de farine de lichen souterrain. Emballées dans du papier kraft huilé et ficelées à la toile de jute. Conservation quasi éternelle, mastication vigoureuse requise.",
      imageUrl: "/assets/products/biscuits-de-soute-au-lichen-gris.webp",
      type: "ALIMENTAIRE" as const,
      basePrice: 12.5,
      currentPrice: 12.5,
      previousPrice: 12.5,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 45,
    },
    {
      stockQuantity: 28,
      name: "Bocal de Viande Séchée et Racines Saumurées",
      description:
        "Ragoût de récupération confit dans un bocal en verre épais scellé à la cire noire et au fil de fer rouillé. Étiquette manuscrite indiquant la date approximative de mise en conserve.",
      imageUrl: "/assets/products/bocal-viande-sechee-racines-saumurees.webp",
      type: "ALIMENTAIRE" as const,
      basePrice: 18.0,
      currentPrice: 18.0,
      previousPrice: 18.0,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 28,
    },
    {
      stockQuantity: 15,
      name: "Élixir d'Absinthe des Ruines & Plantes Sauvages",
      description:
        "Distillation artisanale à la vapeur infusée d'herbes résistantes aux cendres. Conditionnée dans un flacon d'apothicaire en verre fumé avec bouchon de liège renforcé.",
      imageUrl: "/assets/products/elixir-absinthe-des-ruines-plantes-sauvages.webp",
      type: "ALIMENTAIRE" as const,
      basePrice: 34.0,
      currentPrice: 34.0,
      previousPrice: 34.0,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 15,
    },
    {
      stockQuantity: 60,
      name: "Pastilles de Charbon & Sels Adoucissants",
      description:
        "Boîte métallique cabossée contenant trente pastilles effervescentes destinées à neutraliser l'acidité de l'eau de pluie et masquer le goût métallique de la condensation.",
      imageUrl: "/assets/products/pastilles-sels.webp",
      type: "ALIMENTAIRE" as const,
      basePrice: 9.5,
      currentPrice: 9.5,
      previousPrice: 9.5,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 60,
    },
    {
      stockQuantity: 32,
      name: "Mélange d'Épices 'Cache-Misère' du Comptoir",
      description:
        "Poudre relevée à base de poivre noir, d'écorce séchée et de sels minéraux fumés, indispensable pour rendre comestibles les rations de soute les plus douteuses.",
      imageUrl: "/assets/products/cache-misere.webp",
      type: "ALIMENTAIRE" as const,
      basePrice: 14.0,
      currentPrice: 14.0,
      previousPrice: 14.0,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 32,
    },

    // 2. Équipement de Survie et Exploration
    {
      stockQuantity: 12,
      name: "Masque Filtrant en Cuir Bouilli et Laiton",
      description:
        "Protection respiratoire artisanale dotée de sangles réglables rivetées et de deux cartouches filtrantes interchangeables au charbon actif contre les tempêtes de cendres.",
      imageUrl: "/assets/products/masque-filtrant-cuir-bouilli-laiton.webp",
      type: "EQUIPEMENT" as const,
      basePrice: 65.0,
      currentPrice: 65.0,
      previousPrice: 65.0,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 12,
    },
    {
      stockQuantity: 19,
      name: "Lunettes d'Explorateur à Verres Teintés Ambrés",
      description:
        "Monture en cuivre patiné avec œillères en cuir souple anti-poussière et lentilles ambrées réduisant l'éblouissement dans les déserts de sel et de cendre.",
      imageUrl: "/assets/products/lunettes-explorateur-verres-ambres.webp",
      type: "EQUIPEMENT" as const,
      basePrice: 42.0,
      currentPrice: 42.0,
      previousPrice: 42.0,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 19,
    },
    {
      stockQuantity: 22,
      name: "Lampe-Torche à Dynamo et Manivelle",
      description:
        "Boîtier en acier brossé récupéré, équipé d'une manivelle latérale à engrenages apparents et d'une lentille de Fresnel. Fonctionne sans pile ni carburant.",
      imageUrl: "/assets/products/lampe-torche-dynamo-manivelle.webp",
      type: "EQUIPEMENT" as const,
      basePrice: 29.0,
      currentPrice: 29.0,
      previousPrice: 29.0,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 22,
    },
    {
      stockQuantity: 35,
      name: "Briquet Tempête en Laiton à Essence",
      description:
        "Briquet robuste usiné à partir d'une ancienne douille d'artillerie, muni d'un pare-vent perforé et d'un joint étanche pour conserver le carburant.",
      imageUrl: "/assets/products/briquet-tempete.webp",
      type: "EQUIPEMENT" as const,
      basePrice: 16.5,
      currentPrice: 16.5,
      previousPrice: 16.5,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 35,
    },
    {
      stockQuantity: 14,
      name: "Boussole à Liquide et Baromètre de Poche",
      description:
        "Instrument de navigation combiné logé dans un boîtier en bronze à clapet. Permet d'anticiper les fronts de pluies acides grâce à son cadran barométrique calibré.",
      imageUrl: "/assets/products/boussole-liquide-barometre-de-poche.webp",
      type: "EQUIPEMENT" as const,
      basePrice: 54.0,
      currentPrice: 54.0,
      previousPrice: 54.0,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 14,
    },

    // 3. Pièces Détachées, Énergie et Autres
    {
      stockQuantity: 25,
      name: "Cartouche de Gaz Pressurisé Haute Densité",
      description:
        "Cylindre en acier renforcé muni d'une valve en laiton et d'un manomètre témoin. Alimente les réchauds de campagne, chalumeaux et outils pneumatiques.",
      imageUrl: "/assets/products/cartouche-gaz-pressurise-haute-densite.webp",
      type: "AUTRE" as const,
      basePrice: 24.0,
      currentPrice: 24.0,
      previousPrice: 24.0,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 25,
    },
    {
      stockQuantity: 10,
      name: "Accumulateur Artisanal au Plomb-Acide",
      description:
        "Cellule d'énergie assemblée dans un caisson en bois goudronné avec bornes en cuivre massif et bouchons de dégazage en verre.",
      imageUrl: "/assets/products/accumulateur-artisanal-plomb-acide.webp",
      type: "AUTRE" as const,
      basePrice: 75.0,
      currentPrice: 75.0,
      previousPrice: 75.0,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 10,
    },
    {
      stockQuantity: 50,
      name: "Lot d'Engrenages et Soupapes de Récupération",
      description:
        "Assortiment de pignons en laiton, ressorts moteurs et soupapes dépareillées extraits d'anciennes machineries industrielles. Idéal pour les réparations de fortune.",
      imageUrl: "/assets/products/engrenages-soupapes-recuperation.webp",
      type: "AUTRE" as const,
      basePrice: 19.5,
      currentPrice: 19.5,
      previousPrice: 19.5,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 50,
    },
    {
      stockQuantity: 18,
      name: "Manomètre Gradué et Tuyau Souple Tressé",
      description:
        "Cadran de pression analogique au verre fêlé mais fonctionnel, raccordé à un flexible renforcé d'une tresse métallique en cuivre.",
      imageUrl: "/assets/products/manometre-tuyau.webp",
      type: "AUTRE" as const,
      basePrice: 27.0,
      currentPrice: 27.0,
      previousPrice: 27.0,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 18,
    },
    {
      stockQuantity: 30,
      name: "Baume Cicatrisant et Bandages Antiseptiques",
      description:
        "Pot en étain rempli d'une pommade grasse aux herbes amères contre les brûlures chimiques, accompagné de bandes de lin imprégnées d'antiseptique.",
      imageUrl: "/assets/products/baume-cicatrisant-bandages-antiseptiques.webp",
      type: "AUTRE" as const,
      basePrice: 21.0,
      currentPrice: 21.0,
      previousPrice: 21.0,
      trend: "FLAT" as const,
      viewsCount: 0,
      purchasesCount: 0,
      referenceStock: 30,
    },
  ];

  console.log("Début du seeding des 15 produits...");

  for (const item of rawProducts) {
    const slug = slugify(item.name);

    await prisma.product.upsert({
      where: { slug },
      update: { ...item },
      create: {
        ...item,
        slug,
      },
    });
  }

  console.log("Seeding terminé avec succès !");
}

main()
  .catch((e) => {
    console.error("Erreur lors du seed :", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
