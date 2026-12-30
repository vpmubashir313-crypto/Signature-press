import type { PricingConfig, ServiceItem } from '../types';

export const HERO_IMAGE = '/src/assets/images/hero_signature_press_1798558139168.jpg';

// Demo default pricing policy shown strictly until Admin confirms & publishes live rates in Firestore.
export const DEFAULT_PRICING: PricingConfig = {
  basePickupFee: 30,
  perKmFee: 12,
  maxRadiusKm: 10,
  minWeightKg: 1.0,
  taxRatePercent: 5,
  freeDeliveryMinAmount: 1200,
};

// Demo default laundry service catalog shown until Admin confirms & publishes live rates in Firestore.
export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'wash',
    name: 'Wash',
    shortCode: 'WSH',
    ratePerKg: 75,
    turnaroundHours: 24,
    description:
      'Color-sorted gentle drum wash using pH-neutral detergents and soft RO water.',
    carePoints: [
      'Separate whites, darks, and delicates',
      'Cold & warm fabric-safe cycle options',
      'Anti-bacterial hygienic rinse finish',
    ],
    imageUrl: '/src/assets/images/service_wash_care_1798558139561.jpg',
    active: true,
  },
  {
    id: 'wash-fold',
    name: 'Wash + Fold',
    shortCode: 'WFD',
    ratePerKg: 95,
    turnaroundHours: 24,
    description:
      'Complete gentle wash followed by crisp drying, garment-type sorting, and breathable shelf-ready folding.',
    carePoints: [
      'Color-sorted wash & low-heat tumble drying',
      'Garment-type sorting and neat stacking',
      'Sealed dust-free cotton bundle wrap',
    ],
    imageUrl: '/src/assets/images/service_fold_stack_1798558139945.jpg',
    active: true,
  },
  {
    id: 'iron',
    name: 'Ironing',
    shortCode: 'IRN',
    ratePerKg: 65,
    turnaroundHours: 18,
    description:
      'Vacuum-table steam pressing for razor-sharp collars, cuffs, pleats, and formal drapes.',
    carePoints: [
      'High-pressure dry steam finishes',
      'Collar & cuff structural shaping',
      'Delivered folded or on cedar hangers',
    ],
    imageUrl: '/src/assets/images/service_steam_iron_1798558140625.jpg',
    active: true,
  },
  {
    id: 'wash-fold-iron',
    name: 'Wash + Fold + Iron',
    shortCode: 'WFI',
    ratePerKg: 125,
    turnaroundHours: 36,
    description:
      'Our flagship full laundry & fabric care treatment combining deep gentle washing, steam pressing, and crisp packing.',
    carePoints: [
      'Pre-wash spot inspection & treatment',
      'Full wash, vacuum steam press & crisp fold',
      'Priority quality inspection & garment cover',
    ],
    imageUrl: '/src/assets/images/service_full_package_1798558141495.jpg',
    active: true,
  },
  {
    id: 'fold',
    name: 'Fold Only',
    shortCode: 'FLD',
    ratePerKg: 45,
    turnaroundHours: 12,
    description:
      'Tailored boutique folding and size-matched stacking wrapped in breathable tissue paper for pre-washed laundry.',
    carePoints: [
      'Garment-type sorting (tops, trousers, knits)',
      'Shelf-ready crease-minimized folding',
      'Sealed dust-free bundle wrap',
    ],
    imageUrl: '/src/assets/images/service_fold_stack_1798558139945.jpg',
    active: true,
  },
];
