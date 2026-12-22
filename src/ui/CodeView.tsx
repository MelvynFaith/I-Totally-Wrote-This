interface Props {
  path: string;
  start: number;
  code: string[];
  highlight?: number[];
}

/** Repo code is always rendered as plain text. */
export function CodeView({ path, start, code, highlight = [] }: Props) {
  return (
    <figure className="code">
      <figcaption>
        {path} · {code.length === 1 ? `line ${start}` : `lines ${start}–${start + code.length - 1}`}
      </figcaption>
      <pre>
        {code.map((line, i) => {
          const marked = highlight.includes(start + i);
          return (
            <span key={i} className={marked ? "line marked" : "line"}>
              <span className="number" aria-hidden="true">
                {start + i}
              </span>
              {marked ? <mark>{line}</mark> : <code>{line}</code>}
            </span>
          );
        })}
      </pre>
    </figure>
  );
}
