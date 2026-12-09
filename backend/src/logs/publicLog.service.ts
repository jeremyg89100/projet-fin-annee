import { prisma } from "../lib/prisma.js";
import type {
  ColonyEventLogParams,
  PriceIncreaseLogParams,
  ProductPurchaseLogParams,
  PublicLogEntry,
} from "../schemas/public-log.schema.js";

const MAX_PUBLIC_LOGS = 40;

const EVENT_TYPE_LABELS: Record<string, string> = {
  SUPPLY: "Ravitaillement",
  MAINTENANCE: "Maintenance",
  CURFEW: "Couvre-feu",
  OTHER: "Événement",
};

function formatBuyerDisplayName(firstName: string, lastName: string): string {
  const cleanFirstName = firstName.trim();
  const cleanLastName = lastName.trim();

  if (!cleanFirstName && !cleanLastName) {
    return "Un survivant";
  }

  if (!cleanLastName) {
    return cleanFirstName;
  }

  const lastInitial = cleanLastName.charAt(0).toUpperCase();
  if (!cleanFirstName) {
    return `${lastInitial}.`;
  }

  return `${cleanFirstName} ${lastInitial}.`;
}

export async function getPublicLogs(): Promise<PublicLogEntry[]> {
  const rows = await prisma.activityEvent.findMany({
    where: { isPublic: true },
    orderBy: { createdAt: "desc" },
    take: MAX_PUBLIC_LOGS,
    select: {
      createdAt: true,
      message: true,
    },
  });

  return rows.map((row) => ({
    date: row.createdAt.toISOString(),
    message: row.message,
  }));
}

export async function addPublicLog(
  message: string,
  action = "PUBLIC_EVENT",
): Promise<void> {
  try {
    await prisma.activityEvent.create({
      data: {
        action: action.slice(0, 80),
        message: message.trim().slice(0, 500),
        isPublic: true,
      },
    });
  } catch (err) {
    console.error("[Public-Log] Erreur d'écriture en base :", err);
  }
}

export async function logPriceIncrease(
  params: PriceIncreaseLogParams,
): Promise<void> {
  const message = `Le prix du produit "${params.productName}" a augmenté : ${params.oldPrice.toFixed(2)} € → ${params.newPrice.toFixed(2)} €.`;
  await addPublicLog(message, "PRICE_INCREASE");
}

export async function logProductPurchase(
  params: ProductPurchaseLogParams,
): Promise<void> {
  const buyerName = formatBuyerDisplayName(params.firstName, params.lastName);
  const message = `${buyerName} vient d'acheter ${params.quantity}x "${params.productName}".`;
  await addPublicLog(message, "PRODUCT_PURCHASE");
}

export async function logColonyEvent(
  params: ColonyEventLogParams,
): Promise<void> {
  const label = EVENT_TYPE_LABELS[params.type] ?? params.type;
  const message = `Nouvel événement (${label}) : "${params.title}" prévu le ${params.date}.`;
  await addPublicLog(message, "COLONY_EVENT");
}
