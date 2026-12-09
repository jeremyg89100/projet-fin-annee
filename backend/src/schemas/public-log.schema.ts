export interface PublicLogEntry {
  date: string;
  message: string;
}

export interface PriceIncreaseLogParams {
  productName: string;
  oldPrice: number;
  newPrice: number;
}

export interface ProductPurchaseLogParams {
  firstName: string;
  lastName: string;
  productName: string;
  quantity: number;
}

export interface ColonyEventLogParams {
  title: string;
  type: string;
  date: string;
}
