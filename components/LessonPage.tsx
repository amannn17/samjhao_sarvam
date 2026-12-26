import { TalkScreen } from "./TalkScreen";
import { lessons } from "@/lessons";
import { newMemory } from "@/lib/memory";

export function LessonPage({ name }: { name: string }) {
  const lesson = lessons[name];
  return (
    <TalkScreen
      lesson={name}
      topic={lesson.title}
      invite={lesson.invite}
      opening={lesson.opening.show}
      labels={Object.fromEntries(lesson.ideas.map((i) => [i.id, i.label.show]))}
      terms={Object.fromEntries(lesson.ideas.map((i) => [i.id, i.term?.name]))}
      fresh={newMemory(lesson)}
    />
  );
}
