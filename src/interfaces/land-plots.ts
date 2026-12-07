import type { MultiPolygon, Polygon } from 'geojson';

export type LandPlotStatus =
  | 'OCCUPIED'
  | 'VACANT'
  | 'COMMUNAL'
  | 'IN_DISPUTE'
  | 'RESERVED';

export type LandPlotUsage =
  | 'RESIDENTIAL'
  | 'AGRICULTURAL'
  | 'COMMERCIAL'
  | 'COMMUNAL'
  | 'GREEN_AREA'
  | 'OTHER';

export type LandPlotPaymentStatus = 'UP_TO_DATE' | 'PENDING' | 'NO_OWNER';

export type LandPlotGeometry = Polygon | MultiPolygon;

export interface LandPlotNeighborhood {
  neighborhoodId: string;
  neighborhoodName: string;
  color: string | null;
}

export interface LandPlotPersonSummary {
  personId: string;
  firstName: string | null;
  lastName: string | null;
  identification: string | null;
  phoneNumber: string | null;
}

export interface LandPlotPendingFee {
  memberFeeId: string;
  status: string;
  amountDue: number;
  amountPaid: number;
  annualFee: {
    year: number;
    name: string;
  };
}

export interface LandPlotMemberSummary {
  memberId: string;
  houseNumber: string | null;
  status: boolean | null;
  personId: string;
  person: LandPlotPersonSummary | null;
  memberFees: LandPlotPendingFee[];
}

export interface LandPlot {
  plotId: string;
  code: string;
  name: string | null;
  addressReference: string | null;
  neighborhoodId: string | null;
  memberId: string | null;
  personId: string | null;
  status: LandPlotStatus;
  usageType: LandPlotUsage;
  geometry: LandPlotGeometry | null;
  areaM2: number | null;
  deedAreaM2: number | null;
  perimeterM: number | null;
  centroidLat: number | null;
  centroidLng: number | null;
  bboxMinLat: number | null;
  bboxMaxLat: number | null;
  bboxMinLng: number | null;
  bboxMaxLng: number | null;
  boundaryNorth: string | null;
  boundarySouth: string | null;
  boundaryEast: string | null;
  boundaryWest: string | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  neighborhood: LandPlotNeighborhood | null;
  member: LandPlotMemberSummary | null;
  person: LandPlotPersonSummary | null;
  createdByUser: { userId: string; username: string } | null;
  updatedByUser: { userId: string; username: string } | null;
  ownerName: string | null;
  pendingFeesCount: number;
  hasPendingFees: boolean;
  paymentStatus: LandPlotPaymentStatus;
}

export interface LandPlotFeatureProperties {
  plotId: string;
  code: string;
  name: string | null;
  status: LandPlotStatus;
  usageType: LandPlotUsage;
  areaM2: number | null;
  deedAreaM2: number | null;
  perimeterM: number | null;
  centroidLat: number | null;
  centroidLng: number | null;
  neighborhoodId: string | null;
  neighborhoodName: string | null;
  neighborhoodColor: string | null;
  memberId: string | null;
  personId: string | null;
  ownerName: string | null;
  pendingFeesCount: number;
  hasPendingFees: boolean;
  paymentStatus: LandPlotPaymentStatus;
}

export interface LandPlotFeature {
  type: 'Feature';
  id: string;
  geometry: LandPlotGeometry;
  properties: LandPlotFeatureProperties;
}

export interface LandPlotFeatureCollection {
  type: 'FeatureCollection';
  features: LandPlotFeature[];
}

export interface LandPlotListResponse {
  data: LandPlot[];
  total: number;
  limit: number;
  offset: number;
}

export interface LandPlotMutationResponse {
  plot: LandPlot;
  warnings: string[];
}

export interface LandPlotSummary {
  totalPlots: number;
  mappedPlots: number;
  unmappedPlots: number;
  totalAreaM2: number;
  totalAreaHectares: number;
  byStatus: Record<LandPlotStatus, number>;
  byNeighborhood: Array<{
    neighborhoodId: string | null;
    neighborhoodName: string;
    color: string | null;
    count: number;
    areaM2: number;
  }>;
}

