"use client";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { Apartamento } from "@/lib/storage";
import type { Zona } from "@/services/zonas";
import { useFormulario } from "@/hooks/useFormulario";
import { coordenadasZonas, coordenadasZona } from "@/lib/ubicaciones";
import Campo from "./Campo";
import MapaUbicaciones from "./MapaUbicaciones";

type Datos = Omit<Apartamento, "id" | "ownerId">;
export default function FormApartamento({ apartamento, zonas, onSave, onCancel }: { apartamento?: Apartamento; zonas: Zona[]; onSave: (data: Datos) => void; onCancel: () => void }) {
  const t = useTranslations("Housing");
  const [pin, setPin] = useState<{ lat: number; lng: number } | undefined>(apartamento?.lat !== undefined && apartamento.lng !== undefined ? { lat: apartamento.lat, lng: apartamento.lng } : undefined);
  const [error, setError] = useState("");
  const { formData, errors, handleChange, handleBlur, validarTodo } = useFormulario({
    nombre: apartamento?.nombre ?? "", localidad: apartamento?.localidad ?? "", zonaId: apartamento?.zonaId ?? "",
    direccion: apartamento?.direccion ?? "", precio: apartamento?.precio.toString() ?? "", habitaciones: apartamento?.habitaciones.toString() ?? "1", area: apartamento?.area.toString() ?? "", descripcion: apartamento?.descripcion ?? "", imagen: apartamento?.imagen ?? "",
  }, (name, value) => {
    if (name === "zonaId") return value && !zonas.some(z => z.id === value) ? t("fieldRequired") : "";
    if (name === "imagen") {
      if (!value.trim()) return "";
      try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? "" : t("imageInvalid"); } catch { return t("imageInvalid"); }
    }
    if (name === "localidad" && formData.zonaId) return "";
    if (!value.trim()) return t("fieldRequired");
    if (["precio", "habitaciones", "area"].includes(name) && (!Number.isFinite(Number(value)) || Number(value) <= 0)) return t("fieldPositive");
    if (name === "habitaciones" && !Number.isInteger(Number(value))) return t("fieldInteger");
    return "";
  });
  const zona = zonas.find(z => z.id === formData.zonaId);
  const [lat, lng] = pin ? [pin.lat, pin.lng] : zona ? coordenadasZona(zona) : coordenadasZonas[formData.localidad.toLowerCase().trim()] ?? [4.625, -74.075];
  const puntos = useMemo(() => [{ id: "nuevo", nombre: formData.nombre || t("pinLocation"), tipo: "apartamento" as const, lat, lng, href: "#form-apartamento" }], [formData.nombre, lat, lng, t]);
  const fields = [{ name: "nombre", label: "name" }, { name: "direccion", label: "address" }, { name: "precio", label: "price" }, { name: "habitaciones", label: "bedroomsLabel" }, { name: "area", label: "area" }, { name: "descripcion", label: "description" }, { name: "imagen", label: "imageUrl" }] as const;
  return <form noValidate data-cy="apartment-form" className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={async e => {
    e.preventDefault();
    if (!validarTodo()) return;
    try {
      await onSave({ nombre: formData.nombre.trim(), localidad: zona?.localidad ?? formData.localidad.trim(), zonaId: zona?.id, direccion: formData.direccion.trim(), precio: Number(formData.precio), habitaciones: Number(formData.habitaciones), area: Number(formData.area), descripcion: formData.descripcion.trim(), imagen: formData.imagen.trim() || undefined, ...pin });
    } catch { setError(t("saveError")); }
  }}>
    <label className="mt-4 font-semibold">{t("zoneLink")}<select name="zonaId" data-cy="input-zonaId" className="mt-1 w-full rounded-lg border p-2" value={formData.zonaId} onChange={handleChange}><option value="">{t("manualLocality")}</option>{zonas.map(z => <option key={z.id} value={z.id}>{z.nombre} · {z.localidad}</option>)}</select></label>
    {!zona && <Campo name="localidad" label={t("locality")} value={formData.localidad} error={errors.localidad} onChange={handleChange} onBlur={handleBlur} />}
    {fields.map(({ name, label }) => <Campo key={name} name={name} label={t(label)} value={formData[name]} error={errors[name]} type={["precio", "habitaciones", "area"].includes(name) ? "number" : name === "imagen" ? "url" : "text"} textarea={name === "descripcion"} onChange={handleChange} onBlur={handleBlur} />)}
    <p className="text-sm sm:col-span-2">{t("imageHint")}</p><div className="sm:col-span-2"><p className="mb-2 text-sm">{t("apartmentPinInstruction")}</p><MapaUbicaciones puntos={puntos} centro={[lat, lng]} zoom={14} onPick={(lat, lng) => setPin({ lat, lng })} /><p className="mt-2 text-sm">{pin ? t("chosenPin") : t("approxLocality")}</p></div>
    {error && <p role="alert">{error}</p>}
    <div className="flex gap-3 sm:col-span-2"><button data-cy="submit-apartment" className="btn-primario">{apartamento ? t("saveChanges") : t("publish")}</button>{apartamento && <button type="button" data-cy="cancel-apartment" onClick={onCancel} className="underline">{t("cancel")}</button>}</div>
  </form>;
}
