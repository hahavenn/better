import type {
  ImageEditorHistory,
  ImageEditorSize,
} from "~/types/media/imageEditor.js";

type Matrix = {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
};
const IDENTITY: Matrix = {
  a: 1,
  b: 0,
  c: 0,
  d: 1,
  e: 0,
  f: 0,
};

/**
 * Compose two affine transforms in drawing order.
 *
 * @param outer - Transform applied last.
 * @param inner - Transform applied first.
 * @return Combined source-to-destination transform.
 */
function __multiply(outer: Matrix, inner: Matrix): Matrix {
  return {
    a: outer.a * inner.a + outer.c * inner.b,
    b: outer.b * inner.a + outer.d * inner.b,
    c: outer.a * inner.c + outer.c * inner.d,
    d: outer.b * inner.c + outer.d * inner.d,
    e: outer.a * inner.e + outer.c * inner.f + outer.e,
    f: outer.b * inner.e + outer.d * inner.f + outer.f,
  };
}

/**
 * Map the original and each annotation directly into the final crop.
 *
 * @description
 * Every crop/rotation keeps its output inside its previous image boundary.
 * Their composition therefore needs only the final canvas clip. Replaying
 * directly from the original avoids repeated resampling and large temporary
 * surfaces when a small crop comes from a much larger image.
 *
 * @param source - Original bitmap dimensions.
 * @param history - Commands at the accepted undo position.
 * @return Final photo matrix and a suffix matrix for each annotation.
 */
export default function (source: ImageEditorSize, history: ImageEditorHistory) {
  let size = {
    width: source.width,
    height: source.height,
  };
  const commands = history.operations.slice(0, history.cursor);
  const transforms: Matrix[] = [];
  for (const command of commands) {
    if (command.kind === "stroke" || command.kind === "text") {
      transforms.push(IDENTITY);
      continue;
    }
    if (command.kind === "crop") {
      transforms.push({
        ...IDENTITY,
        e: -command.x,
        f: -command.y,
      });
      size = {
        width: command.width,
        height: command.height,
      };
      continue;
    }
    const next = command.kind === "flip" ? size : command;
    const radians =
      command.kind === "rotate" ? (command.angle * Math.PI) / 180 : 0;
    const cosine = Math.cos(radians);
    const sine = Math.sin(radians);
    const a =
      command.kind === "flip" && command.axis === "horizontal" ? -1 : cosine;
    const d =
      command.kind === "flip" && command.axis === "vertical" ? -1 : cosine;
    transforms.push({
      a,
      b: sine,
      c: -sine,
      d,
      e: next.width / 2 - (a * size.width) / 2 + (sine * size.height) / 2,
      f: next.height / 2 - (sine * size.width) / 2 - (d * size.height) / 2,
    });
    size = {
      width: next.width,
      height: next.height,
    };
  }
  let photo = IDENTITY;
  const annotations: Matrix[] = new Array(commands.length);
  for (let index = commands.length - 1; index >= 0; index--) {
    annotations[index] = photo;
    photo = __multiply(photo, transforms[index] ?? IDENTITY);
  }
  return {
    photo,
    annotations,
    size,
  };
}
