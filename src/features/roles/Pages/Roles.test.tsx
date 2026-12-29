import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRole, getRoles } from "../../../api/roles";
import type { Role } from "../../../models/roles.model";
import RolesPage from "./Roles";

vi.mock("../../../api/roles", () => ({
  getRoles: vi.fn(),
  createRole: vi.fn(),
  updateRole: vi.fn(),
  deleteRole: vi.fn(),
}));

const roles: Role[] = [
  { id: 1, name: "Administrador", permissions: ["certificates"], home_page: "home" },
  { id: 2, name: "Cliente", permissions: ["certificates_basic"], home_page: "home" },
  { id: 3, name: "Sin acceso", permissions: ["reports"], home_page: "home" },
];

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getRoles).mockResolvedValue(roles);
  vi.mocked(createRole).mockResolvedValue(roles[1]);
});

afterEach(cleanup);

describe("Pólizas en administración de roles", () => {
  it("muestra el acceso derivado para ambos permisos y explica el proyecto en la matriz", async () => {
    render(<RolesPage />);
    await screen.findByText("Administrador");
    expect(screen.getAllByText("Pólizas (requiere Trayectos)")).toHaveLength(2);
    fireEvent.click(screen.getByTitle("Matriz de permisos"));
    expect(screen.getByText(/Pólizas requiere el proyecto Trayectos/)).toBeInTheDocument();
    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("Con permiso")).toBeInTheDocument();
    expect(within(rows[2]).getByText("Con permiso")).toBeInTheDocument();
    expect(within(rows[3]).getByText("Sin permiso")).toBeInTheDocument();
  });

  it("explica el acceso al crear un rol y envía solo permisos existentes", async () => {
    render(<RolesPage />);
    await screen.findByText("Administrador");
    fireEvent.click(screen.getByRole("button", { name: /Nuevo rol/ }));
    expect(screen.getByText(/Pólizas requiere el proyecto Trayectos/)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Ej: Supervisor"), { target: { value: "Cliente nuevo" } });
    fireEvent.click(screen.getByRole("button", { name: "Certificados cliente" }));
    fireEvent.click(screen.getByRole("button", { name: "Crear rol" }));
    await waitFor(() => expect(createRole).toHaveBeenCalledWith({
      name: "Cliente nuevo",
      description: undefined,
      permissions: ["certificates_basic"],
      home_page: "home",
    }));
  });
});
