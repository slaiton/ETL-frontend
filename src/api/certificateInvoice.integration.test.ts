import { AxiosError, type AxiosAdapter } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axiosClient } from "../shared/api/axiosClient";
import { setupAuthInterceptor } from "../shared/api/authInterceptor";
import { setupInterceptors } from "../shared/api/interceptor";
import { notificationStore } from "../shared/api/notificationStore";
import { getCertificateInvoicePdf } from "./certificates";

vi.mock("../shared/api/notificationStore", () => ({
  notificationStore: { error: vi.fn(), success: vi.fn() },
}));

setupAuthInterceptor();
setupInterceptors();
const originalAdapter = axiosClient.defaults.adapter;

afterEach(() => {
  axiosClient.defaults.adapter = originalAdapter;
  localStorage.clear();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("PDF de factura: integración HTTP", () => {
  it("solicita un PDF binario por ID con el bearer y sin filtros de cliente", async () => {
    localStorage.setItem("auth_token", "token-prueba");
    const pdf = new Blob(["%PDF-1.7"], { type: "application/pdf" });
    const adapter: AxiosAdapter = async (config) => {
      expect(config.url).toBe("/certificates/42/invoice/pdf");
      expect(config.responseType).toBe("blob");
      expect(config.headers.Authorization).toBe("Bearer token-prueba");
      expect(config.params).toBeUndefined();
      return { data: pdf, status: 200, statusText: "OK", headers: {}, config };
    };
    axiosClient.defaults.adapter = adapter;
    await expect(getCertificateInvoicePdf(42)).resolves.toBe(pdf);
  });

  it.each([401, 404, 502, 504])("propaga %i y conserva el manejo de sesión sin exponer errores globales", async (status) => {
    localStorage.setItem("auth_token", "token-prueba");
    vi.spyOn(console, "error").mockImplementation(() => {});
    axiosClient.defaults.adapter = async (config) => {
      throw new AxiosError("error", undefined, config, undefined, {
        data: new Blob(["detalle técnico"]), status, statusText: "Error", headers: {}, config,
      });
    };
    await expect(getCertificateInvoicePdf(42)).rejects.toMatchObject({ response: { status } });
    expect(notificationStore.error).not.toHaveBeenCalled();
    expect(localStorage.getItem("auth_token")).toBe(status === 401 ? null : "token-prueba");
  });

  it("rechaza respuestas vacías", async () => {
    axiosClient.defaults.adapter = async (config) => ({
      data: new Blob([]), status: 200, statusText: "OK", headers: {}, config,
    });
    await expect(getCertificateInvoicePdf(42)).rejects.toThrow("Respuesta de factura inválida");
  });

  it("acepta un PDF con tipo binario genérico", async () => {
    const pdf = new Blob(["%PDF-1.7"], { type: "application/x-download" });
    axiosClient.defaults.adapter = async (config) => ({
      data: pdf, status: 200, statusText: "OK", headers: {}, config,
    });
    await expect(getCertificateInvoicePdf(42)).resolves.toBe(pdf);
  });

  it("rechaza una respuesta que no es un PDF", async () => {
    axiosClient.defaults.adapter = async (config) => ({
      data: new Blob(['{"error":"error"}'], { type: "application/json" }),
      status: 200, statusText: "OK", headers: {}, config,
    });
    await expect(getCertificateInvoicePdf(42)).rejects.toThrow("Respuesta de factura inválida");
  });
});
