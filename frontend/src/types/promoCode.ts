export type PromoCodeType = 'PERCENTAGE' | 'FIXED_AMOUNT';

export interface NewPromoCode {
  code: string;
  type: PromoCodeType;
  amount: number;
  /** Dates ISO 8601. */
  startsAt: string;
  expiresAt: string;
}
