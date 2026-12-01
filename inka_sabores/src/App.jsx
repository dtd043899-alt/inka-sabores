import { useState } from "react";
import "./App.css";

import Navbar from "./components/NavBar";
import Footer from "./components/Footer";
import VistaCliente from "./pages/VistaCliente";
import LoginAdmin from "./pages/LoginAdmin";
import PanelAdministrador from "./pages/PanelAdministrador";
import PaginaContacto from "./pages/PaginaContacto";
import { useRestaurante } from "./context/RestauranteContext";

export default function App() {
  // Los datos (mesas, platos, reservas, bloqueos) vienen de la API mediante el Context
  const { reservas, cargando, error, cargarTodo } = useRestaurante();

  const [vistaActual, setVistaActual] = useState("cliente");
  const [adminAutenticado, setAdminAutenticado] = useState(false);

  const enAdmin = vistaActual === "admin";

  const renderVista = () => {
    if (vistaActual === "contacto") {
      return <PaginaContacto onVolverInicio={() => setVistaActual("cliente")} />;
    }

    if (enAdmin) {
      if (!adminAutenticado) {
        return (
          <LoginAdmin
            onLoginExitoso={() => setAdminAutenticado(true)}
            onVolverMenu={() => setVistaActual("cliente")}
          />
        );
      }
      return (
        <PanelAdministrador
          cerrarSesion={() => {
            setAdminAutenticado(false);
            setVistaActual("cliente");
          }}
          volverWeb={() => setVistaActual("cliente")}
        />
      );
    }

    return <VistaCliente />;
  };

  return (
    <>
      {!enAdmin && (
        <Navbar
          vistaActual={vistaActual}
          setVistaActual={setVistaActual}
          totalReservas={reservas.length}
          adminAutenticado={adminAutenticado}
        />
      )}

      {cargando && <div className="aviso-api">Cargando datos del restaurante...</div>}

      {error && (
        <div className="aviso-api aviso-api-error" role="alert">
          {error} <button onClick={cargarTodo}>Reintentar</button>
        </div>
      )}

      {renderVista()}

      {!enAdmin && <Footer setVistaActual={setVistaActual} />}
    </>
  );
}
