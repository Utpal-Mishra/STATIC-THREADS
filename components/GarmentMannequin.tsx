import { useId, type ReactNode } from "react";
import { dressMannequin, type DressedGarment, type GarmentKind, type MannequinPiece } from "@/lib/garment-mannequin";

// Drawn in the browser from saved clothing details. Never uses a photo of a person.
const mirror = "matrix(-1 0 0 1 400 0)";
const path = {
  neck: "M185 92 Q187 112 176 122 Q200 136 224 122 Q213 112 215 92Z",
  torso: "M178 118 Q156 126 143 131 Q132 140 136 172 Q147 212 154 250 Q147 275 147 304 L200 326 L253 304 Q253 275 246 250 Q253 212 264 172 Q268 140 257 131 Q244 126 222 118 Q200 132 178 118Z",
  arm: "M146 130 Q122 134 117 172 Q113 215 108 250 Q101 286 101 312 Q101 338 111 341 Q121 338 122 314 Q129 276 134 238 Q141 204 144 172Z",
  leg: "M147 298 Q143 362 156 430 Q157 492 169 556 L191 556 Q197 484 196 430 Q200 372 200 318Z",
  foot: "M169 548 Q163 566 151 577 Q154 586 176 585 Q193 582 191 548Z",
  body: "M177 117 Q200 140 223 117 L259 130 Q271 141 266 174 Q256 214 254 304 Q200 314 146 304 Q144 214 134 174 Q129 141 141 130Z",
  vest: "M170 116 Q200 158 230 116 L243 121 Q238 156 262 178 Q255 216 254 302 Q200 312 146 302 Q145 216 138 178 Q162 156 157 121Z",
  tunic: "M177 117 Q200 136 223 117 L259 130 Q271 141 266 174 Q254 220 258 280 Q266 350 268 414 Q200 426 132 414 Q134 350 142 280 Q146 220 134 174 Q129 141 141 130Z",
  shortSleeve: "M146 128 Q119 132 111 164 L103 212 Q119 223 138 217 L147 176Z",
  longSleeve: "M146 128 Q117 132 110 172 Q105 222 96 304 Q109 313 126 307 Q135 254 142 208 L147 172Z",
  trousers: "M150 264 Q200 274 250 264 Q262 330 249 432 L237 557 Q221 564 206 557 Q206 442 200 338 Q194 442 194 557 Q179 564 163 557 L151 432 Q138 330 150 264Z",
  shorts: "M150 264 Q200 274 250 264 Q260 318 257 402 Q230 411 206 404 L200 338 L194 404 Q170 411 143 402 Q140 318 150 264Z",
  skirt: "M151 262 Q200 272 249 262 Q266 340 271 424 Q200 440 129 424 Q134 340 151 262Z",
  longSkirt: "M151 262 Q200 272 249 262 Q270 390 278 544 Q200 562 122 544 Q130 390 151 262Z",
  dress: "M170 117 Q200 152 230 117 L256 129 Q264 150 260 176 Q246 222 246 252 Q266 336 272 434 Q200 450 128 434 Q134 336 154 252 Q154 222 140 176 Q136 150 144 129Z",
  longDress: "M170 117 Q200 152 230 117 L256 129 Q264 150 260 176 Q246 222 246 252 Q270 390 280 548 Q200 566 120 548 Q130 390 154 252 Q154 222 140 176 Q136 150 144 129Z",
  jacket: "M178 113 Q154 122 139 130 Q127 141 132 176 Q142 216 138 314 Q158 322 183 318 Q178 236 187 168Z",
  coat: "M178 113 Q154 122 139 130 Q127 141 132 176 Q142 226 130 430 Q156 440 184 434 Q178 256 187 168Z",
  lapel: "M178 113 L166 128 L160 160 L171 164 L187 196 L188 168Z",
  shoe: "M167 550 Q160 566 146 577 Q143 588 156 590 L189 590 Q196 578 192 550 Q179 556 167 550Z",
  boot: "M161 496 Q163 540 160 562 Q144 574 144 588 L190 590 Q197 556 195 496 Q178 503 161 496Z"
};
const shown: Record<GarmentKind, string> = {
  tee: "T-shirt", vest: "sleeveless top", "long-top": "long-sleeve top", shirt: "shirt", "short-shirt": "short-sleeve shirt", knit: "knitwear", tunic: "tunic",
  trousers: "trousers", shorts: "shorts", skirt: "skirt", "long-skirt": "long skirt", dress: "dress", "long-dress": "long dress", drape: "draped garment",
  jumpsuit: "jumpsuit", set: "matching set", jacket: "jacket", coat: "coat", shoes: "shoes", boots: "boots", cap: "cap", bag: "bag", scarf: "scarf", tie: "tie", belt: "belt"
};
// Back to front, so shoes sit under trousers and layers sit over tops.
const drawOrder = ["feet", "bottom", "top", "belt", "full", "tie", "layer", "scarf", "bag", "head"];

