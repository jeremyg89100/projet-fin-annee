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
  userId?: string;
  orderNumber?: string;
  status?: string;
  items: OrderItem[];
  total: number;
  paymentMethod: string;
  promoCode: string | null;
  customer: OrderCustomer;
  createdAt: string;
}

export interface ApiOrderItem {
  id?: string | number;
  productId?: string | number;
  productName?: string;
  name?: string;
  nom?: string;
  quantity?: number;
  quantite?: number;
  unitPrice?: number | string;
  price?: number | string;
  prix?: number | string;
}

export interface ApiUserOrderSummary {
  id?: string | number;
  userId?: string;
  orderId?: string | number;
  orderNumber?: string;
  total?: number | string;
  totalAmount?: number | string;
  prix?: number | string;
  status?: string;
  createdAt?: string;
}

export interface ApiUserOrderDetail extends ApiUserOrderSummary {
  items?: ApiOrderItem[];
  produits?: ApiOrderItem[];
  paymentMethod?: string;
  moyenPaiement?: string;
  promoCode?: string | null;
  codePromo?: string | null;
  discountCode?: string | null;
  customerName?: string;
  customer?: {
    firstName?: string;
    lastName?: string;
    prenom?: string;
    nom?: string;
  };
  client?: {
    firstName?: string;
    lastName?: string;
    prenom?: string;
    nom?: string;
  };
}
