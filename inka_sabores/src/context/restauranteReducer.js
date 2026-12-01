// ==========================================
// REDUCER: estado global del restaurante
// (mismo patrón que counterReducer de la clase de Redux)
// ==========================================
export const estadoInicial = {
  mesas: [],
  platos: [],
  reservas: [],
  bloqueos: [],
  cargando: true,
  error: null
};

export function restauranteReducer(state = estadoInicial, action) {
  switch (action.type) {
    case "CARGANDO":
      return { ...state, cargando: true, error: null };

    case "CARGA_EXITOSA":
      return {
        ...state,
        mesas: action.payload.mesas,
        platos: action.payload.platos,
        reservas: action.payload.reservas,
        bloqueos: action.payload.bloqueos,
        cargando: false,
        error: null
      };

    case "SET_MESAS":
      return { ...state, mesas: action.payload };

    case "SET_PLATOS":
      return { ...state, platos: action.payload };

    case "SET_RESERVAS":
      return { ...state, reservas: action.payload };

    case "SET_BLOQUEOS":
      return { ...state, bloqueos: action.payload };

    case "ERROR":
      return { ...state, cargando: false, error: action.payload };

    default:
      return state;
  }
}
