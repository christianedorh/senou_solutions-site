import { readFileSync } from "node:fs";
import { join } from "node:path";

export const metadata = {
  title: "Cartes digitales | SENOU Solutions",
  description: "Découvrez nos cartes de visite NFC Basique, Premium et VIP personnalisables.",
};

export default function DigitalCardsPage() {
  const document = readFileSync(join(process.cwd(), "public/cartes-digitales.html"), "utf8");
  const content = document.slice(document.indexOf("<style>"), document.indexOf("<script>"));
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: content }} />
      <VipContactScript />
    </>
  );
}

import { VipContactScript } from "./vip-contact";
