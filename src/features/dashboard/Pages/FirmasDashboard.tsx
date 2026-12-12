import { Bar, Doughnut, Line } from "react-chartjs-2";
import type { ChartOptions } from "chart.js";
import {
  LayoutDashboard, FilePlus2, Send, PenLine, Percent, Repeat, Timer, Users, UserPlus, RefreshCw, Database,
} from "lucide-react";
import { useMemo } from "react";
import { useFirmasDashboard } from "../hooks/useFirmasDashboard";
import { useAuth } from "../../../shared/context/AuthContext";
import { useWindowSize } from "../../../hooks/useWindowSize";
import { useAutoRefresh } from "../../../hooks/useAutoRefresh";
import PageHeader from "../../../components/ui/PageHeader";
import MultiSelect from "../../../components/ui/MultiSelect";
import { C, ui } from "../../../shared/styles/ui";
import { useTheme } from "../../../shared/theme/theme";
import type { FirmasStatus } from "../../../models/firmas.model";
import { ChartCard, EmptyChart, Kpi, SectionTitle, Spinner } from "../components/kit";
import { chartStyles, fmtNumber, st } from "../components/chartTheme";

/* Los datos de firmas llegan por el ETL (cada hora): basta refrescar cada 5 min */
const REFRESH_INTERVAL = 300;

/* ── Formato ─────────────────────────────────────── */
const fmtPct = (v: number | null) => (v == null ? "—" : `${v.toLocaleString("es-CO", { maximumFractionDigits: 1 })} %`);
const fmtDec = (v: number | null) => (v == null ? "—" : v.toLocaleString("es-CO", { maximumFractionDigits: 2 }));

