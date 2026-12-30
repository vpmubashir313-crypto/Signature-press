export type UserRole = 'customer' | 'worker' | 'admin';

export type OrderStatus =
  | 'booked'
  | 'pickup_scheduled'
  | 'picked_up'
  | 'weighed'
  | 'processing'
  | 'quality_check'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'refunded';
export type PaymentMethod = 'upi' | 'card' | 'cash';
export type ExpenseCategory =
  | 'detergents'
  | 'utilities'
  | 'wages'
  | 'fuel'
  | 'packaging'
  | 'maintenance';

export type CustomerScreen =
  | 'home'
  | 'services'
  | 'booking'
  | 'addresses'
  | 'schedule'
  | 'tracking'
  | 'invoice'
  | 'profile';

export type AdminScreen =
  | 'overview'
  | 'orders'
  | 'customers'
  | 'workers'
  | 'pricing'
  | 'logistics'
  | 'payments'
  | 'expenses'
  | 'reports';

export type WorkerScreen = 'queue' | 'weighing' | 'processing' | 'completed';

export interface ServiceItem {
  id: string;
  name: string;
  shortCode: string;
  ratePerKg: number;
  turnaroundHours: number;
  description: string;
  carePoints: string[];
  imageUrl: string;
  active: boolean;
}

export interface PricingConfig {
  basePickupFee: number;
  perKmFee: number;
  maxRadiusKm: number;
  minWeightKg: number;
  taxRatePercent: number;
  freeDeliveryMinAmount: number;
}

export interface SavedAddress {
  id: string;
  ownerId: string;
  label: string;
  addressLine: string;
  landmark?: string;
  distanceKm: number;
  isDefault: boolean;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  ownerId: string;
  customerName: string;
  customerPhone?: string;
  workerId?: string;
  workerName?: string;
  serviceId: string;
  serviceName: string;
  ratePerKg: number;
  estimatedWeightKg: number;
  actualWeightKg?: number;
  distanceKm: number;
  deliveryFee: number;
  taxRatePercent: number;
  estimatedTotal: number;
  finalTotal?: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  pickupDate: string;
  pickupSlot: string;
  addressLabel: string;
  addressLine: string;
  notes?: string;
  workerNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerDirectoryItem {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  addressLine: string;
  distanceKm: number;
  joinedDate: string;
  tier: 'Standard' | 'Signature' | 'Atelier';
}

export interface WorkerRecord {
  uid: string;
  displayName: string;
  phone: string;
  roleTitle: string;
  zone: string;
  active: boolean;
  status: 'Active' | 'On Route' | 'Off Duty';
  rating: number;
  completedCount: number;
}

export interface ExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  notes?: string;
  recordedBy: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderCode: string;
  ownerId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  recordedAt: string;
}

export interface BillBreakdown {
  billableWeightKg: number;
  serviceSubtotal: number;
  rawDeliveryFee: number;
  deliveryFee: number;
  freeDeliveryApplied: boolean;
  taxAmount: number;
  total: number;
  withinRadius: boolean;
}

export interface AuthUserState {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  photoUrl?: string;
  emailVerified: boolean;
  role: UserRole;
  isLiveFirebase: boolean;
}
