import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { AppError } from "./errors.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// backend/src/lib -> racine du repo -> frontend/public/assets/products
export const PRODUCT_IMAGES_DIR = path.resolve(
  __dirname,
  "../../../frontend/public/assets/products",
);

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export const uploadProductImage = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(PRODUCT_IMAGES_DIR, { recursive: true });
      cb(null, PRODUCT_IMAGES_DIR);
    },
    filename: (_req, file, cb) => {
      // Nom aléatoire : on n'utilise jamais le nom fourni par le client
      cb(null, `${crypto.randomUUID()}${EXTENSIONS[file.mimetype]}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 Mo
  fileFilter: (_req, file, cb) => {
    if (file.mimetype in EXTENSIONS) return cb(null, true);
    cb(
      new AppError(
        400,
        "Format d'image non supporté (JPG, PNG ou WebP).",
        "INVALID_IMAGE_TYPE",
      ),
    );
  },
}).single("image");
