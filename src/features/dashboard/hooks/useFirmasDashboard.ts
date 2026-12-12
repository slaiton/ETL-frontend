import { useEffect, useState } from "react";
import { getFirmasClients, getFirmasIndicators } from "../../../api/firmas";
import type { FirmasClient, FirmasGranularity, FirmasIndicators } from "../../../models/firmas.model";

/** Fecha local (no UTC: en Colombia, después de las 7 p. m. toISOString ya da "mañana") */
const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = toISO(new Date());
const firstDayOfMonth = (() => {
  const d = new Date();
  d.setDate(1);
  return toISO(d);
})();

export function useFirmasDashboard() {
  const [data, setData] = useState<FirmasIndicators | null>(null);
  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(today);
  const [granularity, setGranularity] = useState<FirmasGranularity>("day");
  /** Documentos de cliente seleccionados; vacío = todos */
  const [clients, setClients] = useState<string[]>([]);
  const [clientOptions, setClientOptions] = useState<FirmasClient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getFirmasClients().then(setClientOptions);
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      setData(await getFirmasIndicators(startDate, endDate, granularity, clients));
    } catch (err) {
      const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "No se pudieron cargar los indicadores de firmas");
    } finally {
      setLoading(false);
    }
  };

  return {
    data, error, loading, fetchData,
    startDate, setStartDate, endDate, setEndDate,
    granularity, setGranularity,
    clients, setClients, clientOptions,
  };
}
