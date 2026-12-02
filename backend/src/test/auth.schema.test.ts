import { describe, expect, it } from 'vitest';
import { registerSchema } from '../schemas/auth.schema.js';

const valid = {
  email: 'ana@test.fr',
  firstName: 'Ana',
  lastName: 'Test',
  password: 'motdepasse123',
};

describe('registerSchema', () => {
  it('accepte des données valides', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it('retire les espaces autour de l’email et des noms', () => {
    const result = registerSchema.parse({
      ...valid,
      email: '  ana@test.fr  ',
      firstName: '  Ana ',
    });
    expect(result.email).toBe('ana@test.fr');
    expect(result.firstName).toBe('Ana');
  });

  it.each([
    ['email sans @', { email: 'pas-un-email' }],
    ['email vide', { email: '' }],
    ['prénom trop court', { firstName: 'A' }],
    ['nom trop court', { lastName: 'T' }],
    ['mot de passe < 8 caractères', { password: '1234567' }],
    ['mot de passe > 128 caractères', { password: 'a'.repeat(129) }],
  ])('refuse : %s', (_label, override) => {
    expect(registerSchema.safeParse({ ...valid, ...override }).success).toBe(false);
  });

  it('refuse un champ manquant', () => {
    const { password: _password, ...withoutPassword } = valid;
    expect(registerSchema.safeParse(withoutPassword).success).toBe(false);
  });
});
