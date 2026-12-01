import { useState, useMemo, useCallback, memo } from "react";
import Swal from "sweetalert2";
import { useRestaurante } from "../../context/RestauranteContext";
import { crearMesa, actualizarMesa, eliminarMesa } from "../../services/api";

const estiloInput = {
  width: "100%", padding: "8px 10px", background: "#0c0c0e",
  border: "1px solid #333", color: "#fff", borderRadius: "4px"
};
const estiloLabel = { display: "block", fontSize: "0.75rem", color: "#d4af37", marginBottom: "4px" };

const MESA_VACIA = { nombremesa: "", capacidad: 4, ubicacion: "", estadomesa: "Disponible" };

// ==========================================
// FILA DE LA TABLA (React.memo: solo se vuelve a dibujar si cambia su mesa)
// ==========================================
export const FilaMesa = memo(function FilaMesa({ mesa, onEditar, onEliminar }) {
  const disponible = mesa.estadomesa === "Disponible";
  return (
    <tr>
      <td><strong>{mesa.nombremesa}</strong></td>
      <td>{mesa.capacidad} personas</td>
      <td>{mesa.ubicacion}</td>
      <td>
        <span className={`badge-estado ${disponible ? "confirmada" : "cancelada"}`}>
          {disponible ? "✅ Disponible" : "⛔ Fuera de servicio"}
        </span>
      </td>
      <td>
        <div style={{ display: "flex", gap: "6px" }}>
          <button className="btn-accion-edit" onClick={() => onEditar(mesa)}>✏️ Editar</button>
          <button className="btn-accion-delete" onClick={() => onEliminar(mesa)} aria-label={`Eliminar ${mesa.nombremesa}`}>🗑️</button>
        </div>
      </td>
    </tr>
  );
});

