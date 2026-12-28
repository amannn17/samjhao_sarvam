import { HomeScreen } from "@/components/HomeScreen";
import { KNOWN_ALREADY } from "@/lib/profile";
import { writtenScreens } from "@/lib/screens";

/** The app itself, without the homepage before it. */
export default async function Page() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: KNOWN_ALREADY }} />
      <HomeScreen written={await writtenScreens()} />
    </>
  );
}
