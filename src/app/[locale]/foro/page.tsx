import ForoLista from "@/components/ForoLista";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function ForoPage({ searchParams }: Props) {
  const query = await searchParams;
  const zonaIdInicial = typeof query.zonaId === "string" ? query.zonaId : "";
  return <ForoLista zonaIdInicial={zonaIdInicial} />;
}
