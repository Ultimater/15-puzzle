import type { Position } from "../../../data-structures/types.ts";
import { useRef, useState, useEffect } from "react";
import type { Sharing } from "../../../game/ports.ts";

export type SharedPosition = Position & { original: number[] | null };
function BoardPreview({ title, tiles }: { title: string; tiles: number[] }) {
  return (
    <figure>
      <figcaption>{title}</figcaption>
      <div className="mini-board">
        {tiles.map((tile, index) => (
          <span key={index} className={tile ? "" : "empty"}>
            {tile || ""}
          </span>
        ))}
      </div>
    </figure>
  );
}

function QrCode({ url, sharing }: { url: string; sharing: Sharing }) {
  const [image, setImage] = useState<string | false | null>(null);
  useEffect(() => {
    let active = true;
    sharing
      .qr(url)
      .then((image) => {
        if (active) setImage(image);
      })
      .catch(() => {
        if (active) setImage(false);
      });
    return () => {
      active = false;
    };
  }, [url, sharing]);
  if (image === null) return <p>Creating QR code…</p>;
  if (!image) return <p>QR code unavailable. You can still copy the link.</p>;
  return (
    <div className="qr-code">
      <img src={image} alt="Scan to open this puzzle" width="212" height="212" />
      <a download="15-puzzle.svg" href={image}>
        Download QR code
      </a>
    </div>
  );
}

export function Share({
  sharing,
  snapshot,
  compact,
  setCompact,
}: {
  sharing: Sharing;
  snapshot: SharedPosition;
  compact: boolean;
  setCompact: (value: boolean) => void;
}) {
  const canChoose = Boolean(
    snapshot.original && snapshot.original.join() !== snapshot.board.join(),
  );
  const solved = snapshot.board.join() === snapshot.goal.join();
  const [useScramble, setUseScramble] = useState(canChoose && solved);
  const [showQr, setShowQr] = useState(false);
  const [feedback, setFeedback] = useState<{ url: string; message: string } | null>(null);
  const preview = useRef<HTMLTextAreaElement>(null);
  const board = useScramble && snapshot.original ? snapshot.original : snapshot.board;
  const url = sharing.link({ board, goal: snapshot.goal }, compact);

  async function copy() {
    try {
      await sharing.copy(url);
      setFeedback({ url, message: "Link copied" });
    } catch {
      if (preview.current?.value !== url) return;
      preview.current.select();
      setFeedback({ url, message: "Copy the selected URL manually." });
    }
  }

  async function shareOnDevice() {
    try {
      await sharing.share?.(url);
    } catch (error) {
      if (!(error instanceof Error) || error.name !== "AbortError")
        setFeedback({ url, message: "Device sharing unavailable. Copy the link instead." });
    }
  }

  return (
    <section className="sharing" aria-label="Share a position">
      {canChoose && (
        <div className="scramble-option">
          <label className="share-choice">
            <input
              id="use-scramble"
              type="checkbox"
              aria-describedby="scramble-help"
              checked={useScramble}
              onChange={(event) => {
                setUseScramble(event.target.checked);
                setFeedback(null);
              }}
            />
            Use last scramble
          </label>
          <p id="scramble-help">Share the starting position without resetting your game.</p>
        </div>
      )}
      <div className="share-boards">
        <BoardPreview title="Start" tiles={board} />
        <BoardPreview title="Goal" tiles={snapshot.goal} />
      </div>
      <label id="share-label" htmlFor="share-url">
        Position link
      </label>
      <div className="share-row">
        <textarea
          id="share-url"
          ref={preview}
          readOnly
          value={url}
          onFocus={(event) => event.target.select()}
        />
        <button id="copy-link" type="button" className="apply" onClick={copy}>
          Copy link
        </button>
      </div>
      <div role="status">{feedback?.url === url && feedback.message}</div>
      <label className="compact-choice">
        <input
          type="checkbox"
          checked={compact}
          onChange={(event) => {
            setCompact(event.target.checked);
            setFeedback(null);
          }}
        />
        Use a shorter link for the same position
      </label>
      <div className="share-tools">
        <button type="button" aria-expanded={showQr} onClick={() => setShowQr(!showQr)}>
          {showQr ? "Hide" : "Show"} QR code
        </button>
        {sharing.share && (
          <button type="button" onClick={shareOnDevice}>
            Share via device
          </button>
        )}
        <a href={url} target="_blank" rel="noopener">
          Open in new tab ↗
        </a>
      </div>
      {showQr && <QrCode sharing={sharing} key={url} url={url} />}
    </section>
  );
}
