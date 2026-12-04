// Faux client Prisma pour les tests : évite d'avoir besoin de `prisma generate`.
export class PrismaClientKnownRequestError extends Error {
  code: string;
<<<<<<< HEAD
  constructor(message: string, opts: { code: string }) {
    super(message);
    this.code = opts.code;
  }
}

export const Prisma = { PrismaClientKnownRequestError };
=======
  clientVersion: string;
  meta?: Record<string, unknown>;

  constructor(
    message: string,
    opts: { code: string; clientVersion?: string; meta?: Record<string, unknown> },
  ) {
    super(message);
    this.name = 'PrismaClientKnownRequestError';
    this.code = opts.code;
    this.clientVersion = opts.clientVersion ?? '0.0.0-test';
    if (opts.meta !== undefined) {
      this.meta = opts.meta;
    }
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export const Prisma = {
  PrismaClientKnownRequestError,
};
>>>>>>> e88ccea5519e39e413819392062c9ae692191b97
