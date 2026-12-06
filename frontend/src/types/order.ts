export interface OrderItem {
  id: number | string;
  name: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: number;
  items: OrderItem[];
  total: number;
  paymentMethod: string;
  promoCode: string | null;
  customer: { firstName: string; lastName: string };
  createdAt: string;
}
