import { createContext, useContext, useReducer, useEffect, useCallback, useMemo } from "react";
import { restauranteReducer, estadoInicial } from "./restauranteReducer";
import * as api from "../services/api";

// ====================================================
// CONTEXT: comparte mesas, platos, reservas y bloqueos
// con todos los componentes sin pasar props
// ====================================================
const RestauranteContext = createContext();

export function RestauranteProvider({ children }) {
  const [state, dispatch] = useReducer(restauranteReducer, estadoInicial);

  // Carga inicial de todos los datos desde la API
  const cargarTodo = useCallback(async () => {
    dispatch({ type: "CARGANDO" });
    try {
      const [mesas, platos, reservas, bloqueos] = await Promise.all([
        api.listarMesas(),
        api.listarPlatos(),
        api.listarReservas(),
        api.listarBloqueos()
      ]);
      dispatch({ type: "CARGA_EXITOSA", payload: { mesas, platos, reservas, bloqueos } });
    } catch (error) {
      console.error("Error al consumir API:", error);
      dispatch({ type: "ERROR", payload: "No se pudo conectar con la API. ¿Está encendido el backend Laravel?" });
    }
  }, []);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  // Funciones para recargar cada lista después de un cambio (Create/Update/Delete)
  const recargarMesas = useCallback(async () => {
    dispatch({ type: "SET_MESAS", payload: await api.listarMesas() });
  }, []);

  const recargarPlatos = useCallback(async () => {
    dispatch({ type: "SET_PLATOS", payload: await api.listarPlatos() });
  }, []);

  const recargarReservas = useCallback(async () => {
    dispatch({ type: "SET_RESERVAS", payload: await api.listarReservas() });
  }, []);

  const recargarBloqueos = useCallback(async () => {
    dispatch({ type: "SET_BLOQUEOS", payload: await api.listarBloqueos() });
  }, []);

  // Mesas que se pueden reservar (no están "Fuera de servicio")
  const mesasActivas = useMemo(
    () => state.mesas.filter((m) => m.estadomesa === "Disponible"),
    [state.mesas]
  );

  // useMemo evita que el value cambie en cada render
  const value = useMemo(
    () => ({
      ...state,
      mesasActivas,
      cargarTodo,
      recargarMesas,
      recargarPlatos,
      recargarReservas,
      recargarBloqueos
    }),
    [state, mesasActivas, cargarTodo, recargarMesas, recargarPlatos, recargarReservas, recargarBloqueos]
  );

  return <RestauranteContext.Provider value={value}>{children}</RestauranteContext.Provider>;
}

// Hook personalizado para usar el contexto
export function useRestaurante() {
  return useContext(RestauranteContext);
}
