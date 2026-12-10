export interface SessionRevocationParams {
  userId: string;
  token: string;
  iat?: number;
}

export interface JwtTokenPayload {
  userId: string;
  role: string;
  iat?: number;
  exp?: number;
}
