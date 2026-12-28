import { beforeEach, describe, expect, it, vi } from "vitest";
import { axiosClient } from "../shared/api/axiosClient";
import {
  processCertificatesCancellation,
  searchCertificatesForCancellation,
  type CancellationSearchBy,
} from "./cancellation";

vi.mock("../shared/api/axiosClient", () => ({
  axiosClient: { post: vi.fn() },
}));

describe("API de anulación", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each<CancellationSearchBy>(["waybill", "mc", "id"])(
    "envía la lista y el tipo %s a búsqueda y procesamiento",
    async (searchBy) => {
      vi.mocked(axiosClient.post).mockResolvedValue({ data: { data: [] } });
      const references = ["00123", "MC456"];

      await searchCertificatesForCancellation(references, searchBy);
      await processCertificatesCancellation(references, searchBy);

      expect(axiosClient.post).toHaveBeenNthCalledWith(
        1, "/certificates/cancellation/search", references, { params: { search_by: searchBy } },
      );
      expect(axiosClient.post).toHaveBeenNthCalledWith(
        2, "/certificates/cancellation/process", references, { params: { search_by: searchBy } },
      );
    },
  );

  it("rechaza respuestas sin lista de resultados", async () => {
    vi.mocked(axiosClient.post).mockResolvedValue({ data: {} });
    await expect(searchCertificatesForCancellation(["1"], "id")).rejects.toThrow("resultados válidos");
    await expect(processCertificatesCancellation(["1"], "id")).rejects.toThrow("resultados válidos");
  });
});
