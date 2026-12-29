import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../../../shared/context/AuthContext";
import { POLICIES_ACCESS_MODULES } from "../../../models/roles.model";
import { PrivateRoute } from "../../../ui/PrivateRoute";
import Home from "./Home";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function renderHome(permission: string, project: boolean) {
  localStorage.setItem("auth_token", "token");
  localStorage.setItem("permissions", JSON.stringify([permission]));
  localStorage.setItem("projects", JSON.stringify(project ? [{ code: "trayectos", name: "Trayectos" }] : []));
  localStorage.setItem("user_profile", JSON.stringify({ email: "usuario@example.test" }));
  render(
    <MemoryRouter initialEntries={["/home"]}>
      <AuthProvider>
        <Routes>
          <Route path="/home" element={<Home />} />
          <Route path="/policies" element={<PrivateRoute module={POLICIES_ACCESS_MODULES}><h1>Vista de pólizas</h1></PrivateRoute>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("Acceso rápido a pólizas", () => {
  it.each(["certificates", "certificates_basic"])("muestra el ícono y navega con el permiso %s", async (permission) => {
    renderHome(permission, true);
    const shortcut = await screen.findByRole("link", { name: "Pólizas" });
    expect(shortcut).toHaveAttribute("href", "/policies");
    expect(shortcut.querySelector("svg")).toBeInTheDocument();
    fireEvent.click(shortcut);
    expect(screen.getByRole("heading", { name: "Vista de pólizas" })).toBeInTheDocument();
  });

  it.each([
    ["certificates", false],
    ["certificates_basic", false],
    ["reports", true],
  ])("oculta el acceso sin permiso o sin Trayectos (%s, %s)", async (permission, project) => {
    renderHome(permission, project);
    await waitFor(() => expect(screen.getByText(/Usuario/)).toBeInTheDocument());
    expect(screen.queryByRole("link", { name: "Pólizas" })).not.toBeInTheDocument();
  });
});
