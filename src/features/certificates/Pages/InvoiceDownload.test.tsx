import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { getCertificateInvoicePdf, getPolicyOptions } from "../../../api/certificates";
import type { Certificate } from "../../../models/certificates.model";
import { useCertificates } from "../hooks/useCertificates";
import Certificates from "./Certificates";
import CertificatesBasic from "./CertificatesBasic";

vi.mock("../hooks/useCertificates", () => ({ useCertificates: vi.fn() }));
vi.mock("../../../shared/context/AuthContext", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("../../../api/certificates", () => ({
  getAllCertificates: vi.fn(),
  getPolicyOptions: vi.fn(),
  getCertificateInvoicePdf: vi.fn(),
  refreshCertificates: vi.fn(),
}));

const rows: Certificate[] = [
  {
    id: 101, consecutive: "CERT-101", factus_bill_consecutive: "FACT-42", waybill: "WB-101",
    plaque: null, policy_id: 1, start_at: "", end_at: "", customer_id: 1, bill_url: null,
    billing_price: "", created_at: "", deleted_at: null, is_cancelled: false,
  },
  {
    id: 102, consecutive: "CERT-102", factus_bill_consecutive: "FACT-42", waybill: "WB-102",
    plaque: null, policy_id: 2, start_at: "", end_at: "", customer_id: 1, bill_url: null,
    billing_price: "", created_at: "", deleted_at: null, is_cancelled: true,
  },
  {
    id: 103, consecutive: "CERT-103", factus_bill_consecutive: "  ", waybill: "WB-103",
    plaque: null, policy_id: 3, start_at: "", end_at: "", customer_id: 1, bill_url: null,
    billing_price: "", created_at: "", deleted_at: null, is_cancelled: false,
  },
];

const createUrlDescriptor = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
const revokeUrlDescriptor = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useCertificates).mockReturnValue({
    data: rows, total: rows.length, totalPages: 1, loading: false, fetchData: vi.fn(),
  });
  vi.mocked(getPolicyOptions).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  if (createUrlDescriptor) Object.defineProperty(URL, "createObjectURL", createUrlDescriptor);
  else Reflect.deleteProperty(URL, "createObjectURL");
  if (revokeUrlDescriptor) Object.defineProperty(URL, "revokeObjectURL", revokeUrlDescriptor);
  else Reflect.deleteProperty(URL, "revokeObjectURL");
});

const views = [
  ["general", Certificates],
  ["cliente", CertificatesBasic],
] as const;

function renderView(Component: typeof Certificates) {
  render(<MemoryRouter><Component /></MemoryRouter>);
}

describe.each(views)("Descarga de factura en certificados %s", (_name, Component) => {
  it("muestra la acción solo con consecutivo y descarga el PDF usando el ID de la fila", async () => {
    let resolvePdf: (pdf: Blob) => void = () => {};
    vi.mocked(getCertificateInvoicePdf).mockReturnValue(new Promise((resolve) => { resolvePdf = resolve; }));
    const pdf = new Blob(["%PDF-1.7"], { type: "application/pdf" });
    const createUrl = vi.fn(() => "blob:invoice");
    const revokeUrl = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createUrl });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeUrl });
    const clickLink = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe("factura-certificado-101.pdf");
      expect(this.href).toBe("blob:invoice");
    });
    renderView(Component);
    const first = screen.getByRole("button", { name: "Descargar factura del certificado 101" });
    const second = screen.getByRole("button", { name: "Descargar factura del certificado 102" });
    expect(screen.queryByRole("button", { name: "Descargar factura del certificado 103" })).not.toBeInTheDocument();
    expect(second).toBeEnabled();
    fireEvent.click(first);
    expect(getCertificateInvoicePdf).toHaveBeenCalledWith(101);
    expect(first).toBeDisabled();
    expect(first).toHaveTextContent("Descargando...");
    expect(second).toBeEnabled();
    vi.useFakeTimers();
    await act(async () => { resolvePdf(pdf); });
    expect(createUrl).toHaveBeenCalledWith(pdf);
    expect(clickLink).toHaveBeenCalledOnce();
    expect(screen.getByText("Descarga iniciada.")).toBeInTheDocument();
    expect(first).toBeEnabled();
    act(() => vi.advanceTimersByTime(1000));
    expect(revokeUrl).toHaveBeenCalledWith("blob:invoice");
  });

  it.each([
    [404, "Factura no disponible para este certificado."],
    [502, "Factus no está disponible. Intenta nuevamente."],
    [504, "Factus tardó demasiado en responder. Intenta nuevamente."],
    [500, "No fue posible descargar la factura. Intenta nuevamente."],
  ])("informa %i en la fila sin bloquear el resto", async (status, message) => {
    vi.mocked(getCertificateInvoicePdf).mockRejectedValue(new AxiosError("detalle técnico", undefined, undefined, undefined, {
      status, statusText: "Error", data: {}, headers: {}, config: { headers: new AxiosHeaders() },
    }));
    renderView(Component);
    const first = screen.getByRole("button", { name: "Descargar factura del certificado 101" });
    fireEvent.click(first);
    const row = first.closest("tr");
    if (!row) throw new Error("No se encontró la fila");
    expect(await within(row).findByRole("alert")).toHaveTextContent(message);
    expect(screen.queryByText(/detalle técnico/)).not.toBeInTheDocument();
    expect(first).toBeEnabled();
    expect(screen.getByRole("button", { name: "Descargar factura del certificado 102" })).toBeEnabled();
    expect(screen.getByText("CERT-103")).toBeInTheDocument();
  });

  it("permite reintentar después de un error de red", async () => {
    vi.mocked(getCertificateInvoicePdf)
      .mockRejectedValueOnce(new Error("red"))
      .mockImplementationOnce(() => new Promise<Blob>(() => {}));
    renderView(Component);
    const button = screen.getByRole("button", { name: "Descargar factura del certificado 101" });
    fireEvent.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible descargar");
    fireEvent.click(button);
    await waitFor(() => expect(getCertificateInvoicePdf).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
