import type { EscenaTeleprompter } from "@/lib/tipos";

const sufijoParte = (numero: number, de: number) =>
  ` · parte ${numero} de ${de}`;

// Una escena de voz larga se graba por partes para no leerla de un tirón. Cada parte es una
// entrada más del teleprompter (`E07-2`, solo con sus frases): se navega, se graba y se sube
// igual que una escena. Cuando están todas, la API las une en `E07.wav`.
export function expandirPartes(
  escenas: EscenaTeleprompter[],
): EscenaTeleprompter[] {
  return escenas.flatMap((escena) => {
    const partes = escena.partes ?? [];
    if (escena.modo !== "voz" || partes.length < 2) return [escena];
    return partes.map(
      ({ numero, desde, hasta, grabada, toma, version_toma }) => ({
        ...escena,
        id: `${escena.id}-${numero}`,
        titulo: `${escena.titulo}${sufijoParte(numero, partes.length)}`,
        cues: escena.cues.slice(desde, hasta),
        grabada,
        toma,
        version_toma,
        partes: [],
        parte: { escena: escena.id, numero, de: partes.length, desde, hasta },
      }),
    );
  });
}

// La escena del guion (y del montaje) a la que pertenece una entrada del teleprompter.
export const idEscenaBase = (escena: EscenaTeleprompter) =>
  escena.parte?.escena ?? escena.id;

// El título de la escena del guion, sin el «· parte N de M» que lleva cada parte.
export function tituloEscenaBase(escena: EscenaTeleprompter): string {
  if (!escena.parte) return escena.titulo;
  const sufijo = sufijoParte(escena.parte.numero, escena.parte.de);
  return escena.titulo.endsWith(sufijo)
    ? escena.titulo.slice(0, -sufijo.length)
    : escena.titulo;
}

// Id de una escena (`E07`) o de una de sus partes (`E07-2`): lo que aceptan la subida de tomas
// y la edición de textos.
export const ID_ESCENA_O_PARTE = /^E\d{2}(?:-\d{1,2})?$/;
const PATRON_PARTE = /^(E\d{2})-(\d{1,2})$/;

export function separarIdParte(id: string): {
  escena: string;
  parte: number | null;
} {
  const coincidencia = id.match(PATRON_PARTE);
  return coincidencia
    ? { escena: coincidencia[1], parte: Number(coincidencia[2]) }
    : { escena: id, parte: null };
}
