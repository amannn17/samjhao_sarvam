// Lines that Sarvam has already translated, by their English text. They are there at once and
// cost nothing. A line that isn't here is translated live: see lib/local.ts. To correct a
// line, change it in its language's file.
import type { Translated } from "../lib/languages.ts";
import mr from "./mr-IN.json" with { type: "json" };
import bn from "./bn-IN.json" with { type: "json" };
import gu from "./gu-IN.json" with { type: "json" };
import pa from "./pa-IN.json" with { type: "json" };
import ta from "./ta-IN.json" with { type: "json" };
import te from "./te-IN.json" with { type: "json" };
import kn from "./kn-IN.json" with { type: "json" };
import ml from "./ml-IN.json" with { type: "json" };
import od from "./od-IN.json" with { type: "json" };

export const SAVED: Record<Translated, Record<string, string>> = {
  "mr-IN": mr,
  "bn-IN": bn,
  "gu-IN": gu,
  "pa-IN": pa,
  "ta-IN": ta,
  "te-IN": te,
  "kn-IN": kn,
  "ml-IN": ml,
  "od-IN": od,
};
