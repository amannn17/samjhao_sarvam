import { HomeScreen } from "@/components/HomeScreen";
import { screenIn } from "@/lib/local";

/** Hinglish and English come with the page. The browser asks for any other language when it is chosen. */
export default async function Page() {
  const [hinglish, english] = await Promise.all([screenIn("hi-IN"), screenIn("en-IN")]);
  return <HomeScreen written={{ "hi-IN": hinglish, "en-IN": english }} />;
}