// ==========================================
// COMPONENTE: CRUD DE MESAS (Create, Read, Update, Delete)
// ==========================================
export default function GestionMesas() {
  const { mesas, recargarMesas } = useRestaurante();

  const [busqueda, setBusqueda] = useState("");
  const [modalAbierto, setModalAbierto] = useState(false);
  const [idEdicion, setIdEdicion] = useState(null);
  const [formData, setFormData] = useState(MESA_VACIA);
  const [guardando, setGuardando] = useState(false);

  // useMemo: el filtro solo se recalcula si cambian las mesas o el texto
  const mesasFiltradas = useMemo(
    () =>
      mesas.filter(
        (m) =>
          m.nombremesa.toLowerCase().includes(busqueda.toLowerCase()) ||
          m.ubicacion.toLowerCase().includes(busqueda.toLowerCase())
      ),
    [mesas, busqueda]
  );

  const totalDisponibles = useMemo(
    () => mesas.filter((m) => m.estadomesa === "Disponible").length,
    [mesas]
  );

  const abrirCrear = () => {
    setIdEdicion(null);
    setFormData({ ...MESA_VACIA, nombremesa: `Mesa ${mesas.length + 1}` });
    setModalAbierto(true);
  };

  // useCallback: la función no se crea de nuevo en cada render (así FilaMesa no se redibuja)
  const abrirEditar = useCallback((mesa) => {
    setIdEdicion(mesa.idmesa);
    setFormData({
      nombremesa: mesa.nombremesa,
      capacidad: mesa.capacidad,
      ubicacion: mesa.ubicacion,
      estadomesa: mesa.estadomesa
    });
    setModalAbierto(true);
  }, []);

  const confirmarEliminar = useCallback(
    async (mesa) => {
      const respuesta = await Swal.fire({
        title: `¿Eliminar la ${mesa.nombremesa}?`,
        text: "Esta acción no se puede deshacer.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#e74c3c",
        confirmButtonText: "Sí, eliminar",
        cancelButtonText: "Cancelar"
      });

      if (!respuesta.isConfirmed) return;

      try {
        const result = await eliminarMesa(mesa.idmesa);
        await recargarMesas();
        Swal.fire("Eliminada", result.message, "success");
      } catch (error) {
        Swal.fire("No se pudo eliminar", error.message, "error");
      }
    },
    [recargarMesas]
  );

  const manejarGuardar = async (e) => {
    e.preventDefault();

    if (formData.nombremesa.trim() === "" || formData.ubicacion.trim() === "") {
      Swal.fire("Datos incompletos", "Completa el nombre y la ubicación de la mesa.", "warning");
      return;
    }

    setGuardando(true);
    try {
      const datos = { ...formData, capacidad: Number(formData.capacidad) };
      const result = idEdicion ? await actualizarMesa(idEdicion, datos) : await crearMesa(datos);
      await recargarMesas();
      setModalAbierto(false);
      Swal.fire({ icon: "success", title: result.message, timer: 1500, showConfirmButton: false });
    } catch (error) {
      Swal.fire("Revisa los datos", error.message, "error");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <span className="subtitle-cursive" style={{ fontSize: "1.3rem" }}>Mantenimiento</span>
          <h2 style={{ color: "#d4af37", fontSize: "1.8rem" }}>Gestión de Mesas</h2>
          <p style={{ color: "#c9c9cf", fontSize: "0.85rem" }}>
            {mesas.length} mesas registradas · {totalDisponibles} disponibles para reservas.
          </p>
        </div>
        <button onClick={abrirCrear} className="btn btn-gold">+ Nueva Mesa</button>
      </div>

      <div className="bg-card" style={{ padding: "18px 20px", marginBottom: "25px" }}>
        <label style={estiloLabel} htmlFor="buscar-mesa">BUSCADOR:</label>
        <input
          id="buscar-mesa"
          type="text"
          placeholder="Buscar por nombre o ubicación..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          style={estiloInput}
        />
      </div>

      <div className="bg-card" style={{ overflowX: "auto", borderRadius: "8px" }}>
        <table className="tabla-crud">
          <thead>
            <tr>
              <th>MESA</th>
              <th>CAPACIDAD</th>
              <th>UBICACIÓN</th>
              <th>ESTADO</th>
              <th>ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {mesasFiltradas.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ textAlign: "center", padding: "35px", color: "#b5b5bb" }}>
                  No se encontraron mesas.
                </td>
              </tr>
            ) : (
              mesasFiltradas.map((mesa) => (
                <FilaMesa key={mesa.idmesa} mesa={mesa} onEditar={abrirEditar} onEliminar={confirmarEliminar} />
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalAbierto && (
        <div className="modal-backdrop">
          <div className="bg-card modal-content">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", borderBottom: "1px solid #2a2a2e", paddingBottom: "10px" }}>
              <h3 style={{ color: "#d4af37", margin: 0, fontFamily: "'Cinzel', serif" }}>
                {idEdicion ? "✏️ Editar Mesa" : "+ Registrar Mesa"}
              </h3>
              <button onClick={() => setModalAbierto(false)} style={{ background: "none", border: "none", color: "#c9c9cf", fontSize: "1.3rem", cursor: "pointer" }}>✕</button>
            </div>

            <form onSubmit={manejarGuardar}>
              <div className="form-row-2" style={{ marginBottom: "12px" }}>
                <div>
                  <label style={estiloLabel} htmlFor="nombremesa">Nombre</label>
                  <input
                    id="nombremesa"
                    type="text"
                    maxLength={20}
                    value={formData.nombremesa}
                    onChange={(e) => setFormData({ ...formData, nombremesa: e.target.value })}
                    required
                    style={estiloInput}
                  />
                </div>
                <div>
                  <label style={estiloLabel} htmlFor="capacidad">Capacidad (personas)</label>
                  <input
                    id="capacidad"
                    type="number"
                    min={1}
                    max={20}
                    value={formData.capacidad}
                    onChange={(e) => setFormData({ ...formData, capacidad: e.target.value })}
                    required
                    style={estiloInput}
                  />
                </div>
              </div>

              <div className="form-row-2" style={{ marginBottom: "18px" }}>
                <div>
                  <label style={estiloLabel} htmlFor="ubicacion">Ubicación</label>
                  <input
                    id="ubicacion"
                    type="text"
                    placeholder="Ej. Terraza, Ventana, Salón privado"
                    value={formData.ubicacion}
                    onChange={(e) => setFormData({ ...formData, ubicacion: e.target.value })}
                    required
                    style={estiloInput}
                  />
                </div>
                <div>
                  <label style={estiloLabel} htmlFor="estadomesa">Estado</label>
                  <select
                    id="estadomesa"
                    value={formData.estadomesa}
                    onChange={(e) => setFormData({ ...formData, estadomesa: e.target.value })}
                    style={estiloInput}
                  >
                    <option value="Disponible">Disponible</option>
                    <option value="Fuera de servicio">Fuera de servicio</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <button type="submit" className="btn btn-gold" style={{ flex: 1, padding: "11px" }} disabled={guardando}>
                  {guardando ? "Guardando..." : idEdicion ? "Guardar Cambios" : "Registrar Mesa"}
                </button>
                <button type="button" onClick={() => setModalAbierto(false)} className="btn btn-outline">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
