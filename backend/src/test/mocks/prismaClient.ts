// Faux client Prisma pour les tests : évite d'avoir besoin de `prisma generate`.
export class PrismaClientKnownRequestError extends Error {
  code: string;
  constructor(message: string, opts: { code: string }) {
    super(message);
    this.code = opts.code;
  }
}

export const Prisma = { PrismaClientKnownRequestError };
