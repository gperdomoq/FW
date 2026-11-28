"use client";
import { useTranslations } from "next-intl";
import type { Zona } from "@/services/zonas";
import type { OrdenApartamentos as Orden } from "@/lib/vivienda";
export default function OrdenApartamentos({ orden, onOrden, referencia, onReferencia, zonas }: { orden: Orden; onOrden: (v: Orden) => void; referencia: string; onReferencia: (v: string) => void; zonas: Zona[] }) {
  const t = useTranslations("Housing");
  return <div className="mt-4 flex flex-wrap gap-4">
    <label>{t("sortBy")}<select data-cy="sort-apartments" className="ml-2 rounded border p-2" value={orden} onChange={e => onOrden(e.target.value as Orden)}>{(["precioAsc", "precioDesc", "areaDesc", "cercania"] as const).map(o => <option key={o} value={o}>{t(o)}</option>)}</select></label>
    {orden === "cercania" && <><label>{t("referenceZone")}<select data-cy="sort-reference" className="ml-2 rounded border p-2" value={referencia} onChange={e => onReferencia(e.target.value)}><option value="">{t("chooseReference")}</option>{zonas.map(z => <option key={z.id} value={z.id}>{z.nombre}</option>)}</select></label><p role="status" className="w-full text-sm">{t(referencia ? "distanceHint" : "referenceNeeded")}</p></>}
  </div>;
}
