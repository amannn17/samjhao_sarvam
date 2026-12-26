import type { Metadata } from "next";
import { MarkingTest } from "@/components/MarkingTest";

export const metadata: Metadata = { title: "Samjhao: fairness test", robots: { index: false } };

export default function Page() {
  return <MarkingTest />;
}
