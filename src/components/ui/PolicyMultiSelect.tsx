import { useMemo } from "react";
import type { PolicyOption } from "../../api/certificates";
import MultiSelect from "./MultiSelect";

interface PolicyMultiSelectProps {
  options: PolicyOption[];
  /** Pólizas seleccionadas; vacío = todas */
  value: number[];
  onChange: (ids: number[]) => void;
  placeholder?: string;
}

/** Selector de varias pólizas con búsqueda (vacío equivale a "todas"). */
export default function PolicyMultiSelect({
  options, value, onChange, placeholder = "Todas las pólizas",
}: PolicyMultiSelectProps) {
  const items = useMemo(
    () =>
      options.map((p) => ({
        value: p.policy_id,
        label: p.beneficiary_name ?? "Sin beneficiario",
        secondary: p.external_code,
      })),
    [options],
  );

  return (
    <MultiSelect
      options={items}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      searchPlaceholder="Buscar cliente o póliza..."
      noun="pólizas"
      emptyHint="Sin selección: se usan todas las pólizas"
      fallbackLabel={(id) => `Póliza ${id}`}
    />
  );
}
