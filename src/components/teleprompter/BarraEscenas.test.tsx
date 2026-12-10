import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { BarraEscenas } from "@/components/teleprompter/BarraEscenas";
import { expandirPartes } from "@/lib/teleprompter/partes";
import type { EscenaTeleprompter } from "@/lib/tipos";

function escena(
  id: string,
  modo: EscenaTeleprompter["modo"],
  grabada = false,
): EscenaTeleprompter {
  return {
    id,
    modo,
    titulo: `Escena ficticia ${id}`,
    cues: [{ texto: "Frase inventada." }],
    puntos: [],
    grabada,
    toma: null,
    version_toma: null,
  };
}

// Una escena de voz con `n` partes, ya expandida como la ve el teleprompter.
function conPartes(id: string, n: number): EscenaTeleprompter[] {
  const base = escena(id, "voz");
  return expandirPartes([
    {
      ...base,
      cues: Array.from({ length: n }, (_, i) => ({ texto: `Frase ${i + 1}.` })),
      partes: Array.from({ length: n }, (_, i) => ({
        numero: i + 1,
        desde: i,
        hasta: i + 1,
        grabada: false,
        toma: null,
        version_toma: null,
      })),
    },
  ]);
}

const filaEscenas = () =>
  screen.getByRole("group", { name: "Escenas del guion" });
const filaPartes = () => screen.getByRole("group", { name: /^Partes de/ });

describe("BarraEscenas", () => {
  it("pinta un botón por escena con ✓ en las voces grabadas y la actual resaltada", () => {
    render(
      <BarraEscenas
        escenas={[
          escena("E02", "camara"),
          escena("E03", "voz", true),
          escena("E04", "voz"),
        ]}
        indice={2}
        grabadas={new Set(["E03"])}
        alElegir={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "E03 ✓" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "E04" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByRole("button", { name: "E03 ✓" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("button", { name: "E02 🎥" })).toHaveAttribute(
      "title",
      "Escena ficticia E02",
    );
  });

  it("las escenas a cámara llevan 🎥, y ✓ si ya están grabadas", () => {
    render(
      <BarraEscenas
        escenas={[escena("E02", "camara", true), escena("E05", "camara")]}
        indice={0}
        grabadas={new Set(["E02"])}
        alElegir={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "E02 🎥 ✓" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "E05 🎥" })).toBeInTheDocument();
  });

  it("una escena con partes sale una sola vez arriba, con el título sin la parte", () => {
    render(
      <BarraEscenas
        escenas={[escena("E03", "voz"), ...conPartes("E04", 3)]}
        indice={0}
        grabadas={new Set()}
        alElegir={vi.fn()}
      />,
    );

    const arriba = within(filaEscenas()).getAllByRole("button");
    expect(
      arriba.map((b) => b.getAttribute("aria-label") ?? b.textContent),
    ).toEqual(["E03", "E04"]);
    expect(
      within(filaEscenas()).getByRole("button", { name: "E04" }),
    ).toHaveAttribute("title", "Escena ficticia E04");
  });

  it("debajo salen solo las partes de la escena actual, con la actual resaltada", () => {
    render(
      <BarraEscenas
        escenas={[...conPartes("E04", 3), ...conPartes("E05", 2)]}
        indice={1}
        grabadas={new Set(["E04-1"])}
        alElegir={vi.fn()}
      />,
    );

    const partes = within(filaPartes()).getAllByRole("button");
    expect(partes.map((b) => b.getAttribute("aria-label"))).toEqual([
      "E04-1 ✓",
      "E04-2",
      "E04-3",
    ]);
    expect(partes.map((b) => b.textContent)).toEqual(["1✓", "2", "3"]);
    expect(partes[1]).toHaveAttribute("aria-current", "true");
    expect(
      within(filaEscenas()).getByRole("button", { name: "E04" }),
    ).toHaveAttribute("aria-current", "true");
    expect(
      screen.queryByRole("button", { name: /^E05-/ }),
    ).not.toBeInTheDocument();
  });

  it("la escena lleva ✓ solo cuando todas sus partes están grabadas", () => {
    const { rerender } = render(
      <BarraEscenas
        escenas={conPartes("E04", 2)}
        indice={0}
        grabadas={new Set(["E04-1"])}
        alElegir={vi.fn()}
      />,
    );
    expect(
      within(filaEscenas()).getByRole("button", { name: "E04" }),
    ).toBeInTheDocument();

    rerender(
      <BarraEscenas
        escenas={conPartes("E04", 2)}
        indice={0}
        grabadas={new Set(["E04-1", "E04-2"])}
        alElegir={vi.fn()}
      />,
    );
    expect(
      within(filaEscenas()).getByRole("button", { name: "E04 ✓" }),
    ).toBeInTheDocument();
  });

  it("una escena de una sola parte no pinta fila de partes", () => {
    render(
      <BarraEscenas
        escenas={[escena("E03", "voz"), ...conPartes("E04", 2)]}
        indice={0}
        grabadas={new Set()}
        alElegir={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole("group", { name: /^Partes de/ }),
    ).not.toBeInTheDocument();
  });

  it("dice por dónde vas y cuántas llevas grabadas", () => {
    render(
      <BarraEscenas
        escenas={[escena("E03", "voz", true), ...conPartes("E04", 3)]}
        indice={2}
        grabadas={new Set(["E03", "E04-1", "OTRA"])}
        alElegir={vi.fn()}
      />,
    );

    expect(screen.getByText("3 / 4 · 2 grabadas")).toBeInTheDocument();
  });

  it("al elegir una escena con partes va a su primera parte, y una parte va a ella", async () => {
    const alElegir = vi.fn();
    render(
      <BarraEscenas
        escenas={[escena("E03", "voz"), ...conPartes("E04", 3)]}
        indice={2}
        grabadas={new Set()}
        alElegir={alElegir}
      />,
    );

    await userEvent.click(
      within(filaEscenas()).getByRole("button", { name: "E03" }),
    );
    expect(alElegir).toHaveBeenLastCalledWith(0);
    await userEvent.click(
      within(filaEscenas()).getByRole("button", { name: "E04" }),
    );
    expect(alElegir).toHaveBeenLastCalledWith(1);
    await userEvent.click(
      within(filaPartes()).getByRole("button", { name: "E04-3" }),
    );
    expect(alElegir).toHaveBeenLastCalledWith(3);
  });

  it("se puede desactivar entera", () => {
    render(
      <BarraEscenas
        escenas={[escena("E03", "voz"), ...conPartes("E04", 2)]}
        indice={1}
        grabadas={new Set()}
        alElegir={vi.fn()}
        desactivada
      />,
    );

    for (const boton of screen.getAllByRole("button"))
      expect(boton).toBeDisabled();
  });
});
