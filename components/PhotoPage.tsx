// Teaching from your own book: the page of the notebook where the photo lies, and its buttons.
import type { ReactNode } from "react";
import { Cross, List, SideButton } from "./SideButton";
import type { Written } from "@/lib/languages";
import type { PHOTO_WORDS } from "@/lib/photoWords";

type Words = (typeof PHOTO_WORDS)["hi-IN"];

export const Camera = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 7.5 H7 L9 4.5 H15 L17 7.5 H21.5 V19.5 H2.5 Z" />
    <circle cx="12" cy="13" r="3.7" />
  </svg>
);

const Pictures = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <path d="M3 4.5 H21 V19.5 H3 Z M3.5 17 L9 11 L13 15 L16 12.5 L20.5 17" />
    <path d="M15.6 8.6 H15.7" strokeWidth="3" />
  </svg>
);

/** Below the topics: an extra to try, so it is quieter than they are. */
export const PhotoLink = ({ words, onTap }: { words: Words; onTap: () => void }) => (
  <button type="button" className="chip" onClick={onTap}>
    <Camera size={22} />
    <span>{words.row}</span>
  </button>
);

/** Document AI reads best when it knows the language of the page. */
export const BookLanguage = ({ words, book, onPick }: { words: Words; book: Written; onPick: (book: Written) => void }) => (
  <div className="book-in" role="group" aria-label={words.bookIn}>
    <span>{words.bookIn}</span>
    {(["en-IN", "hi-IN"] as const).map((id) => (
      <button key={id} type="button" className="chip" aria-pressed={book === id} onClick={() => onPick(id)}>
        {id === "en-IN" ? "English" : "Hindi"}
      </button>
    ))}
  </div>
);

/** The photo lies in the notebook while he reads it. Before that, there is an empty page. */
export const PhotoPage = ({ words, photo, reading }: { words: Words; photo: string | null; reading: boolean }) => (
  <section className={`snap ${reading ? "reading" : ""}`} aria-label={words.yours}>
    {/* eslint-disable-next-line @next/next/no-img-element -- it never leaves the phone this way */}
    <div className="print">{photo ? <img src={photo} alt={words.yours} /> : <Camera size={54} />}</div>
  </section>
);

/** A file button that looks like our other buttons. "camera" opens the camera at once. */
function Pick({ className, camera, onTap, onPhoto, children }: { className: string; camera?: boolean; onTap: () => void; onPhoto: (file: File) => void; children: ReactNode }) {
  return (
    <label className={className}>
      {children}
      <input
        className="unseen"
        type="file"
        accept="image/*"
        capture={camera ? "environment" : undefined}
        onClick={onTap}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // so that the same photo can be chosen again
          if (file) onPhoto(file);
        }}
      />
    </label>
  );
}

export function PhotoButtons({ words, reading, onTap, onPhoto, onBack }: { words: Words; reading: boolean; onTap: () => void; onPhoto: (file: File) => void; onBack: () => void }) {
  if (reading)
    return (
      <div className="buttons alone">
        <SideButton label={words.cancel} onTap={onBack}>
          <Cross />
        </SideButton>
      </div>
    );
  return (
    <div className="buttons">
      <Pick className="side" onTap={onTap} onPhoto={onPhoto}>
        <span className="round">
          <Pictures />
        </span>
        {words.gallery}
      </Pick>
      <Pick className="mic start" camera onTap={onTap} onPhoto={onPhoto}>
        <span className="disc">
          <Camera size={40} />
        </span>
        <span className="label">{words.take}</span>
      </Pick>
      <SideButton label={words.topics} onTap={onBack}>
        <List />
      </SideButton>
    </div>
  );
}
