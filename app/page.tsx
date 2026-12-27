import { HomeScreen } from "@/components/HomeScreen";
import { forTalk } from "@/components/LessonPage";
import type { TalkProps } from "@/components/TalkScreen";
import { lessons } from "@/lessons";
import { LANGUAGES, type Language } from "@/lib/languages";

export default function Page() {
  const talks = Object.fromEntries(
    LANGUAGES.map(({ id }) => [id, Object.fromEntries(Object.keys(lessons[id]).map((name) => [name, forTalk(name, id)]))]),
  ) as Record<Language, Record<string, TalkProps>>;
  return <HomeScreen talks={talks} />;
}
