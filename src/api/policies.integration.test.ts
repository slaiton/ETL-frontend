import { AxiosError, type AxiosAdapter } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axiosClient } from "../shared/api/axiosClient";
import { setupAuthInterceptor } from "../shared/api/authInterceptor";
import { setupInterceptors } from "../shared/api/interceptor";
import { notificationStore } from "../shared/api/notificationStore";
import { getPolicyDetails } from "./policies";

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

describe("integración HTTP de pólizas", () => {
  it("usa el bearer de la sesión y no envía filtros", async () => {
    localStorage.setItem("auth_token", "token-prueba");
    const adapter: AxiosAdapter = async (config) => {
      expect(config.url).toBe("/policies/details");
      expect(config.headers.Authorization).toBe("Bearer token-prueba");
      expect(config.params).toBeUndefined();
      return { data: { data: [] }, status: 200, statusText: "OK", headers: {}, config };
    };
    axiosClient.defaults.adapter = adapter;
    await expect(getPolicyDetails()).resolves.toEqual([]);
  });

  it.each([401, 403, 500])("propaga %i sin mostrar detalles técnicos y conserva el manejo de sesión", async (status) => {
    localStorage.setItem("auth_token", "token-prueba");
    vi.spyOn(console, "error").mockImplementation(() => {});
    axiosClient.defaults.adapter = async (config) => {
      throw new AxiosError("error", undefined, config, undefined, {
        data: { detail: "detalle técnico" }, status, statusText: "Error", headers: {}, config,
      });
    };
    await expect(getPolicyDetails()).rejects.toMatchObject({ response: { status } });
    expect(notificationStore.error).not.toHaveBeenCalled();
    expect(localStorage.getItem("auth_token")).toBe(status === 401 ? null : "token-prueba");
  });
});
