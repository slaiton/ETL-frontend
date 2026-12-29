import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Building2, ChevronDown, ClipboardList, FileText, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { getPolicyDetails, type PolicyDetail } from "../../../api/policies";
import PageHeader from "../../../components/ui/PageHeader";
import { ui } from "../../../shared/styles/ui";
import "./Policies.css";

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
  if (!groups.length) return <p className="policies__coverage-empty">Esta póliza no tiene coberturas disponibles</p>;

  return groups.map((group, index) => {
    const categories = new Map<string, Coverage[]>();
    group.data.forEach((coverage) => {
      const category = text(coverage.category);
      const items = categories.get(category);
      if (items) items.push(coverage);
      else categories.set(category, [coverage]);
    });
    return (
      <section key={index} className="policies__coverage-group">
        <h5>
          Grupo {index + 1} · Tipo ID: {text(group.typeId)}
        </h5>
        <div className="policies__table-scroll" role="region" aria-label={`Coberturas del grupo ${index + 1}`} tabIndex={0}>
          <table className="policies__coverage-table" aria-label={`Coberturas del grupo ${index + 1}`}>
            <thead><tr><th scope="col">Cobertura</th><th scope="col">Categoría</th><th scope="col">Límite</th></tr></thead>
            <tbody>
              {[...categories.values()].flat().map((item, itemIndex) => (
                <tr key={itemIndex}><td>{text(item.name)}</td><td>{text(item.category)}</td><td>{limitText(item.limit)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  });
}

function DetailsTable({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="policies__data-block">
      <h4>{title}</h4>
      <table className="policies__data-table" aria-label={title}>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PolicyCard({ policy }: { policy: PolicyDetail }) {
  const code = text(policy.external_code);
  return (
    <article className="policies__policy">
      <div className="policies__policy-heading">
        <div className="policies__policy-title">
          <span className="policies__policy-icon"><FileText size={18} aria-hidden="true" /></span>
          <div>
            <span className="policies__eyebrow">Número de póliza</span>
            <div className="policies__policy-identifiers">
              <h3>Póliza: {code}</h3>
              <span className="policies__policy-beneficiary">Beneficiario: {text(policy.beneficiary_name)}</span>
            </div>
          </div>
        </div>
        <div className="policies__status"><span>Estado oficial</span><strong>{text(policy.status)}</strong></div>
      </div>
      <div className="policies__data-grid">
        <DetailsTable title="Información de la póliza" rows={[
          ["Consecutivo", text(policy.consecutive)],
          ["Tipo de producto/póliza", text(policy.product_type_name)],
          ["Fecha inicial", calendarDate(policy.start_at)],
          ["Fecha de vencimiento", calendarDate(policy.end_at)],
          ["Última sincronización", synchronizationDate(policy.synced_at)],
        ]} />
        <DetailsTable title="Personas y empresas" rows={[
          ["Cliente", text(policy.customer_name)],
          ["Tomador", text(policy.taker_name)],
          ["Asegurado", text(policy.insured_name)],
          ["Beneficiario", text(policy.beneficiary_name)],
          ["Intermediario", text(policy.intermediary_name)],
        ]} />
      </div>
      <details className="policies__coverage">
        <summary aria-label={`Ver coberturas de la póliza ${code}`}>
          <span><ShieldCheck size={17} aria-hidden="true" /> Ver coberturas</span>
          <ChevronDown size={17} className="policies__chevron" aria-hidden="true" />
        </summary>
        <div className="policies__coverage-content"><Coverages value={policy.coverage} /></div>
      </details>
    </article>
  );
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
      [policy.customer_name, policy.taker_name, policy.insured_name, policy.beneficiary_name,
        policy.intermediary_name, policy.external_code, policy.consecutive, policy.product_type_name, policy.status]
        .some((value) => text(value).toLocaleLowerCase("es").includes(query)),
    ).sort((a, b) => {
      const first = calendarDate(a.end_at) === "Sin fecha" ? "" : String(a.end_at).slice(0, 10);
      const second = calendarDate(b.end_at) === "Sin fecha" ? "" : String(b.end_at).slice(0, 10);
      if (!first || !second) return first ? -1 : second ? 1 : 0;
      return first.localeCompare(second) * (sort === "ascending" ? 1 : -1);
    });
  }, [policies, search, sort]);

  const clients = useMemo(() => {
    const groups = new Map<string | null, PolicyDetail[]>();
    filtered.forEach((policy) => {
      const name = typeof policy.customer_name === "string" && policy.customer_name.trim()
        ? policy.customer_name.trim() : null;
      const group = groups.get(name);
      if (group) group.push(policy);
      else groups.set(name, [policy]);
    });
    return [...groups.entries()];
  }, [filtered]);

  const refresh = () => setRevision((value) => value + 1);

  return (
    <div className="app-page policies" style={ui.page}>
      <PageHeader
        icon={<ClipboardList size={20} />}
        title="Pólizas y coberturas"
        subtitle="Información de la copia del DWH; no se actualiza en tiempo real."
        actions={<button type="button" style={ui.btnSecondary} onClick={refresh} disabled={loading}><RefreshCw size={15} /> Actualizar</button>}
      />
      {loading && <p role="status" className="policies__message">Cargando pólizas...</p>}
      {!loading && error === "access" && <p role="alert" className="policies__message">No tienes acceso a las pólizas.</p>}
      {!loading && error === "general" && (
        <div role="alert" className="policies__message">
          <p>No fue posible consultar las pólizas. Inténtalo nuevamente.</p>
          <button type="button" style={ui.btnSecondary} onClick={refresh}>Reintentar</button>
        </div>
      )}
      {!loading && !error && (
        <>
          {policies.length > 0 && (
            <div className="policies__toolbar">
              <div className="policies__toolbar-intro">
                <span className="policies__eyebrow">Portafolio</span>
                <strong>Pólizas por cliente</strong>
                <span>Agrupadas por nombre de cliente</span>
              </div>
              <div className="policies__field policies__search">
                <label htmlFor="policy-search">Buscar por empresa, número, tipo o estado</label>
                <div className="policies__search-input">
                  <Search size={16} aria-hidden="true" />
                  <input id="policy-search" style={ui.input} placeholder="Buscar póliza o participante" value={search} onChange={(event) => setSearch(event.target.value)} />
                </div>
              </div>
              <div className="policies__field policies__sort">
                <label htmlFor="policy-sort">Ordenar por vencimiento</label>
                <select id="policy-sort" style={ui.input} value={sort} onChange={(event) => setSort(event.target.value)}>
                  <option value="ascending">Más próximo primero</option>
                  <option value="descending">Más lejano primero</option>
                </select>
              </div>
            </div>
          )}
          {policies.length === 0 ? <p role="status" className="policies__message">No hay pólizas disponibles.</p> : filtered.length === 0 ? (
            <p role="status" className="policies__message">Ninguna póliza coincide con la búsqueda.</p>
          ) : (
            <div className="policies__results">
              <div className="policies__results-heading">
                <div><h2>Resultados</h2><p>Orden por vencimiento dentro de cada cliente</p></div>
                <span>{filtered.length} {filtered.length === 1 ? "póliza" : "pólizas"}</span>
              </div>
              {clients.map(([name, clientPolicies]) => (
                <section key={name === null ? "__sin_cliente__" : `cliente:${name}`} className="policies__client">
                  <div className="policies__client-heading">
                    <span className="policies__client-icon"><Building2 size={20} aria-hidden="true" /></span>
                    <div className="policies__client-name">
                      <span className="policies__eyebrow">Cliente</span>
                      <h2>{name ?? "Sin información"}</h2>
                      {name === null && <p>El cliente no está identificado en estas pólizas.</p>}
                    </div>
                    <span className="policies__client-count">{clientPolicies.length} {clientPolicies.length === 1 ? "póliza" : "pólizas"}</span>
                  </div>
                  <div className="policies__client-policies">
                    {clientPolicies.map((policy) => <PolicyCard key={policy.policy_id} policy={policy} />)}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