function fmtHours(h: number | null): string {
  if (h == null) return "—";
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`;
  if (h < 48) return `${h.toLocaleString("es-CO", { maximumFractionDigits: 1 })} h`;
  return `${(h / 24).toLocaleString("es-CO", { maximumFractionDigits: 1 })} días`;
}

function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString("es-CO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

function fmtTrendLabel(date: string, granularity: string) {
  const d = new Date(`${date}T00:00:00`);
  if (granularity === "month") return d.toLocaleDateString("es-CO", { month: "short", year: "numeric" });
  return d.toLocaleDateString("es-CO", { day: "2-digit", month: "short" });
}

const STATUS_LABEL: Record<FirmasStatus, string> = {
  firmado: "Firmadas",
  notificado: "Enviadas sin firmar",
  pendiente: "Pendientes de envío",
  vencido: "Vencidas",
  rechazado: "Rechazadas",
  notificacion_fallida: "Envío fallido",
};

/* ── Dashboard de firmas electrónicas ────────────── */
export default function FirmasDashboard({ tabs }: { tabs?: React.ReactNode }) {
  const { isMobile } = useWindowSize();
  const { user } = useAuth();
  const { theme } = useTheme();
  const { P, axisStyle, legendStyle } = chartStyles(theme);
  const {
    data, error, loading, fetchData,
    startDate, setStartDate, endDate, setEndDate,
    granularity, setGranularity,
    clients, setClients, clientOptions,
  } = useFirmasDashboard();
  const { lastUpdated, isRefreshing, manualRefresh } = useAutoRefresh(fetchData, REFRESH_INTERVAL);

  /* Usuario con cliente: el backend ya limita los datos a su cliente */
  const clientName = data?.client?.name ?? user?.client?.name ?? null;
  const isClientView = Boolean(data?.client || user?.client);

  const clientItems = useMemo(
    () => clientOptions.map((c) => ({ value: c.document, label: c.name ?? "Sin nombre", secondary: c.document })),
    [clientOptions],
  );

  const STATUS_COLOR: Record<FirmasStatus, string> = {
    firmado: P.signed, notificado: P.notified, pendiente: P.pending,
    vencido: P.expired, rechazado: P.rejected, notificacion_fallida: P.failed,
  };

  const span = (cols: number): React.CSSProperties => ({ gridColumn: isMobile ? "span 1" : `span ${cols}` });
  const grid: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: isMobile ? "1fr" : "repeat(12, minmax(0, 1fr))",
    gap: 16,
  };
  const chartHeight = isMobile ? 260 : 320;

  const header = (
    <PageHeader
      icon={<LayoutDashboard size={20} />}
      title="Dashboard"
      subtitle={
        isClientView
          ? `Firmas electrónicas${clientName ? ` de ${clientName}` : ""}`
          : "Firmas electrónicas: solicitudes, envíos y firmas del periodo"
      }
      actions={
        <div style={st.live}>
          <Database size={14} color={C.primaryStrong} />
          <span style={{ ...st.liveTime, color: C.text }}>
            {data?.updated_at ? `Datos al ${fmtDateTime(data.updated_at)}` : "Sin cargas registradas"}
          </span>
          <button
            type="button"
            onClick={manualRefresh}
            disabled={isRefreshing}
            style={st.refreshBtn}
            title="Actualizar ahora"
            aria-label="Actualizar ahora"
          >
            {isRefreshing ? <Spinner /> : <RefreshCw size={15} />}
          </button>
        </div>
      }
    />
  );

  /* Sólo el primer render muestra la carga completa */
  if (loading && !lastUpdated) {
    return (
      <div className="app-page" style={ui.page}>
        <div style={{ maxWidth: 1600, margin: "0 auto" }}>
          {header}
          {tabs}
          <div style={{ textAlign: "center", color: C.muted, padding: "80px 0" }}>
            <Spinner size={22} />
            <p style={{ marginTop: 12, fontSize: 14 }}>Cargando firmas...</p>
          </div>
        </div>
      </div>
    );
  }

  const k = data?.kpis;

  /* ── Datos de las gráficas ──────────────────────── */
  const trend = data?.trend ?? [];
  const trendData = {
    labels: trend.map((t) => fmtTrendLabel(t.date, granularity)),
    datasets: [
      { label: "Envíos", data: trend.map((t) => t.emissions), borderColor: P.emission, backgroundColor: P.emissionFill, tension: 0.35, fill: true, pointRadius: 2 },
      { label: "Firmas", data: trend.map((t) => t.signatures), borderColor: P.signed, backgroundColor: P.signedFill, tension: 0.35, fill: true, pointRadius: 2 },
      { label: "Solicitudes creadas", data: trend.map((t) => t.requests_created), borderColor: P.issued, backgroundColor: "transparent", borderDash: [5, 4], tension: 0.35, pointRadius: 0 },
    ],
  };
  const lineOptions: ChartOptions<"line"> = {
    responsive: true,
    // monotone: la curva no inventa valores (no baja de cero ni sobrepasa los puntos)
    elements: { line: { cubicInterpolationMode: "monotone" } },
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: { legend: legendStyle },
    scales: { x: axisStyle, y: { ...axisStyle, beginAtZero: true } },
  };

  const statusRows = (data?.status ?? []).filter((s) => s.total > 0);
  const statusTotal = statusRows.reduce((a, s) => a + s.total, 0);
  const statusData = {
    labels: statusRows.map((s) => STATUS_LABEL[s.status]),
    datasets: [{
      data: statusRows.map((s) => s.total),
      backgroundColor: statusRows.map((s) => STATUS_COLOR[s.status]),
      borderColor: P.surface,
      borderWidth: 3,
    }],
  };
  const doughnutOptions: ChartOptions<"doughnut"> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "66%",
    plugins: {
      legend: legendStyle,
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const v = Number(ctx.raw ?? 0);
            return ` ${ctx.label}: ${fmtNumber(v)} (${fmtPct(statusTotal ? (100 * v) / statusTotal : null)})`;
          },
        },
      },
    },
  };

  const buckets = [1, 2, 3, 4].map((n) => data?.emissions_to_sign.find((e) => e.emissions === n)?.total ?? 0);
  const bucketTotal = buckets.reduce((a, b) => a + b, 0);
  const emissionsToSignData = {
    labels: ["1 envío", "2 envíos", "3 envíos", "4 o más"],
    datasets: [{ label: "Solicitudes firmadas", data: buckets, backgroundColor: P.signed, borderRadius: 6, maxBarThickness: 42 }],
  };
  const barOptions: ChartOptions<"bar"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${fmtNumber(Number(ctx.raw ?? 0))} solicitudes (${fmtPct(bucketTotal ? (100 * Number(ctx.raw ?? 0)) / bucketTotal : null)})`,
        },
      },
    },
    scales: { x: { ...axisStyle, grid: { display: false } }, y: { ...axisStyle, beginAtZero: true } },
  };

  const byClient = data?.by_client ?? [];

  return (
    <div className="app-page" style={ui.page}>
      <div style={{ maxWidth: 1600, margin: "0 auto" }}>
        {header}
        {tabs}

        {/* ── Filtros ─────────────────────────────── */}
        <form onSubmit={(e) => { e.preventDefault(); manualRefresh(); }} style={{ ...ui.card, ...st.toolbar }}>
          <label style={st.field}>
            <span style={ui.label}>Fecha inicio</span>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={ui.input} />
          </label>
          <label style={st.field}>
            <span style={ui.label}>Fecha fin</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={ui.input} />
          </label>
          <label style={st.field}>
            <span style={ui.label}>Agrupar por</span>
            <select value={granularity} onChange={(e) => setGranularity(e.target.value as typeof granularity)} style={ui.input}>
              <option value="day">Día</option>
              <option value="week">Semana</option>
              <option value="month">Mes</option>
            </select>
          </label>
          {!isClientView && (
            <div style={{ ...st.field, flex: 2, minWidth: 240 }}>
              <span style={ui.label}>Clientes</span>
              <MultiSelect
                options={clientItems}
                value={clients}
                onChange={setClients}
                placeholder="Todos los clientes"
                searchPlaceholder="Buscar cliente o NIT..."
                noun="clientes"
                allWord="todos"
                emptyHint="Sin selección: se usan todos los clientes"
              />
            </div>
          )}
          <button type="submit" style={{ ...ui.btnPrimary, alignSelf: "flex-end", minWidth: isMobile ? "100%" : 150 }} disabled={isRefreshing}>
            Aplicar filtros
          </button>
        </form>

        {error && <div style={sx.error}>{error}</div>}

        <div style={{ position: "relative" }}>
          {isRefreshing && lastUpdated && <div style={st.refreshOverlay} />}

          {/* ── Solicitudes y envíos ───────────────── */}
          <SectionTitle title="Solicitudes y envíos" />
          <div style={grid} className="grid-responsive">
            <Kpi style={span(3)} label="Solicitudes creadas" value={fmtNumber(k?.requests_created ?? 0)}
              hint="Firmantes invitados a un contrato en el periodo"
              icon={<FilePlus2 size={18} />} color={C.primaryStrong} tint={C.primaryTint} />
            <Kpi style={span(3)} label="Envíos" value={fmtNumber(k?.emissions ?? 0)}
              hint="Invitaciones enviadas; cada reenvío cuenta"
              icon={<Send size={18} />} color={C.violet} tint={C.violetTint} />
            <Kpi style={span(3)} label="Solicitudes firmadas" value={fmtNumber(k?.requests_signed ?? 0)}
              hint={`Por fecha de firma · ${fmtNumber(k?.signatures ?? 0)} firmas en total (incluye refirmas)`}
              icon={<PenLine size={18} />} color={C.success} tint={C.successTint} />
            <Kpi style={span(3)} label="Conversión" value={fmtPct(k?.conversion_rate ?? null)}
              hint="De las creadas en el periodo, las que ya se firmaron"
              icon={<Percent size={18} />} color={C.cyan} tint={C.cyanTint} />

            <ChartCard style={span(8)} title="Tendencia" subtitle="Envíos y firmas por fecha del evento; no dependen de cuándo se creó la solicitud" height={chartHeight}>
              {trend.length > 0 ? <Line data={trendData} options={lineOptions} /> : <EmptyChart text="Sin actividad en el periodo" />}
            </ChartCard>
            <ChartCard style={span(4)} title="Estado de las solicitudes" subtitle="Creadas en el periodo, estado actual" height={chartHeight}>
              {statusTotal > 0 ? <Doughnut data={statusData} options={doughnutOptions} /> : <EmptyChart text="Sin solicitudes creadas en el periodo" />}
            </ChartCard>
          </div>

          {/* ── Eficiencia ────────────────────────── */}
          <SectionTitle title="Eficiencia" hint="Calculada sobre las solicitudes firmadas en el periodo" />
          <div style={grid} className="grid-responsive">
            <Kpi style={span(3)} label="Envíos por firma" value={fmtDec(k?.emissions_per_signed ?? null)}
              hint="Envíos necesarios hasta la primera firma (promedio)"
              icon={<Repeat size={18} />} color={C.violet} tint={C.violetTint} />
            <Kpi style={span(3)} label="Tiempo hasta firmar" value={fmtHours(k?.median_hours_to_sign ?? null)}
              hint={`Mediana desde el último envío · promedio ${fmtHours(k?.avg_hours_to_sign ?? null)}`}
              icon={<Timer size={18} />} color={C.warning} tint={C.warningTint} />
            <Kpi style={span(3)} label="Personas notificadas" value={fmtNumber(k?.signers_notified ?? 0)}
              hint="Personas distintas que recibieron al menos un envío"
              icon={<Users size={18} />} color={C.primaryStrong} tint={C.primaryTint} />
            <Kpi style={span(3)} label="Personas nuevas" value={fmtNumber(k?.new_signers ?? 0)}
              hint="Primera solicitud de la persona con cada cliente"
              icon={<UserPlus size={18} />} color={C.success} tint={C.successTint} />

            <ChartCard style={span(isClientView ? 12 : 4)} title="Envíos necesarios para firmar" subtitle="Solicitudes firmadas en el periodo" height={chartHeight}>
              {bucketTotal > 0 ? <Bar data={emissionsToSignData} options={barOptions} /> : <EmptyChart text="Sin firmas en el periodo" />}
            </ChartCard>

            {!isClientView && (
              <div style={{ ...ui.card, ...span(8), padding: 20, minWidth: 0 }}>
                <div style={{ marginBottom: 14 }}>
                  <p style={st.chartTitle}>Por cliente</p>
                  <p style={st.chartSubtitle}>Ordenado por envíos del periodo</p>
                </div>
                {byClient.length === 0 ? (
                  <div style={{ padding: "40px 0", textAlign: "center", color: C.faint, fontSize: 13 }}>Sin actividad en el periodo</div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ ...ui.table, minWidth: 560 }}>
                      <thead>
                        <tr>
                          <th style={ui.th}>Cliente</th>
                          <th style={{ ...ui.th, ...sx.numHead }}>Solicitudes</th>
                          <th style={{ ...ui.th, ...sx.numHead }}>Envíos</th>
                          <th style={{ ...ui.th, ...sx.numHead }}>Firmadas</th>
                          <th style={{ ...ui.th, ...sx.numHead }}>Conversión</th>
                          <th style={{ ...ui.th, ...sx.numHead }}>Envíos / firma</th>
                          <th style={{ ...ui.th, ...sx.numHead }}>Personas nuevas</th>
                        </tr>
                      </thead>
                      <tbody>
                        {byClient.map((c) => (
                          <tr key={c.document}>
                            <td style={ui.td}>
                              <div style={{ fontWeight: 600, color: C.ink }}>{c.name ?? "Sin nombre"}</div>
                              <div style={{ fontSize: 11, color: C.faint }}>{c.document.startsWith("SIN-DOC:") ? "Sin documento" : `NIT ${c.document}`}</div>
                            </td>
                            <td style={{ ...ui.td, ...sx.num }}>{fmtNumber(c.requests_created)}</td>
                            <td style={{ ...ui.td, ...sx.num }}>{fmtNumber(c.emissions)}</td>
                            <td style={{ ...ui.td, ...sx.num }}>{fmtNumber(c.requests_signed)}</td>
                            <td style={{ ...ui.td, ...sx.num }}>{fmtPct(c.conversion_rate)}</td>
                            <td style={{ ...ui.td, ...sx.num }}>{fmtDec(c.emissions_per_signed)}</td>
                            <td style={{ ...ui.td, ...sx.num }}>{fmtNumber(c.new_signers)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const sx: Record<string, React.CSSProperties> = {
  num: { textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },
  numHead: { textAlign: "right" },
  error: {
    background: C.dangerTint, border: `1px solid ${C.dangerBorder}`, color: C.danger,
    borderRadius: 12, padding: "10px 14px", fontSize: 13, margin: "8px 0",
  },
};
