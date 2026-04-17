export interface CustomerProfile {
  customerId: string;
  name: string;
  email: string;
  phone: string;
  address: Address;
  company: string;
  vatNumber: string;
  paymentTerms: string;
  creditLimit: number;
  currency: string;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface SalesData {
  totalSales: number;
  yearToDate: number;
  lastMonth: number;
  currency: string;
  salesByMonth: SalesByMonth[];
}

export interface SalesByMonth {
  month: string;
  amount: number;
  currency: string;
}

export interface Inquiry {
  inquiryNumber: string;
  documentDate: string;
  customerName: string;
  materialNumber: string;
  orderQuantity: number;
  validFromDate: string;
  validToDate: string;
  netValue: number;
}

export enum InquiryStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED'
}

export enum InquiryPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT'
}

export interface Order {
  orderId: string;
  customerId: string;
  orderDate: Date;
  status: OrderStatus;
  totalAmount: number;
  currency: string;
  items: OrderItem[];
  deliveryAddress: Address;
  paymentStatus: PaymentStatus;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  currency: string;
}

export enum OrderStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  IN_PRODUCTION = 'IN_PRODUCTION',
  READY_FOR_DELIVERY = 'READY_FOR_DELIVERY',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED'
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  PAID = 'PAID',
  OVERDUE = 'OVERDUE'
}

export interface Delivery {
  deliveryId: string;
  orderId: string;
  customerId: string;
  status: DeliveryStatus;
  scheduledDate: Date;
  actualDate?: Date;
  trackingNumber?: string;
  items: DeliveryItem[];
  deliveryAddress: Address;
  carrier?: string;
}

export interface DeliveryItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  currency: string;
}

export enum DeliveryStatus {
  SCHEDULED = 'SCHEDULED',
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED'
}

export interface FinancialData {
  outstandingAmount: number;
  creditLimit: number;
  availableCredit: number;
  currency: string;
  recentTransactions: Transaction[];
  paymentHistory: Payment[];
}

export interface Transaction {
  id: string;
  date: Date;
  type: TransactionType;
  amount: number;
  currency: string;
  description: string;
  reference?: string;
}

export interface Payment {
  id: string;
  date: Date;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  reference?: string;
}

export enum TransactionType {
  INVOICE = 'INVOICE',
  PAYMENT = 'PAYMENT',
  CREDIT_NOTE = 'CREDIT_NOTE',
  DEBIT_NOTE = 'DEBIT_NOTE'
}

export enum PaymentMethod {
  BANK_TRANSFER = 'BANK_TRANSFER',
  CREDIT_CARD = 'CREDIT_CARD',
  CASH = 'CASH',
  CHECK = 'CHECK'
}

export interface SAPInquiryData {
  ET_INQUIRY_DATA: {
    item: SAPInquiryItem[];
  };
  EV_MESSAGE: string;
  EV_STATUS: string;
}

export interface SAPInquiryItem {
  VBELN: string;
  AUDAT: string;
  NAME1: string;
  MATNR: string;
  KWMENG: number;
  VDATU: string; // Requested Delivery Date
  FMBDAT: string; // Material Available Date
  NETWR: number;
} 