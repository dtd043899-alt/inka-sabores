import { useState, useMemo, useCallback, memo } from "react";
import Swal from "sweetalert2";
import { useRestaurante } from "../../context/RestauranteContext";
import { crearPlato, actualizarPlato, eliminarPlato } from "../../services/api";
import { CATEGORIAS } from "../../data/constantes";

const estiloInput = {
  width: "100%", padding: "8px 10px", background: "#0c0c0e",
  border: "1px solid #333", color: "#fff", borderRadius: "4px"
};
const estiloLabel = { display: "block", fontSize: "0.75rem", color: "#d4af37", marginBottom: "4px" };


const PLATO_VACIO = {
  nombreplato: "", descripcion: "", categoria: "Especialidades",
  precio: "", imagen: "", estadoplato: 1
};

// Fila de la carta optimizada con React.memo
const FilaPlato = memo(function FilaPlato({ plato, onEditar, onEliminar }) {
  return (
    <tr>
      <td>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <img src={plato.imagen} alt={plato.nombreplato} style={{ width: "48px", height: "48px", objectFit: "cover", borderRadius: "4px" }} />
          <div>
            <strong>{plato.nombreplato}</strong>
            <small style={{ display: "block", color: "#c9c9cf", maxWidth: "320px" }}>{plato.descripcion}</small>
          </div>
        </div>
      </td>
      <td>{plato.categoria}</td>
      <td><strong style={{ color: "#2ecc71" }}>S/ {Number(plato.precio).toFixed(2)}</strong></td>
      <td>
        <span className={`badge-estado ${Number(plato.estadoplato) === 1 ? "confirmada" : "cancelada"}`}>
          {Number(plato.estadoplato) === 1 ? "En carta" : "Oculto"}
        </span>
      </td>
      <td>
        <div style={{ display: "flex", gap: "6px" }}>
          <button className="btn-accion-edit" onClick={() => onEditar(plato)}>✏️ Editar</button>
          <button className="btn-accion-delete" onClick={() => onEliminar(plato)} aria-label={`Eliminar ${plato.nombreplato}`}>🗑️</button>
        </div>
      </td>
    </tr>
  );
});

