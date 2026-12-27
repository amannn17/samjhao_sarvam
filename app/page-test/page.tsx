import type { Metadata } from "next";
import { PageTest } from "@/components/PageTest";

export const metadata: Metadata = { title: "Samjhao: textbook photo test", robots: { index: false } };

export default function Page() {
  return <PageTest />;
}
