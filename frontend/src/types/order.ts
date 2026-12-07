export interface OrderItem {
  id: string | number;
  name: string;
  quantity: number;
  price: number;
}

export interface OrderCustomer {
  firstName: string;
  lastName: string;
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  total: number;
  status: string;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber?: string;
  items: OrderItem[];
  total: number;
  paymentMethod: string;
  promoCode: string | null;
  customer: OrderCustomer;
  createdAt: string;
}