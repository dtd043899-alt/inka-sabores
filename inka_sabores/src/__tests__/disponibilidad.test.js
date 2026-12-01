// PRUEBAS UNITARIAS: funciones de disponibilidad de mesas
import { estaBloqueada, estaOcupada, numeroPersonas, tieneCapacidad, fechaHoy } from "../utils/disponibilidad";

const reservas = [
  { id: 1, fecha: "2026-12-01", hora: "13:00", mesa: "Mesa 1", estado: "Confirmada" },
  { id: 2, fecha: "2026-12-01", hora: "20:00", mesa: "Mesa 2", estado: "Cancelada" }
];

const bloqueos = [{ id: 1, fecha: "2026-12-01", mesa: "Mesa 9", motivo: "Copa rota" }];

describe("estaOcupada", () => {
  test("detecta una mesa con reserva activa en la misma fecha y hora", () => {
    expect(estaOcupada(reservas, "2026-12-01", "13:00", "Mesa 1")).toBe(true);
  });

  test("una reserva cancelada no ocupa la mesa", () => {
    expect(estaOcupada(reservas, "2026-12-01", "20:00", "Mesa 2")).toBe(false);
  });

  test("al editar no choca con la misma reserva", () => {
    expect(estaOcupada(reservas, "2026-12-01", "13:00", "Mesa 1", 1)).toBe(false);
  });
});

describe("estaBloqueada", () => {
  test("la mesa con incidente está bloqueada ese día", () => {
    expect(estaBloqueada(bloqueos, "2026-12-01", "Mesa 9")).toBe(true);
  });

  test("otro día la mesa está libre", () => {
    expect(estaBloqueada(bloqueos, "2026-12-02", "Mesa 9")).toBe(false);
  });
});

describe("capacidad de la mesa", () => {
  test("convierte el texto de personas a número", () => {
    expect(numeroPersonas("4 personas")).toBe(4);
    expect(numeroPersonas("1 persona")).toBe(1);
  });

  test("una mesa de 2 sillas no alcanza para 4 personas", () => {
    expect(tieneCapacidad({ capacidad: 2 }, "4 personas")).toBe(false);
    expect(tieneCapacidad({ capacidad: 6 }, "4 personas")).toBe(true);
  });
});

test("fechaHoy devuelve el formato AAAA-MM-DD", () => {
  expect(fechaHoy()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
