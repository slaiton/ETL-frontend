import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axiosClient } from "../../../shared/api/axiosClient";
import CertificateCancellation from "./CertificateCancellation";

vi.mock("../../../shared/api/axiosClient", () => ({
  axiosClient: { post: vi.fn() },
}));

describe("Búsqueda de certificados para anulación", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(cleanup);

  it.each([
    ["un fallo de red", () => vi.mocked(axiosClient.post).mockRejectedValueOnce(new Error("Fallo de red")), "Fallo de red"],
    ["una respuesta malformada", () => vi.mocked(axiosClient.post).mockResolvedValueOnce({ data: {} }), "La respuesta de búsqueda no contiene resultados válidos."],
  ])("informa %s y elimina los resultados anteriores", async (_case, failSearch, message) => {
    vi.mocked(axiosClient.post).mockResolvedValueOnce({
      data: {
        data: [{ waybill: "GUIDE-1", certificate_id: 123, factus_bill_consecutive: "MC456", status: "READY" }],
      },
    });
    failSearch();
    render(<CertificateCancellation />);

    fireEvent.change(screen.getByLabelText("Referencias"), { target: { value: "GUIDE-1" } });
    fireEvent.click(screen.getByRole("button", { name: /Buscar certificados/ }));
    await screen.findByRole("cell", { name: "GUIDE-1" });
    expect(screen.getByRole("button", { name: /Procesar anulación/ })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: /Buscar certificados/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.queryByRole("cell", { name: "GUIDE-1" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Procesar anulación/ })).toBeDisabled();
    expect(axiosClient.post).toHaveBeenCalledTimes(2);
  });
});
