// ==========================================
// FUNCIONES DE APOYO: disponibilidad de mesas
// Son funciones puras (fáciles de probar con Jest)
// ==========================================

// ¿La mesa tiene un incidente (bloqueo) registrado en esa fecha?
export function estaBloqueada(bloqueos, fecha, nombreMesa) {
  return bloqueos.some((b) => b.fecha === fecha && b.mesa === nombreMesa);
}

// ¿La mesa ya tiene una reserva activa en esa fecha y hora?
// idExcluir sirve al editar, para no chocar con la misma reserva
export function estaOcupada(reservas, fecha, hora, nombreMesa, idExcluir = null) {
  return reservas.some(
    (r) =>
      r.id !== idExcluir &&
      r.fecha === fecha &&
      r.hora === hora &&
      r.mesa === nombreMesa &&
      r.estado !== "Cancelada"
  );
}

// Convierte "4 personas" en el número 4
export function numeroPersonas(texto) {
  return parseInt(texto) || 1;
}

// ¿La mesa tiene sillas suficientes para el grupo?
export function tieneCapacidad(mesa, personas) {
  return Number(mesa.capacidad) >= numeroPersonas(personas);
}

// Fecha de hoy en formato AAAA-MM-DD usando la hora local de Perú
// (toISOString usa hora UTC y de noche daría el día siguiente)
export function fechaHoy() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}
