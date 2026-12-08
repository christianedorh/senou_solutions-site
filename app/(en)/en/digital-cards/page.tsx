import { DigitalCardsRoute } from "@/components/pages/DigitalCardsRoute";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("digitalCards", "en");

export default function Page() {
  return <DigitalCardsRoute locale="en" />;
}
