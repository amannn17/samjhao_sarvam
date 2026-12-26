import { TalkScreen } from "@/components/TalkScreen";
import { lesson } from "@/lessons";
import { newMemory } from "@/lib/memory";

export default function Page() {
  return (
    <TalkScreen
      topic={lesson.title}
      invite={lesson.invite}
      opening={lesson.opening.show}
      labels={Object.fromEntries(lesson.ideas.map((i) => [i.id, i.label.show]))}
      fresh={newMemory(lesson)}
    />
  );
}
