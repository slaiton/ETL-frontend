import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import "./PolicyMultiSelect.css";

export interface MultiSelectOption<T extends string | number> {
  value: T;
  label: string;
  /** Texto secundario a la derecha (código, documento…) */
  secondary?: string | null;
}

interface MultiSelectProps<T extends string | number> {
  options: MultiSelectOption<T>[];
  /** Seleccionados; vacío = todos */
  value: T[];
  onChange: (values: T[]) => void;
  placeholder: string;
  searchPlaceholder: string;
  /** Plural para "N … seleccionadas" (p. ej. "pólizas") */
  noun: string;
  /** "todas" / "todos" */
  allWord?: string;
  /** Pie cuando no hay selección */
  emptyHint: string;
  /** Etiqueta si el valor seleccionado ya no está en las opciones */
  fallbackLabel?: (value: T) => string;
}

const fullLabel = <T extends string | number>(o: MultiSelectOption<T>) =>
  o.secondary ? `${o.label} — ${o.secondary}` : o.label;

/** Selector de varias opciones con búsqueda (vacío equivale a "todas"). */
export default function MultiSelect<T extends string | number>({
  options, value, onChange, placeholder, searchPlaceholder, noun, allWord = "todas", emptyHint,
  fallbackLabel = (v) => String(v),
}: MultiSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(() => new Set(value), [value]);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => fullLabel(o).toLowerCase().includes(q)) : options;
  }, [options, query]);

  const toggle = (v: T) =>
    onChange(selected.has(v) ? value.filter((x) => x !== v) : [...value, v]);

  const summary =
    value.length === 0
      ? placeholder
      : value.length === 1
        ? (() => {
            const found = options.find((o) => o.value === value[0]);
            return found ? fullLabel(found) : fallbackLabel(value[0]);
          })()
        : `${value.length} ${noun} seleccionad${allWord.endsWith("os") ? "os" : "as"}`;

  return (
    <div className="pms" ref={rootRef}>
      <button
        type="button"
        className={`pms__trigger${value.length > 0 ? " has-value" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="pms__summary">{summary}</span>
        {value.length > 0 && <span className="pms__count">{value.length}</span>}
        <ChevronDown size={16} className="pms__chevron" />
      </button>

      {open && (
        <div className="pms__panel">
          <div className="pms__search">
            <Search size={15} />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
            />
            {query && (
              <button type="button" className="pms__clear-q" onClick={() => setQuery("")} aria-label="Limpiar búsqueda">
                <X size={14} />
              </button>
            )}
          </div>

          <div className="pms__bulk">
            <button
              type="button"
              onClick={() => onChange([...new Set([...value, ...filtered.map((o) => o.value)])])}
              disabled={filtered.length === 0}
            >
              Seleccionar {query ? "resultados" : allWord}
            </button>
            <button type="button" onClick={() => onChange([])} disabled={value.length === 0}>
              Limpiar
            </button>
          </div>

          <ul className="pms__list" role="listbox" aria-multiselectable="true">
            {filtered.length === 0 ? (
              <li className="pms__empty">Sin coincidencias</li>
            ) : (
              filtered.map((o) => (
                <li key={String(o.value)}>
                  <label className={`pms__option${selected.has(o.value) ? " is-selected" : ""}`}>
                    <input type="checkbox" checked={selected.has(o.value)} onChange={() => toggle(o.value)} />
                    <span className="pms__name">{o.label}</span>
                    {o.secondary && <span className="pms__code">{o.secondary}</span>}
                  </label>
                </li>
              ))
            )}
          </ul>

          <div className="pms__footer">
            {value.length === 0 ? emptyHint : `${value.length} de ${options.length} seleccionad${allWord.endsWith("os") ? "os" : "as"}`}
          </div>
        </div>
      )}
    </div>
  );
}
