"use client";
import { useState } from "react";
import { mannequinLook, type MannequinLook, type MannequinPiece } from "@/lib/garment-mannequin";

const poses = ["Walking", "Sitting", "Front", "Back", "Side"] as const;

function Crop({ look, pose, alt, onError }: { look: MannequinLook; pose: number; alt: string; onError?: () => void }) {
  const [x, y, width, height] = look.crops[pose];
  const percent = (value: number) => `${value * 100}%`;
  // Panels narrower than the 4:5 tile keep their own shape and fade out at the sides.
  return <span className="mannequin-crop" data-narrow={width / height < .77 || undefined} style={{ aspectRatio: `${width} / ${height}` }}>
    <img src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${look.asset}`} alt={alt} loading="lazy" decoding="async" onError={onError}
      style={{ width: percent(look.width / width), height: percent(look.height / height), left: percent(-x / width), top: percent(-y / height) }} />
  </span>;
}

function Piece({ piece, pose, named }: { piece: MannequinPiece; pose: number; named: boolean }) {
  const [failed, setFailed] = useState(false);
  const look = mannequinLook(piece);
  return <figure className="mannequin-piece" data-region={look?.region}>
    <div className="mannequin-frame">{look && !failed
      ? <Crop look={look} pose={pose} alt={`${piece.name} on the mannequin, ${poses[pose].toLowerCase()}`} onError={() => setFailed(true)} />
      : <p>{failed ? "The mannequin picture could not be loaded." : "No mannequin picture for this type of piece yet."}</p>}</div>
    {named || (look && !look.exact) ? <figcaption>{named ? <strong>{piece.name}</strong> : null}{look && !look.exact ? <span>Closest picture: {look.shows}</span> : null}</figcaption> : null}
  </figure>;
}

/** Saved clothing on the photographed mannequin: tops from the waist up, bottoms from the waist down, coats and dresses in full. */
export function GarmentMannequin({ pieces }: { pieces: MannequinPiece[] }) {
  const [pose, setPose] = useState(2);
  if (!pieces.length) return null;
  const single = pieces.length === 1 ? mannequinLook(pieces[0]) : null;
  const pictured = pieces.length > 1 ? pieces.some(piece => mannequinLook(piece)) : single !== null;
  return <div className="garment-mannequin" data-count={pieces.length > 1 ? "many" : "one"}>
    <div className="mannequin-pieces">{pieces.map((piece, index) => <Piece key={`${index}-${piece.name}-${piece.category}-${piece.colour ?? ""}`} piece={piece} pose={pose} named={pieces.length > 1} />)}</div>
    {pictured ? <div className="mannequin-poses" role="group" aria-label="Mannequin poses">{poses.map((name, index) =>
      <button type="button" key={name} aria-label={`Show ${name.toLowerCase()} view`} aria-pressed={pose === index} onClick={() => setPose(index)}>
        {single ? <span className="mannequin-thumb" aria-hidden="true"><Crop look={single} pose={index} alt="" /></span> : null}<span>{name}</span>
      </button>)}</div> : null}
  </div>;
}
