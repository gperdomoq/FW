"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import Campo from "@/components/Campo";
import MapaUbicaciones from "@/components/MapaUbicaciones";
import { useFormulario } from "@/hooks/useFormulario";
import { centroLocalidad, dentroDeBogota, localidades } from "@/data/localidades";

// Valores del formulario: todo es texto porque viene de los inputs.
export type ZonaFormData = {
  nombre: string;
  localidad: string;
  precioPromedio: string;
  estrato: string;
  descripcion: string;
};

export type Ubicacion = { lat: number; lng: number };

export const zonaFormVacio: ZonaFormData = {
  nombre: "",
  localidad: "",
  precioPromedio: "",
  estrato: "3",
  descripcion: "",
};

// devuelve la llave del error en messages o "" si está bien
function validateField(name: string, value: string): string {
  switch (name) {
    case "nombre":
      if (value.trim() === "") return "required";
      return value.trim().length >= 2 ? "" : "minLength";
    case "localidad":
      // solo se acepta una de las 20 localidades oficiales
      return localidades.some((l) => l.nombre === value) ? "" : "localidadInvalida";
    case "precioPromedio":
      if (value === "") return "required";
      return Number(value) > 0 ? "" : "positive";
    case "descripcion":
      return value.trim().length >= 10 ? "" : "minDescripcion";
    default:
      return "";
  }
}

type Props = {
  titulo: string;
  textoBoton: string;
  textoEnviando: string;
  valoresIniciales: ZonaFormData;
  ubicacionInicial?: Ubicacion;
  // la página decide qué hacer con los datos (crear o editar)
  onGuardar: (data: ZonaFormData, ubicacion: Ubicacion) => Promise<void>;
};

// Formulario de zona: lo usan /zonas/nueva y /zonas/[id]/editar
export default function ZonaForm({ titulo, textoBoton, textoEnviando, valoresIniciales, ubicacionInicial, onGuardar }: Props) {
  const t = useTranslations("NuevaZona");
  const { formData, errors, handleChange, handleBlur, validarTodo } =
    useFormulario(valoresIniciales, validateField);
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);
  // punto elegido a mano en el mapa (opcional)
  const [punto, setPunto] = useState<Ubicacion | null>(ubicacionInicial ?? null);
  const [errorPunto, setErrorPunto] = useState("");

  const mensaje = (campo: string) => (errors[campo] ? t(`errors.${errors[campo]}`) : "");

  // Marca el formulario cuando React ya lo controla en el navegador (después de la hidratación).
  // Las pruebas E2E esperan esta marca antes de escribir; si escriben antes, React borra lo escrito.
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    formRef.current?.setAttribute("data-listo", "true");
  }, []);

  // si no eligió punto, se usa el centro de la localidad
  const centro = centroLocalidad(formData.localidad);
  const ubicacion: Ubicacion | null = punto ?? (centro ? { lat: centro[0], lng: centro[1] } : null);

  // useMemo: el mapa solo se vuelve a dibujar si cambia el punto, no con cada letra que se escribe
  const lat = ubicacion?.lat;
  const lng = ubicacion?.lng;
  const pinTexto = t("nuevaZonaPin");
  const puntosMapa = useMemo(
    () => (lat === undefined || lng === undefined ? [] : [{ id: "zona-form", nombre: pinTexto, tipo: "zona" as const, lat, lng, href: "#" }]),
    [lat, lng, pinTexto],
  );

  function elegirPunto(lat: number, lng: number) {
    if (!dentroDeBogota(lat, lng)) {
      setErrorPunto(t("errors.fueraDeBogota"));
      return;
    }
    setErrorPunto("");
    setPunto({ lat, lng });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError("");
    if (!validarTodo() || !ubicacion) return;

    setLoading(true);
    try {
      await onGuardar(formData, ubicacion);
    } catch (err) {
      // el servicio lanza la llave del error; si no la conocemos, mensaje genérico
      const llave = err instanceof Error && err.message === "nombreDuplicado" ? "nombreDuplicado" : "submit";
      setSubmitError(t(`errors.${llave}`));
    } finally {
      setLoading(false);
    }
  }

  const errorLocalidad = mensaje("localidad");

  return (
    <div className="flex justify-center px-4 py-10">
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        data-cy="form-zona"
        className="w-full max-w-lg rounded-2xl bg-white p-8 shadow"
      >
        <h1 className="text-3xl font-bold">{titulo}</h1>

        <Campo name="nombre" label={t("nombre")} value={formData.nombre} error={mensaje("nombre")} onChange={handleChange} onBlur={handleBlur} />

        {/* Localidad: lista cerrada con las 20 localidades de Bogotá */}
        <div className="mt-4">
          <label htmlFor="localidad" className="block font-semibold">{t("localidad")}</label>
          <select
            id="localidad"
            name="localidad"
            value={formData.localidad}
            onChange={(e) => {
              handleChange(e);
              setPunto(null); // al cambiar de localidad se vuelve a su centro
            }}
            onBlur={handleBlur}
            aria-invalid={!!errorLocalidad}
            aria-describedby={errorLocalidad ? "localidad-error" : undefined}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            data-cy="input-localidad"
          >
            <option value="">{t("elegirLocalidad")}</option>
            {localidades.map((l) => (
              <option key={l.nombre} value={l.nombre}>{l.nombre}</option>
            ))}
          </select>
          {errorLocalidad && (
            <p id="localidad-error" role="alert" className="mt-1 text-sm text-red-700" data-cy="error-localidad">
              {errorLocalidad}
            </p>
          )}
        </div>

        {/* Ubicación exacta (opcional): clic en el mapa */}
        {ubicacion && (
          <div className="mt-4">
            <p className="font-semibold">{t("ubicacion")}</p>
            <p className="mb-2 text-sm">{t("ubicacionAyuda")}</p>
            <MapaUbicaciones
              puntos={puntosMapa}
              centro={[ubicacion.lat, ubicacion.lng]}
              zoom={14}
              onPick={elegirPunto}
            />
            <p role="status" className="mt-2 text-sm" data-cy="estado-ubicacion">
              {punto ? t("ubicacionElegida") : t("ubicacionAproximada", { localidad: formData.localidad })}
            </p>
            {errorPunto && <p role="alert" className="mt-1 text-sm text-red-700">{errorPunto}</p>}
          </div>
        )}

        <Campo name="precioPromedio" label={t("precio")} type="number" value={formData.precioPromedio} error={mensaje("precioPromedio")} onChange={handleChange} onBlur={handleBlur} />
        <Campo name="estrato" label={t("estrato")} opciones={["1", "2", "3", "4", "5", "6"]} value={formData.estrato} onChange={handleChange} />
        <Campo name="descripcion" label={t("descripcion")} textarea value={formData.descripcion} error={mensaje("descripcion")} onChange={handleChange} onBlur={handleBlur} />

        {submitError && (
          <p role="alert" className="mt-4 text-red-700" data-cy="error-submit-zona">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-8 w-full rounded-lg bg-forest py-3 font-semibold text-cream disabled:opacity-50"
          data-cy="submit-zona"
        >
          {loading ? textoEnviando : textoBoton}
        </button>
      </form>
    </div>
  );
}
