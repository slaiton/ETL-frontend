import { createContext, useContext, useEffect, useState } from "react";
import { authenticateUser } from "../../api/auth";
import type { ModuleKey } from "../../models/roles.model";
import { getHomePath } from "../../models/roles.model";
import {
  LEGACY_PROJECTS,
  MODULE_PROJECT,
  PROJECTS_STORAGE_KEY,
  type Project,
} from "../../models/projects.model";
import {
  USER_PROFILE_KEY,
  readStoredProfile,
  type UserProfile,
} from "../utils/userProfile";

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  roleId: number | null;
  permissions: ModuleKey[];
  homePage: string;
  user: UserProfile | null;
  /** Proyectos (plataformas de datos) a los que tiene acceso */
  projects: Project[];
  hasProject: (code: string) => boolean;
  /** Rol con el módulo Y, si el módulo es de un proyecto, acceso a ese proyecto.
   *  Con varios módulos basta con tener acceso a alguno */
  hasAccess: (module: ModuleKey | readonly ModuleKey[]) => boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

/** Proyectos guardados; una sesión iniciada antes de los proyectos ve solo trayectos */
function readStoredProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Project[];
  } catch {
    /* valor corrupto: se usa el acceso por defecto */
  }
  return LEGACY_PROJECTS;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [roleId, setRoleId] = useState<number | null>(null);
  const [permissions, setPermissions] = useState<ModuleKey[]>([]);
  const [homePage, setHomePage] = useState<string>("/home");
  const [user, setUser] = useState<UserProfile | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    const storedRole = localStorage.getItem("role_id");
    const storedPerms = localStorage.getItem("permissions");
    const storedHome = localStorage.getItem("home_page");

    setIsAuthenticated(!!token);
    setRoleId(storedRole ? Number(storedRole) : null);
    setPermissions(storedPerms ? (JSON.parse(storedPerms) as ModuleKey[]) : []);
    setHomePage(storedHome ?? "/home");
    setUser(token ? readStoredProfile() : null);
    setProjects(token ? readStoredProjects() : []);
    setIsLoading(false);
  }, []);

  const login = async (login: string, password: string) => {
    const result = await authenticateUser({ user: login, password }, true);

    if (!result.access_token) throw new Error("Respuesta inválida del servidor");

    const perms: ModuleKey[] = (result.permissions as ModuleKey[]) ?? [];
    const role = result.role_id ?? null;
    const homeKey = result.home_page ?? "home";
    const homePath = getHomePath(homeKey);
    // El backend envía el perfil; si es una versión anterior, se usa el login.
    const profile: UserProfile = result.user ?? { email: login };
    // Backend sin proyectos (versión anterior): mismo acceso que antes, solo trayectos
    const userProjects: Project[] = result.projects ?? LEGACY_PROJECTS;

    localStorage.setItem("auth_token", result.access_token);
    localStorage.setItem("user", login);
    localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
    if (role !== null) localStorage.setItem("role_id", String(role));
    localStorage.setItem("permissions", JSON.stringify(perms));
    localStorage.setItem("home_page", homePath);
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(userProjects));

    setIsAuthenticated(true);
    setRoleId(role);
    setPermissions(perms);
    setHomePage(homePath);
    setUser(profile);
    setProjects(userProjects);
  };

  const logout = () => {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user");
    localStorage.removeItem(USER_PROFILE_KEY);
    localStorage.removeItem("role_id");
    localStorage.removeItem("permissions");
    localStorage.removeItem("home_page");
    localStorage.removeItem(PROJECTS_STORAGE_KEY);
    setIsAuthenticated(false);
    setRoleId(null);
    setPermissions([]);
    setHomePage("/home");
    setUser(null);
    setProjects([]);
  };

  const hasProject = (code: string) => projects.some((p) => p.code === code);

  const canUse = (m: ModuleKey) => {
    const project = MODULE_PROJECT[m];
    return permissions.includes(m) && (!project || hasProject(project));
  };

  const hasAccess = (module: ModuleKey | readonly ModuleKey[]) =>
    typeof module === "string" ? canUse(module) : module.some(canUse);

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, roleId, permissions, homePage, user, projects, hasProject, hasAccess, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
};
