// Chiku's notebook. All four ideas stay as open questions for now: nothing is
// marked until the fair marking is built.
const LINES = [190, 150, 200, 165];

export function Notebook() {
  return (
    <section className="notebook" aria-label="Chiku ki copy: abhi khaali hai">
      <h2>Chiku ki copy</h2>
      <ul>
        {LINES.map((width) => (
          <li key={width}>
            <span className="dots" style={{ width }} />
            <span className="mark">?</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
