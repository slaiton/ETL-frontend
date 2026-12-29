import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { ClipboardList, RefreshCw } from "lucide-react";
import { getPolicyDetails, type PolicyDetail } from "../../../api/policies";
import PageHeader from "../../../components/ui/PageHeader";
import { C, ui } from "../../../shared/styles/ui";

type Coverage = { name?: unknown; category?: unknown; limit?: unknown };
type CoverageGroup = { typeId?: unknown; data: Coverage[] };

function text(value: unknown): string {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "Sin información";
}

function calendarDate(value: unknown): string {
  if (typeof value !== "string") return "Sin fecha";
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T|$)/.exec(value);
  if (!match) return "Sin fecha";
  const date = new Date(`${match[1]}-${match[2]}-${match[3]}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== match[0].slice(0, 10)) return "Sin fecha";
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function synchronizationDate(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "Sin fecha";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Sin fecha" : date.toLocaleString("es-CO");
}

function limitText(value: unknown): string {
  const original = text(value);
  if (original === "Sin información") return original;
  const match = /^([+-]?)(\d+)(\.\d+)?$/.exec(original);
  if (!match) return original;
  const formatted = `${match[1]}${match[2].replace(/\B(?=(\d{3})+(?!\d))/g, ".")}${match[3] ? `,${match[3].slice(1)}` : ""}`;
  return formatted === original ? original : `${formatted} (original: ${original})`;
}

function coverageGroups(value: unknown): CoverageGroup[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((group: unknown) => {
    if (typeof group !== "object" || group === null || !("data" in group) || !Array.isArray(group.data)) return [];
    const data = group.data.filter(
      (item: unknown): item is Coverage => typeof item === "object" && item !== null && !Array.isArray(item),
    );
    return data.length ? [{ typeId: "typeId" in group ? group.typeId : undefined, data }] : [];
  });
}

function Coverages({ value }: { value: unknown }) {
  const groups = coverageGroups(value);
  if (!groups.length) return <p>Esta póliza no tiene coberturas disponibles</p>;

  return groups.map((group, index) => {
    const categories = new Map<string, Coverage[]>();
    group.data.forEach((coverage) => {
      const category = text(coverage.category);
      categories.set(category, [...(categories.get(category) ?? []), coverage]);
    });
    return (
      <section key={index} style={{ marginTop: 16 }}>
        <h4 style={{ margin: "0 0 8px", color: C.ink }}>
          Grupo {index + 1} · Tipo ID: {text(group.typeId)}
        </h4>
        {[...categories.entries()].map(([category, items]) => (
          <div key={category} style={{ marginBottom: 12 }}>
            <strong>{category}</strong>
            <ul style={{ paddingLeft: 20, margin: "6px 0" }}>
              {items.map((item, itemIndex) => (
                <li key={itemIndex} style={{ marginBottom: 6, overflowWrap: "anywhere" }}>
                  {text(item.name)} — Categoría: {category} — Límite: {limitText(item.limit)}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    );
  });
}

export default function Policies() {
  const [policies, setPolicies] = useState<PolicyDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"access" | "general" | null>(null);
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("ascending");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setPolicies([]);
    getPolicyDetails(controller.signal).then(setPolicies).catch((err: unknown) => {
      if (controller.signal.aborted) return;
      setError(axios.isAxiosError(err) && err.response?.status === 403 ? "access" : "general");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [revision]);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("es");
    return policies.filter((policy) =>
      [policy.beneficiary_name, policy.external_code, policy.consecutive, policy.product_type_name, policy.status]
        .some((value) => text(value).toLocaleLowerCase("es").includes(query)),
    ).sort((a, b) => {
      const first = calendarDate(a.end_at) === "Sin fecha" ? "" : String(a.end_at).slice(0, 10);
      const second = calendarDate(b.end_at) === "Sin fecha" ? "" : String(b.end_at).slice(0, 10);
      if (!first || !second) return first ? -1 : second ? 1 : 0;
      return first.localeCompare(second) * (sort === "ascending" ? 1 : -1);
    });
  }, [policies, search, sort]);

  const refresh = () => setRevision((value) => value + 1);

  return (
    <div className="app-page" style={ui.page}>
      <PageHeader
        icon={<ClipboardList size={20} />}
        title="Pólizas y coberturas"
        subtitle="Información de la copia del DWH; no se actualiza en tiempo real."
        actions={<button type="button" style={ui.btnSecondary} onClick={refresh} disabled={loading}><RefreshCw size={15} /> Actualizar</button>}
      />
      {loading && <p role="status">Cargando pólizas...</p>}
      {!loading && error === "access" && <p role="alert">No tienes acceso a las pólizas.</p>}
      {!loading && error === "general" && (
        <div role="alert">
          <p>No fue posible consultar las pólizas. Inténtalo nuevamente.</p>
          <button type="button" style={ui.btnSecondary} onClick={refresh}>Reintentar</button>
        </div>
      )}
      {!loading && !error && (
        <>
          {policies.length > 0 && (
            <div style={{ ...ui.card, padding: 16, marginBottom: 16, display: "flex", flexWrap: "wrap", gap: 12 }}>
              <div style={{ flex: "2 1 240px" }}>
                <label htmlFor="policy-search" style={ui.label}>Buscar por empresa, número, tipo o estado</label>
                <input id="policy-search" style={ui.input} value={search} onChange={(event) => setSearch(event.target.value)} />
              </div>
              <div style={{ flex: "1 1 200px" }}>
                <label htmlFor="policy-sort" style={ui.label}>Ordenar por vencimiento</label>
                <select id="policy-sort" style={ui.input} value={sort} onChange={(event) => setSort(event.target.value)}>
                  <option value="ascending">Más próximo primero</option>
                  <option value="descending">Más lejano primero</option>
                </select>
              </div>
            </div>
          )}
          {policies.length === 0 ? <p role="status">No hay pólizas disponibles.</p> : filtered.length === 0 ? (
            <p role="status">Ninguna póliza coincide con la búsqueda.</p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {filtered.map((policy) => (
                <article key={policy.policy_id} style={{ ...ui.card, padding: 18, overflowWrap: "anywhere" }}>
                  <h2 style={{ margin: "0 0 12px", fontSize: 17, color: C.ink }}>Póliza: {text(policy.external_code)}</h2>
                  <dl style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))", gap: 12, margin: 0 }}>
                    {[
                      ["Empresa beneficiaria", text(policy.beneficiary_name)],
                      ["Consecutivo", text(policy.consecutive)],
                      ["Tipo de producto/póliza", text(policy.product_type_name)],
                      ["Estado oficial", text(policy.status)],
                      ["Fecha inicial", calendarDate(policy.start_at)],
                      ["Fecha de vencimiento", calendarDate(policy.end_at)],
                      ["Última sincronización", synchronizationDate(policy.synced_at)],
                    ].map(([label, value]) => (
                      <div key={label}><dt style={ui.label}>{label}</dt><dd style={{ margin: "4px 0 0" }}>{value}</dd></div>
                    ))}
                  </dl>
                  <details style={{ marginTop: 16 }}>
                    <summary aria-label={`Ver coberturas de la póliza ${text(policy.external_code)}`} style={{ color: C.primaryStrong, cursor: "pointer", fontWeight: 600 }}>Ver coberturas</summary>
                    <Coverages value={policy.coverage} />
                  </details>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
