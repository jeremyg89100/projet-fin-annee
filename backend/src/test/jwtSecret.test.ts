import { afterEach, describe, expect, it, vi } from "vitest";
import { getJwtSecret } from "../lib/jwtSecret.js";

afterEach(() => vi.unstubAllEnvs());

describe("getJwtSecret", () => {
  it("renvoie le secret défini dans l'environnement", () => {
    vi.stubEnv("JWT_SECRET", "mon-vrai-secret");
    vi.stubEnv("NODE_ENV", "production");

    expect(getJwtSecret()).toBe("mon-vrai-secret");
  });

  it("garde une valeur de secours hors production", () => {
    vi.stubEnv("JWT_SECRET", "");
    vi.stubEnv("NODE_ENV", "development");

    expect(getJwtSecret()).toBeTruthy();
  });

  it("refuse de démarrer en production sans secret", () => {
    vi.stubEnv("JWT_SECRET", "");
    vi.stubEnv("NODE_ENV", "production");

    expect(() => getJwtSecret()).toThrow("JWT_SECRET manquant");
  });
});
