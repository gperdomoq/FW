"use client";
import { useLocale, useTranslations } from "next-intl";
import type { Apartamento, Opinion } from "@/lib/storage";
import { nombreApartamento, precioCOP, resumenCalificaciones } from "@/lib/vivienda";
export default function TablaComparacion({ apartamentos, opiniones }: { apartamentos: Apartamento[]; opiniones: Opinion[] }) {
  const t = useTranslations("Housing");
  const locale = useLocale();
  if (apartamentos.length < 2) return <p className="mt-6">{t("chooseTwoApartments")}</p>;
  const rows = [
    { label: t("locality"), value: (a: Apartamento) => a.localidad },
    { label: t("price"), value: (a: Apartamento) => precioCOP(a.precio, locale) },
    { label: t("bedroomsLabel"), value: (a: Apartamento) => a.habitaciones },
    { label: t("area"), value: (a: Apartamento) => `${a.area} m²` },
    { label: t("rating"), value: (a: Apartamento) => resumenCalificaciones(opiniones.filter(o => o.apartamentoId === a.id)).average?.toFixed(1) ?? t("unrated") },
  ];
  return <section data-cy="apartment-comparison" className="mt-10 overflow-x-auto tarjeta p-5"><h2 className="text-2xl font-semibold">{t("comparison")}</h2><table className="mt-4 w-full text-left"><thead><tr><th scope="col" className="p-2">{t("feature")}</th>{apartamentos.map(a => <th scope="col" key={a.id} className="p-2">{nombreApartamento(a, t)}</th>)}</tr></thead><tbody>{rows.map(row => <tr key={row.label}><th scope="row" className="p-2">{row.label}</th>{apartamentos.map(a => <td key={a.id} className="p-2">{row.value(a)}</td>)}</tr>)}</tbody></table></section>;
}
