import { TalkScreen, type TalkProps } from "./TalkScreen";
import { lessons } from "@/lessons";
import { DEFAULT_LANGUAGE, type Language } from "@/lib/languages";
import { newMemory } from "@/lib/memory";

/** The parts of a lesson that the browser needs. The answers stay on the server. */
export function forTalk(name: string, language: Language): TalkProps {
  const lesson = lessons[language][name];
  return {
    language,
    lesson: name,
    topic: lesson.title,
    invite: lesson.invite,
    opening: lesson.opening.show,
    labels: Object.fromEntries(lesson.ideas.map((i) => [i.id, i.label.show])),
    terms: Object.fromEntries(lesson.ideas.map((i) => [i.id, i.term?.name])),
    fresh: newMemory(lesson),
  };
}

/** One lesson on its own, at its own link. */
export const LessonPage = ({ name }: { name: string }) => <TalkScreen {...forTalk(name, DEFAULT_LANGUAGE)} />;
