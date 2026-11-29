import * as store from "@/lib/storage";
import { responderComoElBack } from "@/test-utils/api-mock";
import { filtrarApartamentos } from "@/lib/vivienda";

export function simularApiVivienda(usuario: () => string) {
  global.fetch = jest.fn(async (input, init) => {
    const url = new URL(String(input));
    const [recurso, id, destino] = url.pathname.slice(1).split("/");
    const method = init?.method ?? "GET";
    const data = JSON.parse(String(init?.body ?? "{}"));
    const userId = usuario();
    let resultado: unknown;
    // las zonas las atiende el back falso: pedirlas con getZonas() volvería a
    // entrar por este mismo fetch y se quedaría dando vueltas
    if (recurso === "zonas") return responderComoElBack(input, init);
    else if (recurso === "apartamentos" && id === "favoritos") resultado = [];
    else if (recurso === "apartamentos" && method === "GET") {
      const filtros = { texto:"", precio:"", habitaciones:"", area:"", ...Object.fromEntries(url.searchParams) };
      resultado = filtrarApartamentos(store.getApartamentos(), filtros, () => "");
    } else if (recurso === "apartamentos" && method === "DELETE") store.deleteApartamento(id, userId);
    else if (recurso === "apartamentos") resultado = store.saveApartamento({ ...data, id, ownerId:userId });
    else if (recurso === "calificaciones" && method === "GET") resultado = [...store.getOpiniones(), ...store.getZonaOpiniones()];
    else if (recurso === "calificaciones") {
      if (id === "zonas") {
        if (method === "DELETE") store.deleteZonaOpinion(destino, userId);
        else store.saveZonaOpinion({ ...data, zonaId:destino, userId });
      } else if (method === "DELETE") store.deleteOpinion(destino, userId);
      else store.saveOpinion({ ...data, apartamentoId:destino, userId });
    } else throw new Error("Ruta inesperada " + url.pathname);
    return { ok:true, status:method === "DELETE" ? 204 : 200, json:async () => resultado } as Response;
  });
}
