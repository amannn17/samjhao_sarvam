import { Front } from "@/components/Front";
import { waterCycle } from "@/lessons/water-cycle";
import { arrange } from "@/lib/layouts";
import { KNOWN_ALREADY } from "@/lib/profile";
import { writtenScreens } from "@/lib/screens";

/** The homepage. The app opens from it, without leaving the page. */
export default async function Page() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: KNOWN_ALREADY }} />
      <Front written={await writtenScreens()} drawing={arrange(waterCycle)} />
    </>
  );
}
