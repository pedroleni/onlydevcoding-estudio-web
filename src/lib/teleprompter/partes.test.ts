import { describe, expect, it } from "vitest";

import type { EscenaTeleprompter, ParteTeleprompter } from "@/lib/tipos";

import { expandirPartes, idEscenaBase, separarIdParte, tituloEscenaBase } from "./partes";

const parte = (numero: number, desde: number, hasta: number, grabada = false): ParteTeleprompter => ({
  numero,
  desde,
  hasta,
  grabada,
  toma: grabada ? `grabaciones/partes/E07-${numero}de3.wav` : null,
  version_toma: grabada ? numero : null,
});

const larga: EscenaTeleprompter = {
  id: "E07",
  modo: "voz",
  titulo: "Escena ficticia",
  cues: [{ texto: "Uno." }, { texto: "Dos." }, { texto: "Tres.", pausa: 1 }, { texto: "Cuatro." }],
  puntos: [],
  grabada: false,
  toma: null,
  version_toma: null,
  partes: [parte(1, 0, 2), parte(2, 2, 3, true), parte(3, 3, 4)],
};

const corta: EscenaTeleprompter = { ...larga, id: "E08", partes: [] };
const camara: EscenaTeleprompter = { ...larga, id: "E09", modo: "camara", partes: undefined };

describe("expandirPartes", () => {
  it("cambia una escena con partes por una entrada por parte", () => {
    const [primera, segunda, tercera] = expandirPartes([larga]);

    expect([primera.id, segunda.id, tercera.id]).toEqual(["E07-1", "E07-2", "E07-3"]);
    expect(primera.titulo).toBe("Escena ficticia · parte 1 de 3");
    expect(primera.cues).toEqual([{ texto: "Uno." }, { texto: "Dos." }]);
    expect(segunda.cues).toEqual([{ texto: "Tres.", pausa: 1 }]);
    expect(primera.parte).toEqual({ escena: "E07", numero: 1, de: 3, desde: 0, hasta: 2 });
    expect([primera.grabada, segunda.grabada]).toEqual([false, true]);
    expect(segunda.toma).toBe("grabaciones/partes/E07-2de3.wav");
    expect(segunda.version_toma).toBe(2);
  });

  it("deja igual las escenas sin partes y las de cámara", () => {
    expect(expandirPartes([corta, camara])).toEqual([corta, camara]);
  });
});

describe("ids de las partes", () => {
  it("separa la escena y el número de parte", () => {
    expect(separarIdParte("E07-2")).toEqual({ escena: "E07", parte: 2 });
    expect(separarIdParte("E07")).toEqual({ escena: "E07", parte: null });
  });

  it("la escena base de una parte es la escena entera", () => {
    const [primera] = expandirPartes([larga]);
    expect(idEscenaBase(primera)).toBe("E07");
    expect(idEscenaBase(corta)).toBe("E08");
  });
});

describe("tituloEscenaBase", () => {
  const [primera] = expandirPartes([larga]);

  it.each([
    ["una escena sin partes", corta, "Escena ficticia"],
    ["una parte, sin su «· parte N de M»", primera, "Escena ficticia"],
    ["una parte cuyo título no lleva el sufijo", { ...primera, titulo: "Otro título" }, "Otro título"],
  ])("%s", (_, escena, esperado) => {
    expect(tituloEscenaBase(escena)).toBe(esperado);
  });
});
