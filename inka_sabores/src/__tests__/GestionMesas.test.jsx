// PRUEBA FUNCIONAL: CRUD de mesas en el panel de administración
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import GestionMesas from "../components/admin/GestionMesas";
import * as api from "../services/api";
import { useRestaurante } from "../context/RestauranteContext";

// Simulamos el contexto, la API y las alertas (no necesitamos Laravel encendido)
jest.mock("../context/RestauranteContext");
jest.mock("../services/api");
jest.mock("sweetalert2", () => ({
  fire: jest.fn(() => Promise.resolve({ isConfirmed: true }))
}));

const mesas = [
  { idmesa: 1, nombremesa: "Mesa 1", capacidad: 2, ubicacion: "Ventana izquierda", estadomesa: "Disponible" },
  { idmesa: 2, nombremesa: "Mesa 2", capacidad: 6, ubicacion: "Terraza", estadomesa: "Fuera de servicio" }
];

const recargarMesas = jest.fn(() => Promise.resolve());

beforeEach(() => {
  jest.clearAllMocks();
  useRestaurante.mockReturnValue({ mesas, recargarMesas });
});

test("lista las mesas que vienen de la API (Read)", () => {
  render(<GestionMesas />);

  expect(screen.getByText("Mesa 1")).toBeInTheDocument();
  expect(screen.getByText("Mesa 2")).toBeInTheDocument();
  expect(screen.getByText(/1 disponibles para reservas/)).toBeInTheDocument();
});

test("el buscador filtra por ubicación", () => {
  render(<GestionMesas />);

  fireEvent.change(screen.getByPlaceholderText(/Buscar por nombre/), { target: { value: "terraza" } });

  expect(screen.queryByText("Mesa 1")).not.toBeInTheDocument();
  expect(screen.getByText("Mesa 2")).toBeInTheDocument();
});

test("registra una mesa nueva (Create)", async () => {
  api.crearMesa.mockResolvedValue({ message: "Mesa registrada correctamente" });
  render(<GestionMesas />);

  fireEvent.click(screen.getByText("+ Nueva Mesa"));
  fireEvent.change(screen.getByLabelText("Ubicación"), { target: { value: "Barra" } });
  fireEvent.click(screen.getByText("Registrar Mesa"));

  await waitFor(() => expect(api.crearMesa).toHaveBeenCalled());
  expect(api.crearMesa).toHaveBeenCalledWith({
    nombremesa: "Mesa 3",
    capacidad: 4,
    ubicacion: "Barra",
    estadomesa: "Disponible"
  });
  expect(recargarMesas).toHaveBeenCalled();
});

test("edita una mesa existente (Update)", async () => {
  api.actualizarMesa.mockResolvedValue({ message: "Mesa actualizada correctamente" });
  render(<GestionMesas />);

  fireEvent.click(screen.getAllByText("✏️ Editar")[0]);
  fireEvent.change(screen.getByLabelText("Capacidad (personas)"), { target: { value: "3" } });
  fireEvent.click(screen.getByText("Guardar Cambios"));

  await waitFor(() => expect(api.actualizarMesa).toHaveBeenCalled());
  expect(api.actualizarMesa).toHaveBeenCalledWith(1, expect.objectContaining({ capacidad: 3 }));
});

test("elimina una mesa después de confirmar (Delete)", async () => {
  api.eliminarMesa.mockResolvedValue({ message: "Mesa eliminada correctamente" });
  render(<GestionMesas />);

  fireEvent.click(screen.getByLabelText("Eliminar Mesa 1"));

  await waitFor(() => expect(api.eliminarMesa).toHaveBeenCalledWith(1));
  expect(recargarMesas).toHaveBeenCalled();
});
