// Descarga las fotos de ejemplo de las zonas (generadas con Google Stitch) a public/zonas.
// Uso: node scripts/descargar-fotos.mjs
import { mkdir, writeFile } from "node:fs/promises";

const fotos = {
  "chapinero": "https://lh3.googleusercontent.com/aida-public/AB6AXuDBqmbppNzqMMXJvU-ImWxdzbxaTOmlxH4tDONHzssoWOpsZ4W0mrZaUslwEZJIMx_xDu-14QAFkJAEaN3dnuUkgXEZT4YTe3KwKIX_Pn9wEqOkDwhixcN1w6igsSIR7uqlFqqqbnLMglbdEWDGvjI_fXnmRbW9yXGsbT_sGKDSMCDHPnUNdyaev0MfAopaFCf5p7vWoC7PqiSUFqJuD-0Lfw0wwrNDUvR6HzOxgPgMV1ziIs5EDnxr",
  "teusaquillo": "https://lh3.googleusercontent.com/aida-public/AB6AXuDv2rszdEgl6uysEfLTNsA8sD3EmIM9RmXkq9x-qkkheRhrVlINfuGDTvjLUkFUiP3qLT-7kju4dVA4ZobPiG3YkBYt1qT4QSo2eahv7rtme7FZ2GMZI02-Wv-2if9jsj06ToBp-dX_3G9SxmryAUgZ9XK50ujaDFNtAesZ1wLWJ28bYwPLoZFWgAY9EDEBi9oE2FvtTZcZA0-f2A9Qq3VorfmJWVpcSS7YFWSuORvV4EMxyrv1CMfR",
  "santa-fe": "https://lh3.googleusercontent.com/aida-public/AB6AXuBNhE38sgMRwj-fK95XtDO3eBKLbKOOCxxpD5HBxiEBfj0sihXrTsharmgq20dR0XjmiyvmYv-YGb0QB0gh0afTuvqjJDrNS0oZ8dy9FmWl2bgkEOL4LVAeUdsj3wYEJ0IeoPPqOXdQdbl8MuRCh958R36sZY8HHhHgBIYgf4QhnRfD2WJFE4V5x4ZUTVXPcUNkun5FQ7l2CcO_qEoEzT4gm5KQkcI7YL7UljBk4rqFPXCrxF-nOLcA",
  "la-candelaria": "https://lh3.googleusercontent.com/aida-public/AB6AXuDWvFPfCW49ZI6f8l4_OgBMQzzunFq9NVzNp8ICqIL0I-q16Bl7jIJnpTUfI81H3ELlwQaBRraoPraRVaxQZkWKg5w92Uq7MyFkQl98LmG6TGH7M49IdSnfAXJ32c-Q3BzIWyIAjuAuOd0h2V19dU2FlZWPCNKLltAmtDN-MUXxWyECqK8qHddycgkHjZmbGKBBZi8RoDnFgMFFNkYe5h7Ogr8Y0ZmlKprqz-1NfxSVP-JkYbwTtf6S",
  "usaquen": "https://lh3.googleusercontent.com/aida-public/AB6AXuAxj7lZL_SCiMa7e4_JnEOGu9kXeZaMIled7Ft-98pUqBfNiczgVvLk-nkgqbYfUypJS19jgg74_XOEL03c5xuOSMV5vG9XWpbvPmvT7814oPCP0aenvRWSRc1Pt6cUYiXew0oNx5RvA6DIN-fyoxZMRnUJliAu9JvrfcYhhp8eVcsGKgT_7nDQxzEAUhPrTqX9JLIfpLtS5RjyB_Nof1p-nU_vM9CFf8EfglEyqa_qgy8ifyvpp_qM",
  "suba": "https://lh3.googleusercontent.com/aida-public/AB6AXuDlXGz-kb7jeXqMjJe2F86L3wpIPLpYgOjBCiea2eA1zE-8XH3AIi1TsS-C1IQt4trdcNljL32szRNERUpKUVwQYca7IwTTsomAXX6PQvJGoR-N3d2bhB_3L9NOn4zNDaLxZ0x2tkaWYlvnGhDBzpHfh3PdK4s4ZpDVlw4o7j880drvoHeQqA_RI7WBaHwCWeqsJJa9uf_XjG9cfTJXq1GQ1TOADXDCyayYkeJTPmNRZxmXwCjX35BW",
  "barrios-unidos": "https://lh3.googleusercontent.com/aida-public/AB6AXuCjtplO8RQylNMCvbEDwhXP0KQPfG-PfsjbV13ygC18lrjK3yZZvuwxgMe1XCatPbyJsvoMkrsnoS47HeTeWMPmi1X7QU34MEYvZfnoy3l2dB5ky03UTMAXi52FuIXAc_SIXG_7dcsoLI1djE04nO2uW3lxXq_JLOgS8Ejs7Ws-FbpBBMyxggsL1HNnmaa7-pQb8T1K5TpvelWyiFsY3c7t69vCjraPbXNouk3gnJHpSruwsZvJ5Z4W",
  "inicio": "https://lh3.googleusercontent.com/aida-public/AB6AXuB8lFQne7fHQ4rc1egAdODRXwDcWmNBOcrmzXnM2nEp4dVaW3IdnBOTda6gLMOfqK8MLALU5o4X7BkKUklp1PFok6-jijDkuhvao5YWm6oKYmOhU0KBI6NCBG56UGw7VHxartY_M5X1QnP39z0XETZZP-A9jNbQ0W5jgq2zhE3yKJUcDhQhtqWFY5ObIOnyWXsjyucjJMSVewXqGJ2yg8liwDtYk1gFbaU8EzHiKZdNuiVAQ2Jv2O6w",
};

await mkdir("public/zonas", { recursive: true });
for (const [nombre, url] of Object.entries(fotos)) {
  const res = await fetch(url);
  if (!res.ok) {
    console.error(`No se pudo descargar ${nombre}: ${res.status}`);
    continue;
  }
  await writeFile(`public/zonas/${nombre}.jpg`, Buffer.from(await res.arrayBuffer()));
  console.log(`OK public/zonas/${nombre}.jpg`);
}
