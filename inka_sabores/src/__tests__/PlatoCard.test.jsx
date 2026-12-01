// PRUEBA DE COMPONENTE: tarjeta de plato (Testing Library)
import { render, screen, fireEvent } from "@testing-library/react";
import PlatoCard from "../components/PlatoCard";

const plato = {
  id: 1,
  nombre: "LOMO SALTADO AL WOK",
  descripcion: "Trozos de lomo fino flambeados al pisco.",
  imagen: "lomo.jpg"
};

test("muestra el nombre y la descripción del plato", () => {
  render(<PlatoCard plato={plato} onReservarClick={() => {}} />);

  expect(screen.getByText("LOMO SALTADO AL WOK")).toBeInTheDocument();
  expect(screen.getByText(/flambeados al pisco/)).toBeInTheDocument();
  expect(screen.getByAltText("LOMO SALTADO AL WOK")).toHaveAttribute("src", "lomo.jpg");
});

test("al hacer clic en RESERVAR AHORA llama a la función recibida", () => {
  const onReservarClick = jest.fn();
  render(<PlatoCard plato={plato} onReservarClick={onReservarClick} />);

  fireEvent.click(screen.getByText(/RESERVAR AHORA/));

  expect(onReservarClick).toHaveBeenCalledTimes(1);
});
