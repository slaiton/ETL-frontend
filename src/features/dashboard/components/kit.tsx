/**
 * Componentes compartidos por los dashboards de cada proyecto (trayectos,
 * firmas…). Paleta, formato y estilos: chartTheme.ts.
 */
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
} from "chart.js";
import { ArrowRight } from "lucide-react";
import { C, ui } from "../../../shared/styles/ui";
import { st } from "./chartTheme";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Filler,
);

ChartJS.defaults.font.family = "'Segoe UI', system-ui, sans-serif";

export function Spinner({ size = 14 }: { size?: number }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        flexShrink: 0,
        display: "inline-block",
        border: `2px solid ${C.primaryTint2}`,
        borderTopColor: C.primary,
        animation: "spin 0.8s linear infinite",
      }}
    />
  );
}


/* ── Sub-componentes ──────────────────────────────── */

export function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <div style={{ margin: "28px 0 12px" }}>
      <h2 style={{ ...st.sectionTitle, margin: 0 }}>
        <span style={st.sectionBar} />
        {title}
      </h2>
      {hint && <p style={st.sectionHint}>{hint}</p>}
    </div>
  );
}

interface KpiProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
  tint: string;
  size?: "md" | "lg";
  action?: string;
  hint?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
}

export function Kpi({ label, value, icon, color, tint, size = "md", action, hint, onClick, style }: KpiProps) {
  const content = (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <span style={st.kpiLabel}>{label}</span>
        <span style={{ ...st.kpiIcon, color, background: tint }}>{icon}</span>
      </div>
      <div style={{ ...st.kpiValue, fontSize: size === "lg" ? 30 : 28 }}>{value}</div>
      {hint && <span style={st.kpiHint}>{hint}</span>}
      {action && (
        <span style={{ ...st.kpiAction, color }}>
          {action} <ArrowRight size={13} />
        </span>
      )}
    </>
  );

  const base: React.CSSProperties = {
    ...ui.card,
    ...st.kpi,
    borderTop: `3px solid ${color}`,
    ...style,
  };

  return onClick ? (
    <button type="button" onClick={onClick} style={{ ...base, ...st.kpiButton }}>
      {content}
    </button>
  ) : (
    <div style={base}>{content}</div>
  );
}

export function ChartCard({
  title, subtitle, height, style, children,
}: {
  title: string;
  subtitle?: string;
  height: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <div style={{ ...ui.card, padding: 20, minWidth: 0, ...style }}>
      <div style={{ marginBottom: 14 }}>
        <p style={st.chartTitle}>{title}</p>
        {subtitle && <p style={st.chartSubtitle}>{subtitle}</p>}
      </div>
      <div style={{ width: "100%", height, position: "relative" }}>{children}</div>
    </div>
  );
}

export function EmptyChart({ text }: { text: string }) {
  return (
    <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: C.faint, fontSize: 13 }}>
      {text}
    </div>
  );
}

