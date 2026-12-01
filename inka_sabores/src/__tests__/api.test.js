// PRUEBAS DE INTEGRACIÓN (simuladas): servicio que consume la API de Laravel
import { listarMesas, crearMesa, API_URL } from "../services/api";

afterEach(() => {
  jest.restoreAllMocks();
});

test("listarMesas hace un GET a /mesas y devuelve el JSON", async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => [{ idmesa: 1, nombremesa: "Mesa 1" }]
  });

  const mesas = await listarMesas();

  expect(global.fetch).toHaveBeenCalledWith(`${API_URL}/mesas`, expect.objectContaining({ method: "GET" }));
  expect(mesas[0].nombremesa).toBe("Mesa 1");
});

test("crearMesa envía un POST con los datos en JSON", async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ success: true, message: "Mesa registrada correctamente" })
  });

  const result = await crearMesa({ nombremesa: "Mesa 10", capacidad: 4 });
  const [, opciones] = global.fetch.mock.calls[0];

  expect(opciones.method).toBe("POST");
  expect(JSON.parse(opciones.body).nombremesa).toBe("Mesa 10");
  expect(result.message).toBe("Mesa registrada correctamente");
});

test("si Laravel responde 422 se lanza un error con los mensajes de validación", async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: false,
    json: async () => ({
      message: "Errores de validación",
      errors: { nombremesa: ["The nombremesa has already been taken."] }
    })
  });

  await expect(crearMesa({ nombremesa: "Mesa 1" })).rejects.toThrow("The nombremesa has already been taken.");
});