function Garment({ garment, id }: { garment: DressedGarment; id: string }) {
  const { kind, colour, pattern } = garment;
  const light = parseInt(colour.slice(1, 3), 16) * .3 + parseInt(colour.slice(3, 5), 16) * .59 + parseInt(colour.slice(5, 7), 16) * .11 > 95;
  const line = light ? "rgba(20,24,22,.42)" : "rgba(255,255,255,.3)";
  const patternId = `${id}-${garment.slot}`;
  const fabric = (d: string, key: string, transform?: string) => <g key={key} transform={transform}>
    <path d={d} fill={colour} stroke={line} strokeWidth="1.2" strokeLinejoin="round" />
    {pattern ? <path d={d} fill={`url(#${patternId})`} /> : null}
    <path d={d} fill={`url(#${id}-shade)`} />
  </g>;
  const both = (d: string, key: string) => [fabric(d, `${key}-l`), fabric(d, `${key}-r`, mirror)];
  const detail = (d: string, key: string, both = false) => <g key={key} fill="none" stroke={line} strokeWidth="1.3" strokeLinecap="round"><path d={d} />{both ? <path d={d} transform={mirror} /> : null}</g>;
  const collar = [<g key="collar" fill={colour} stroke={line} strokeWidth="1.3" strokeLinejoin="round"><path d="M178 113 L200 140 L184 154 L168 121Z" /><path d="M178 113 L200 140 L184 154 L168 121Z" transform={mirror} /></g>, detail("M200 141 L200 306", "placket"), <g key="buttons" fill={line}>{[166, 194, 222, 250, 278].map(y => <circle key={y} cx="200" cy={y} r="2" />)}</g>];
  const fly = detail("M200 270 Q203 304 200 338 M156 280 Q162 296 151 306 M178 356 Q174 440 178 548", "fly");
  let art: ReactNode;
  switch (kind) {
    case "tee": art = [...both(path.shortSleeve, "sleeve"), fabric(path.body, "body"), detail("M174 119 Q200 147 226 119", "neck")]; break;
    case "vest": art = fabric(path.vest, "body"); break;
    case "long-top": art = [...both(path.longSleeve, "sleeve"), fabric(path.body, "body"), detail("M174 119 Q200 147 226 119", "neck")]; break;
    case "knit": art = [...both(path.longSleeve, "sleeve"), fabric(path.body, "body"), detail("M173 120 Q200 151 227 120 M147 290 Q200 301 253 290", "rib"), detail("M98 292 Q112 300 128 294", "cuff", true)]; break;
    case "shirt": art = [...both(path.longSleeve, "sleeve"), fabric(path.body, "body"), ...collar, detail("M98 290 Q112 298 128 292", "cuff", true)]; break;
    case "short-shirt": art = [...both(path.shortSleeve, "sleeve"), fabric(path.body, "body"), ...collar]; break;
    case "tunic": art = [...both(path.longSleeve, "sleeve"), fabric(path.tunic, "body"), detail("M176 118 Q200 142 224 118 M200 134 L200 206", "neck"), detail("M140 412 Q146 370 144 346", "slit", true)]; break;
    case "trousers": art = [fabric(path.trousers, "body"), fly, detail("M222 356 Q226 440 222 548 M150 276 Q200 286 250 276", "crease")]; break;
    case "shorts": art = [fabric(path.shorts, "body"), detail("M200 270 L200 338 M150 276 Q200 286 250 276", "fly")]; break;
    case "skirt": art = [fabric(path.skirt, "body"), detail("M150 274 Q200 284 250 274", "waist"), detail("M176 300 Q168 360 164 420", "fold", true)]; break;
    case "long-skirt": art = [fabric(path.longSkirt, "body"), detail("M150 274 Q200 284 250 274", "waist"), detail("M178 300 Q164 420 160 540", "fold", true)]; break;
    case "dress": art = [fabric(path.dress, "body"), detail("M154 252 Q200 263 246 252", "waist"), detail("M178 280 Q166 360 162 430", "fold", true)]; break;
    case "long-dress": art = [fabric(path.longDress, "body"), detail("M154 252 Q200 263 246 252", "waist"), detail("M178 280 Q162 420 158 544", "fold", true)]; break;
    case "drape": art = [fabric(path.longDress, "body"), fabric("M252 126 Q236 122 224 128 Q186 200 146 262 L152 312 Q222 250 262 150Z", "sash"), detail("M240 130 Q206 206 152 288 M178 330 Q164 440 160 540 M200 326 L200 552 M222 326 Q236 440 240 540", "fold")]; break;
    case "jumpsuit": art = [...both(path.shortSleeve, "sleeve"), fabric(path.trousers, "legs"), fabric(path.body, "body"), detail("M200 140 L200 300 M150 258 Q200 269 250 258", "zip")]; break;
    case "set": art = [fabric(path.trousers, "legs"), fly, ...both(path.longSleeve, "sleeve"), fabric(path.body, "body"), detail("M174 119 Q200 147 226 119", "neck")]; break;
    case "jacket": case "coat": art = [...both(path.longSleeve, "sleeve"), ...both(path[kind], "front"), detail(path.lapel, "lapel", true), detail(kind === "coat" ? "M146 300 L172 304" : "M146 262 L172 266", "pocket", true)]; break;
    case "shoes": art = [...both(path.shoe, "shoe"), detail("M147 584 L191 584 M170 560 L186 562", "sole", true)]; break;
    case "boots": art = [...both(path.boot, "boot"), detail("M146 584 L191 584", "sole", true)]; break;
    case "cap": art = [fabric("M169 50 Q169 18 200 18 Q231 18 231 50 Q200 42 169 50Z", "crown"), fabric("M170 48 Q200 38 230 48 Q240 57 236 61 Q200 50 164 61 Q160 57 170 48Z", "peak")]; break;
    case "bag": art = [<path key="handle" d="M274 336 Q276 298 289 298 Q302 298 304 336" fill="none" stroke={colour} strokeWidth="5" />, fabric("M264 334 L314 334 L320 398 Q290 404 260 398Z", "bag")]; break;
    case "scarf": art = [fabric("M172 104 Q200 122 228 104 Q236 122 226 132 Q200 146 174 132 Q164 122 172 104Z", "wrap"), fabric("M178 130 L202 136 L198 236 L172 234Z", "tail")]; break;
    case "tie": art = fabric("M193 136 L207 136 L204 150 L211 236 L200 250 L189 236 L196 150Z", "tie"); break;
    case "belt": art = [fabric("M150 262 Q200 272 250 262 L251 276 Q200 286 149 276Z", "belt"), detail("M193 266 L207 266 L207 282 L193 282Z", "buckle")]; break;
  }
  return <g data-garment={kind}>
    {pattern ? <defs><pattern id={patternId} width="16" height="16" patternUnits="userSpaceOnUse"><path d={pattern === "stripe" ? "M0 8H16" : "M0 8H16M8 0V16"} stroke={line} strokeWidth={pattern === "stripe" ? 3 : 4} opacity=".7" /></pattern></defs> : null}
    {art}
  </g>;
}

