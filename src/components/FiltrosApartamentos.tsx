"use client";
import { useTranslations } from "next-intl";
import type { FiltroApartamentos } from "@/lib/vivienda";
export default function FiltrosApartamentos({ value, onChange }: { value: FiltroApartamentos; onChange: (value: FiltroApartamentos) => void }) {
  const t = useTranslations("Housing");
  const fields = [{ name: "texto", label: "searchText" }, { name: "precio", label: "maxPrice" }, { name: "habitaciones", label: "minBedrooms" }, { name: "area", label: "minArea" }] as const;
  return <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{fields.map(({ name, label }) => <label key={name}>{t(label)}<input data-cy={`filter-${name}`} className="mt-1 w-full rounded border p-2" type={name === "texto" ? "text" : "number"} min={name === "texto" ? undefined : 0} value={value[name]} onChange={(e) => onChange({ ...value, [name]: e.target.value })} /></label>)}</div>;
}
