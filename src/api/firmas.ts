import { axiosClient } from "../shared/api/axiosClient";
import type { FirmasClient, FirmasGranularity, FirmasIndicators } from "../models/firmas.model";

/** Clientes de firmas que el usuario puede ver (filtro del dashboard). */
export async function getFirmasClients(): Promise<FirmasClient[]> {
  try {
    const res = await axiosClient.get("/firmas/clients");
    return res.data?.data ?? [];
  } catch (error) {
    console.error("❌ Error en getFirmasClients:", error);
    return [];
  }
}

export async function getFirmasIndicators(
  start_date: string,
  end_date: string,
  granularity: FirmasGranularity,
  clients: string[] = [],
): Promise<FirmasIndicators> {
  const res = await axiosClient.get("/firmas/indicators", {
    params: { start_date, end_date, granularity, ...(clients.length > 0 ? { clients } : {}) },
    // FastAPI espera ?clients=a&clients=b (sin corchetes)
    paramsSerializer: { indexes: null },
  });
  return res.data?.data;
}
