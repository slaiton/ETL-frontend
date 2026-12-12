import type { ModuleKey } from "./roles.model";

/**
 * Proyecto = plataforma de la que se ven datos (trayectos, firmas, …).
 * El rol decide QUÉ MÓDULOS ve el usuario; el proyecto, DE QUÉ PLATAFORMAS.
 * La lista la define el backend (tabla `projects`); aquí solo van las claves
 * que el frontend necesita conocer.
 */
export interface Project {
  code: string;
  name: string;
  description?: string | null;
}

export const PROJECT_TRAYECTOS = "trayectos";
export const PROJECT_FIRMAS = "firmas";

/** Módulos cuyos datos son de un proyecto. Los que no están son generales
 *  (inicio, usuarios, roles) o se reparten por pestañas (dashboard). */
export const MODULE_PROJECT: Partial<Record<ModuleKey, string>> = {
  reports: PROJECT_TRAYECTOS,
  certificates: PROJECT_TRAYECTOS,
  certificates_cancellation: PROJECT_TRAYECTOS,
  certificates_basic: PROJECT_TRAYECTOS,
  invoices: PROJECT_TRAYECTOS,
};

/** Proyectos que tienen pestaña en el dashboard, en orden */
export const DASHBOARD_PROJECTS = [PROJECT_TRAYECTOS, PROJECT_FIRMAS] as const;

/** Sesiones iniciadas antes de existir los proyectos: el backend les da solo trayectos */
export const LEGACY_PROJECTS: Project[] = [{ code: PROJECT_TRAYECTOS, name: "Trayectos" }];

export const PROJECTS_STORAGE_KEY = "projects";