export interface FilterLandPlotsParams {
  search?: string;
  neighborhoodId?: string;
  status?: LandPlotStatus;
  usageType?: LandPlotUsage;
  memberId?: string;
  hasGeometry?: boolean;
  paymentStatus?: LandPlotPaymentStatus;
  limit?: number;
  offset?: number;
}

export interface NextLandPlotCodeParams {
  neighborhoodId?: string;
  status?: LandPlotStatus;
  usageType?: LandPlotUsage;
}

export interface NextLandPlotCodeResponse {
  prefix: string;
  nextNumber: number;
  suggestedCode: string;
  suggestedName: string;
}

export interface CreateLandPlotPayload {
  code?: string;
  name?: string;
  addressReference?: string;
  neighborhoodId?: string;
  memberId?: string;
  personId?: string;
  status?: LandPlotStatus;
  usageType?: LandPlotUsage;
  deedAreaM2?: number;
  boundaryNorth?: string;
  boundarySouth?: string;
  boundaryEast?: string;
  boundaryWest?: string;
  notes?: string;
  geometry?: LandPlotGeometry;
}

export interface UpdateLandPlotPayload {
  code?: string;
  name?: string;
  addressReference?: string;
  neighborhoodId?: string | null;
  memberId?: string | null;
  personId?: string | null;
  status?: LandPlotStatus;
  usageType?: LandPlotUsage;
  deedAreaM2?: number | null;
  boundaryNorth?: string;
  boundarySouth?: string;
  boundaryEast?: string;
  boundaryWest?: string;
  notes?: string;
  geometry?: LandPlotGeometry | null;
}

export const LAND_PLOT_STATUS_META: Record<
  LandPlotStatus,
  { label: string; color: string; badgeClass: string }
> = {
  OCCUPIED: {
    label: 'Ocupado',
    color: '#10b981',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
  },
  VACANT: {
    label: 'Libre',
    color: '#94a3b8',
    badgeClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30'
  },
  COMMUNAL: {
    label: 'Comunal',
    color: '#3b82f6',
    badgeClass: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30'
  },
  IN_DISPUTE: {
    label: 'En disputa',
    color: '#ef4444',
    badgeClass: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30'
  },
  RESERVED: {
    label: 'Reservado',
    color: '#f59e0b',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
  }
};

export const LAND_PLOT_USAGE_LABELS: Record<LandPlotUsage, string> = {
  RESIDENTIAL: 'Residencial / Vivienda',
  AGRICULTURAL: 'Agrícola',
  COMMERCIAL: 'Comercial',
  COMMUNAL: 'Uso comunal',
  GREEN_AREA: 'Área verde / Parque',
  OTHER: 'Otro'
};

export const LAND_PLOT_PAYMENT_META: Record<
  LandPlotPaymentStatus,
  { label: string; color: string }
> = {
  UP_TO_DATE: { label: 'Cuotas al día', color: '#22c55e' },
  PENDING: { label: 'Cuotas pendientes', color: '#ef4444' },
  NO_OWNER: { label: 'Sin comunero asignado', color: '#94a3b8' }
};

export const OWNERLESS_PLOT_STATUSES: LandPlotStatus[] = ['VACANT', 'COMMUNAL'];

export const NEIGHBORHOOD_FALLBACK_COLORS = [
  '#0ea5e9',
  '#8b5cf6',
  '#ec4899',
  '#f97316',
  '#14b8a6',
  '#eab308',
  '#6366f1',
  '#84cc16',
  '#f43f5e',
  '#06b6d4'
];

export function getNeighborhoodDisplayColor(
  neighborhoodId: string | null,
  explicitColor?: string | null
): string {
  if (explicitColor) return explicitColor;
  if (!neighborhoodId) return '#94a3b8';
  let hash = 0;
  for (let i = 0; i < neighborhoodId.length; i++) {
    hash = (hash * 31 + neighborhoodId.charCodeAt(i)) >>> 0;
  }
  return NEIGHBORHOOD_FALLBACK_COLORS[hash % NEIGHBORHOOD_FALLBACK_COLORS.length];
}
