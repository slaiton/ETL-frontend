import { axiosClient } from "../shared/api/axiosClient";

export type CancellationSearchBy = "waybill" | "mc" | "id";

export interface CancellationCertificate {
  waybill: string | null;
  certificate_id: number;
  factus_bill_consecutive: string | null;
  status: string;
}

export interface CancellationProcessResult {
  waybill: string | null;
  certificate_id: number;
  factus_bill_consecutive: string | null;
  status?: string;
  response?: unknown;
  error?: unknown;
}

interface CancellationResponse<T> {
  data: T[];
}

export const searchCertificatesForCancellation = async (
  references: string[],
  searchBy: CancellationSearchBy,
) => {
  const response = await axiosClient.post<CancellationResponse<CancellationCertificate>>(
    "/certificates/cancellation/search",
    references,
    { params: { search_by: searchBy } },
  );

  if (!Array.isArray(response.data?.data)) {
    throw new Error("La respuesta de búsqueda no contiene resultados válidos.");
  }
  return response.data.data;
};

export const processCertificatesCancellation = async (
  references: string[],
  searchBy: CancellationSearchBy,
) => {
  const response = await axiosClient.post<CancellationResponse<CancellationProcessResult>>(
    "/certificates/cancellation/process",
    references,
    { params: { search_by: searchBy } },
  );

  if (!Array.isArray(response.data?.data)) {
    throw new Error("La respuesta de anulación no contiene resultados válidos.");
  }
  return response.data.data;
};