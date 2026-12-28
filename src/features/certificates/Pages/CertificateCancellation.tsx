import { useState } from "react";
import axios from "axios";
import { FileX, Search, Ban } from "lucide-react";
import type {
  CancellationCertificate,
  CancellationProcessResult,
  CancellationSearchBy,
} from "../../../api/cancellation";
import PageHeader from "../../../components/ui/PageHeader";
import { C, ui, pill } from "../../../shared/styles/ui";
import { useCertificateCancellation } from "../hooks/useCertificateCancellation";

type SearchSnapshot = {
  references: string[];
  searchBy: CancellationSearchBy;
};

function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data;
    if (typeof data === "object" && data !== null) {
      if ("error" in data && typeof data.error === "string") return data.error;
      if ("detail" in data && typeof data.detail === "string") return data.detail;
    }
  }
  return error instanceof Error ? error.message : "Error inesperado";
}

function renderValue(value: unknown) {
  if (value === null || value === undefined) return "Sin detalle";
  if (typeof value === "string") return value;
  return <pre style={st.pre}>{JSON.stringify(value, null, 2)}</pre>;
}

export default function CertificateCancellation() {
  const [referencesText, setReferencesText] = useState("");
  const [searchBy, setSearchBy] = useState<CancellationSearchBy>("waybill");
  const [snapshot, setSnapshot] = useState<SearchSnapshot | null>(null);
  const [results, setResults] = useState<CancellationCertificate[]>([]);
  const [processResults, setProcessResults] = useState<CancellationProcessResult[] | null>(null);
  const [searched, setSearched] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingProcess, setLoadingProcess] = useState(false);
  const { search, process } = useCertificateCancellation();

  const clearResults = () => {
    setSnapshot(null);
    setResults([]);
    setProcessResults(null);
    setSearched(false);
    setConfirming(false);
    setError("");
  };

  const handleSearch = async () => {
    const references = referencesText.split("\n").map((value) => value.trim()).filter(Boolean);
    clearResults();
    if (references.length === 0) {
      setError("Ingrese al menos una referencia.");
      return;
    }

    setLoadingSearch(true);
    try {
      const data = await search(references, searchBy);
      setResults(data);
      setSnapshot({ references, searchBy });
      setSearched(true);
    } catch (err) {
      setError(`Error consultando certificados: ${errorMessage(err)}`);
    } finally {
      setLoadingSearch(false);
    }
  };

  const handleProcess = async () => {
    if (!snapshot || loadingProcess) return;
    setLoadingProcess(true);
    setConfirming(false);
    setSnapshot(null);
    setError("");
    setProcessResults(null);
    try {
      setProcessResults(await process(snapshot.references, snapshot.searchBy));
    } catch (err) {
      setError(`Error procesando la anulación: ${errorMessage(err)}. Verifique el estado de los certificados antes de intentar nuevamente.`);
    } finally {
      setLoadingProcess(false);
    }
  };

  const readyCount = results.filter((row) => row.status === "READY").length;
  const missingResults = processResults === null
    ? []
    : results.filter((row) => !processResults.some((result) => result.certificate_id === row.certificate_id));
  const busy = loadingSearch || loadingProcess;

  return (
    <div className="app-page" style={st.container}>
      <PageHeader
        icon={<FileX size={20} />}
        title="Anulación de certificados"
        subtitle="Consulta y anula certificados por guía, número de factura o ID"
      />

      <div style={st.panel}>
        <div style={st.section}>
          <span style={st.sectionLabel}>Consulta de certificados</span>
          <div style={st.description}>
            Ingrese una referencia por línea. Todas se buscarán usando el tipo seleccionado.
          </div>
          <div style={st.field}>
            <label htmlFor="cancellation-search-by" style={st.fieldLabel}>Buscar por</label>
            <select
              id="cancellation-search-by"
              value={searchBy}
              disabled={busy}
              onChange={(event) => {
                const value = event.target.value;
                if (value === "waybill" || value === "mc" || value === "id") {
                  setSearchBy(value);
                  clearResults();
                }
              }}
              style={st.select}
            >
              <option value="waybill">Waybill o guía</option>
              <option value="mc">Número de factura Factus / MC</option>
              <option value="id">ID del certificado</option>
            </select>
          </div>
          <div style={st.field}>
            <label htmlFor="cancellation-references" style={st.fieldLabel}>Referencias</label>
            <textarea
              id="cancellation-references"
              rows={8}
              value={referencesText}
              disabled={busy}
              onChange={(event) => {
                setReferencesText(event.target.value);
                clearResults();
              }}
              placeholder={"Una referencia por línea"}
              style={st.textarea}
            />
          </div>
        </div>

        <div style={st.divider} />
        <div style={st.actions}>
          <button onClick={handleSearch} disabled={busy} style={{ ...st.btnSearch, ...(busy ? st.btnDisabled : {}) }}>
            {loadingSearch ? "Consultando..." : <><Search size={15} /> Buscar certificados</>}
          </button>
          <button
            onClick={() => setConfirming(true)}
            disabled={busy || !snapshot || readyCount === 0 || confirming}
            style={{ ...st.btnProcess, ...(busy || !snapshot || readyCount === 0 || confirming ? st.btnDisabled : {}) }}
          >
            <Ban size={15} /> Procesar anulación
          </button>
        </div>
      </div>

      {error && <div role="alert" style={st.error}>{error}</div>}
      {searched && results.length === 0 && <p role="status">No se encontraron certificados.</p>}

      {results.length > 0 && (
        <div style={st.sectionBlock}>
          <div style={st.summary}>
            <span style={st.badge}>{results.length} certificados encontrados</span>
            <span style={st.readyBadge}>{readyCount} listos para anular</span>
          </div>
          <div style={st.tableTitle}>{confirming ? "Confirme los certificados encontrados" : "Resultado de validación"}</div>
          <div style={st.tableWrap}>
            <table style={st.table}>
              <thead>
                <tr>
                  <th style={st.th}>Waybill o guía</th>
                  <th style={st.th}>ID del certificado</th>
                  <th style={st.th}>Número de factura</th>
                  <th style={st.th}>Estado</th>
                </tr>
              </thead>
              <tbody>
                {results.map((row, index) => (
                  <tr key={`${row.certificate_id}-${index}`}>
                    <td style={st.td}>{row.waybill ?? "—"}</td>
                    <td style={st.td}>{row.certificate_id ?? "—"}</td>
                    <td style={st.td}>{row.factus_bill_consecutive ?? "—"}</td>
                    <td style={st.td}>
                      <span style={pill(row.status === "READY" ? "success" : row.status === "ALREADY_DECLINED" ? "danger" : "neutral")} title={row.status}>
                        {row.status === "READY" ? "Listo para anular" : row.status === "ALREADY_DECLINED" ? "Ya anulado" : row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {confirming && (
            <div role="region" aria-label="Confirmación de anulación" style={st.confirmation}>
              <strong>¿Confirma la anulación de los certificados listos?</strong>
              <span>Se enviará la misma lista y el mismo tipo de búsqueda consultados. El estado puede cambiar antes del procesamiento.</span>
              <div style={st.actions}>
                <button onClick={() => setConfirming(false)} style={ui.btnSecondary}>Cancelar</button>
                <button onClick={handleProcess} style={st.btnProcess}>Confirmar anulación</button>
              </div>
            </div>
          )}
        </div>
      )}

      {processResults !== null && (
        <div style={st.sectionBlock}>
          <div style={st.tableTitle}>Resultado de anulación</div>
          <div style={st.tableWrap}>
            <table style={st.table}>
              <thead>
                <tr>
                  <th style={st.th}>Waybill o guía</th>
                  <th style={st.th}>ID del certificado</th>
                  <th style={st.th}>Número de factura</th>
                  <th style={st.th}>Resultado o error</th>
                </tr>
              </thead>
              <tbody>
                {processResults.map((row, index) => (
                  <tr key={`${row.certificate_id}-${index}`}>
                    <td style={st.td}>{row.waybill ?? "—"}</td>
                    <td style={st.td}>{row.certificate_id ?? "—"}</td>
                    <td style={st.td}>{row.factus_bill_consecutive ?? "—"}</td>
                    <td style={st.resultCell}>
                      {row.status && <div>Estado: {row.status === "ALREADY_DECLINED" ? "Ya anulado" : row.status}</div>}
                      {row.error !== undefined && <div>Error: {renderValue(row.error)}</div>}
                      {row.response !== undefined && <div>Respuesta: {renderValue(row.response)}</div>}
                      {!row.status && row.error === undefined && row.response === undefined && "Sin resultado; verifique el estado del certificado."}
                    </td>
                  </tr>
                ))}
                {missingResults.map((row, index) => (
                  <tr key={`missing-${row.certificate_id}-${index}`}>
                    <td style={st.td}>{row.waybill ?? "—"}</td>
                    <td style={st.td}>{row.certificate_id}</td>
                    <td style={st.td}>{row.factus_bill_consecutive ?? "—"}</td>
                    <td style={st.resultCell}>Sin resultado; verifique el estado del certificado.</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

const st: Record<string, React.CSSProperties> = {
  container: { ...ui.page },
  panel: {
    ...ui.card,
    padding: "18px 20px",
    marginBottom: 16,
    display: "flex",
    flexDirection: "column",
    gap: 16,
  },
  section: { display: "flex", flexDirection: "column", gap: 10 },
  sectionLabel: ui.sectionLabel,
  description: { fontSize: 13, color: C.muted, lineHeight: 1.5 },
  divider: { height: 1, background: C.borderSoft },
  field: { display: "flex", flexDirection: "column", gap: 6, width: "100%" },
  fieldLabel: ui.label,
  select: { ...ui.input, cursor: "pointer" },
  textarea: {
    ...ui.input,
    padding: "10px 12px",
    resize: "vertical",
    lineHeight: 1.6,
    fontFamily: "Consolas, 'Cascadia Mono', ui-monospace, monospace",
  },
  actions: { display: "flex", gap: 8, alignItems: "center", justifyContent: "flex-end", flexWrap: "wrap" },
  btnSearch: ui.btnPrimary,
  btnProcess: {
    ...ui.btnPrimary,
    background: C.dangerSolid,
    boxShadow: "0 10px 20px -12px rgba(220,38,38,0.9)",
  },
  btnDisabled: { opacity: 0.5, cursor: "not-allowed", boxShadow: "none" },
  summary: { display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" },
  badge: { color: C.muted, fontSize: 13, fontWeight: 500 },
  readyBadge: pill("success"),
  sectionBlock: { marginBottom: 20 },
  tableTitle: { fontSize: 14, fontWeight: 700, color: C.ink, marginBottom: 10 },
  tableWrap: ui.tableWrap,
  table: { ...ui.table, minWidth: 700 },
  th: { ...ui.th, textAlign: "center" },
  td: { ...ui.td, textAlign: "center" },
  resultCell: { ...ui.td, textAlign: "left", maxWidth: 500 },
  confirmation: { ...ui.card, display: "flex", flexDirection: "column", gap: 12, padding: 16, marginTop: 12 },
  error: { color: C.danger, marginBottom: 16 },
  pre: {
    margin: 0,
    padding: 10,
    background: C.surfaceAlt,
    border: `1px solid ${C.borderSoft}`,
    borderRadius: 8,
    color: C.text,
    fontSize: 11,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    maxWidth: 500,
    textAlign: "left",
  },
};
