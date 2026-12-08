import { describe, expect, it } from '@jest/globals';
import { getMonthGrid, toDateKey } from '../utils/calendar';
import { formatDate, formatPrice } from '../utils/format';
import { validateEmail, validateNewPassword, validatePasswordConfirmation } from '../utils/validation';

const normalizeSpaces = (value: string) => value.replace(/\s/g, ' ');

describe('format', () => {
  it('formate un prix en euros', () => {
    expect(normalizeSpaces(formatPrice(12.5))).toBe('12,50 €');
  });

  it("formate une date sans heure quand la chaîne n'en contient pas", () => {
    expect(formatDate('2026-12-05')).toBe('5 décembre 2026');
  });
});

describe('validation', () => {
  it("refuse un email vide ou mal formé", () => {
    expect(validateEmail('')).toBeDefined();
    expect(validateEmail('pas-un-mail')).toBeDefined();
    expect(validateEmail('pierre@colonie.fr')).toBeUndefined();
  });

  it('impose 8 caractères minimum au mot de passe', () => {
    expect(validateNewPassword('1234567')).toBeDefined();
    expect(validateNewPassword('12345678')).toBeUndefined();
  });

  it('vérifie que la confirmation correspond', () => {
    expect(validatePasswordConfirmation('abcdefgh', 'abcdefgi')).toBeDefined();
    expect(validatePasswordConfirmation('abcdefgh', 'abcdefgh')).toBeUndefined();
  });
});

describe('calendar', () => {
  it('commence la grille un lundi', () => {
    const grid = getMonthGrid(2026, 11);
    expect(grid[0].getDay()).toBe(1);
    expect(toDateKey(grid[grid.length - 1])).toBe('2026-12-31');
  });
});
