import { LessonPage } from "@/components/LessonPage";
import { lessons } from "@/lessons";

export const dynamicParams = false; // any other name is a page that doesn't exist
export const generateStaticParams = () => Object.keys(lessons["en-IN"]).map((lesson) => ({ lesson }));

export default async function Page({ params }: { params: Promise<{ lesson: string }> }) {
  return <LessonPage name={(await params).lesson} />;
}
