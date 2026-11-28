import { getTranslations } from "next-intl/server";
import AlertasLista from "@/components/AlertasLista";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function AlertasPage({ searchParams }: Props) {
  const query = await searchParams;
  const t = await getTranslations("Alertas");

  const creada = typeof query.creada === "string" && query.creada ? t("creada", { zona: query.creada }) : null;
  const editada = typeof query.editada === "string" ? t("editada") : null;

  return <AlertasLista mensaje={creada ?? editada} />;
}
