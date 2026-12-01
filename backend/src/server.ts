import "dotenv/config";
import { app } from "./app.js";
import { verifyEmailTransporter } from "./lib/mailer.js";

const port = Number(process.env.PORT) || 3000;

async function startServer(): Promise<void> {
  const isMailTransporterReady = await verifyEmailTransporter();

  if (!isMailTransporterReady && process.env.SMTP_STRICT_STARTUP === "true") {
    throw new Error(
      "Démarrage annulé : le transporteur SMTP est indisponible.",
    );
  }

  app.listen(port, () => {
    console.log(`API démarrée sur http://localhost:${port}`);
  });
}

void startServer();
