// =====================================================================
//  BIBLIOTECA DIGITAL - Frontend
//  Funciones, eventos, arreglos, POO (clases, herencia, campos privados)
//  y async/await con fetch para hablar con el backend Express.
// =====================================================================

// ---------------------------------------------------------------------
// 1. CLASE ApiCliente: centraliza todas las peticiones HTTP (encapsulamiento)
// ---------------------------------------------------------------------
class ApiCliente {
    #base;
    #token = '';   // token de sesión (privado): se envía en cada petición

    constructor(base) {
        this.#base = base;
    }

    set token(valor) { this.#token = valor || ''; }

    async #solicitar(metodo, ruta, cuerpo) {
        const opciones = { method: metodo, headers: {} };
        if (this.#token) opciones.headers.Authorization = `Bearer ${this.#token}`;
        if (cuerpo !== undefined) {
            opciones.headers['Content-Type'] = 'application/json';
            opciones.body = JSON.stringify(cuerpo);
        }

        let respuesta;
        try {
            respuesta = await fetch(this.#base + ruta, opciones);
        } catch (error) {
            throw new Error('No hay conexión con el servidor. Revisa que esté encendido.');
        }

        const datos = await respuesta.json();
        if (!respuesta.ok) {
            const error = new Error(datos.error || 'Ocurrió un error.');
            error.detalles = datos.detalles || [];
            error.estado = respuesta.status;   // 401 = sesión vencida, 403 = sin permiso
            throw error;
        }
        return datos;
    }

    get(ruta) { return this.#solicitar('GET', ruta); }
    post(ruta, cuerpo) { return this.#solicitar('POST', ruta, cuerpo); }
    put(ruta, cuerpo = {}) { return this.#solicitar('PUT', ruta, cuerpo); }
    eliminar(ruta) { return this.#solicitar('DELETE', ruta); }
}

const api = new ApiCliente('/api');

// Estado de la aplicación
const estado = {
    sesion: null,          // { rol: 'lector' | 'admin', id, nombre } o null si no inició sesión
    lectorMostrador: null, // lector elegido en el Mostrador { id, nombre }
    categorias: [],
    libros: []             // libros mostrados en el catálogo (para ver sus detalles)
};

const DIAS_SUGERIDOS = 5;
const DIAS_MAXIMO = 15;
const soles = (monto) => `S/ ${Number(monto).toFixed(2)}`;
const rolActual = () => (estado.sesion ? estado.sesion.rol : 'publico');
const esAdmin = () => rolActual() === 'admin';
const esLector = () => rolActual() === 'lector';

// ---------------------------------------------------------------------
// 2. FUNCIONES DE APOYO
// ---------------------------------------------------------------------
const $ = (id) => document.getElementById(id);

// Evita que un texto con < > se interprete como HTML (seguridad)
const escapar = (texto) => String(texto ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const formatearFecha = (texto) => {
    if (!texto) return '';
    const fecha = new Date(texto.replace(' ', 'T'));
    return fecha.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
};

const diasRestantes = (fechaLimite) => {
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const limite = new Date(`${fechaLimite}T00:00:00`);
    return Math.round((limite - hoy) / 86400000);
};

// Mensaje emergente (lo lee el lector de pantalla por aria-live)
let temporizadorToast;
function mostrarToast(mensaje, tipo = 'exito') {
    const toast = $('toast');
    toast.textContent = mensaje;
    toast.className = `toast toast--${tipo}`;
    toast.hidden = false;
    clearTimeout(temporizadorToast);
    temporizadorToast = setTimeout(() => { toast.hidden = true; }, 5000);
}

function mostrarError(error) {
    // Si el servidor dice 401 y creíamos tener sesión, la sesión venció
    if (error.estado === 401 && estado.sesion) {
        cerrarSesionLocal();
        mostrarToast('Tu sesión venció. Vuelve a iniciar sesión.', 'error');
        mostrarSeccion('ingresar');
        return;
    }
    const extra = error.detalles && error.detalles.length > 0 ? ` ${error.detalles.join(' ')}` : '';
    mostrarToast(error.message + extra, 'error');
}

// Confirmación con <dialog>: devuelve una PROMESA que se resuelve con true/false
// tipo 'primario' para acciones normales y 'peligro' para acciones que quitan algo
function confirmar(titulo, texto, textoAceptar = 'Sí, continuar', tipo = 'primario') {
    const dialogo = $('dialogo');
    $('dialogo-titulo').textContent = titulo;
    $('dialogo-texto').textContent = texto;
    $('dialogo-aceptar').textContent = textoAceptar;
    $('dialogo-aceptar').className = `btn btn--${tipo}`;
    dialogo.showModal();
    $('dialogo-cancelar').focus();

    return new Promise((resolve) => {
        const cerrar = (respuesta) => {
            dialogo.close();
            $('dialogo-aceptar').onclick = null;
            $('dialogo-cancelar').onclick = null;
            resolve(respuesta);
        };
        $('dialogo-aceptar').onclick = () => cerrar(true);
        $('dialogo-cancelar').onclick = () => cerrar(false);
        dialogo.oncancel = () => cerrar(false); // tecla Esc
    });
}

// Espera a que el usuario deje de escribir antes de buscar (menos peticiones)
function esperarEscritura(funcion, ms = 300) {
    let temporizador;
    return (...args) => {
        clearTimeout(temporizador);
        temporizador = setTimeout(() => funcion(...args), ms);
    };
}

// Guardar preferencias en el navegador (si está bloqueado, no pasa nada)
const recordar = (clave, valor) => { try { localStorage.setItem(clave, valor); } catch (e) { /* sin almacenamiento */ } };
const recuperar = (clave) => { try { return localStorage.getItem(clave) || ''; } catch (e) { return ''; } };

// ---------------------------------------------------------------------
// 3. NAVEGACIÓN ENTRE SECCIONES
// ---------------------------------------------------------------------
const cargadores = {
    'catalogo': () => cargarCatalogo(),
    'mis-libros': () => cargarMisLibros(),
    'mostrador': () => cargarMostrador(),
    'admin-libros': () => cargarTablaLibros(),
    'admin-usuarios': () => cargarTablaUsuarios(),
    'ingresar': () => prepararLogin(),
    'registro': () => formRegistro.limpiar()
};

// Quién puede entrar a cada sección
const PERMISOS = {
    'catalogo': ['publico', 'lector', 'admin'],
    'mis-libros': ['lector'],
    'mostrador': ['admin'],
    'admin-libros': ['admin'],
    'admin-usuarios': ['admin'],
    'ingresar': ['publico'],
    'registro': ['publico']
};

function mostrarSeccion(id, moverFoco = true) {
    // Sección protegida: sin sesión se pide iniciar sesión; con otro rol se vuelve al catálogo
    if (!PERMISOS[id] || !PERMISOS[id].includes(rolActual())) {
        id = rolActual() === 'publico' && PERMISOS[id] ? 'ingresar' : 'catalogo';
    }
    document.querySelectorAll('.seccion').forEach((seccion) => { seccion.hidden = seccion.id !== id; });
    document.querySelectorAll('.nav-btn').forEach((boton) => {
        if (boton.dataset.seccion === id) boton.setAttribute('aria-current', 'page');
        else boton.removeAttribute('aria-current');
    });
    recordar('seccion', id);
    cargadores[id]();
    if (moverFoco) $(id).querySelector('h1').focus({ preventScroll: true });
}

document.querySelectorAll('.nav-btn').forEach((boton) => {
    boton.addEventListener('click', () => mostrarSeccion(boton.dataset.seccion));
});
document.querySelectorAll('.seccion h1').forEach((h1) => h1.setAttribute('tabindex', '-1'));

// ---------------------------------------------------------------------
// 4. SESIÓN: iniciar sesión, registrarse y cerrar sesión
// ---------------------------------------------------------------------
function guardarSesion(token, sesion) {
    estado.sesion = sesion;
    api.token = token;
    recordar('token', token);
    aplicarSesion();
}

function cerrarSesionLocal() {
    estado.sesion = null;
    estado.lectorMostrador = null;
    api.token = '';
    recordar('token', '');
    aplicarSesion();
}

// Muestra en el encabezado y en el menú solo lo que corresponde a cada rol
function aplicarSesion() {
    const rol = rolActual();
    $('sin-sesion').hidden = rol !== 'publico';
    $('con-sesion').hidden = rol === 'publico';
    if (estado.sesion) {
        $('nombre-sesion').textContent = estado.sesion.nombre;
        $('rol-sesion').textContent = rol === 'admin' ? 'Administrador' : 'Lector';
    }
    document.querySelectorAll('.navegacion li[data-roles]').forEach((li) => {
        li.hidden = !li.dataset.roles.split(' ').includes(rol);
    });
    actualizarContador();
}

// Al abrir la app: ¿el token guardado sigue siendo válido?
async function verificarSesion() {
    const token = recuperar('token');
    if (!token) { aplicarSesion(); return; }
    api.token = token;
    try {
        estado.sesion = await api.get('/auth/sesion');
    } catch (error) {
        api.token = '';
        recordar('token', '');
        estado.sesion = null;
    }
    aplicarSesion();
}

// Formulario de inicio de sesión: la etiqueta cambia según el rol elegido
function prepararLogin() {
    const form = $('form-login');
    const esAdministrador = form.rol.value === 'admin';
    $('login-usuario-etiqueta').textContent = esAdministrador ? 'Usuario' : 'DNI o correo electrónico';
    $('login-usuario').placeholder = esAdministrador ? 'Ej. admin' : 'Ej. 71234567';
}

function errorLogin(campo, mensaje) {
    const input = $(`login-${campo}`);
    $(`error-login-${campo}`).textContent = mensaje;
    if (mensaje) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    return mensaje !== '';
}

async function iniciarSesion(e) {
    e.preventDefault();
    const form = $('form-login');
    const datos = {
        rol: form.rol.value,
        usuario: $('login-usuario').value.trim(),
        clave: $('login-clave').value
    };
    $('error-login').textContent = '';
    const faltaUsuario = errorLogin('usuario', datos.usuario === '' ? (datos.rol === 'admin' ? 'Escribe tu usuario.' : 'Escribe tu DNI o correo.') : '');
    const faltaClave = errorLogin('clave', datos.clave === '' ? 'Escribe tu contraseña.' : '');
    if (faltaUsuario || faltaClave) {
        $(faltaUsuario ? 'login-usuario' : 'login-clave').focus();
        return;
    }

    const boton = $('btn-ingresar');
    boton.disabled = true;
    try {
        const respuesta = await api.post('/auth/login', datos);
        guardarSesion(respuesta.token, respuesta.sesion);
        form.reset();
        mostrarToast(respuesta.mensaje);
        mostrarSeccion(esAdmin() ? 'mostrador' : 'catalogo');
    } catch (error) {
        // El mensaje queda junto al formulario (y lo anuncia el lector de pantalla)
        $('error-login').textContent = error.message;
        $('login-clave').value = '';
        $('login-clave').focus();
    } finally {
        boton.disabled = false;
    }
}

async function salir() {
    const ok = await confirmar('Cerrar sesión', '¿Quieres cerrar tu sesión?', 'Sí, cerrar sesión');
    if (!ok) return;
    try { await api.post('/auth/logout'); } catch (error) { /* aunque falle, se cierra en el navegador */ }
    cerrarSesionLocal();
    mostrarToast('Cerraste sesión. ¡Hasta pronto!');
    mostrarSeccion('catalogo');
}

$('form-login').addEventListener('submit', iniciarSesion);
$('form-login').addEventListener('change', (e) => { if (e.target.name === 'rol') prepararLogin(); });
$('form-login').addEventListener('input', (e) => { if (e.target.id) errorLogin(e.target.id.replace('login-', ''), ''); });
$('login-ver-clave').addEventListener('change', (e) => { $('login-clave').type = e.target.checked ? 'text' : 'password'; });
$('btn-salir').addEventListener('click', salir);

async function actualizarContador() {
    const contador = $('contador-mis-libros');
    if (!esLector()) { contador.hidden = true; return; }
    try {
        const [reservas, prestamos] = await Promise.all([
            api.get('/reservas?estado=ACTIVA'),
            api.get('/prestamos?estado=PRESTADO')
        ]);
        const total = reservas.length + prestamos.length;
        contador.textContent = total;
        contador.setAttribute('aria-label', `${total} libros activos`);
        contador.hidden = total === 0;
    } catch (error) {
        contador.hidden = true;
    }
}

// ---------------------------------------------------------------------
// 4b. BUSCAR Y SELECCIONAR UN LECTOR (Mostrador)
//     Campo de búsqueda + botón "Seleccionar" en lugar de un combo:
//     funciona igual con 3 lectores o con miles.
// ---------------------------------------------------------------------
const MIN_LETRAS = 2;

async function buscarLectores() {
    const texto = $('buscar-lector').value.trim();
    const lista = $('resultados-lector');

    if (texto.length < MIN_LETRAS) {
        lista.hidden = true;
        lista.innerHTML = '';
        return;
    }
    try {
        const lectores = await api.get(`/usuarios?buscar=${encodeURIComponent(texto)}`);
        const primeros = lectores.slice(0, 6); // máximo 6 resultados para no saturar
        lista.innerHTML = primeros.length === 0
            ? '<li class="vacio">No encontramos a nadie con ese nombre o DNI.</li>'
            : primeros.map((u) => `
                <li>
                  <span><strong>${escapar(u.nombre)}</strong><span class="lista__detalle">DNI ${escapar(u.dni)}${u.deuda > 0 ? ` · debe ${soles(u.deuda)}` : ''}</span></span>
                  <button type="button" class="btn btn--primario btn--chico" data-accion="seleccionar-lector"
                          data-id="${u.id}" data-titulo="${escapar(u.nombre)}" aria-label="Seleccionar a ${escapar(u.nombre)}">Seleccionar</button>
                </li>`).join('') + (lectores.length > primeros.length
                ? `<li class="vacio">Hay ${lectores.length - primeros.length} más. Escribe más letras para afinar.</li>` : '');
        lista.hidden = false;
    } catch (error) {
        mostrarError(error);
    }
}

function mostrarLectorElegido() {
    const lector = estado.lectorMostrador;
    $('lector-busqueda').hidden = lector !== null;
    $('lector-elegido').hidden = lector === null;
    $('nombre-lector').textContent = lector ? lector.nombre : '';
}

function seleccionarLector(id, nombre) {
    estado.lectorMostrador = { id, nombre };
    $('buscar-lector').value = '';
    $('resultados-lector').hidden = true;
    mostrarLectorElegido();
    $('btn-ver-todos').focus();
    cargarMostrador();
}

function verTodosLosLectores() {
    estado.lectorMostrador = null;
    mostrarLectorElegido();
    $('buscar-lector').focus();
    cargarMostrador();
}

$('buscar-lector').addEventListener('input', esperarEscritura(buscarLectores));
$('buscar-lector').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') $('resultados-lector').hidden = true;
    // Enter con un solo resultado: lo selecciona directamente
    if (e.key === 'Enter') {
        const botones = $('resultados-lector').querySelectorAll('[data-accion="seleccionar-lector"]');
        if (botones.length === 1) botones[0].click();
    }
});
$('btn-ver-todos').addEventListener('click', verTodosLosLectores);
// Cerrar la lista de resultados al hacer clic fuera
document.addEventListener('click', (e) => {
    if (!e.target.closest('.buscador-usuario')) $('resultados-lector').hidden = true;
});

// ---------------------------------------------------------------------
// 5. CATÁLOGO: buscar y reservar
// ---------------------------------------------------------------------
async function cargarCatalogo() {
    const lista = $('lista-libros');
    const parametros = new URLSearchParams({
        buscar: $('buscar').value,
        categoria: $('filtro-categoria').value,
        disponibles: $('solo-disponibles').checked ? 'true' : ''
    });

    lista.setAttribute('aria-busy', 'true');
    try {
        const libros = await api.get(`/libros?${parametros}`);
        const disponibles = libros.filter((l) => l.stock_disponible > 0).length;

        $('resumen-catalogo').textContent = libros.length === 0
            ? ''
            : `${libros.length} libro(s) encontrados · ${disponibles} con ejemplares disponibles`;

        if (libros.length === 0) {
            lista.innerHTML = `<li class="vacio">No encontramos libros con esa búsqueda. Prueba con otra palabra o quita los filtros.</li>`;
            return;
        }

        estado.libros = libros;
        lista.innerHTML = libros.map((libro) => {
            const hay = libro.stock_disponible > 0;
            const etiqueta = hay
                ? `<span class="etiqueta etiqueta--ok">${libro.stock_disponible} de ${libro.stock_total} disponibles</span>`
                : '<span class="etiqueta etiqueta--no">Agotado</span>';
            const datos = [libro.editorial, libro.paginas ? `${libro.paginas} págs.` : '', libro.idioma]
                .filter((dato) => dato).map(escapar).join(' · ');

            return `
              <li class="tarjeta ${hay ? '' : 'tarjeta--agotado'}">
                ${htmlPortada(libro)}
                <div class="tarjeta__cuerpo">
                  <span class="tarjeta__categoria">${escapar(libro.categoria)} · ${libro.anio}</span>
                  <h3>${escapar(libro.titulo)}</h3>
                  <p class="tarjeta__autor">${escapar(libro.autor)}</p>
                  ${datos ? `<p class="tarjeta__datos">${datos}</p>` : ''}
                  <div class="tarjeta__pie">${etiqueta}</div>
                  <div class="tarjeta__botones">
                    <button type="button" class="btn btn--secundario btn--chico" data-accion="ver-libro" data-id="${libro.id}" aria-label="Ver detalles de ${escapar(libro.titulo)}">Detalles</button>
                    ${botonReservar(libro)}
                  </div>
                </div>
              </li>`;
        }).join('');
    } catch (error) {
        mostrarError(error);
    } finally {
        lista.setAttribute('aria-busy', 'false');
    }
}

// Portada dibujada con CSS: el color depende de la categoría
const claseCategoria = (categoria) => categoria.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function htmlPortada(libro, grande = false) {
    return `
      <div class="portada portada--${claseCategoria(libro.categoria)} ${grande ? 'portada--grande' : ''}" aria-hidden="true">
        <span class="portada__titulo">${escapar(libro.titulo)}</span>
        <span class="portada__autor">${escapar(libro.autor)}</span>
      </div>`;
}

// El botón Reservar depende de quién mira: visitante, lector o administrador
function botonReservar(libro) {
    const hay = libro.stock_disponible > 0;
    if (esAdmin()) return '';
    if (!hay) return '<button type="button" class="btn btn--chico" disabled>No disponible</button>';
    if (rolActual() === 'publico') {
        return `<button type="button" class="btn btn--primario btn--chico" data-accion="pedir-sesion" aria-label="Reservar ${escapar(libro.titulo)} (necesitas iniciar sesión)">Reservar</button>`;
    }
    return `<button type="button" class="btn btn--primario btn--chico" data-accion="reservar" data-id="${libro.id}" data-titulo="${escapar(libro.titulo)}" aria-label="Reservar ${escapar(libro.titulo)}">Reservar</button>`;
}

// Ventana modal con los detalles del libro
function verDetalles(id) {
    const libro = estado.libros.find((l) => l.id === id);
    if (!libro) return;
    const hay = libro.stock_disponible > 0;

    $('libro-detalle-portada').innerHTML = htmlPortada(libro, true);
    $('libro-detalle-categoria').textContent = `${libro.categoria} · ${libro.anio}`;
    $('libro-detalle-titulo').textContent = libro.titulo;
    $('libro-detalle-autor').textContent = `de ${libro.autor}`;
    $('libro-detalle-estado').innerHTML = hay
        ? `<span class="etiqueta etiqueta--ok">${libro.stock_disponible} de ${libro.stock_total} ejemplares disponibles</span>`
        : '<span class="etiqueta etiqueta--no">Agotado por ahora</span>';

    const datos = [
        ['Editorial', libro.editorial || 'Sin dato'],
        ['Año', libro.anio],
        ['Páginas', libro.paginas || 'Sin dato'],
        ['Idioma', libro.idioma],
        ['ISBN', libro.isbn],
        ['Veces prestado', libro.veces_prestado]
    ];
    $('libro-detalle-datos').innerHTML = datos
        .map(([nombre, valor]) => `<div><dt>${nombre}</dt><dd>${escapar(valor)}</dd></div>`).join('');
    $('libro-detalle-sinopsis').textContent = libro.sinopsis || 'Este libro todavía no tiene sinopsis.';
    $('libro-detalle-accion').innerHTML = botonReservar(libro);

    const dialogo = $('dialogo-libro');
    dialogo.showModal();
    $('libro-detalle-cerrar').focus();
}

$('libro-detalle-cerrar').addEventListener('click', () => $('dialogo-libro').close());
// Clic fuera de la ventana (en el fondo oscuro) también la cierra
$('dialogo-libro').addEventListener('click', (e) => { if (e.target.id === 'dialogo-libro') e.target.close(); });

$('buscar').addEventListener('input', esperarEscritura(cargarCatalogo));
$('filtro-categoria').addEventListener('change', cargarCatalogo);
$('solo-disponibles').addEventListener('change', cargarCatalogo);
$('form-busqueda').addEventListener('submit', (e) => { e.preventDefault(); cargarCatalogo(); });

// Ventana modal de reserva: el lector elige los días (1 a 15).
// Devuelve una PROMESA con el número de días, o null si cancela.
function pedirDiasReserva(titulo) {
    const dialogo = $('dialogo-reserva');
    const form = $('form-reserva');
    const dias = $('reserva-dias');
    const error = $('error-reserva-dias');

    const mostrarFecha = () => {
        const n = Number(dias.value);
        const valido = Number.isInteger(n) && n >= 1 && n <= DIAS_MAXIMO;
        error.textContent = valido ? '' : `Elige entre 1 y ${DIAS_MAXIMO} días.`;
        if (valido) dias.removeAttribute('aria-invalid'); else dias.setAttribute('aria-invalid', 'true');
        const limite = new Date();
        limite.setDate(limite.getDate() + (valido ? n : 0));
        $('reserva-fecha').textContent = valido
            ? `Si lo recoges hoy, lo devuelves hasta el ${limite.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })}.`
            : 'El préstamo puede durar como máximo 15 días (2 semanas).';
        return valido;
    };

    form.reset();
    dias.value = DIAS_SUGERIDOS;
    $('reserva-libro').textContent = `Libro: "${titulo}". Lo recoges en el mostrador.`;
    mostrarFecha();
    dialogo.showModal();
    dias.focus();
    dias.select();

    return new Promise((resolve) => {
        const cerrar = (resultado) => {
            dialogo.close();
            form.onsubmit = null;
            dias.oninput = null;
            $('reserva-cancelar').onclick = null;
            resolve(resultado);
        };
        dias.oninput = mostrarFecha;
        form.onsubmit = (e) => {
            e.preventDefault();
            if (!mostrarFecha()) { dias.focus(); return; }
            cerrar(Number(dias.value));
        };
        $('reserva-cancelar').onclick = () => cerrar(null);
        dialogo.oncancel = () => cerrar(null); // tecla Esc
    });
}

async function reservar(libroId, titulo) {
    const dias = await pedirDiasReserva(titulo);
    if (!dias) return;
    try {
        const respuesta = await api.post('/reservas', { libroId, dias });
        mostrarToast(respuesta.mensaje);
        cargarCatalogo();
        actualizarContador();
    } catch (error) {
        mostrarError(error);
    }
}

// ---------------------------------------------------------------------
// 6. MIS LIBROS: reservas, préstamos e historial del usuario actual
// ---------------------------------------------------------------------
async function cargarMisLibros() {
    if (!esLector()) return;
    try {
        const id = estado.sesion.id;
        // Cuatro consultas al mismo tiempo (el servidor solo devuelve lo de este lector)
        const [reservas, prestamos, multas, historial] = await Promise.all([
            api.get('/reservas?estado=ACTIVA'),
            api.get('/prestamos?estado=PRESTADO'),
            api.get('/multas'),
            api.get(`/usuarios/${id}/historial`)
        ]);

        // Multas: aviso arriba si debe algo
        const deuda = multas.filter((m) => m.estado === 'PENDIENTE').reduce((total, m) => total + m.monto, 0);
        $('aviso-multa').hidden = deuda === 0;
        $('aviso-multa').textContent = `Tienes multas pendientes por ${soles(deuda)}. Págalas en el mostrador para volver a reservar.`;
        $('mis-multas').innerHTML = multas.length === 0
            ? '<li class="vacio">No tienes multas. ¡Gracias por cuidar los libros!</li>'
            : multas.map((m) => `
                <li>
                  <div class="lista__info">
                    <strong>${escapar(m.titulo)}</strong>
                    <span class="lista__detalle">${escapar(m.motivo)} · ${formatearFecha(m.fecha_multa)}</span>
                  </div>
                  <div class="multa__estado">
                    <span class="monto">${soles(m.monto)}</span>
                    ${m.estado === 'PENDIENTE'
                      ? '<span class="etiqueta etiqueta--no">Pendiente</span>'
                      : `<span class="etiqueta etiqueta--ok">Pagada ${formatearFecha(m.fecha_pago)}</span>`}
                  </div>
                </li>`).join('');

        $('mis-reservas').innerHTML = reservas.length === 0
            ? '<li class="vacio">No tienes reservas pendientes. Busca un libro en el Catálogo.</li>'
            : reservas.map((r) => `
                <li>
                  <div class="lista__info">
                    <strong>${escapar(r.titulo)}</strong>
                    <span class="lista__detalle">Reservado el ${formatearFecha(r.fecha_reserva)} por ${r.dias} día(s) · Recógelo en el mostrador</span>
                  </div>
                  <button type="button" class="btn btn--peligro btn--chico" data-accion="cancelar-reserva" data-id="${r.id}" data-titulo="${escapar(r.titulo)}">Cancelar</button>
                </li>`).join('');

        $('mis-prestamos').innerHTML = prestamos.length === 0
            ? '<li class="vacio">No tienes libros prestados en este momento.</li>'
            : prestamos.map((p) => `<li>${htmlPrestamo(p, false)}</li>`).join('');

        const nombres = { RESERVA: 'Reserva', CANCELACION: 'Cancelación', ENTREGA: 'Entrega', DEVOLUCION: 'Devolución', CORRECCION: 'Corrección', PAGO: 'Pago de multa' };
        $('mi-historial').innerHTML = historial.length === 0
            ? '<tr><td colspan="4" class="vacio">Aún no tienes movimientos.</td></tr>'
            : historial.map((h) => `
                <tr>
                  <td>${formatearFecha(h.fecha)}</td>
                  <td>${escapar(h.libro)}</td>
                  <td>${nombres[h.accion]}</td>
                  <td>${escapar(h.detalle)}</td>
                </tr>`).join('');
    } catch (error) {
        mostrarError(error);
    }
}

// Plantilla reutilizada en "Mis libros" (lector) y en el "Mostrador" (admin)
// Solo el administrador registra devoluciones (recibe el libro físicamente).
function htmlPrestamo(p, mostrarUsuario) {
    const dias = diasRestantes(p.fecha_limite);
    let etiqueta;
    if (dias < 0) etiqueta = `<span class="etiqueta etiqueta--no">Atrasado ${Math.abs(dias)} día(s)</span>`;
    else if (dias <= 2) etiqueta = `<span class="etiqueta etiqueta--aviso">Vence ${dias === 0 ? 'hoy' : `en ${dias} día(s)`}</span>`;
    else etiqueta = `<span class="etiqueta etiqueta--info">Quedan ${dias} días</span>`;

    return `
      <div class="lista__info">
        <strong>${escapar(p.titulo)}</strong>
        <span class="lista__detalle">${mostrarUsuario ? `${escapar(p.usuario)} · ` : ''}Devolver hasta ${formatearFecha(p.fecha_limite)}</span>
        <span>${etiqueta}</span>
      </div>
      ${mostrarUsuario
        ? `<button type="button" class="btn btn--exito btn--chico" data-accion="devolver" data-id="${p.id}" data-titulo="${escapar(p.titulo)}">Recibir devolución</button>`
        : '<span class="lista__detalle">Devuélvelo en el mostrador</span>'}`;
}

async function cancelarReserva(id, titulo) {
    const ok = await confirmar('Cancelar reserva', `¿Seguro que quieres cancelar la reserva de "${titulo}"? El ejemplar quedará libre para otra persona.`, 'Sí, cancelar', 'peligro');
    if (!ok) return;
    try {
        const respuesta = await api.put(`/reservas/${id}/cancelar`);
        mostrarToast(respuesta.mensaje);
        refrescarVistaActual();
    } catch (error) {
        mostrarError(error);
    }
}

// Ventana modal de devolución: devuelve una PROMESA con { estadoLibro, observacion }
// o null si se cancela.
// La misma ventana sirve para registrar la devolución y para CORREGIR el estado después.
function pedirEstadoDevolucion(titulo, { correccion = false, estadoLibro = 'OK', observacion: textoPrevio = '' } = {}) {
    const dialogo = $('dialogo-devolucion');
    const form = $('form-devolucion');
    const observacion = $('devolucion-observacion');
    const error = $('error-devolucion-observacion');

    form.reset();
    form.estadoLibro.value = estadoLibro;
    observacion.value = textoPrevio;
    $('campo-observacion').hidden = estadoLibro === 'OK';
    observacion.removeAttribute('aria-invalid');
    error.textContent = '';
    $('devolucion-titulo').textContent = correccion ? 'Cambiar estado del libro' : 'Registrar devolución';
    $('devolucion-aceptar').textContent = correccion ? 'Guardar cambio' : 'Registrar devolución';
    $('devolucion-libro').textContent = correccion
        ? `Libro: "${titulo}". La multa se recalcula según el nuevo estado.`
        : `Libro: "${titulo}"`;
    dialogo.showModal();
    form.querySelector(`input[value="${estadoLibro}"]`).focus();

    return new Promise((resolve) => {
        const cerrar = (resultado) => {
            dialogo.close();
            form.onsubmit = null;
            form.onchange = null;
            $('devolucion-cancelar').onclick = null;
            resolve(resultado);
        };

        // Si NO está OK, aparece el campo de observación (obligatorio)
        form.onchange = () => {
            const estadoLibro = form.estadoLibro.value;
            $('campo-observacion').hidden = estadoLibro === 'OK';
            if (estadoLibro !== 'OK') observacion.focus();
        };

        form.onsubmit = (e) => {
            e.preventDefault();
            const estadoLibro = form.estadoLibro.value;
            const texto = observacion.value.trim();
            if (estadoLibro !== 'OK' && texto.length < 5) {
                error.textContent = 'Describe el daño (mínimo 5 caracteres).';
                observacion.setAttribute('aria-invalid', 'true');
                observacion.focus();
                return;
            }
            cerrar({ estadoLibro, observacion: estadoLibro === 'OK' ? '' : texto });
        };

        // Al escribir, el mensaje de error desaparece
        observacion.oninput = () => {
            error.textContent = '';
            observacion.removeAttribute('aria-invalid');
        };

        $('devolucion-cancelar').onclick = () => cerrar(null);
        dialogo.oncancel = () => cerrar(null); // tecla Esc
    });
}

async function devolver(id, titulo) {
    const datos = await pedirEstadoDevolucion(titulo);
    if (!datos) return;
    try {
        const respuesta = await api.put(`/prestamos/${id}/devolver`, datos);
        mostrarToast(respuesta.mensaje);
        refrescarVistaActual();
    } catch (error) {
        mostrarError(error);
    }
}

// Corregir el estado de un libro YA devuelto (la multa se recalcula en el servidor)
async function cambiarEstado(id, titulo, estadoLibro, observacion) {
    const datos = await pedirEstadoDevolucion(titulo, { correccion: true, estadoLibro, observacion });
    if (!datos) return;
    try {
        const respuesta = await api.put(`/prestamos/${id}/estado-libro`, datos);
        mostrarToast(respuesta.mensaje);
        cargarMostrador();
    } catch (error) {
        mostrarError(error);
    }
}

async function pagarMulta(id, usuario, monto) {
    const ok = await confirmar('Registrar pago', `¿${usuario} pagó ${monto} en el mostrador?`, 'Sí, registrar pago');
    if (!ok) return;
    try {
        const respuesta = await api.put(`/multas/${id}/pagar`);
        mostrarToast(respuesta.mensaje);
        cargarMostrador();
    } catch (error) {
        mostrarError(error);
    }
}

// ---------------------------------------------------------------------
// 7. MOSTRADOR: indicadores, entregar reservas y recibir devoluciones
// ---------------------------------------------------------------------
const NOMBRE_ESTADO = { OK: 'OK', DANADO: 'Dañado', ROTO: 'Roto' };
const CLASE_ESTADO = { OK: 'ok', DANADO: 'aviso', ROTO: 'no' };

async function cargarMostrador() {
    // Si se eligió un lector, todas las listas se filtran por él
    const filtro = estado.lectorMostrador ? `&usuarioId=${estado.lectorMostrador.id}` : '';
    try {
        const [stats, reservas, prestamos, multas, devueltos] = await Promise.all([
            api.get('/estadisticas'),
            api.get(`/reservas?estado=ACTIVA${filtro}`),
            api.get(`/prestamos?estado=PRESTADO${filtro}`),
            api.get(`/multas?estado=PENDIENTE${filtro}`),
            api.get(`/prestamos?estado=DEVUELTO${filtro}`)
        ]);

        // Arreglo de objetos -> lista de indicadores
        const indicadores = [
            { valor: stats.titulos, texto: 'títulos en catálogo' },
            { valor: stats.ejemplaresDisponibles, texto: 'ejemplares disponibles' },
            { valor: stats.usuarios, texto: 'lectores registrados' },
            { valor: stats.reservasActivas, texto: 'reservas por entregar' },
            { valor: stats.prestamosActivos, texto: 'préstamos en curso' },
            { valor: stats.prestamosAtrasados, texto: 'préstamos atrasados', alerta: stats.prestamosAtrasados > 0 },
            { valor: stats.multasPendientes, texto: 'multas por cobrar', alerta: stats.multasPendientes > 0 },
            { valor: soles(stats.montoPendiente), texto: 'monto por cobrar', alerta: stats.montoPendiente > 0 }
        ];
        $('estadisticas').innerHTML = indicadores
            .map((i) => `<li class="${i.alerta ? 'alerta' : ''}"><strong>${i.valor}</strong><span>${i.texto}</span></li>`).join('');

        $('reservas-pendientes').innerHTML = reservas.length === 0
            ? '<li class="vacio">No hay reservas por entregar.</li>'
            : reservas.map((r) => `
                <li>
                  <div class="lista__info">
                    <strong>${escapar(r.titulo)}</strong>
                    <span class="lista__detalle">${escapar(r.usuario)} · reservado el ${formatearFecha(r.fecha_reserva)} · ${r.dias} día(s)</span>
                  </div>
                  <div class="acciones">
                    <button type="button" class="btn btn--primario btn--chico" data-accion="entregar" data-id="${r.id}" data-titulo="${escapar(r.titulo)}" data-usuario="${escapar(r.usuario)}" data-dias="${r.dias}">Entregar</button>
                    <button type="button" class="btn btn--peligro btn--chico" data-accion="cancelar-reserva" data-id="${r.id}" data-titulo="${escapar(r.titulo)}">Anular</button>
                  </div>
                </li>`).join('');

        $('prestamos-activos').innerHTML = prestamos.length === 0
            ? '<li class="vacio">No hay préstamos en curso.</li>'
            : prestamos.map((p) => `<li>${htmlPrestamo(p, true)}</li>`).join('');

        $('multas-pendientes').innerHTML = multas.length === 0
            ? '<li class="vacio">No hay multas por cobrar.</li>'
            : multas.map((m) => `
                <li>
                  <div class="lista__info">
                    <strong>${escapar(m.usuario)} <span class="monto">${soles(m.monto)}</span></strong>
                    <span class="lista__detalle">${escapar(m.motivo)}</span>
                  </div>
                  <button type="button" class="btn btn--primario btn--chico" data-accion="pagar-multa" data-id="${m.id}"
                          data-usuario="${escapar(m.usuario)}" data-titulo="${soles(m.monto)}">Registrar pago</button>
                </li>`).join('');

        // Últimas 8 devoluciones: se puede corregir el estado si se registró mal
        const recientes = devueltos.slice(0, 8);
        $('devoluciones-recientes').innerHTML = recientes.length === 0
            ? '<li class="vacio">Aún no hay devoluciones.</li>'
            : recientes.map((p) => `
                <li>
                  <div class="lista__info">
                    <strong>${escapar(p.titulo)}</strong>
                    <span class="lista__detalle">${escapar(p.usuario)} · devuelto el ${formatearFecha(p.fecha_devolucion)}${p.observacion ? ` · ${escapar(p.observacion)}` : ''}</span>
                    <span>
                      <span class="etiqueta etiqueta--${CLASE_ESTADO[p.estado_libro] || 'info'}">${NOMBRE_ESTADO[p.estado_libro] || 'Sin registrar'}</span>
                      ${p.multa > 0 ? `<span class="etiqueta etiqueta--info">Multa ${soles(p.multa)} · ${p.estado_multa === 'PAGADA' ? 'pagada' : 'pendiente'}</span>` : ''}
                    </span>
                  </div>
                  ${p.estado_multa === 'PAGADA'
                    ? '<span class="lista__detalle">Multa pagada</span>'
                    : `<button type="button" class="btn btn--secundario btn--chico" data-accion="cambiar-estado" data-id="${p.id}"
                          data-titulo="${escapar(p.titulo)}" data-estado="${p.estado_libro || 'OK'}" data-observacion="${escapar(p.observacion || '')}">Cambiar estado</button>`}
                </li>`).join('');
    } catch (error) {
        mostrarError(error);
    }
}

async function entregar(id, titulo, usuario, dias) {
    const ok = await confirmar('Entregar libro', `¿Entregas "${titulo}" a ${usuario}? Lo pidió por ${dias} día(s).`, 'Sí, entregar');
    if (!ok) return;
    try {
        const respuesta = await api.put(`/reservas/${id}/entregar`);
        mostrarToast(respuesta.mensaje);
        cargarMostrador();
    } catch (error) {
        mostrarError(error);
    }
}

// ---------------------------------------------------------------------
// 8. FORMULARIOS CRUD con POO: clase base + herencia
// ---------------------------------------------------------------------
class FormularioCrud {
    #form;
    #prefijo;

    constructor({ formId, prefijo, ruta, nombre }) {
        this.#form = $(formId);
        this.#prefijo = prefijo;
        this.ruta = ruta;
        this.nombre = nombre;   // 'libro' o 'usuario'
        this.campos = [];       // lo define cada clase hija

        this.#form.addEventListener('submit', (e) => this.#guardar(e));
        $(`btn-cancelar-${prefijo}`).addEventListener('click', () => this.limpiar());
        // Al corregir un campo, su error desaparece
        this.#form.addEventListener('input', (e) => this.#limpiarError(e.target));
    }

    // Cada hija devuelve { campo: 'mensaje' } con sus reglas
    validar(datos) { return {}; }
    // Cada hija convierte los valores del formulario en el objeto que espera la API
    leerDatos() { return {}; }
    // Qué hacer después de guardar (recibe la respuesta del servidor)
    alGuardar(respuesta) {}
    // Textos del formulario (una hija puede cambiarlos)
    textoTitulo(editando) { return `${editando ? 'Editar' : 'Registrar'} ${this.nombre}`; }
    textoBoton(editando) { return editando ? 'Guardar cambios' : `Guardar ${this.nombre}`; }
    mensajeExito(editando, respuesta) {
        return editando ? `Cambios del ${this.nombre} guardados.` : `${this.nombre[0].toUpperCase()}${this.nombre.slice(1)} registrado correctamente.`;
    }

    valor(campo) { return $(`${this.#prefijo}-${campo}`).value.trim(); }

    #limpiarError(input) {
        if (!input.id) return;
        input.removeAttribute('aria-invalid');
        const error = $(`error-${input.id}`);
        if (error) error.textContent = '';
    }

    mostrarErrores(errores) {
        let primero = null;
        for (const campo of this.campos) {
            const input = $(`${this.#prefijo}-${campo}`);
            const mensaje = errores[campo] || '';
            $(`error-${this.#prefijo}-${campo}`).textContent = mensaje;
            if (mensaje) {
                input.setAttribute('aria-invalid', 'true');
                if (!primero) primero = input;
            } else {
                input.removeAttribute('aria-invalid');
            }
        }
        if (primero) primero.focus(); // lleva al usuario al primer error
    }

    editar(objeto) {
        $(`${this.#prefijo}-id`).value = objeto.id;
        for (const campo of this.campos) {
            $(`${this.#prefijo}-${campo}`).value = objeto[campo] ?? '';
        }
        this.mostrarErrores({});
        $(`titulo-form-${this.#prefijo}`).textContent = this.textoTitulo(true);
        $(`btn-guardar-${this.#prefijo}`).textContent = this.textoBoton(true);
        $(`btn-cancelar-${this.#prefijo}`).hidden = false;
        $(`${this.#prefijo}-${this.campos[0]}`).focus();
    }

    limpiar() {
        this.#form.reset();
        $(`${this.#prefijo}-id`).value = '';
        this.mostrarErrores({});
        $(`titulo-form-${this.#prefijo}`).textContent = this.textoTitulo(false);
        $(`btn-guardar-${this.#prefijo}`).textContent = this.textoBoton(false);
        $(`btn-cancelar-${this.#prefijo}`).hidden = true;
        document.querySelectorAll('tr.editando').forEach((tr) => tr.classList.remove('editando'));
    }

    async #guardar(evento) {
        evento.preventDefault();
        const datos = this.leerDatos();
        const errores = this.validar(datos);
        this.mostrarErrores(errores);
        if (Object.keys(errores).length > 0) {
            mostrarToast('Revisa los campos marcados en rojo.', 'error');
            return;
        }

        const id = $(`${this.#prefijo}-id`).value;
        const boton = $(`btn-guardar-${this.#prefijo}`);
        boton.disabled = true;
        try {
            const respuesta = id ? await api.put(`${this.ruta}/${id}`, datos) : await api.post(this.ruta, datos);
            mostrarToast(this.mensajeExito(Boolean(id), respuesta));
            this.limpiar();
            this.alGuardar(respuesta);
        } catch (error) {
            mostrarError(error);
        } finally {
            boton.disabled = false;
        }
    }
}

// Herencia: FormularioLibro reutiliza todo y solo define sus campos y reglas
class FormularioLibro extends FormularioCrud {
    constructor() {
        super({ formId: 'form-libro', prefijo: 'libro', ruta: '/libros', nombre: 'libro' });
        this.campos = ['titulo', 'autor', 'isbn', 'categoria', 'anio', 'stock', 'editorial', 'paginas', 'idioma', 'sinopsis'];
        // Contador de caracteres de la sinopsis
        $('libro-sinopsis').addEventListener('input', () => this.contarSinopsis());
    }

    contarSinopsis() {
        $('contador-sinopsis').textContent = `${$('libro-sinopsis').value.length} / 600`;
    }

    leerDatos() {
        return {
            titulo: this.valor('titulo'),
            autor: this.valor('autor'),
            isbn: this.valor('isbn'),
            categoria: this.valor('categoria'),
            anio: Number(this.valor('anio')),
            stock: Number(this.valor('stock')),
            editorial: this.valor('editorial'),
            paginas: this.valor('paginas') === '' ? null : Number(this.valor('paginas')),
            idioma: this.valor('idioma'),
            sinopsis: this.valor('sinopsis')
        };
    }

    validar(d) {
        const errores = {};
        const anioActual = new Date().getFullYear();
        if (d.titulo === '') errores.titulo = 'Escribe el título del libro.';
        if (d.autor === '') errores.autor = 'Escribe el nombre del autor.';
        if (!/^\d{10}(\d{3})?$/.test(d.isbn)) errores.isbn = 'Debe tener 10 o 13 números, sin guiones.';
        if (d.categoria === '') errores.categoria = 'Elige una categoría.';
        if (!Number.isInteger(d.anio) || d.anio < 1450 || d.anio > anioActual) errores.anio = `Entre 1450 y ${anioActual}.`;
        if (!Number.isInteger(d.stock) || d.stock < 1) errores.stock = 'Mínimo 1 ejemplar.';
        if (d.paginas !== null && (!Number.isInteger(d.paginas) || d.paginas < 1 || d.paginas > 5000)) errores.paginas = 'Entre 1 y 5000.';
        if (d.sinopsis.length > 600) errores.sinopsis = 'Máximo 600 caracteres.';
        return errores;
    }

    editar(libro) {
        super.editar({ ...libro, stock: libro.stock_total });
        this.contarSinopsis();
    }

    limpiar() {
        super.limpiar();
        this.contarSinopsis();
    }

    alGuardar() { cargarTablaLibros(); }
}

// Regla de contraseña (la misma que valida el servidor)
const claveSegura = (clave) => clave.length >= 6 && /[A-Za-z]/.test(clave) && /\d/.test(clave);

class FormularioUsuario extends FormularioCrud {
    constructor(opciones = { formId: 'form-usuario', prefijo: 'usuario', ruta: '/usuarios', nombre: 'lector' }) {
        super(opciones);
        this.prefijo = opciones.prefijo;
        this.campos = ['nombre', 'dni', 'telefono', 'email', 'clave'];
    }

    editando() { return $(`${this.prefijo}-id`).value !== ''; }

    leerDatos() {
        return {
            nombre: this.valor('nombre'),
            dni: this.valor('dni'),
            telefono: this.valor('telefono'),
            email: this.valor('email'),
            clave: $(`${this.prefijo}-clave`).value   // sin trim: los espacios cuentan
        };
    }

    validar(d) {
        const errores = {};
        if (d.nombre.length < 3) errores.nombre = 'Escribe el nombre completo (mínimo 3 letras).';
        if (!/^\d{8}$/.test(d.dni)) errores.dni = 'El DNI tiene 8 números.';
        if (!/^9\d{8}$/.test(d.telefono)) errores.telefono = '9 números y empieza con 9.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) errores.email = 'Ejemplo: nombre@correo.com';
        // Al registrar la contraseña es obligatoria; al editar, vacía = no se cambia
        if (d.clave === '' && !this.editando()) errores.clave = 'Asigna una contraseña.';
        else if (d.clave !== '' && !claveSegura(d.clave)) errores.clave = 'Mínimo 6 caracteres, con letras y números.';
        return errores;
    }

    editar(usuario) {
        super.editar({ ...usuario, clave: '' });
        $('req-clave').hidden = true;     // al editar ya no es obligatoria
    }

    limpiar() {
        super.limpiar();
        $('req-clave').hidden = false;
    }

    alGuardar() {
        cargarTablaUsuarios();
    }
}

// Herencia en 2 niveles: FormularioCrud -> FormularioUsuario -> FormularioRegistro.
// El lector crea su propia cuenta: mismas reglas + "repite la contraseña".
class FormularioRegistro extends FormularioUsuario {
    constructor() {
        super({ formId: 'form-registro', prefijo: 'registro', ruta: '/auth/registro', nombre: 'cuenta' });
        this.campos = ['nombre', 'dni', 'telefono', 'email', 'clave', 'clave2'];
    }

    validar(d) {
        const errores = super.validar(d);
        if ($('registro-clave2').value !== d.clave) errores.clave2 = 'Las contraseñas no coinciden.';
        return errores;
    }

    textoTitulo() { return 'Tus datos'; }
    textoBoton() { return 'Crear mi cuenta'; }
    mensajeExito(editando, respuesta) { return respuesta.mensaje; }
    limpiar() { FormularioCrud.prototype.limpiar.call(this); }

    // Al registrarse queda con la sesión iniciada y va directo al catálogo
    alGuardar(respuesta) {
        guardarSesion(respuesta.token, respuesta.sesion);
        mostrarSeccion('catalogo');
    }
}

const formLibro = new FormularioLibro();
const formUsuario = new FormularioUsuario();
const formRegistro = new FormularioRegistro();

// ---------------------------------------------------------------------
// 9. TABLAS DE GESTIÓN (Leer y Eliminar)
// ---------------------------------------------------------------------
let librosAdmin = [];
let usuariosAdmin = [];

async function cargarTablaLibros() {
    try {
        const buscar = encodeURIComponent($('buscar-admin-libro').value);
        librosAdmin = await api.get(`/libros?buscar=${buscar}`);
        $('tabla-libros').innerHTML = librosAdmin.length === 0
            ? '<tr><td colspan="4" class="vacio">No hay libros que coincidan.</td></tr>'
            : librosAdmin.map((l) => `
                <tr data-fila="${l.id}">
                  <td><strong>${escapar(l.titulo)}</strong><span class="secundario">${escapar(l.autor)} · ${escapar(l.editorial || 'Sin editorial')} · ISBN ${escapar(l.isbn)}</span></td>
                  <td>${escapar(l.categoria)}</td>
                  <td>${l.stock_disponible} / ${l.stock_total}</td>
                  <td><div class="acciones">
                    <button type="button" class="btn btn--secundario btn--chico" data-accion="editar-libro" data-id="${l.id}" aria-label="Editar ${escapar(l.titulo)}">Editar</button>
                    <button type="button" class="btn btn--peligro btn--chico" data-accion="eliminar-libro" data-id="${l.id}" data-titulo="${escapar(l.titulo)}" aria-label="Eliminar ${escapar(l.titulo)}">Eliminar</button>
                  </div></td>
                </tr>`).join('');
    } catch (error) {
        mostrarError(error);
    }
}

async function cargarTablaUsuarios() {
    try {
        const buscar = encodeURIComponent($('buscar-admin-usuario').value);
        usuariosAdmin = await api.get(`/usuarios?buscar=${buscar}`);
        $('tabla-usuarios').innerHTML = usuariosAdmin.length === 0
            ? '<tr><td colspan="5" class="vacio">No hay lectores que coincidan.</td></tr>'
            : usuariosAdmin.map((u) => `
                <tr data-fila="${u.id}">
                  <td><strong>${escapar(u.nombre)}</strong><span class="secundario">Desde ${formatearFecha(u.fecha_registro)}</span></td>
                  <td>${escapar(u.dni)}</td>
                  <td>${escapar(u.email)}<span class="secundario">${escapar(u.telefono)}</span></td>
                  <td>${u.deuda > 0 ? `<span class="monto">${soles(u.deuda)}</span>` : '<span class="secundario">Sin deuda</span>'}</td>
                  <td><div class="acciones">
                    <button type="button" class="btn btn--secundario btn--chico" data-accion="editar-usuario" data-id="${u.id}" aria-label="Editar a ${escapar(u.nombre)}">Editar</button>
                    <button type="button" class="btn btn--peligro btn--chico" data-accion="eliminar-usuario" data-id="${u.id}" data-titulo="${escapar(u.nombre)}" aria-label="Eliminar a ${escapar(u.nombre)}">Eliminar</button>
                  </div></td>
                </tr>`).join('');
    } catch (error) {
        mostrarError(error);
    }
}

$('buscar-admin-libro').addEventListener('input', esperarEscritura(cargarTablaLibros));
$('buscar-admin-usuario').addEventListener('input', esperarEscritura(cargarTablaUsuarios));

async function eliminarRegistro(ruta, nombre, alTerminar) {
    const ok = await confirmar('Eliminar registro', `¿Eliminar "${nombre}"? Esta acción no se puede deshacer.`, 'Sí, eliminar', 'peligro');
    if (!ok) return;
    try {
        const respuesta = await api.eliminar(ruta);
        mostrarToast(respuesta.mensaje);
        alTerminar();
    } catch (error) {
        mostrarError(error);
    }
}

function marcarFilaEditando(id) {
    document.querySelectorAll('tr.editando').forEach((tr) => tr.classList.remove('editando'));
    const fila = document.querySelector(`#${document.querySelector('.seccion:not([hidden])').id} tr[data-fila="${id}"]`);
    if (fila) fila.classList.add('editando');
}

// ---------------------------------------------------------------------
// 10. UN SOLO "ESCUCHADOR" PARA TODOS LOS BOTONES (delegación de eventos)
// ---------------------------------------------------------------------
document.addEventListener('click', (e) => {
    const boton = e.target.closest('[data-accion]');
    if (!boton) return;
    const { accion, id, titulo, usuario, dias, destino, estado: estadoLibro, observacion } = boton.dataset; // desestructuración
    const idNum = Number(id);

    switch (accion) {
        case 'reservar':
            $('dialogo-libro').close();
            reservar(idNum, titulo);
            break;
        case 'ver-libro': verDetalles(idNum); break;
        case 'pedir-sesion':
            $('dialogo-libro').close();
            mostrarToast('Para reservar necesitas una cuenta. Inicia sesión o regístrate.', 'error');
            mostrarSeccion('ingresar');
            break;
        case 'ir-a': mostrarSeccion(destino); break;
        case 'seleccionar-lector': seleccionarLector(idNum, titulo); break;
        case 'cancelar-reserva': cancelarReserva(idNum, titulo); break;
        case 'devolver': devolver(idNum, titulo); break;
        case 'cambiar-estado': cambiarEstado(idNum, titulo, estadoLibro, observacion); break;
        case 'pagar-multa': pagarMulta(idNum, usuario, titulo); break;
        case 'entregar': entregar(idNum, titulo, usuario, dias); break;
        case 'editar-libro':
            formLibro.editar(librosAdmin.find((l) => l.id === idNum));
            marcarFilaEditando(idNum);
            break;
        case 'eliminar-libro':
            eliminarRegistro(`/libros/${idNum}`, titulo, () => { formLibro.limpiar(); cargarTablaLibros(); });
            break;
        case 'editar-usuario':
            formUsuario.editar(usuariosAdmin.find((u) => u.id === idNum));
            marcarFilaEditando(idNum);
            break;
        case 'eliminar-usuario':
            eliminarRegistro(`/usuarios/${idNum}`, titulo, () => { formUsuario.limpiar(); cargarTablaUsuarios(); });
            break;
        default: break;
    }
});

function refrescarVistaActual() {
    const visible = document.querySelector('.seccion:not([hidden])').id;
    cargadores[visible]();
    actualizarContador();
}

// ---------------------------------------------------------------------
// 11. INICIO DE LA APLICACIÓN
// ---------------------------------------------------------------------
async function iniciar() {
    try {
        const [categorias, idiomas] = await Promise.all([api.get('/libros/categorias'), api.get('/libros/idiomas'), verificarSesion()]);
        estado.categorias = categorias;
        $('libro-idioma').innerHTML = idiomas.map((i) => `<option value="${escapar(i)}">${escapar(i)}</option>`).join('');

        const opciones = categorias.map((c) => `<option value="${escapar(c)}">${escapar(c)}</option>`).join('');
        $('filtro-categoria').innerHTML = '<option value="">Todas</option>' + opciones;
        $('libro-categoria').innerHTML = '<option value="">Elige…</option>' + opciones;
        $('libro-anio').max = new Date().getFullYear();

        const guardada = recuperar('seccion');
        const permitida = PERMISOS[guardada] && PERMISOS[guardada].includes(rolActual());
        mostrarSeccion(permitida ? guardada : 'catalogo', false);
        actualizarContador();
    } catch (error) {
        mostrarError(error);
    }
}

iniciar();
