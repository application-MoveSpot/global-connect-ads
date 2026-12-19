/** Quatre cadrages schématiques distincts, sans recadrer ni inverser une même photo. */
export function PoseurPhotoDiagram({ view }: { view: "front" | "rear" | "driver" | "passenger" }) {
  const face = view === "front" || view === "rear";
  const front = view === "front";
  const driver = view === "driver";
  return (
    <svg
      viewBox="0 0 420 140"
      role="img"
      aria-label={`Vue véhicule : ${view}`}
      className="size-full text-foreground"
    >
      <g stroke="currentColor" strokeWidth="3" strokeLinejoin="round">
        {face ? (
          <>
            <rect x="111" y="17" width="198" height="108" rx="16" className="fill-background" />
            {front ? (
              <>
                <path d="M135 29H285L293 65H127Z" className="fill-muted" />
                <circle cx="153" cy="53" r="10" fill="none" />
                <path d="M126 75H294V96H126Z" className="fill-primary" stroke="none" />
                <path d="M167 105H253M137 109H150M270 109H283" />
                <path d="M128 75L137 96M292 75L283 96" />
              </>
            ) : (
              <>
                <path d="M210 19V115" fill="none" />
                <path d="M129 35H192V66H129ZM228 35H291V66H228Z" className="fill-muted" />
                <path
                  d="M127 76H202V104H127ZM218 76H293V104H218Z"
                  className="fill-primary"
                  stroke="none"
                />
                <path d="M117 80V111M303 80V111M188 72H197M223 72H232" />
              </>
            )}
            <path d="M124 126V133M296 126V133" strokeWidth="12" />
          </>
        ) : (
          <g transform={driver ? undefined : "translate(420 0) scale(-1 1)"}>
            <path d="M32 106V76L75 25H346Q380 25 386 48V108H32Z" className="fill-background" />
            <path d="M83 37H123V71H53Z" className="fill-muted" />
            <path d="M139 29V108M151 74H169" fill="none" />
            <rect
              x="153"
              y="44"
              width="214"
              height="51"
              rx="3"
              className="fill-primary"
              stroke="none"
            />
            <circle cx="93" cy="110" r="19" className="fill-foreground" />
            <circle cx="334" cy="110" r="19" className="fill-foreground" />
            <circle cx="93" cy="110" r="9" className="fill-background" />
            <circle cx="334" cy="110" r="9" className="fill-background" />
            {driver && <path d="M80 65L94 53M86 59L97 67" fill="none" />}
            {!driver && <path d="M197 29V106M208 73H224" fill="none" />}
          </g>
        )}
      </g>
    </svg>
  );
}
