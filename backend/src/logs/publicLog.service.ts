import fs from "node:fs/promises";
import path from "node:path";

export interface PublicLogEntry {
  date: string;
  message: string;
}

const MAX_PUBLIC_LOGS = 40;
const LOG_FILE_PATH = path.resolve(process.cwd(), "log-public.json");

let writeQueue: Promise<void> = Promise.resolve();

const EVENT_TYPE_LABELS: Record<string, string> = {
  SUPPLY: "Ravitaillement",
  MAINTENANCE: "Maintenance",
  CURFEW: "Couvre-feu",
  OTHER: "Événement",
};

async function readRawLogs(): Promise<PublicLogEntry[]> {
  try {
    const content = await fs.readFile(LOG_FILE_PATH, "utf-8");
    const parsed: unknown = JSON.parse(content);
    return Array.isArray(parsed) ? (parsed as PublicLogEntry[]) : [];
  } catch {
    await fs.writeFile(LOG_FILE_PATH, "[]", "utf-8");
    return [];
  }
}

export async function getPublicLogs(): Promise<PublicLogEntry[]> {
  const logs = await readRawLogs();
  return [...logs].reverse();
}

export function addPublicLog(message: string): Promise<void> {
  const entry: PublicLogEntry = {
    date: new Date().toISOString(),
    message: message.trim(),
  };

  writeQueue = writeQueue
    .then(async () => {
      const logs = await readRawLogs();

      while (logs.length >= MAX_PUBLIC_LOGS) {
        logs.shift();
      }

      logs.push(entry);
      await fs.writeFile(LOG_FILE_PATH, JSON.stringify(logs, null, 2), "utf-8");
    })
    .catch((err) => {
      console.error(
        "[Public-Log] Erreur d'écriture dans log-public.json :",
        err,
      );
    });

  return writeQueue;
}

export async function logPriceIncrease(params: {
  productName: string;
  oldPrice: number;
  newPrice: number;
}): Promise<void> {
  const message = `Le prix du produit "${params.productName}" a augmenté : ${params.oldPrice.toFixed(2)} € → ${params.newPrice.toFixed(2)} €.`;
  await addPublicLog(message);
}

export async function logProductPurchase(params: {
  firstName: string;
  lastName: string;
  productName: string;
  quantity: number;
}): Promise<void> {
  const message = `${params.firstName} ${params.lastName} vient d'acheter ${params.quantity}x "${params.productName}".`;
  await addPublicLog(message);
}

export function logColonyEvent(params: {
  title: string;
  type: string;
  date: string;
}) {
  const label = EVENT_TYPE_LABELS[params.type] ?? params.type;
  const message = `Nouvel événement (${label}) : "${params.title}" prévu le ${params.date}.`;
  return addPublicLog(message);
}
