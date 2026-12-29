import { axiosClient } from "../shared/api/axiosClient";

export interface PolicyDetail {
  policy_id: number;
  external_code: string | null;
  consecutive: number | string | null;
  status: string | null;
  taker_name?: string | null;
  insured_name?: string | null;
  beneficiary_name: string | null;
  intermediary_name?: string | null;
  customer_name?: string | null;
  product_type_name: string | null;
  start_at: string | null;
  end_at: string | null;
  coverage: unknown;
  synced_at: string | null;
}

export async function getPolicyDetails(signal?: AbortSignal): Promise<PolicyDetail[]> {
  const response = await axiosClient.get<{ data: unknown }>("/policies/details", {
    signal,
    suppressErrorNotification: true,
  });
  if (!Array.isArray(response.data?.data) || !response.data.data.every(
    (policy: unknown) => typeof policy === "object" && policy !== null && !Array.isArray(policy),
  )) {
    throw new Error("Respuesta de pólizas inválida");
  }
  return response.data.data as PolicyDetail[];
}
