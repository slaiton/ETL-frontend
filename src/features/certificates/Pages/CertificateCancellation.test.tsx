import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCertificateCancellation } from "../hooks/useCertificateCancellation";
import CertificateCancellation from "./CertificateCancellation";

vi.mock("../hooks/useCertificateCancellation", () => ({
  useCertificateCancellation: vi.fn(),
}));

const search = vi.fn();
const process = vi.fn();
const certificates = [
  { waybill: "GUIDE-1", certificate_id: 123, factus_bill_consecutive: "MC456", status: "READY" },
  { waybill: "GUIDE-2", certificate_id: 124, factus_bill_consecutive: "MC456", status: "ALREADY_DECLINED" },
  { waybill: "GUIDE-3", certificate_id: 125, factus_bill_consecutive: "MC456", status: "READY" },
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useCertificateCancellation).mockReturnValue({ search, process });
  search.mockResolvedValue(certificates);
});

afterEach(cleanup);

describe("Anulación de certificados", () => {
  it.each(["waybill", "mc", "id"] as const)(
    "consulta y confirma la misma lista usando %s, mostrando cada resultado",
    async (searchBy) => {
      process.mockResolvedValue([
        { waybill: "GUIDE-1", certificate_id: 123, factus_bill_consecutive: "MC456", response: { ok: false, message: "Rechazado" } },
        { waybill: "GUIDE-2", certificate_id: 124, factus_bill_consecutive: "MC456", status: "ALREADY_DECLINED" },
      ]);
      render(<CertificateCancellation />);
      expect(screen.getByLabelText("Buscar por")).toHaveValue("waybill");
      fireEvent.change(screen.getByLabelText("Buscar por"), { target: { value: searchBy } });
      fireEvent.change(screen.getByLabelText("Referencias"), { target: { value: "  00123 \n\n MC456  " } });
      fireEvent.click(screen.getByRole("button", { name: /Buscar certificados/ }));

      await screen.findByText("GUIDE-1");
      expect(search).toHaveBeenCalledWith(["00123", "MC456"], searchBy);
      expect(screen.getAllByText("Listo para anular")).toHaveLength(2);
      expect(screen.getByText("Ya anulado")).toBeInTheDocument();
      expect(screen.getAllByText("MC456")).toHaveLength(3);

      fireEvent.click(screen.getByRole("button", { name: /Procesar anulación/ }));
      expect(screen.getByText("Confirme los certificados encontrados")).toBeInTheDocument();
      expect(process).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Confirmar anulación" }));
      await screen.findByText(/Rechazado/);
      expect(process).toHaveBeenCalledWith(["00123", "MC456"], searchBy);
      expect(screen.getByText(/Sin resultado; verifique/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Procesar anulación/ })).toBeDisabled();
    },
  );

  it("muestra errores por certificado y permite cancelar la confirmación", async () => {
    process.mockResolvedValue([
      { waybill: "GUIDE-1", certificate_id: 123, factus_bill_consecutive: "MC456", error: "Fallo remoto" },
      { waybill: "GUIDE-2", certificate_id: 124, factus_bill_consecutive: "MC456", status: "ALREADY_DECLINED" },
      { waybill: "GUIDE-3", certificate_id: 125, factus_bill_consecutive: "MC456", response: { ok: true } },
    ]);
    render(<CertificateCancellation />);
    fireEvent.change(screen.getByLabelText("Referencias"), { target: { value: "MC456" } });
    fireEvent.click(screen.getByRole("button", { name: /Buscar certificados/ }));
    await screen.findByText("GUIDE-1");
    fireEvent.click(screen.getByRole("button", { name: /Procesar anulación/ }));
    fireEvent.click(within(screen.getByRole("region", { name: "Confirmación de anulación" })).getByText("Cancelar"));
    expect(process).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Procesar anulación/ }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar anulación" }));
    expect(await screen.findByText(/Fallo remoto/)).toBeInTheDocument();
    expect(screen.getByText(/"ok": true/)).toBeInTheDocument();
  });

  it("invalida la búsqueda al modificar las referencias o el tipo", async () => {
    render(<CertificateCancellation />);
    fireEvent.change(screen.getByLabelText("Referencias"), { target: { value: "MC456" } });
    fireEvent.click(screen.getByRole("button", { name: /Buscar certificados/ }));
    await screen.findByText("GUIDE-1");
    fireEvent.click(screen.getByRole("button", { name: /Procesar anulación/ }));
    fireEvent.change(screen.getByLabelText("Buscar por"), { target: { value: "mc" } });
    expect(screen.queryByRole("region", { name: "Confirmación de anulación" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Procesar anulación/ })).toBeDisabled();
    expect(process).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Buscar certificados/ }));
    await screen.findByText("GUIDE-1");
    fireEvent.change(screen.getByLabelText("Referencias"), { target: { value: "OTRA" } });
    expect(screen.queryByText("GUIDE-1")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Procesar anulación/ })).toBeDisabled();
  });

  it("informa errores de procesamiento sin permitir un reintento sin consultar", async () => {
    process.mockRejectedValue(new Error("Fallo de red"));
    render(<CertificateCancellation />);
    fireEvent.change(screen.getByLabelText("Referencias"), { target: { value: "GUIDE-1" } });
    fireEvent.click(screen.getByRole("button", { name: /Buscar certificados/ }));
    await screen.findByText("GUIDE-1");
    fireEvent.click(screen.getByRole("button", { name: /Procesar anulación/ }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar anulación" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Fallo de red"));
    expect(screen.getByRole("button", { name: /Procesar anulación/ })).toBeDisabled();
  });
});
