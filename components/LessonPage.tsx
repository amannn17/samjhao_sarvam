import { TalkScreen } from "./TalkScreen";
import { DEFAULT_LANGUAGE } from "@/lib/languages";
import { talkIn } from "@/lib/local";

/** One lesson on its own, at its own link. */
export const LessonPage = async ({ name }: { name: string }) => <TalkScreen {...await talkIn(DEFAULT_LANGUAGE, name)} />;