// ==========================================
// COMPONENTE: CRUD DE LA CARTA (platos)
// ==========================================
export default function GestionPlatos() {
  const { platos, recargarPlatos } = useRestaurante();

  const [categoriaFiltro, setCategoriaFiltro] = useState("Todas");
  const [modalAbierto, setModalAbierto] = useState(false);
  const [idEdicion, setIdEdicion] = useState(null);
  const [formData, setFormData] = useState(PLATO_VACIO);

  const platosFiltrados = useMemo(
    () => platos.filter((p) => categoriaFiltro === "Todas" || p.categoria === categoriaFiltro),
    [platos, categoriaFiltro]
  );

  const abrirCrear = () => {
    setIdEdicion(null);
    setFormData(PLATO_VACIO);
    setModalAbierto(true);
  };

  const abrirEditar = useCallback((plato) => {
    setIdEdicion(plato.idplato);
    setFormData({
      nombreplato: plato.nombreplato,
      descripcion: plato.descripcion,
      categoria: plato.categoria,
      precio: plato.precio,
      imagen: plato.imagen,
      estadoplato: Number(plato.estadoplato)
    });
    setModalAbierto(true);
  }, []);

  const confirmarEliminar = useCallback(
    async (plato) => {
      const respuesta = await Swal.fire({
        title: `¿Eliminar "${plato.nombreplato}"?`,
        text: "El plato se quitará de la carta.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#e74c3c",
        confirmButtonText: "Sí, eliminar",
        cancelButtonText: "Cancelar"
      });
      if (!respuesta.isConfirmed) return;

      try {
        const result = await eliminarPlato(plato.idplato);
        await recargarPlatos();
        Swal.fire("Eliminado", result.message, "success");
      } catch (error) {
        Swal.fire("Error", error.message, "error");
      }
    },
    [recargarPlatos]
  );

  const manejarGuardar = async (e) => {
    e.preventDefault();
    try {
      const datos = { ...formData, precio: Number(formData.precio) };
      const result = idEdicion ? await actualizarPlato(idEdicion, datos) : await crearPlato(datos);
      await recargarPlatos();
      setModalAbierto(false);
      Swal.fire({ icon: "success", title: result.message, timer: 1500, showConfirmButton: false });
    } catch (error) {
      Swal.fire("Revisa los datos", error.message, "error");
    }
  };

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <span className="subtitle-cursive" style={{ fontSize: "1.3rem" }}>Mantenimiento</span>
          <h2 style={{ color: "#d4af37", fontSize: "1.8rem" }}>Gestión de la Carta</h2>
          <p style={{ color: "#c9c9cf", fontSize: "0.85rem" }}>
            Los cambios se ven al instante en la web pública (sección Especialidades).
          </p>
        </div>
        <button onClick={abrirCrear} className="btn btn-gold">+ Nuevo Plato</button>
      </div>

      <div className="categories" style={{ justifyContent: "flex-start", marginBottom: "20px" }}>
        {["Todas", ...CATEGORIAS].map((cat) => (
          <button
            key={cat}
            className={`cat-btn ${categoriaFiltro === cat ? "active" : ""}`}
            onClick={() => setCategoriaFiltro(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="bg-card" style={{ overflowX: "auto", borderRadius: "8px" }}>
        <table className="tabla-crud">
          <thead>
            <tr>
              <th>PLATO</th>
              <th>CATEGORÍA</th>
              <th>PRECIO</th>
              <th>ESTADO</th>
              <th>ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {platosFiltrados.map((plato) => (
              <FilaPlato key={plato.idplato} plato={plato} onEditar={abrirEditar} onEliminar={confirmarEliminar} />
            ))}
          </tbody>
        </table>
      </div>

      {modalAbierto && (
        <div className="modal-backdrop">
          <div className="bg-card modal-content">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", borderBottom: "1px solid #2a2a2e", paddingBottom: "10px" }}>
              <h3 style={{ color: "#d4af37", margin: 0, fontFamily: "'Cinzel', serif" }}>
                {idEdicion ? "✏️ Editar Plato" : "+ Registrar Plato"}
              </h3>
              <button onClick={() => setModalAbierto(false)} style={{ background: "none", border: "none", color: "#c9c9cf", fontSize: "1.3rem", cursor: "pointer" }}>✕</button>
            </div>

            <form onSubmit={manejarGuardar}>
              <div style={{ marginBottom: "12px" }}>
                <label style={estiloLabel} htmlFor="nombreplato">Nombre del plato</label>
                <input id="nombreplato" type="text" maxLength={100} value={formData.nombreplato}
                  onChange={(e) => setFormData({ ...formData, nombreplato: e.target.value.toUpperCase() })}
                  required style={estiloInput} />
              </div>

              <div style={{ marginBottom: "12px" }}>
                <label style={estiloLabel} htmlFor="descripcion">Descripción</label>
                <textarea id="descripcion" rows={2} maxLength={255} value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  required style={estiloInput} />
              </div>

              <div className="form-row-3" style={{ marginBottom: "12px" }}>
                <div>
                  <label style={estiloLabel} htmlFor="categoria">Categoría</label>
                  <select id="categoria" value={formData.categoria}
                    onChange={(e) => setFormData({ ...formData, categoria: e.target.value })} style={estiloInput}>
                    {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={estiloLabel} htmlFor="precio">Precio (S/)</label>
                  <input id="precio" type="number" min={1} step="0.50" value={formData.precio}
                    onChange={(e) => setFormData({ ...formData, precio: e.target.value })}
                    required style={estiloInput} />
                </div>
                <div>
                  <label style={estiloLabel} htmlFor="estadoplato">Estado</label>
                  <select id="estadoplato" value={formData.estadoplato}
                    onChange={(e) => setFormData({ ...formData, estadoplato: Number(e.target.value) })} style={estiloInput}>
                    <option value={1}>En carta</option>
                    <option value={0}>Oculto</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label style={estiloLabel} htmlFor="imagen">URL de la imagen</label>
                <input id="imagen" type="url" placeholder="https://..." value={formData.imagen}
                  onChange={(e) => setFormData({ ...formData, imagen: e.target.value })}
                  required style={estiloInput} />
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <button type="submit" className="btn btn-gold" style={{ flex: 1, padding: "11px" }}>
                  {idEdicion ? "Guardar Cambios" : "Registrar Plato"}
                </button>
                <button type="button" onClick={() => setModalAbierto(false)} className="btn btn-outline">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
