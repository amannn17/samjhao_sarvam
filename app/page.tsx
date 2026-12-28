import { HomeScreen } from "@/components/HomeScreen";
import { screenIn } from "@/lib/local";
import { KNOWN_ALREADY } from "@/lib/profile";

/** Hinglish and English come with the page. The browser asks for any other language when it is chosen. */
export default async function Page() {
  const [hinglish, english] = await Promise.all([screenIn("hi-IN"), screenIn("en-IN")]);
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: KNOWN_ALREADY }} />
      <HomeScreen written={{ "hi-IN": hinglish, "en-IN": english }} />
    </>
  );
}
