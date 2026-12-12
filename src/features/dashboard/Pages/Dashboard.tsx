import { useSearchParams } from "react-router-dom";
import { LayoutDashboard, PenLine, Route } from "lucide-react";
import type { ReactNode } from "react";
import { useAuth } from "../../../shared/context/AuthContext";
import PageHeader from "../../../components/ui/PageHeader";
import { C, FONT_DISPLAY, ui } from "../../../shared/styles/ui";
import { DASHBOARD_PROJECTS, PROJECT_FIRMAS, PROJECT_TRAYECTOS } from "../../../models/projects.model";
import TrayectosDashboard from "./TrayectosDashboard";
import FirmasDashboard from "./FirmasDashboard";

const ICONS: Record<string, ReactNode> = {
  [PROJECT_TRAYECTOS]: <Route size={16} />,
  [PROJECT_FIRMAS]: <PenLine size={16} />,
};

/**
 * Dashboard por proyecto: una pestaña por cada proyecto al que el usuario tiene
 * acceso (?proyecto=firmas). Con un solo proyecto no se muestran pestañas.
 */
export default function Dashboard() {
  const { projects, hasProject } = useAuth();
  const [params, setParams] = useSearchParams();

  const available = DASHBOARD_PROJECTS.filter((code) => hasProject(code));
  const requested = params.get("proyecto");
  const active = available.find((code) => code === requested) ?? available[0];

  if (!active) {
    return (
      <div className="app-page" style={ui.page}>
        <div style={{ maxWidth: 1600, margin: "0 auto" }}>
          <PageHeader icon={<LayoutDashboard size={20} />} title="Dashboard" subtitle="Sin proyectos asignados" />
          <div style={{ ...ui.card, padding: 40, textAlign: "center", color: C.muted, fontSize: 14 }}>
            No tienes acceso a ningún proyecto con indicadores. Pide a un administrador que te asigne uno.
          </div>
        </div>
      </div>
    );
  }

  const tabs =
    available.length > 1 ? (
      <div role="tablist" aria-label="Proyecto" style={sx.tabs}>
        {available.map((code) => {
          const selected = code === active;
          return (
            <button
              key={code}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setParams({ proyecto: code }, { replace: true })}
              style={{ ...sx.tab, ...(selected ? sx.tabActive : {}) }}
            >
              {ICONS[code]}
              {projects.find((p) => p.code === code)?.name ?? code}
            </button>
          );
        })}
      </div>
    ) : null;

  // key: cada pestaña monta su propio dashboard (filtros y refresco independientes)
  return active === PROJECT_FIRMAS
    ? <FirmasDashboard key={active} tabs={tabs} />
    : <TrayectosDashboard key={active} tabs={tabs} />;
}

const sx: Record<string, React.CSSProperties> = {
  tabs: {
    display: "flex",
    flexWrap: "wrap",
    gap: 4,
    padding: 4,
    marginBottom: 12,
    width: "fit-content",
    maxWidth: "100%",
    background: C.surface,
    border: `1px solid ${C.border}`,
    borderRadius: 12,
  },
  tab: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 16px",
    border: "none",
    borderRadius: 9,
    background: "transparent",
    color: C.muted,
    fontFamily: FONT_DISPLAY,
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  },
  tabActive: {
    background: C.primaryTint,
    color: C.primaryStrong,
    boxShadow: `inset 0 0 0 1px ${C.primaryTint2}`,
  },
};
