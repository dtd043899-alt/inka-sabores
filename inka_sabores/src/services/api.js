// ==========================================
// SERVICIO: conexión con la API de Laravel
// Todas las llamadas fetch del proyecto están aquí
// ==========================================
// Backend Laravel servido por Apache de XAMPP (puerto 8081), igual que en clase
export const API_URL = "http://localhost:8081/inka_sabores_api/public/api";

// Función base: hace el fetch y devuelve el JSON.
// Si la API responde con error, lanza un Error con el mensaje de Laravel.
async function peticion(ruta, metodo = "GET", datos = null) {
  const opciones = {
    method: metodo,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json"
    }
  };

  if (datos) {
    opciones.body = JSON.stringify(datos);
  }

  const response = await fetch(`${API_URL}${ruta}`, opciones);
  const result = await response.json();

  if (!response.ok) {
    // Juntamos los errores de validación en un solo texto
    let mensaje = result.message || "Ocurrió un error en el servidor";
    if (result.errors) {
      mensaje = Object.values(result.errors).flat().join("\n");
    }
    throw new Error(mensaje);
  }

  return result;
}

// ----- MESAS -----
export const listarMesas = () => peticion("/mesas");
export const crearMesa = (mesa) => peticion("/mesas", "POST", mesa);
export const actualizarMesa = (id, mesa) => peticion(`/mesas/${id}`, "PUT", mesa);
export const eliminarMesa = (id) => peticion(`/mesas/${id}`, "DELETE");

// ----- PLATOS -----
export const listarPlatos = () => peticion("/platos");
export const crearPlato = (plato) => peticion("/platos", "POST", plato);
export const actualizarPlato = (id, plato) => peticion(`/platos/${id}`, "PUT", plato);
export const eliminarPlato = (id) => peticion(`/platos/${id}`, "DELETE");

// ----- RESERVAS -----
export const listarReservas = () => peticion("/reservas");
export const crearReserva = (reserva) => peticion("/reservas", "POST", reserva);
export const actualizarReserva = (id, reserva) => peticion(`/reservas/${id}`, "PUT", reserva);
export const cambiarEstadoReserva = (id, estado) => peticion(`/reservas/${id}/estado`, "PUT", { estado });
export const eliminarReserva = (id) => peticion(`/reservas/${id}`, "DELETE");

// ----- BLOQUEOS (incidentes) -----
export const listarBloqueos = () => peticion("/bloqueos");
export const crearBloqueo = (bloqueo) => peticion("/bloqueos", "POST", bloqueo);
export const eliminarBloqueo = (id) => peticion(`/bloqueos/${id}`, "DELETE");
