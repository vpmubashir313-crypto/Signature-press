import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import { DEFAULT_PRICING, DEFAULT_SERVICES } from '../data/seedData';
import { calculateBillBreakdown, sanitizeId } from '../lib/billing';
import type {
  AdminScreen,
  AuthUserState,
  CustomerDirectoryItem,
  CustomerScreen,
  ExpenseCategory,
  ExpenseRecord,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  PricingConfig,
  SavedAddress,
  ServiceItem,
  UserRole,
  WorkerRecord,
  WorkerScreen,
} from '../types';

interface AppContextValue {
  // Navigation & Roles
  activeRole: UserRole;
  setActiveRole: (role: UserRole) => void;
  customerScreen: CustomerScreen;
  setCustomerScreen: (screen: CustomerScreen) => void;
  adminScreen: AdminScreen;
  setAdminScreen: (screen: AdminScreen) => void;
  workerScreen: WorkerScreen;
  setWorkerScreen: (screen: WorkerScreen) => void;
  selectedOrderId: string | null;
  setSelectedOrderId: (id: string | null) => void;
  preselectedServiceId: string | null;
  setPreselectedServiceId: (id: string | null) => void;
  activeWorkerUid: string;
  setActiveWorkerUid: (uid: string) => void;

  // Auth
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  currentUser: AuthUserState;
  authModalOpen: boolean;
  authModalTab: 'login' | 'register' | 'otp';
  openAuthModal: (tab?: 'login' | 'register' | 'otp') => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;

  // Data
  services: ServiceItem[];
  pricing: PricingConfig;
  addresses: SavedAddress[];
  orders: OrderRecord[];
  customers: CustomerDirectoryItem[];
  workers: WorkerRecord[];
  expenses: ExpenseRecord[];
  payments: PaymentRecord[];
  isSyncingFirestore: boolean;
  catalogSynced: boolean;
  toast: { message: string; tone: 'navy' | 'gold' | 'error' } | null;
  notify: (message: string, tone?: 'navy' | 'gold' | 'error') => void;
  clearToast: () => void;

  // Actions
  createOrder: (input: {
    serviceId: string;
    estimatedWeightKg: number;
    address: SavedAddress;
    pickupDate: string;
    pickupSlot: string;
    paymentMethod: PaymentMethod;
    notes: string;
    saveAddress?: boolean;
  }) => Promise<OrderRecord | null>;
  rescheduleOrder: (
    orderId: string,
    pickupDate: string,
    pickupSlot: string,
    notes?: string
  ) => Promise<void>;
  cancelOrder: (orderId: string) => Promise<void>;
  assignWorkerToOrder: (orderId: string, workerId: string) => Promise<void>;
  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    workerNote?: string
  ) => Promise<void>;
  submitActualWeight: (
    orderId: string,
    actualWeightKg: number,
    workerNote: string
  ) => Promise<void>;
  markPaymentStatus: (orderId: string, status: PaymentStatus) => Promise<void>;
  savePricingConfig: (next: PricingConfig) => Promise<void>;
  updateServiceItem: (
    serviceId: string,
    updates: Partial<
      Pick<
        ServiceItem,
        'name' | 'shortCode' | 'ratePerKg' | 'turnaroundHours' | 'active' | 'description'
      >
    >
  ) => Promise<void>;
  addAddress: (
    input: Omit<SavedAddress, 'id' | 'ownerId'>
  ) => Promise<SavedAddress | null>;
  deleteAddress: (addressId: string) => Promise<void>;
  setDefaultAddress: (addressId: string) => Promise<void>;
  addExpense: (input: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    date: string;
    notes?: string;
  }) => Promise<void>;
  addWorker: (input: {
    uid?: string;
    displayName: string;
    phone: string;
    roleTitle: string;
    zone: string;
  }) => Promise<void>;
  toggleWorkerStatus: (uid: string) => Promise<void>;
  publishDefaultCatalogToFirestore: () => Promise<void>;
  publishFullRateCardToFirestore: (
    nextServices: ServiceItem[],
    nextPricing: PricingConfig
  ) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const GUEST_USER: AuthUserState = {
  uid: '',
  displayName: 'Guest',
  email: '',
  phone: '',
  emailVerified: false,
  role: 'customer',
  isLiveFirebase: false,
};