export function GarmentMannequin({ pieces, label, note = false }: { pieces: MannequinPiece[]; label?: string; note?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { garments, notShown } = dressMannequin(pieces);
  const ordered = [...garments].sort((a, b) => drawOrder.indexOf(a.slot) - drawOrder.indexOf(b.slot));
  const description = garments.length ? garments.map(g => `${g.piece.name || "Unnamed piece"} (${shown[g.kind]})`).join(", ") : "no drawable clothing yet";
  const uncoloured = garments.filter(g => !g.colourKnown);
  const names = (list: MannequinPiece[]) => list.map(piece => piece.name || "Unnamed piece").join(", ");
  return <figure className="garment-mannequin">
    <svg role="img" aria-label={`${label ?? "Mannequin"} wearing ${description}`} viewBox="40 6 320 600" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id={`${id}-skin`}><stop offset="0" stopColor="#a99d8c" /><stop offset=".45" stopColor="#ddd2c1" /><stop offset="1" stopColor="#9c907f" /></linearGradient>
        <linearGradient id={`${id}-shade`}><stop offset="0" stopColor="#000" stopOpacity=".3" /><stop offset=".4" stopColor="#fff" stopOpacity=".09" /><stop offset="1" stopColor="#000" stopOpacity=".26" /></linearGradient>
        <radialGradient id={`${id}-floor`}><stop offset="0" stopColor="#000" stopOpacity=".6" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="200" cy="588" rx="112" ry="13" fill={`url(#${id}-floor)`} />
      <g fill={`url(#${id}-skin)`}>
        {[path.foot, path.leg, path.arm].map(d => <g key={d}><path d={d} /><path d={d} transform={mirror} /></g>)}
        <path d={path.torso} /><path d={path.neck} /><path d="M200 22 Q228 22 228 58 Q226 98 200 103 Q174 98 172 58 Q172 22 200 22Z" />
      </g>
      {ordered.map(garment => <Garment key={garment.slot} garment={garment} id={id} />)}
    </svg>
    {note || notShown.length || uncoloured.length ? <figcaption>
      {note ? <span>Drawn from your clothing details, not from a photo. Cut and shade are approximate.</span> : null}
      {uncoloured.length ? <span>Add a colour for: {names(uncoloured.map(garment => garment.piece))}.</span> : null}
      {notShown.length ? <span>Not drawn: {names(notShown)}.</span> : null}
    </figcaption> : null}
  </figure>;
}
