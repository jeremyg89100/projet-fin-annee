// Faux enums Prisma pour les tests : évite d'avoir besoin de `prisma generate`.
// Seuls les noms exportés comptent ici ; les valeurs de CalendarCategory et ShiftPeriod
// ne sont utilisées par aucun test pour l'instant.
export const UserRole = { USER: 'USER', EDITOR: 'EDITOR', ADMIN: 'ADMIN' } as const;
export const CalendarCategory = {} as const;
export const ShiftPeriod = {} as const;
