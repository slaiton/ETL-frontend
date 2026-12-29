import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AxiosError } from "axios";
import { MemoryRouter } from "react-router-dom";
import { getPolicyDetails, type PolicyDetail } from "../../../api/policies";
import Sidebar from "../../../components/Layout/Sidebar";
import { AuthProvider } from "../../../shared/context/AuthContext";
import { PrivateRoute } from "../../../ui/PrivateRoute";
import Policies from "./Policies";

vi.mock("../../../api/policies", () => ({ getPolicyDetails: vi.fn() }));

const policies: PolicyDetail[] = [
  {
    policy_id: 1, external_code: "POL-001", consecutive: 1, status: "VENCIDA",
    beneficiary_name: "Empresa Uno", product_type_name: "Transporte",
    start_at: "2020-01-01T00:00:00", end_at: "2020-12-31T00:00:00",
    synced_at: "2026-12-29T14:00:00+00:00",
    coverage: [
      { typeId: 13, data: [
        { name: "Daños", category: "Civil", limit: 200000000 },
        { name: "Auxilio", category: "", limit: "2500000" },
        { name: null, category: null, limit: "A convenir" },
      ] },
      { typeId: 14, data: [{ name: "Daños", category: "Civil", limit: "1234.50" }] },
    ],
  },
  {
    policy_id: 2, external_code: "POL-002", consecutive: null, status: null,
    beneficiary_name: "Empresa Dos", product_type_name: null, start_at: null,
    end_at: null, synced_at: null, coverage: null,
  },
];

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  vi.mocked(getPolicyDetails).mockResolvedValue(policies);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function renderProtected(permission: string, project: boolean, client: boolean) {
  localStorage.setItem("auth_token", "token");
  localStorage.setItem("permissions", JSON.stringify([permission]));
  localStorage.setItem("projects", JSON.stringify(project ? [{ code: "trayectos", name: "Trayectos" }] : []));
  localStorage.setItem("user_profile", JSON.stringify({
    email: "usuario@example.test",
    client: client ? { id: 42, name: "Empresa Uno" } : null,
  }));
  render(
    <MemoryRouter initialEntries={["/policies"]}>
      <AuthProvider>
        <Sidebar open />
        <PrivateRoute module={["certificates_basic", "certificates"]}><Policies /></PrivateRoute>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("Pólizas y coberturas", () => {
  it.each(["certificates", "certificates_basic"])("autoriza %s con Trayectos y muestra los datos devueltos al usuario interno", async (permission) => {
    renderProtected(permission, true, false);
    expect(await screen.findByRole("link", { name: "Pólizas y coberturas" })).toHaveAttribute("href", "/policies");
    expect(await screen.findByText("Empresa Uno")).toBeInTheDocument();
    expect(screen.getByText("Empresa Dos")).toBeInTheDocument();
    expect(screen.getByText("VENCIDA")).toBeInTheDocument();
  });

  it("muestra para un cliente únicamente lo recibido, sin aplicar filtros de cliente", async () => {
    vi.mocked(getPolicyDetails).mockResolvedValue([policies[1]]);
    renderProtected("certificates_basic", true, true);
    expect(await screen.findByText("Empresa Dos")).toBeInTheDocument();
    expect(screen.queryByText("Empresa Uno", { selector: "dd" })).not.toBeInTheDocument();
    expect(vi.mocked(getPolicyDetails).mock.calls[0]).toHaveLength(1);
    expect(vi.mocked(getPolicyDetails).mock.calls[0][0]).toBeInstanceOf(AbortSignal);
  });

  it.each([
    ["certificates", false],
    ["reports", true],
  ])("deniega el acceso sin permiso o sin proyecto (%s, %s)", async (permission, project) => {
    renderProtected(permission, project, false);
    expect(await screen.findByText("Acceso denegado")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Pólizas y coberturas" })).not.toBeInTheDocument();
    expect(getPolicyDetails).not.toHaveBeenCalled();
  });

  it("conserva grupos, duplicados, límites y fechas calendario, incluso sin información", async () => {
    render(<Policies />);
    expect(await screen.findByText("31/12/2020")).toBeInTheDocument();
    expect(screen.getByText("01/01/2020")).toBeInTheDocument();
    const articles = screen.getAllByRole("article");
    const first = within(articles[0]);
    const summary = first.getByText("Ver coberturas");
    expect(summary).toHaveAccessibleName("Ver coberturas de la póliza POL-001");
    summary.focus();
    expect(summary).toHaveFocus();
    fireEvent.click(summary);
    expect(first.getByText("Grupo 1 · Tipo ID: 13")).toBeInTheDocument();
    expect(first.getByText("Grupo 2 · Tipo ID: 14")).toBeInTheDocument();
    expect(first.getByText(/200\.000\.000 \(original: 200000000\)/)).toBeInTheDocument();
    expect(first.getByText(/2\.500\.000 \(original: 2500000\)/)).toBeInTheDocument();
    expect(first.getByText(/1\.234,50 \(original: 1234\.50\)/)).toBeInTheDocument();
    expect(first.getByText(/A convenir/)).toBeInTheDocument();
    expect(first.getAllByText(/Daños — Categoría/)).toHaveLength(2);
    expect(first.getAllByText(/Sin información/).length).toBeGreaterThan(0);
    const second = within(articles[1]);
    expect(second.getAllByText("Sin fecha")).toHaveLength(3);
    fireEvent.click(second.getByText("Ver coberturas"));
    expect(second.getByText("Esta póliza no tiene coberturas disponibles")).toBeInTheDocument();
  });

  it("tolera estructuras inesperadas y distingue una búsqueda sin resultados", async () => {
    vi.mocked(getPolicyDetails).mockResolvedValue([{ ...policies[0], coverage: [{ data: null }, null] }]);
    render(<Policies />);
    fireEvent.click(await screen.findByText("Ver coberturas"));
    expect(screen.getByText("Esta póliza no tiene coberturas disponibles")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Buscar por empresa/), { target: { value: "inexistente" } });
    expect(screen.getByText("Ninguna póliza coincide con la búsqueda.")).toBeInTheDocument();
  });

  it("ordena por vencimiento y busca por tipo o estado", async () => {
    vi.mocked(getPolicyDetails).mockResolvedValue([
      policies[0],
      { ...policies[1], end_at: "2028-01-01", external_code: "POL-002" },
      { ...policies[1], policy_id: 3, external_code: "POL-003" },
    ]);
    render(<Policies />);
    await screen.findByText("Póliza: POL-001");
    fireEvent.change(screen.getByLabelText("Ordenar por vencimiento"), { target: { value: "descending" } });
    expect(screen.getAllByRole("article").map((article) => within(article).getByRole("heading", { level: 2 }).textContent))
      .toEqual(["Póliza: POL-002", "Póliza: POL-001", "Póliza: POL-003"]);
    fireEvent.change(screen.getByLabelText(/Buscar por empresa/), { target: { value: "transporte" } });
    expect(screen.getAllByRole("article")).toHaveLength(1);
  });

  it("distingue carga, lista vacía y error con reintento", async () => {
    let resolve: (value: PolicyDetail[]) => void = () => {};
    vi.mocked(getPolicyDetails).mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    render(<Policies />);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando pólizas");
    resolve([]);
    expect(await screen.findByText("No hay pólizas disponibles.")).toBeInTheDocument();
    vi.mocked(getPolicyDetails).mockRejectedValueOnce(new Error("detalle sensible"));
    fireEvent.click(screen.getByRole("button", { name: "Actualizar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible consultar");
    expect(screen.queryByText(/detalle sensible/)).not.toBeInTheDocument();
    vi.mocked(getPolicyDetails).mockResolvedValueOnce(policies);
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Empresa Uno")).toBeInTheDocument();
  });

  it("oculta los datos cuando el backend responde 403", async () => {
    render(<Policies />);
    expect(await screen.findByText("Empresa Uno")).toBeInTheDocument();
    vi.mocked(getPolicyDetails).mockRejectedValueOnce(new AxiosError("prohibido", undefined, undefined, undefined, {
      status: 403, statusText: "Forbidden", headers: {}, config: { headers: {} as never }, data: {},
    }));
    fireEvent.click(screen.getByRole("button", { name: "Actualizar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No tienes acceso");
    await waitFor(() => expect(screen.queryByText("Empresa Uno")).not.toBeInTheDocument());
  });
});
