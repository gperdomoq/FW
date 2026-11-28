import type { ComentarioForo, TemaForo } from "@/lib/storage";

const AUTOR_DEMO = "seed-convive";

export const temasForoSeed: TemaForo[] = [
  {
    id: "seed-tema-1",
    userId: AUTOR_DEMO,
    autor: "Camila R.",
    zonaId: "1",
    zonaNombre: "Chapinero",
    titulo: "¿Qué tan seguro es Chapinero de noche?",
    contenido:
      "Estoy mirando apartamentos por Chapinero Alto y me preocupa un poco la seguridad después de las 9pm. ¿Alguien que viva por ahí me puede contar cómo es la zona entre semana y los fines de semana?",
    createdAt: "2026-08-20T14:00:00.000Z",
  },
  {
    id: "seed-tema-2",
    userId: AUTOR_DEMO,
    autor: "Julián M.",
    zonaId: "3",
    zonaNombre: "Teusaquillo",
    titulo: "Recomendaciones para vivir cerca a la Universidad Nacional",
    contenido:
      "Voy a empezar a estudiar en la Nacional el próximo semestre y estoy viendo apartamentos en Teusaquillo. ¿Qué tan fácil es moverse en bici o caminando? ¿Hay buenos lugares para estudiar cerca?",
    createdAt: "2026-09-02T09:30:00.000Z",
  },
  {
    id: "seed-tema-3",
    userId: AUTOR_DEMO,
    autor: "Valentina G.",
    titulo: "Consejos para elegir compañero de apartamento",
    contenido:
      "Este semestre voy a compartir apartamento por primera vez. ¿Qué preguntas les hicieron a sus compañeros antes de mudarse juntos? Quiero evitar sorpresas con horarios, aseo y gastos compartidos.",
    createdAt: "2026-09-10T18:15:00.000Z",
  },
];

export const comentariosForoSeed: ComentarioForo[] = [
  {
    id: "seed-comentario-1",
    temaId: "seed-tema-1",
    userId: AUTOR_DEMO,
    autor: "Daniel P.",
    contenido:
      "Yo viví dos años en Chapinero Alto y de noche es tranquilo si te mueves por las calles principales. Eso sí, evita los atajos por calles muy solas y pide domicilios en vez de caminar tarde con mercado.",
    createdAt: "2026-08-20T16:45:00.000Z",
  },
  {
    id: "seed-comentario-2",
    temaId: "seed-tema-1",
    userId: AUTOR_DEMO,
    autor: "Camila R.",
    contenido: "Gracias, eso me tranquiliza bastante. ¿Sabes si hay buena iluminación en las calles?",
    createdAt: "2026-08-21T08:10:00.000Z",
  },
  {
    id: "seed-comentario-3",
    temaId: "seed-tema-2",
    userId: AUTOR_DEMO,
    autor: "Sara L.",
    contenido:
      "Desde Teusaquillo a la Nacional son como 15-20 minutos en bici por la ciclorruta de la 30. Muy recomendado, es lo que más uso.",
    createdAt: "2026-09-02T12:00:00.000Z",
  },
];
