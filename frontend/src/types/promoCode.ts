export type PromoCodeType = 'PERCENTAGE' | 'FIXED_AMOUNT';

export interface NewPromoCode {
  code: string;
  type: PromoCodeType;
  amount: number;
  /** Dates ISO 8601. */
  startsAt: string;
  expiresAt: string;
}

export interface PromoCode {
  id: string;
  code: string;
  type: PromoCodeType;
  amount: number | string;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
  createdAt?: string;
}