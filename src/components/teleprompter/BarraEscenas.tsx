import { idEscenaBase, tituloEscenaBase } from "@/lib/teleprompter/partes";
import { textoLegible } from "@/lib/texto-legible";
import type { EscenaTeleprompter } from "@/lib/tipos";

// Una escena del guion y las entradas del teleprompter que le tocan: ella sola, o sus partes.
interface GrupoEscena {
  id: string;
  titulo: string;
  modo: EscenaTeleprompter["modo"];
  indices: number[];
}

function agrupar(escenas: EscenaTeleprompter[]): GrupoEscena[] {
  const grupos = new Map<string, GrupoEscena>();
  escenas.forEach((escena, i) => {
    const id = idEscenaBase(escena);
    const grupo = grupos.get(id);
    if (grupo) grupo.indices.push(i);
    else
      grupos.set(id, {
        id,
        titulo: tituloEscenaBase(escena),
        modo: escena.modo,
        indices: [i],
      });
  });
  return [...grupos.values()];
}

const colorModo = (modo: EscenaTeleprompter["modo"]) =>
  modo === "voz" ? "text-azul-claro" : "text-ambar";

const estiloBoton = (actual: boolean) =>
  `rounded-lg border font-mono text-[13px] font-bold transition-colors hover:enabled:border-tenue disabled:cursor-default disabled:opacity-60 ${
    actual ? "border-texto bg-superficie" : "border-borde bg-transparent"
  }`;

const Hecha = () => <span className="text-verde">✓</span>;

// Arriba, una pastilla por escena del guion: 🎥 si es a cámara, ✓ si está grabada entera y,
// si va por partes, una barrita con lo que lleva grabado.
function BotonEscena({
  grupo,
  actual,
  grabadasDelGrupo,
  desactivada,
  alElegir,
}: {
  grupo: GrupoEscena;
  actual: boolean;
  grabadasDelGrupo: number;
  desactivada: boolean;
  alElegir: () => void;
}) {
  const total = grupo.indices.length;
  return (
    <button
      type="button"
      title={textoLegible(grupo.titulo)}
      aria-current={actual ? "true" : undefined}
      disabled={desactivada}
      onClick={alElegir}
      className={`min-h-8 px-2.5 py-1 ${colorModo(grupo.modo)} ${estiloBoton(actual)}`}
    >
      {grupo.id}
      {grupo.modo === "camara" ? " 🎥" : null}
      {grabadasDelGrupo === total ? (
        <>
          {" "}
          <Hecha />
        </>
      ) : null}
      {total > 1 ? (
        <span
          aria-hidden="true"
          className="mt-0.5 block h-[3px] overflow-hidden rounded-sm bg-borde"
        >
          <span
            className="block h-full bg-verde"
            style={{ width: `${(grabadasDelGrupo / total) * 100}%` }}
          />
        </span>
      ) : null}
    </button>
  );
}

export function BarraEscenas({
  escenas,
  indice,
  grabadas,
  alElegir,
  desactivada = false,
}: {
  escenas: EscenaTeleprompter[];
  indice: number;
  grabadas: ReadonlySet<string>;
  alElegir: (indice: number) => void;
  desactivada?: boolean;
}) {
  const grupos = agrupar(escenas);
  const hecha = (i: number) => grabadas.has(escenas[i].id);
  const actual = grupos.find(({ indices }) => indices.includes(indice));
  const totalGrabadas = escenas.filter(({ id }) => grabadas.has(id)).length;

  return (
    <nav
      aria-label="Escenas"
      className="border-b border-borde px-4 pt-2 pb-1.5 md:px-6"
    >
      <div
        role="group"
        aria-label="Escenas del guion"
        className="flex flex-wrap gap-1.5"
      >
        {grupos.map((grupo) => (
          <BotonEscena
            key={grupo.id}
            grupo={grupo}
            actual={grupo === actual}
            grabadasDelGrupo={grupo.indices.filter(hecha).length}
            desactivada={desactivada}
            alElegir={() => alElegir(grupo.indices[0])}
          />
        ))}
      </div>
      {actual ? (
        <div className="mt-1.5 flex min-h-8 flex-wrap items-center gap-1.5 text-[13px]">
          <span className="font-mono font-bold text-tenue">{actual.id} ›</span>
          <span className="mr-1.5 text-tenue">
            {textoLegible(actual.titulo)}
          </span>
          {actual.indices.length > 1 ? (
            <div
              role="group"
              aria-label={`Partes de ${actual.id}`}
              className="flex gap-1.5"
            >
              {actual.indices.map((i) => (
                <button
                  key={escenas[i].id}
                  type="button"
                  aria-label={`${escenas[i].id}${hecha(i) ? " ✓" : ""}`}
                  aria-current={i === indice ? "true" : undefined}
                  disabled={desactivada}
                  onClick={() => alElegir(i)}
                  className={`h-7 min-w-9 px-2 ${colorModo(actual.modo)} ${estiloBoton(i === indice)}`}
                >
                  {escenas[i].parte?.numero ?? i + 1}
                  {hecha(i) ? <Hecha /> : null}
                </button>
              ))}
            </div>
          ) : null}
          <span className="ml-auto font-mono text-xs text-tenue">
            {`${indice + 1} / ${escenas.length} · ${totalGrabadas} grabadas`}
          </span>
        </div>
      ) : null}
    </nav>
  );
}
