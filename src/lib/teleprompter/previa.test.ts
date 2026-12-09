import { describe, expect, it } from "vitest";

import type { Plan } from "./ritmo";
import { objetivoLectura, objetivoToma, trozoMontaje } from "./previa";

const plan: Plan = {
  pasos: [
    { c: 0, p: 0, desde: 0, hasta: 1 },
    { c: 1, p: 0, desde: 2, hasta: 3 },
  ],
  total: 4,
};

describe("objetivoLectura", () => {
  it("mapea la primera frase desde el inicio exacto de la escena", () => {
    const objetivo = objetivoLectura({
      t: 0,
      plan,
      escenaMontaje: { inicio: 300, duracion: 180, cues: [0, 60] },
      fps: 30,
      iniciosFrases: [0, 2],
    });

    expect(objetivo).toEqual({ tiempo: 10, ritmo: 1, pausar: false });
  });

  it("cambia al tramo de la segunda frase justo cuando empieza", () => {
    const objetivo = objetivoLectura({
      t: 2,
      plan,
      escenaMontaje: { inicio: 300, duracion: 180, cues: [0, 60] },
      fps: 30,
      iniciosFrases: [0, 2],
    });

    expect(objetivo).toEqual({ tiempo: 12, ritmo: 2, pausar: false });
  });

  it("mapea el último tramo hasta el final de la escena", () => {
    const objetivo = objetivoLectura({
      t: 3.99,
      plan,
      escenaMontaje: { inicio: 300, duracion: 180, cues: [0, 60] },
      fps: 30,
      iniciosFrases: [0, 2],
    });

    expect(objetivo).toEqual({ tiempo: 15.95, ritmo: 2, pausar: false });
  });

  it("reparte la escena entera cuando no coincide el número de frases", () => {
    const objetivo = objetivoLectura({
      t: 2,
      plan,
      escenaMontaje: { inicio: 300, duracion: 180, cues: [0] },
      fps: 30,
      iniciosFrases: [0, 2],
    });

    expect(objetivo).toEqual({ tiempo: 13, ritmo: 1.5, pausar: false });
  });

  it("devuelve solo la orden de pausa al alcanzar el final", () => {
    expect(
      objetivoLectura({
        t: 4,
        plan,
        escenaMontaje: { inicio: 300, duracion: 180, cues: [0, 60] },
        fps: 30,
        iniciosFrases: [0, 2],
      }),
    ).toEqual({ pausar: true });
  });

  it("usa un intervalo mínimo de 0.2 segundos para calcular el ritmo", () => {
    const objetivo = objetivoLectura({
      t: 0.15,
      plan: {
        pasos: [
          { c: 0, p: 0, desde: 0, hasta: 0.05 },
          { c: 1, p: 0, desde: 0.1, hasta: 0.15 },
        ],
        total: 0.2,
      },
      escenaMontaje: { inicio: 0, duracion: 2, cues: [0, 1] },
      fps: 10,
      iniciosFrases: [0, 0.1],
    });

    expect(objetivo.pausar).toBe(false);
    if (objetivo.pausar) throw new Error("Se esperaba un objetivo de lectura");
    expect(objetivo.ritmo).toBe(0.5);
    expect(objetivo.tiempo).toBeCloseTo(0.125);
  });
});

describe("objetivoToma", () => {
  it("empieza en el inicio exacto de la escena", () => {
    const objetivo = objetivoToma({
      tiempoToma: 0,
      duracionToma: 10,
      escenaMontaje: { inicio: 300, duracion: 180, cues: [0, 60] },
      fps: 30,
    });

    expect(objetivo).toEqual({ tiempo: 10, ritmo: 0.6 });
  });

  it("estira la escena a la toma y respeta el margen final", () => {
    const objetivo = objetivoToma({
      tiempoToma: 10,
      duracionToma: 10,
      escenaMontaje: { inicio: 300, duracion: 180, cues: [0, 60] },
      fps: 30,
    });

    expect(objetivo).toEqual({ tiempo: 15.95, ritmo: 0.6 });
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "no calcula un objetivo con duración de toma no válida: %s",
    (duracionToma) => {
      expect(
        objetivoToma({
          tiempoToma: 0,
          duracionToma,
          escenaMontaje: { inicio: 300, duracion: 180, cues: [0, 60] },
          fps: 30,
        }),
      ).toBeNull();
    },
  );

  it.each([
    [1, 10, 0.25],
    [1, 0.1, 4],
  ])("limita el ritmo para %s s de escena y %s s de toma", (duracion, toma, ritmo) => {
    expect(
      objetivoToma({
        tiempoToma: 0,
        duracionToma: toma,
        escenaMontaje: { inicio: 0, duracion, cues: [] },
        fps: 1,
      })?.ritmo,
    ).toBe(ritmo);
  });
});

describe("trozoMontaje", () => {
  const escena = { inicio: 100, duracion: 90, cues: [0, 20, 50, 70] };

  it("da el trozo de la escena que cubren las frases de una parte", () => {
    expect(trozoMontaje(escena, 1, 3)).toEqual({ inicio: 120, duracion: 50, cues: [0, 30] });
  });

  it("la última parte llega hasta el final de la escena", () => {
    expect(trozoMontaje(escena, 3, 4)).toEqual({ inicio: 170, duracion: 20, cues: [0] });
  });

  it("devuelve la escena entera si el montaje no cuadra con las frases", () => {
    expect(trozoMontaje(escena, 3, 6)).toBe(escena);
    expect(trozoMontaje({ inicio: 0, duracion: 30, cues: [10, 0] }, 0, 1)).toEqual({
      inicio: 0,
      duracion: 30,
      cues: [10, 0],
    });
  });
});
