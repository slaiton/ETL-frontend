import { beforeEach, describe, expect, it, vi } from "vitest";
import { axiosClient } from "../shared/api/axiosClient";
import { getPolicyDetails } from "./policies";

vi.mock("../shared/api/axiosClient", () => ({ axiosClient: { get: vi.fn() } }));

describe("consulta de detalles de pólizas", () => {
  beforeEach(() => vi.resetAllMocks());

  it("consulta sin parámetros de cliente o paginación", async () => {
    vi.mocked(axiosClient.get).mockResolvedValueOnce({ data: { data: [] } });
    const signal = new AbortController().signal;
    await expect(getPolicyDetails(signal)).resolves.toEqual([]);
    expect(axiosClient.get).toHaveBeenCalledWith("/policies/details", { signal, suppressErrorNotification: true });
  });

  it("rechaza respuestas inválidas y propaga errores", async () => {
    vi.mocked(axiosClient.get).mockResolvedValueOnce({ data: { data: null } });
    await expect(getPolicyDetails()).rejects.toThrow();
    vi.mocked(axiosClient.get).mockRejectedValueOnce(new Error("falló"));
    await expect(getPolicyDetails()).rejects.toThrow("falló");
  });
});
