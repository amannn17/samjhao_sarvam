import { screenIn } from "./local.ts";

/** Hinglish and English come with the page. The browser asks for any other language when it is chosen. */
export async function writtenScreens() {
  const [hinglish, english] = await Promise.all([screenIn("hi-IN"), screenIn("en-IN")]);
  return { "hi-IN": hinglish, "en-IN": english };
}
