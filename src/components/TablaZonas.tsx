"use client";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { Zona } from "@/services/zonas";
import { precioCOP } from "@/lib/vivienda";
export default function TablaZonas({ zonas }: { zonas: Zona[] }) {
  const t = useTranslations("Housing"), locale = useLocale();
  const rows = [
    { label: t("locality"), value: (z: Zona) => z.localidad },
    { label: t("rentAverage"), value: (z: Zona) => precioCOP(z.precioPromedio, locale) },
    { label: t("stratum"), value: (z: Zona) => z.estrato },
    { label: t("transport"), value: (z: Zona) => z.transporte ?? "—" },
    { label: t("pollutionLower"), value: (z: Zona) => z.contaminacion ?? "—" },
    { label: t("services"), value: (z: Zona) => z.servicios ?? "—" },
    { label: t("security"), value: (z: Zona) => z.seguridad ?? "—" },
  ];
  return <section data-cy="zone-comparison" className="tarjeta mt-6 overflow-x-auto"><table className="w-full text-left"><caption className="mb-3 text-left">{t("indicatorHint")}</caption><thead><tr><th scope="col" className="p-3">{t("feature")}</th>{zonas.map(z => <th scope="col" key={z.id} className="p-3"><Link href={`/${locale}/zonas/${z.id}?origen=vivienda`} className="underline">{z.nombre}</Link></th>)}</tr></thead><tbody>{rows.map(row => <tr key={row.label} className="border-t border-tan"><th scope="row" className="p-3">{row.label}</th>{zonas.map(z => <td className="p-3" key={z.id}>{row.value(z)}</td>)}</tr>)}</tbody></table></section>;
}
