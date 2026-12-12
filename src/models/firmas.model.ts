/** Indicadores de firmas electrónicas (GET /firmas/indicators). Ver firmas_service.py */

export type FirmasGranularity = "day" | "week" | "month";

export type FirmasStatus =
  | "firmado"
  | "notificado"
  | "pendiente"
  | "vencido"
  | "rechazado"
  | "notificacion_fallida";

export interface FirmasClient {
  /** Documento normalizado (NIT sin dígito de verificación) */
  document: string;
  name: string | null;
  active: boolean | null;
}

export interface FirmasKpis {
  /** Solicitudes creadas en el periodo */
  requests_created: number;
  /** Envíos de invitación en el periodo (cada reenvío cuenta) */
  emissions: number;
  /** Firmas realizadas en el periodo (incluye refirmas) */
  signatures: number;
  /** Solicitudes cuya primera firma cae en el periodo */
  requests_signed: number;
  /** % de las creadas en el periodo que ya están firmadas */
  conversion_rate: number | null;
  /** Envíos hasta la primera firma (promedio de las firmadas en el periodo) */
  emissions_per_signed: number | null;
  median_hours_to_sign: number | null;
  avg_hours_to_sign: number | null;
  /** Personas distintas que recibieron al menos un envío */
  signers_notified: number;
  /** Firmantes que aparecen por primera vez para cada cliente */
  new_signers: number;
}

export interface FirmasTrendPoint {
  date: string;
  requests_created: number;
  emissions: number;
  signatures: number;
  new_signers: number;
}

export interface FirmasClientRow {
  document: string;
  name: string | null;
  requests_created: number;
  emissions: number;
  signatures: number;
  requests_signed: number;
  new_signers: number;
  emissions_per_signed: number | null;
  conversion_rate: number | null;
}

export interface FirmasIndicators {
  period: { start_date: string; end_date: string; granularity: FirmasGranularity };
  /** Usuario con cliente asignado: nombre del cliente */
  client: { name: string | null } | null;
  /** Última carga completa del ETL de firmas */
  updated_at: string | null;
  kpis: FirmasKpis;
  status: { status: FirmasStatus; total: number }[];
  trend: FirmasTrendPoint[];
  by_client: FirmasClientRow[];
  /** Envíos que necesitó cada solicitud firmada (4 = 4 o más) */
  emissions_to_sign: { emissions: number; total: number }[];
}
