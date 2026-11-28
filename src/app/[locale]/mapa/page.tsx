import BuscarMapa from "@/components/BuscarMapa";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function MapaPage({ searchParams }: Props) {
  const query = await searchParams;
  // /mapa?zona=3 abre el mapa con esa zona ya seleccionada
  const zonaInicial = typeof query.zona === "string" ? query.zona : undefined;

  return (
    <div className="w-full text-brown">
      <BuscarMapa zonaInicial={zonaInicial} />
    </div>
  );
}