function mergeServicesWithDefaults(
  docs: { id: string; data: Record<string, unknown> }[],
  onlyActiveDocs = false
): ServiceItem[] {
  if (docs.length === 0) return DEFAULT_SERVICES;
  const defaultsById = new Map<string, ServiceItem>(
    DEFAULT_SERVICES.map((s) => [s.id, s])
  );
  const byId = new Map<string, ServiceItem>(
    DEFAULT_SERVICES.map((s) => [s.id, onlyActiveDocs ? { ...s, active: false } : s])
  );
  docs.forEach(({ id, data }) => {
    const base = defaultsById.get(id);
    byId.set(id, {
      id,
      name: String(data.name || base?.name || id),
      shortCode: String(data.shortCode || base?.shortCode || 'SVC'),
      ratePerKg: Number(data.ratePerKg || base?.ratePerKg || 75),
      turnaroundHours: Number(data.turnaroundHours || base?.turnaroundHours || 24),
      description: String(data.description || base?.description || ''),
      carePoints: base?.carePoints || [],
      imageUrl: base?.imageUrl || DEFAULT_SERVICES[0].imageUrl,
      active: data.active !== false,
    });
  });
  return Array.from(byId.values());
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [activeRole, setActiveRole] = useState<UserRole>('customer');
  const [customerScreen, setCustomerScreen] = useState<CustomerScreen>('home');
  const [adminScreen, setAdminScreen] = useState<AdminScreen>('overview');
  const [workerScreen, setWorkerScreen] = useState<WorkerScreen>('queue');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [preselectedServiceId, setPreselectedServiceId] = useState<string | null>(null);
  const [activeWorkerUid, setActiveWorkerUid] = useState<string>('');

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUserState>(GUEST_USER);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register' | 'otp'>('login');

  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [pricing, setPricing] = useState<PricingConfig>(DEFAULT_PRICING);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerDirectoryItem[]>([]);
  const [workers, setWorkers] = useState<WorkerRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  const [isSyncingFirestore, setIsSyncingFirestore] = useState(false);
  const [catalogSynced, setCatalogSynced] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    tone: 'navy' | 'gold' | 'error';
  } | null>(null);

  const notify = useCallback(
    (message: string, tone: 'navy' | 'gold' | 'error' = 'navy') => {
      setToast({ message, tone });
    },
    []
  );

  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Real-time public storefront catalog & pricing config listeners
  // So any Admin rate card save/publish updates Customer Website & estimates immediately
  useEffect(() => {
    testConnection();

    const unsubPricing = onSnapshot(
      doc(db, 'settings', 'pricing'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setPricing({
            basePickupFee: Number(d.basePickupFee ?? DEFAULT_PRICING.basePickupFee),
            perKmFee: Number(d.perKmFee ?? DEFAULT_PRICING.perKmFee),
            maxRadiusKm: Math.min(
              10,
              Math.max(1, Number(d.maxRadiusKm ?? DEFAULT_PRICING.maxRadiusKm))
            ),
            minWeightKg: Math.max(0.5, Number(d.minWeightKg ?? DEFAULT_PRICING.minWeightKg)),
            taxRatePercent: Number(d.taxRatePercent ?? DEFAULT_PRICING.taxRatePercent),
            freeDeliveryMinAmount: Number(
              d.freeDeliveryMinAmount ?? DEFAULT_PRICING.freeDeliveryMinAmount
            ),
          });
          setCatalogSynced(true);
        }
      },
      () => {
        // Keep demo defaults until Admin confirms & publishes actual pricing
      }
    );

    let unsubServices: (() => void) | undefined;
    if (currentUser.role !== 'admin') {
      unsubServices = onSnapshot(
        query(collection(db, 'services'), where('active', '==', true), limit(20)),
        (svcSnap) => {
          if (!svcSnap.empty) {
            setServices(
              mergeServicesWithDefaults(
                svcSnap.docs.map((docItem) => ({
                  id: docItem.id,
                  data: docItem.data() as Record<string, unknown>,
                })),
                true
              )
            );
            setCatalogSynced(true);
          }
        },
        () => {
          // Keep demo defaults until Admin confirms & publishes actual pricing
        }
      );
    }

    return () => {
      unsubPricing();
      if (unsubServices) unsubServices();
    };
  }, [currentUser.role]);

  // Auth listener with trusted role marker resolution
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        const safeUid = sanitizeId(user.uid);
        const isBootstrapAdmin =
          Boolean(user.emailVerified) &&
          user.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();

        let resolvedRole: UserRole = isBootstrapAdmin ? 'admin' : 'customer';

        try {
          if (!isBootstrapAdmin) {
            const adminMarker = await getDoc(doc(db, 'admins', safeUid));
            if (adminMarker.exists() && adminMarker.data().active === true) {
              resolvedRole = 'admin';
            } else {
              const workerMarker = await getDoc(doc(db, 'workers', safeUid));
              if (workerMarker.exists() && workerMarker.data().active === true) {
                resolvedRole = 'worker';
                setActiveWorkerUid(safeUid);
              }
            }
          }

          const userRef = doc(db, 'users', safeUid);
          const snap = await getDoc(userRef);
          if (!snap.exists() && user.emailVerified) {
            await setDoc(userRef, {
              uid: safeUid,
              displayName: (user.displayName || 'Customer').slice(0, 100),
              role: 'customer',
              photoUrl: (user.photoURL || '').slice(0, 500),
              active: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            await setDoc(doc(db, 'users', safeUid, 'private', 'contact'), {
              uid: safeUid,
              email: (user.email || '').slice(0, 160),
              phone: (user.phoneNumber || '').slice(0, 24),
              phoneVerified: Boolean(user.phoneNumber),
              updatedAt: serverTimestamp(),
            });
          }
        } catch {
          // Non-fatal fallback; security rules remain authoritative server-side
        }

        setCurrentUser({
          uid: safeUid,
          displayName: user.displayName || 'Account Member',
          email: user.email || '',
          phone: user.phoneNumber || '',
          photoUrl: user.photoURL || undefined,
          emailVerified: user.emailVerified,
          role: resolvedRole,
          isLiveFirebase: true,
        });
        setActiveRole(resolvedRole);
      } else {
        setCurrentUser(GUEST_USER);
        setOrders([]);
        setAddresses([]);
        setCustomers([]);
        setWorkers([]);
        setExpenses([]);
        setPayments([]);
        setSelectedOrderId(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Scoped real-time Firestore listeners (strictly gated on authReady && firebaseUser)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = sanitizeId(firebaseUser.uid);
    const isAdmin = currentUser.role === 'admin';
    const isWorker = currentUser.role === 'worker';

    setIsSyncingFirestore(true);

    const ordersQuery = isAdmin
      ? query(collection(db, 'orders'), limit(50))
      : isWorker
      ? query(collection(db, 'orders'), where('workerId', '==', uid), limit(50))
      : query(collection(db, 'orders'), where('ownerId', '==', uid), limit(50));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const liveOrders: OrderRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            orderCode: String(data.orderCode || d.id),
            ownerId: String(data.ownerId || uid),
            customerName: String(data.customerName || 'Customer'),
            workerId: data.workerId ? String(data.workerId) : undefined,
            workerName: data.workerName ? String(data.workerName) : undefined,
            serviceId: String(data.serviceId || 'wash'),
            serviceName: String(data.serviceName || 'Wash'),
            ratePerKg: Number(data.ratePerKg || 75),
            estimatedWeightKg: Number(data.estimatedWeightKg || 1),
            actualWeightKg:
              typeof data.actualWeightKg === 'number' ? data.actualWeightKg : undefined,
            distanceKm: Number(data.distanceKm || 1),
            deliveryFee: Number(data.deliveryFee || 0),
            taxRatePercent: Number(data.taxRatePercent || 5),
            estimatedTotal: Number(data.estimatedTotal || 0),
            finalTotal:
              typeof data.finalTotal === 'number' ? data.finalTotal : undefined,
            status: (data.status as OrderStatus) || 'booked',
            paymentStatus: (data.paymentStatus as PaymentStatus) || 'pending',
            paymentMethod: (data.paymentMethod as PaymentMethod) || 'upi',
            pickupDate: String(data.pickupDate || ''),
            pickupSlot: String(data.pickupSlot || ''),
            addressLabel: String(data.addressLabel || 'Pickup'),
            addressLine: String(data.addressLine || ''),
            notes: data.notes ? String(data.notes) : undefined,
            workerNote: data.workerNote ? String(data.workerNote) : undefined,
            createdAt: data.createdAt?.toDate
              ? data.createdAt.toDate().toISOString()
              : new Date().toISOString(),
            updatedAt: data.updatedAt?.toDate
              ? data.updatedAt.toDate().toISOString()
              : new Date().toISOString(),
          };
        });
        liveOrders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setOrders(liveOrders);
        setSelectedOrderId((prev) =>
          prev && liveOrders.some((o) => o.id === prev)
            ? prev
            : liveOrders[0]?.id || null
        );
        setIsSyncingFirestore(false);
      },
      (error) => {
        setIsSyncingFirestore(false);
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    const addrPath = `users/${uid}/addresses`;
    const unsubAddresses = onSnapshot(
      query(collection(db, addrPath), limit(20)),
      (snapshot) => {
        const liveAddresses: SavedAddress[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || uid),
            label: String(data.label || 'Saved Address'),
            addressLine: String(data.addressLine || ''),
            landmark: data.landmark ? String(data.landmark) : undefined,
            distanceKm: Number(data.distanceKm || 1),
            isDefault: Boolean(data.isDefault),
          };
        });
        setAddresses(liveAddresses);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, addrPath);
      }
    );

    const unsubs: (() => void)[] = [unsubOrders, unsubAddresses];

    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'expenses'), limit(50)),
          (snapshot) => {
            const liveExpenses: ExpenseRecord[] = snapshot.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                title: String(data.title || 'Expense'),
                category: (data.category as ExpenseCategory) || 'detergents',
                amount: Number(data.amount || 0),
                date: String(data.date || ''),
                notes: data.notes ? String(data.notes) : undefined,
                recordedBy: String(data.recordedBy || uid),
              };
            });
            liveExpenses.sort((a, b) => b.date.localeCompare(a.date));
            setExpenses(liveExpenses);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'expenses');
          }
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'workers'), limit(50)),
          (snapshot) => {
            const liveWorkers: WorkerRecord[] = snapshot.docs.map((d) => {
              const data = d.data();
              return {
                uid: d.id,
                displayName: String(data.displayName || d.id),
                phone: String(data.phone || ''),
                roleTitle: String(data.roleTitle || 'Fabric Care Specialist'),
                zone: String(data.zone || 'Central Hub'),
                active: Boolean(data.active),
                status: data.active ? 'Active' : 'Off Duty',
                rating: 0,
                completedCount: 0,
              };
            });
            setWorkers(liveWorkers);
            setActiveWorkerUid((prev) => prev || liveWorkers[0]?.uid || '');
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'workers');
          }
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'users'), limit(50)),
          (snapshot) => {
            const list: CustomerDirectoryItem[] = snapshot.docs.map((d) => {
              const data = d.data();
              const joined = data.createdAt?.toDate
                ? data.createdAt.toDate().toISOString().slice(0, 10)
                : '';
              return {
                uid: d.id,
                displayName: String(data.displayName || 'Customer'),
                email: 'Protected PII',
                phone: 'Protected PII',
                addressLine: 'View per order',
                distanceKm: 0,
                joinedDate: joined,
                tier: 'Standard',
              };
            });
            setCustomers(list);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'users');
          }
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'payments'), limit(50)),
          (snapshot) => {
            const list: PaymentRecord[] = snapshot.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                orderId: String(data.orderId || ''),
                orderCode: String(data.orderCode || ''),
                ownerId: String(data.ownerId || ''),
                amount: Number(data.amount || 0),
                method: (data.method as PaymentMethod) || 'upi',
                status: (data.status as PaymentStatus) || 'pending',
                recordedAt: data.recordedAt?.toDate
                  ? data.recordedAt.toDate().toISOString()
                  : '',
              };
            });
            list.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
            setPayments(list);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'payments');
          }
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'services'), limit(20)),
          (snapshot) => {
            if (!snapshot.empty) {
              setServices(
                mergeServicesWithDefaults(
                  snapshot.docs.map((docItem) => ({
                    id: docItem.id,
                    data: docItem.data() as Record<string, unknown>,
                  }))
                )
              );
              setCatalogSynced(true);
            }
          },
          () => {
            // Leave demo defaults intact until admin saves rate card
          }
        )
      );
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, firebaseUser, currentUser.role]);

  const openAuthModal = useCallback((tab: 'login' | 'register' | 'otp' = 'login') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      notify('Signed in with Google successfully.');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google sign-in failed.';
      notify(msg.includes('popup-closed') ? 'Sign-in cancelled.' : msg, 'error');
    }
  }, [notify]);

  const signOutUser = useCallback(async () => {
    try {
      if (firebaseUser) {
        await firebaseSignOut(auth);
      }
      setActiveRole('customer');
      setCustomerScreen('home');
      notify('Signed out safely.');
    } catch {
      notify('Could not sign out cleanly.', 'error');
    }
  }, [firebaseUser, notify]);

  const addAddress = useCallback(
    async (
      input: Omit<SavedAddress, 'id' | 'ownerId'>
    ): Promise<SavedAddress | null> => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        openAuthModal('login');
        notify('Please sign in with Google to save pickup addresses.', 'gold');
        return null;
      }
      const maxR = Math.min(10, pricing.maxRadiusKm);
      if (input.distanceKm <= 0 || input.distanceKm > maxR) {
        notify(`Address must be within ${maxR} KM service radius.`, 'error');
        return null;
      }
      const uid = sanitizeId(firebaseUser.uid);
      const id = sanitizeId(`addr-${Date.now()}`);
      const newAddr: SavedAddress = {
        ...input,
        id,
        ownerId: uid,
        distanceKm: Number(input.distanceKm.toFixed(1)),
      };
      const path = `users/${uid}/addresses`;
      try {
        await setDoc(doc(db, path, id), {
          ownerId: uid,
          label: newAddr.label.slice(0, 40),
          addressLine: newAddr.addressLine.slice(0, 240),
          landmark: (newAddr.landmark || '').slice(0, 120),
          distanceKm: newAddr.distanceKm,
          isDefault: newAddr.isDefault,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        notify(`Saved "${newAddr.label}" address.`);
        return newAddr;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `${path}/${id}`);
      }
    },
    [firebaseUser, notify, openAuthModal, pricing.maxRadiusKm]
  );

  const createOrder = useCallback(
    async (input: {
      serviceId: string;
      estimatedWeightKg: number;
      address: SavedAddress;
      pickupDate: string;
      pickupSlot: string;
      paymentMethod: PaymentMethod;
      notes: string;
      saveAddress?: boolean;
    }): Promise<OrderRecord | null> => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        openAuthModal('login');
        notify('Please sign in with Google to place a booking.', 'gold');
        return null;
      }

      const maxR = Math.min(10, pricing.maxRadiusKm);
      if (input.address.distanceKm <= 0 || input.address.distanceKm > maxR) {
        notify(`Service is restricted to a maximum ${maxR} KM radius.`, 'error');
        return null;
      }

      const svc = services.find((s) => s.id === input.serviceId) || services[0];
      const bill = calculateBillBreakdown({
        weightKg: input.estimatedWeightKg,
        ratePerKg: svc.ratePerKg,
        distanceKm: input.address.distanceKm,
        pricing,
      });

      const uid = sanitizeId(firebaseUser.uid);
      const orderId = sanitizeId(`ord-${Date.now()}`);
      const orderCode = `SP-${Date.now().toString().slice(-6)}`;
      const nowIso = new Date().toISOString();

      const payload: Record<string, unknown> = {
        orderCode,
        ownerId: uid,
        customerName: (firebaseUser.displayName || currentUser.displayName || 'Customer').slice(
          0,
          100
        ),
        serviceId: sanitizeId(svc.id),
        serviceName: svc.name.slice(0, 80),
        ratePerKg: svc.ratePerKg,
        estimatedWeightKg: bill.billableWeightKg,
        distanceKm: Number(input.address.distanceKm.toFixed(1)),
        deliveryFee: bill.deliveryFee,
        taxRatePercent: pricing.taxRatePercent,
        estimatedTotal: bill.total,
        status: 'booked',
        paymentStatus: 'pending',
        paymentMethod: input.paymentMethod,
        pickupDate: input.pickupDate,
        pickupSlot: input.pickupSlot,
        addressLabel: input.address.label.slice(0, 40),
        addressLine: input.address.addressLine.slice(0, 240),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (input.notes.trim()) payload.notes = input.notes.trim().slice(0, 300);

      try {
        await setDoc(doc(db, 'orders', orderId), payload);
        if (input.saveAddress && input.address.id === 'custom-temp') {
          await addAddress({
            label: input.address.label,
            addressLine: input.address.addressLine,
            distanceKm: input.address.distanceKm,
            isDefault: addresses.length === 0,
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
      }

      const created: OrderRecord = {
        id: orderId,
        orderCode,
        ownerId: uid,
        customerName: String(payload.customerName),
        serviceId: svc.id,
        serviceName: svc.name,
        ratePerKg: svc.ratePerKg,
        estimatedWeightKg: bill.billableWeightKg,
        distanceKm: Number(input.address.distanceKm.toFixed(1)),
        deliveryFee: bill.deliveryFee,
        taxRatePercent: pricing.taxRatePercent,
        estimatedTotal: bill.total,
        status: 'booked',
        paymentStatus: 'pending',
        paymentMethod: input.paymentMethod,
        pickupDate: input.pickupDate,
        pickupSlot: input.pickupSlot,
        addressLabel: input.address.label.slice(0, 40),
        addressLine: input.address.addressLine.slice(0, 240),
        notes: input.notes.trim().slice(0, 300) || undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setSelectedOrderId(orderId);
      setCustomerScreen('tracking');
      notify(`Order ${orderCode} booked and saved to Firestore.`);
      return created;
    },
    [addAddress, addresses.length, currentUser.displayName, firebaseUser, notify, openAuthModal, pricing, services]
  );

  const rescheduleOrder = useCallback(
    async (orderId: string, pickupDate: string, pickupSlot: string, notes?: string) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        openAuthModal('login');
        return;
      }
      const updatePayload: Record<string, unknown> = {
        pickupDate,
        pickupSlot,
        status: 'pickup_scheduled',
        updatedAt: serverTimestamp(),
      };
      if (typeof notes === 'string') {
        updatePayload.notes = notes.trim().slice(0, 300);
      }
      try {
        await updateDoc(doc(db, 'orders', orderId), updatePayload);
        notify('Pickup rescheduled successfully.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [firebaseUser, notify, openAuthModal]
  );

  const cancelOrder = useCallback(
    async (orderId: string) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        openAuthModal('login');
        return;
      }
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status: 'cancelled',
          updatedAt: serverTimestamp(),
        });
        notify('Order cancelled.', 'gold');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [firebaseUser, notify, openAuthModal]
  );

  const assignWorkerToOrder = useCallback(
    async (orderId: string, workerId: string) => {
      if (!firebaseUser || currentUser.role !== 'admin') {
        notify('Admin privileges required to assign workers.', 'error');
        return;
      }
      const worker = workers.find((w) => w.uid === workerId);
      if (!worker) return;
      const target = orders.find((o) => o.id === orderId);
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          workerId: worker.uid,
          workerName: worker.displayName,
          status: target?.status === 'booked' ? 'pickup_scheduled' : target?.status || 'pickup_scheduled',
          updatedAt: serverTimestamp(),
        });
        notify(`Assigned ${worker.displayName} to order.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [currentUser.role, firebaseUser, notify, orders, workers]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus, workerNote?: string) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        openAuthModal('login');
        return;
      }
      const payload: Record<string, unknown> = {
        status,
        updatedAt: serverTimestamp(),
      };
      if (workerNote !== undefined) {
        payload.workerNote = workerNote.trim().slice(0, 300);
      }
      try {
        await updateDoc(doc(db, 'orders', orderId), payload);
        notify(`Order status updated to ${status.replace(/_/g, ' ')}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [firebaseUser, notify, openAuthModal]
  );

  const submitActualWeight = useCallback(
    async (orderId: string, actualWeightKg: number, workerNote: string) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        openAuthModal('login');
        return;
      }
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      const safeWeight = Math.max(0.1, Number(actualWeightKg.toFixed(1)));
      const bill = calculateBillBreakdown({
        weightKg: safeWeight,
        ratePerKg: target.ratePerKg,
        distanceKm: target.distanceKm,
        pricing: { ...pricing, taxRatePercent: target.taxRatePercent },
        lockedDeliveryFee: target.deliveryFee,
      });

      try {
        await updateDoc(doc(db, 'orders', orderId), {
          actualWeightKg: safeWeight,
          finalTotal: bill.total,
          status: 'weighed',
          workerNote: workerNote.trim().slice(0, 300),
          updatedAt: serverTimestamp(),
        });
        notify(
          `Final weight ${safeWeight.toFixed(1)} kg saved. Final bill: ₹${bill.total}.`,
          'gold'
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [firebaseUser, notify, openAuthModal, orders, pricing]
  );

  const markPaymentStatus = useCallback(
    async (orderId: string, status: PaymentStatus) => {
      if (!firebaseUser || currentUser.role !== 'admin') {
        notify('Admin privileges required to update payments.', 'error');
        return;
      }
      const target = orders.find((o) => o.id === orderId);
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'orders', orderId), {
          paymentStatus: status,
          updatedAt: serverTimestamp(),
        });
        if (target) {
          batch.set(doc(db, 'payments', sanitizeId(`pay-${orderId}`)), {
            orderId: sanitizeId(orderId),
            orderCode: target.orderCode,
            ownerId: sanitizeId(target.ownerId),
            amount: target.finalTotal ?? target.estimatedTotal,
            method: target.paymentMethod,
            status,
            recordedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        notify(`Payment marked as ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [currentUser.role, firebaseUser, notify, orders]
  );

  const savePricingConfig = useCallback(
    async (next: PricingConfig) => {
      if (!firebaseUser || currentUser.role !== 'admin') {
        notify('Sign in as Admin to update pricing settings.', 'error');
        return;
      }
      const safeRadius = Math.min(10, Math.max(1, Number(next.maxRadiusKm)));
      try {
        await setDoc(doc(db, 'settings', 'pricing'), {
          basePickupFee: Math.max(0, Number(next.basePickupFee)),
          perKmFee: Math.max(0, Number(next.perKmFee)),
          maxRadiusKm: safeRadius,
          minWeightKg: Math.max(0.5, Number(next.minWeightKg)),
          taxRatePercent: Math.min(30, Math.max(0, Number(next.taxRatePercent))),
          freeDeliveryMinAmount: Math.max(0, Number(next.freeDeliveryMinAmount)),
          updatedAt: serverTimestamp(),
        });
        setPricing({ ...next, maxRadiusKm: safeRadius });
        setCatalogSynced(true);
        notify('Pricing configuration saved to Firestore.');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'settings/pricing');
      }
    },
    [currentUser.role, firebaseUser, notify]
  );

  const updateServiceItem = useCallback(
    async (
      serviceId: string,
      updates: Partial<
        Pick<
          ServiceItem,
          'name' | 'shortCode' | 'ratePerKg' | 'turnaroundHours' | 'active' | 'description'
        >
      >
    ) => {
      if (!firebaseUser || currentUser.role !== 'admin') {
        notify('Sign in as Admin to edit service rates.', 'error');
        return;
      }
      const existing = services.find((s) => s.id === serviceId);
      if (!existing) return;
      const merged: ServiceItem = {
        ...existing,
        ...updates,
        name: (updates.name ?? existing.name).trim().slice(0, 80) || existing.name,
        shortCode:
          (updates.shortCode ?? existing.shortCode).trim().toUpperCase().slice(0, 16) ||
          existing.shortCode,
        ratePerKg: Math.min(5000, Math.max(1, Number(updates.ratePerKg ?? existing.ratePerKg))),
        turnaroundHours: Math.min(
          168,
          Math.max(1, Number(updates.turnaroundHours ?? existing.turnaroundHours))
        ),
        description: (updates.description ?? existing.description).trim().slice(0, 300),
      };
      try {
        await setDoc(doc(db, 'services', sanitizeId(serviceId)), {
          id: sanitizeId(merged.id),
          name: merged.name,
          shortCode: merged.shortCode,
          ratePerKg: merged.ratePerKg,
          turnaroundHours: merged.turnaroundHours,
          description: merged.description,
          active: merged.active,
          updatedAt: serverTimestamp(),
        });
        setServices((prev) => prev.map((s) => (s.id === serviceId ? merged : s)));
        setCatalogSynced(true);
        notify(`Saved live rate for ${merged.name} in Firestore.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `services/${serviceId}`);
      }
    },
    [currentUser.role, firebaseUser, notify, services]
  );

  const deleteAddress = useCallback(
    async (addressId: string) => {
      if (!firebaseUser || !firebaseUser.emailVerified) return;
      const path = `users/${sanitizeId(firebaseUser.uid)}/addresses`;
      try {
        await deleteDoc(doc(db, path, addressId));
        notify('Address removed.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `${path}/${addressId}`);
      }
    },
    [firebaseUser, notify]
  );

  const setDefaultAddress = useCallback(
    async (addressId: string) => {
      if (!firebaseUser || !firebaseUser.emailVerified) return;
      const path = `users/${sanitizeId(firebaseUser.uid)}/addresses`;
      try {
        const batch = writeBatch(db);
        addresses.forEach((a) => {
          batch.update(doc(db, path, a.id), {
            isDefault: a.id === addressId,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
        notify('Default pickup address updated.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [addresses, firebaseUser, notify]
  );

  const addExpense = useCallback(
    async (input: {
      title: string;
      category: ExpenseCategory;
      amount: number;
      date: string;
      notes?: string;
    }) => {
      if (!firebaseUser || currentUser.role !== 'admin') {
        notify('Admin privileges required to record expenses.', 'error');
        return;
      }
      const id = sanitizeId(`exp-${Date.now()}`);
      try {
        await setDoc(doc(db, 'expenses', id), {
          title: input.title.trim().slice(0, 120),
          category: input.category,
          amount: Math.max(1, Math.round(input.amount)),
          date: input.date,
          notes: input.notes?.trim().slice(0, 240) || '',
          recordedBy: sanitizeId(firebaseUser.uid),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        notify(`Expense "${input.title.trim()}" recorded in Firestore.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `expenses/${id}`);
      }
    },
    [currentUser.role, firebaseUser, notify]
  );

  const addWorker = useCallback(
    async (input: {
      uid?: string;
      displayName: string;
      phone: string;
      roleTitle: string;
      zone: string;
    }) => {
      if (!firebaseUser || currentUser.role !== 'admin') {
        notify('Admin privileges required to add workers.', 'error');
        return;
      }
      const uid = sanitizeId(input.uid?.trim() || `worker-${Date.now()}`);
      try {
        await setDoc(doc(db, 'workers', uid), {
          uid,
          displayName: input.displayName.trim().slice(0, 100),
          phone: input.phone.trim().slice(0, 24),
          roleTitle: (input.roleTitle.trim() || 'Fabric Care Specialist').slice(0, 80),
          zone: (input.zone.trim() || 'Central Hub').slice(0, 100),
          active: true,
          assignedAt: serverTimestamp(),
        });
        notify(`${input.displayName.trim()} added to worker roster.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `workers/${uid}`);
      }
    },
    [currentUser.role, firebaseUser, notify]
  );

  const toggleWorkerStatus = useCallback(
    async (uid: string) => {
      if (!firebaseUser || currentUser.role !== 'admin') return;
      const target = workers.find((w) => w.uid === uid);
      if (!target) return;
      try {
        await updateDoc(doc(db, 'workers', uid), {
          active: !target.active,
        });
        notify(`${target.displayName} marked ${!target.active ? 'Active' : 'Off Duty'}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `workers/${uid}`);
      }
    },
    [currentUser.role, firebaseUser, notify, workers]
  );

  // Publishes all edited service rates & global pricing policy atomically to Firestore
  const publishFullRateCardToFirestore = useCallback(
    async (nextServices: ServiceItem[], nextPricing: PricingConfig) => {
      if (!firebaseUser || currentUser.role !== 'admin') {
        notify('Sign in as Admin to confirm and publish live pricing.', 'error');
        return;
      }
      const safePricing: PricingConfig = {
        basePickupFee: Math.max(0, Number(nextPricing.basePickupFee)),
        perKmFee: Math.max(0, Number(nextPricing.perKmFee)),
        maxRadiusKm: Math.min(10, Math.max(1, Number(nextPricing.maxRadiusKm))),
        minWeightKg: Math.max(0.5, Number(nextPricing.minWeightKg)),
        taxRatePercent: Math.min(30, Math.max(0, Number(nextPricing.taxRatePercent))),
        freeDeliveryMinAmount: Math.max(0, Number(nextPricing.freeDeliveryMinAmount)),
      };
      const sanitizedServices = nextServices.map((svc) => ({
        ...svc,
        id: sanitizeId(svc.id),
        name: svc.name.trim().slice(0, 80) || svc.id,
        shortCode: svc.shortCode.trim().toUpperCase().slice(0, 16) || 'SVC',
        ratePerKg: Math.min(5000, Math.max(1, Number(svc.ratePerKg))),
        turnaroundHours: Math.min(168, Math.max(1, Number(svc.turnaroundHours))),
        description: svc.description.trim().slice(0, 300),
      }));

      try {
        const batch = writeBatch(db);
        sanitizedServices.forEach((svc) => {
          batch.set(doc(db, 'services', svc.id), {
            id: svc.id,
            name: svc.name,
            shortCode: svc.shortCode,
            ratePerKg: svc.ratePerKg,
            turnaroundHours: svc.turnaroundHours,
            description: svc.description,
            active: svc.active,
            updatedAt: serverTimestamp(),
          });
        });
        batch.set(doc(db, 'settings', 'pricing'), {
          ...safePricing,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        setServices(sanitizedServices);
        setPricing(safePricing);
        setCatalogSynced(true);
        notify('Live Rate Card confirmed and published to Firestore.', 'gold');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'rate-card-publish');
      }
    },
    [currentUser.role, firebaseUser, notify]
  );

  // Publishes default service definitions + global pricing rules (no fake customers/orders)
  const publishDefaultCatalogToFirestore = useCallback(async () => {
    await publishFullRateCardToFirestore(services, pricing);
  }, [pricing, publishFullRateCardToFirestore, services]);

  const value = useMemo<AppContextValue>(
    () => ({
      activeRole,
      setActiveRole,
      customerScreen,
      setCustomerScreen,
      adminScreen,
      setAdminScreen,
      workerScreen,
      setWorkerScreen,
      selectedOrderId,
      setSelectedOrderId,
      preselectedServiceId,
      setPreselectedServiceId,
      activeWorkerUid,
      setActiveWorkerUid,
      authReady,
      firebaseUser,
      currentUser,
      authModalOpen,
      authModalTab,
      openAuthModal,
      closeAuthModal,
      signInWithGoogle,
      signOutUser,
      services,
      pricing,
      addresses,
      orders,
      customers,
      workers,
      expenses,
      payments,
      isSyncingFirestore,
      catalogSynced,
      toast,
      notify,
      clearToast,
      createOrder,
      rescheduleOrder,
      cancelOrder,
      assignWorkerToOrder,
      updateOrderStatus,
      submitActualWeight,
      markPaymentStatus,
      savePricingConfig,
      updateServiceItem,
      addAddress,
      deleteAddress,
      setDefaultAddress,
      addExpense,
      addWorker,
      toggleWorkerStatus,
      publishDefaultCatalogToFirestore,
      publishFullRateCardToFirestore,
    }),
    [
      activeRole,
      customerScreen,
      adminScreen,
      workerScreen,
      selectedOrderId,
      preselectedServiceId,
      activeWorkerUid,
      authReady,
      firebaseUser,
      currentUser,
      authModalOpen,
      authModalTab,
      openAuthModal,
      closeAuthModal,
      signInWithGoogle,
      signOutUser,
      services,
      pricing,
      addresses,
      orders,
      customers,
      workers,
      expenses,
      payments,
      isSyncingFirestore,
      catalogSynced,
      toast,
      notify,
      clearToast,
      createOrder,
      rescheduleOrder,
      cancelOrder,
      assignWorkerToOrder,
      updateOrderStatus,
      submitActualWeight,
      markPaymentStatus,
      savePricingConfig,
      updateServiceItem,
      addAddress,
      deleteAddress,
      setDefaultAddress,
      addExpense,
      addWorker,
      toggleWorkerStatus,
      publishDefaultCatalogToFirestore,
      publishFullRateCardToFirestore,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
