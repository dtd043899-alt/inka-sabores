// PRUEBAS UNITARIAS: reducer del estado global
import { restauranteReducer, estadoInicial } from "../context/restauranteReducer";

describe("restauranteReducer", () => {
  test("devuelve el estado inicial", () => {
    expect(restauranteReducer(undefined, { type: "OTRA_ACCION" })).toEqual(estadoInicial);
  });

  test("CARGA_EXITOSA guarda los datos de la API y quita el cargando", () => {
    const payload = {
      mesas: [{ idmesa: 1, nombremesa: "Mesa 1" }],
      platos: [{ idplato: 1, nombreplato: "CEVICHE" }],
      reservas: [],
      bloqueos: []
    };
    const nuevo = restauranteReducer(estadoInicial, { type: "CARGA_EXITOSA", payload });

    expect(nuevo.mesas).toHaveLength(1);
    expect(nuevo.platos[0].nombreplato).toBe("CEVICHE");
    expect(nuevo.cargando).toBe(false);
  });

  test("SET_MESAS reemplaza solo la lista de mesas", () => {
    const estado = { ...estadoInicial, platos: [{ idplato: 5 }] };
    const nuevo = restauranteReducer(estado, { type: "SET_MESAS", payload: [{ idmesa: 3 }] });

    expect(nuevo.mesas).toEqual([{ idmesa: 3 }]);
    expect(nuevo.platos).toEqual([{ idplato: 5 }]);
  });

  test("ERROR guarda el mensaje", () => {
    const nuevo = restauranteReducer(estadoInicial, { type: "ERROR", payload: "Sin conexión" });
    expect(nuevo.error).toBe("Sin conexión");
    expect(nuevo.cargando).toBe(false);
  });
});
