/**
 * Paleta de gráficas por tema, formato de valores y estilos de los dashboards.
 * (Separado de kit.tsx: un archivo de componentes solo debe exportar componentes.)
 */
import type { CSSProperties } from "react";
import { C, FONT_DISPLAY, ui } from "../../../shared/styles/ui";
import type { Theme } from "../../../shared/theme/theme";

/* Chart.js dibuja en canvas y no entiende var(--...): paleta propia por tema */
export const CHART: Record<Theme, {
  tick: string; grid: string; legend: string; surface: string;
  issued: string; issuedHover: string; cancelled: string; signed: string; pending: string;
  createdFill: string; signedFill: string;
  emission: string; emissionFill: string; notified: string; expired: string; rejected: string; failed: string;
}> = {
  light: {
    tick: "#64748B", grid: "#EEF2F7", legend: "#334155", surface: "#FFFFFF",
    issued: "#0087F6", issuedHover: "#005FF9", cancelled: "#F43F5E", signed: "#10B981", pending: "#E2E8F0",
    createdFill: "rgba(0,135,246,0.10)", signedFill: "rgba(16,185,129,0.10)",
    emission: "#7C3AED", emissionFill: "rgba(124,58,237,0.10)", notified: "#0087F6",
    expired: "#F59E0B", rejected: "#F43F5E", failed: "#94A3B8",
  },
  dark: {
    tick: "#94A3B8", grid: "#1C2740", legend: "#CBD5E1", surface: "#111A2E",
    issued: "#2E9BFF", issuedHover: "#66B5FF", cancelled: "#FB7185", signed: "#34D399", pending: "#26334F",
    createdFill: "rgba(46,155,255,0.16)", signedFill: "rgba(52,211,153,0.16)",
    emission: "#A78BFA", emissionFill: "rgba(167,139,250,0.16)", notified: "#2E9BFF",
    expired: "#FBBF24", rejected: "#FB7185", failed: "#64748B",
  },
};


/** Ejes y leyenda de las gráficas según el tema */
export function chartStyles(theme: Theme) {
  const P = CHART[theme];
  return {
    P,
    axisStyle: { ticks: { color: P.tick }, grid: { color: P.grid }, border: { display: false } },
    legendStyle: {
      position: "bottom" as const,
      labels: { color: P.legend, usePointStyle: true, pointStyle: "circle" as const, boxWidth: 8, padding: 16 },
    },
  };
}

/* ── Helpers ─────────────────────────────────────── */
export function fmtTime(d: Date) {
  return d.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function fmtNumber(val: number) {
  return Number(val ?? 0).toLocaleString("es-CO");
}

export function fmtCurrency(val: number) {
  return `$ ${Number(val ?? 0).toLocaleString("es-CO", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

/* ── Estilos ─────────────────────────────────────── */
export const st: Record<string, CSSProperties> = {
  live: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "6px 8px 6px 12px",
    borderRadius: 999,
    background: C.surface,
    border: `1px solid ${C.border}`,
  },
  liveDot: { width: 7, height: 7, borderRadius: "50%", background: C.success, display: "block", flexShrink: 0 },
  liveLabel: { fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: C.success },
  liveTime: { fontSize: 12, color: C.muted, fontVariantNumeric: "tabular-nums" },
  refreshBtn: {
    ...ui.btnIcon,
    width: 30,
    height: 30,
    minHeight: 30,
    borderRadius: 999,
    background: C.primaryTint,
    color: C.primaryStrong,
    border: "none",
  },

  toolbar: {
    display: "flex",
    flexWrap: "wrap",
    gap: 12,
    alignItems: "flex-end",
    padding: 16,
    marginBottom: 8,
  },
  field: { display: "flex", flexDirection: "column", gap: 6, flex: 1, minWidth: 150 },

  refreshOverlay: {
    position: "absolute",
    inset: 0,
    borderRadius: 16,
    background: C.veil,
    backdropFilter: "blur(1px)",
    zIndex: 10,
    pointerEvents: "none",
  },

  sectionTitle: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    margin: "28px 0 12px",
    fontFamily: FONT_DISPLAY,
    fontSize: 15,
    fontWeight: 700,
    color: C.ink,
  },
  sectionBar: { width: 4, height: 18, borderRadius: 4, background: C.gradient, display: "inline-block" },
  sectionHint: { margin: "4px 0 0 14px", fontSize: 12, color: C.muted },

  kpi: {
    padding: "16px 18px",
    display: "flex",
    flexDirection: "column",
    gap: 10,
    minWidth: 0,
    textAlign: "left",
    boxSizing: "border-box",
  },
  kpiButton: {
    cursor: "pointer",
    font: "inherit",
    color: "inherit",
    width: "100%",
  },
  kpiLabel: { fontSize: 13, fontWeight: 600, color: C.muted },
  kpiIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  kpiValue: {
    fontFamily: FONT_DISPLAY,
    fontWeight: 800,
    color: C.ink,
    lineHeight: 1.1,
    letterSpacing: "-0.01em",
    fontVariantNumeric: "tabular-nums",
    overflowWrap: "anywhere",
  },
  kpiAction: { display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 700 },
  kpiHint: { fontSize: 12, color: C.muted, lineHeight: 1.4 },

  chartTitle: { margin: 0, fontFamily: FONT_DISPLAY, fontSize: 14, fontWeight: 700, color: C.ink },
  chartSubtitle: { margin: "2px 0 0", fontSize: 12, color: C.muted },
};
