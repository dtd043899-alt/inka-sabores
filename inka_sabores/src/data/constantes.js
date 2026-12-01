// ==========================================
// DATOS FIJOS DEL FRONTEND
// (las mesas y la carta ahora vienen de la base de datos por la API)
// ==========================================
export const HORARIOS_DISPONIBLES = ["13:00", "14:00", "15:00", "19:00", "20:00", "21:00"];

export const PLATOS_DEL_DIA = [
  {
    id: 1,
    nombre: "CEVICHE CLÁSICO IMPERIAL",
    descripcion: "Pesca del día marinada en limón de Piura, ají limo, cebolla roja, camote glaseado y choclo tierno.",
    imagen: "https://images.unsplash.com/photo-1535399831218-d5bd36d1a6b3?auto=format&fit=crop&w=600&q=80"
  },
  {
    id: 2,
    nombre: "LOMO SALTADO AL WOK",
    descripcion: "Trozos de lomo fino flambeados al pisco con cebolla, tomate, ají amarillo y papas nativas.",
    imagen: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80"
  },
  {
    id: 3,
    nombre: "CAUSA LIMEÑA DE PULPO",
    descripcion: "Masa suave de papa amarilla con ají amarillo, rellena de palta y coronada con pulpo al olivo.",
    imagen: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80"
  }
];

// Categorías de la carta (deben coincidir con la columna "categoria" de la tabla plato)
export const CATEGORIAS = ["Especialidades", "Carnes y Brasas", "Cócteles"];

// Estados posibles de una reserva
export const ESTADOS_RESERVA = ["Pendiente de validación", "Confirmada", "En Mesa", "Cancelada"];
