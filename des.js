
/* =========================
   SCROLL MENÚ
========================= */
function scrollMenu(direction) {
    const container = document.getElementById("menuScroll");
    if (!container) return;

    container.scrollBy({
        left: direction * 260,
        behavior: "smooth"
    });
}

/* =========================
   ESTADO GENERAL
========================= */
let carrito = JSON.parse(localStorage.getItem("carrito") || "[]");
let usuario = null;
let historial = JSON.parse(localStorage.getItem("historial") || "[]");

let productoActual = null;
let productosCargados = [];

/* =========================
   UTILIDADES
========================= */
function formatearPrecio(num) {
    return "$" + Number(num || 0).toLocaleString("es-CO");
}

function escaparHTML(valor) {
    return String(valor == null ? "" : valor).replace(/[&<>"']/g, function(c) {
        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return caracteres[c];
    });
}

function mostrarToast(mensaje) {
    const toast = document.getElementById("toast");
    if (!toast) return;

    toast.textContent = mensaje;
    toast.classList.add("mostrar");

    setTimeout(function() {
        toast.classList.remove("mostrar");
    }, 2500);
}

/* =========================
   GUARDAR ESTADO
========================= */
function guardarEstado() {
    localStorage.setItem("carrito", JSON.stringify(carrito));
    localStorage.setItem("historial", JSON.stringify(historial));

    // La sesión se controla desde PHP.
    localStorage.removeItem("usuario");
}

/* =========================
   CONEXIÓN CON AUTH.PHP
========================= */
async function solicitarAuth(datos) {
    const respuesta = await fetch("api/auth.php", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "same-origin",
        body: JSON.stringify(datos)
    });

    const texto = await respuesta.text();
    let resultado;

    try {
        resultado = JSON.parse(texto);
    } catch (error) {
        throw new Error("El servidor no devolvió una respuesta válida.");
    }

    if (!respuesta.ok || !resultado.success) {
        throw new Error(
            resultado.message || "No se pudo completar la solicitud."
        );
    }

    return resultado;
}

/* =========================
   COMPROBAR SESIÓN PHP
========================= */
async function comprobarSesion() {
    try {
        const resultado = await solicitarAuth({
            accion: "sesion"
        });

        usuario = resultado.usuario || null;

    } catch (error) {
        usuario = null;
    }

    renderPerfil();
}

/* =========================
   PRODUCTOS DE REACT
========================= */
window.actualizarProductosReact = function(productos) {
    if (!Array.isArray(productos)) return;

    productosCargados = productos.map(function(producto) {
        return {
            id: producto.id,
            nombre: producto.nombre,
            precio: Number(producto.precio),
            descripcion: producto.descripcion || "",
            imagen: producto.imagen || ""
        };
    });
};

window.abrirDetalleDesdeReact = abrirDetalleDesdeReact;
window.agregarAlCarrito = agregarAlCarrito;

/* =========================
   EVENTOS DE PRODUCTOS HTML
========================= */
function cargarProductos() {
    const tarjetas = document.querySelectorAll("#menuScroll .card");

    productosCargados = Array.from(tarjetas).map(function(card) {
        const imagen = card.querySelector("img");

        return {
            id: card.dataset.id,
            nombre: card.dataset.nombre,
            precio: Number(card.dataset.precio),
            descripcion: card.dataset.desc || "",
            imagen: imagen ? imagen.getAttribute("src") : ""
        };
    });

    activarEventosProductos();
}

function activarEventosProductos() {
    const tarjetas = document.querySelectorAll("#menuScroll .card");

    tarjetas.forEach(function(card) {
        if (card.dataset.eventosActivados === "true") return;

        card.dataset.eventosActivados = "true";

        card.addEventListener("click", function(e) {
            if (e.target.closest(".btn-agregar")) return;
            abrirDetalleProducto(card);
        });

        const boton = card.querySelector(".btn-agregar");

        if (boton) {
            boton.addEventListener("click", function(e) {
                e.stopPropagation();

                agregarAlCarrito(
                    card.dataset.id,
                    card.dataset.nombre,
                    card.dataset.precio
                );
            });
        }
    });
}

/* =========================
   CARRITO
========================= */
function actualizarContador() {
    const contador = document.getElementById("contadorCarrito");

    if (contador) {
        contador.textContent = carrito.length;
    }
}

function renderCarrito() {
    const lista = document.getElementById("listaCarrito");
    const totalEl = document.getElementById("totalCarrito");
    const btnPagar = document.getElementById("btnPagar");

    if (!lista || !totalEl || !btnPagar) return;

    if (carrito.length === 0) {
        lista.innerHTML = '<p class="vacio">Tu carrito está vacío</p>';
        totalEl.textContent = "$0";
        btnPagar.disabled = true;
        return;
    }

    let total = 0;
    let contenido = "";

    carrito.forEach(function(item, i) {
        total += Number(item.precio);

        contenido +=
            '<div class="item-carrito">' +
                '<div class="info">' +
                    '<h4>' + escaparHTML(item.nombre) + '</h4>' +
                    '<span>' + formatearPrecio(item.precio) + '</span>' +
                    (item.comentario
                        ? '<div class="comentario">📝 ' +
                            escaparHTML(item.comentario) +
                          '</div>'
                        : '') +
                '</div>' +
                '<button class="btn-eliminar" onclick="eliminarDelCarrito(' + i + ')">' +
                    'Eliminar' +
                '</button>' +
            '</div>';
    });

    lista.innerHTML = contenido;
    totalEl.textContent = formatearPrecio(total);
    btnPagar.disabled = false;
}

function agregarAlCarrito(id, nombre, precio, comentario) {
    comentario = comentario || "";

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        mostrarToast("No se pudo agregar el producto.");
        return;
    }

    carrito.push({
        id: Number(id),
        nombre: nombre,
        precio: Number(precio),
        comentario: String(comentario).trim()
    });

    guardarEstado();
    actualizarContador();
    renderCarrito();

    mostrarToast(nombre + " agregado 🛒");
}

window.eliminarDelCarrito = function(index) {
    if (index < 0 || index >= carrito.length) return;

    carrito.splice(index, 1);

    guardarEstado();
    actualizarContador();
    renderCarrito();
};

/* =========================
   MODALES
========================= */
function abrirModal(id) {
    const modal = document.getElementById(id);

    if (modal) {
        modal.classList.add("activo");
    }
}

function cerrarModal(id) {
    const modal = document.getElementById(id);

    if (modal) {
        modal.classList.remove("activo");
    }
}

/* =========================
   DETALLE PRODUCTO HTML
========================= */
function abrirDetalleProducto(card) {
    const imagen = card.querySelector("img");

    productoActual = {
        id: card.dataset.id,
        nombre: card.dataset.nombre,
        precio: Number(card.dataset.precio),
        desc: card.dataset.desc || "",
        img: imagen ? imagen.getAttribute("src") : ""
    };

    mostrarDetalleProducto();
}

/* =========================
   DETALLE PRODUCTO REACT
========================= */
function abrirDetalleDesdeReact(producto) {
    if (!producto) return;

    productoActual = {
        id: producto.id,
        nombre: producto.nombre,
        precio: Number(producto.precio),
        desc: producto.descripcion || "Producto de Melo Food.",
        img: producto.imagen || ""
    };

    mostrarDetalleProducto();
}

function mostrarDetalleProducto() {
    if (!productoActual) return;

    const titulo = document.getElementById("productoTitulo");
    const imagen = document.getElementById("productoImagen");
    const descripcion = document.getElementById("productoDesc");
    const precio = document.getElementById("productoPrecio");
    const comentario = document.getElementById("comentarioProducto");

    if (titulo) {
        titulo.textContent = productoActual.nombre;
    }

    if (imagen) {
        imagen.src = productoActual.img;
        imagen.alt = productoActual.nombre;
    }

    if (descripcion) {
        descripcion.textContent = "Ingredientes: " + productoActual.desc;
    }

    if (precio) {
        precio.textContent = formatearPrecio(productoActual.precio);
    }

    if (comentario) {
        comentario.value = "";
    }

    abrirModal("modalProducto");
}

/* =========================
   PERFIL
========================= */
function renderPerfil() {
    const cont = document.getElementById("contenidoPerfil");

    if (!cont) return;

    if (!usuario) {
        cont.innerHTML =
            '<p style="text-align:center; margin-bottom:16px;">' +
                'No has iniciado sesión' +
            '</p>' +
            '<button class="btn-primario" id="btnIrLogin">' +
                'Iniciar sesión' +
            '</button>';

        const btnLogin = document.getElementById("btnIrLogin");

        if (btnLogin) {
            btnLogin.onclick = function() {
                cerrarModal("modalPerfil");
                abrirModal("modalLogin");
            };
        }

        return;
    }

    const iniciales = escaparHTML(
        (usuario.nombre || "U").charAt(0).toUpperCase()
    );

    let historialHTML = "";

    if (historial.length === 0) {
        historialHTML =
            '<p style="color:#888; font-size:14px;">' +
                'Aún no tienes pedidos' +
            '</p>';
    } else {
        historial.slice().reverse().forEach(function(p) {
            const items = Array.isArray(p.items) ? p.items : [];

            historialHTML +=
                '<div style="background:#fff8f0;padding:10px 12px;border-radius:12px;margin-bottom:8px;font-size:14px;">' +
                    '<strong>' + escaparHTML(p.fecha) + '</strong><br>' +
                    items.map(escaparHTML).join(", ") +
                    ' — ' + formatearPrecio(p.total) +
                '</div>';
        });
    }

    const esAdmin = usuario.rol === "admin";

    const botonAdmin = esAdmin
        ? '<button class="btn-primario" id="btnPanelAdmin" style="margin-top:18px;">⚙️ Panel Administrativo</button>'
        : "";

    cont.innerHTML =
        '<div style="text-align:center;">' +
            '<div style="width:70px;height:70px;background:linear-gradient(135deg,#ff3c00,#ff7a00);border-radius:50%;display:flex;align-items:center;justify-content:center;color:white;font-size:28px;margin:0 auto 14px;">' +
                iniciales +
            '</div>' +
            '<h3>' + escaparHTML(usuario.nombre) + '</h3>' +
            '<p style="color:#666;margin-bottom:16px;">' +
                escaparHTML(usuario.email) +
            '</p>' +
        '</div>' +
        '<div>' +
            '<h4 style="color:#ff3c00;margin-bottom:10px;">Historial de pedidos</h4>' +
            historialHTML +
        '</div>' +
        botonAdmin +
        '<button class="btn-primario" style="margin-top:10px;background:#eee;color:#333;" id="btnCerrarSesion">' +
            'Cerrar sesión' +
        '</button>';

    if (esAdmin) {
        const btnAdmin = document.getElementById("btnPanelAdmin");

        if (btnAdmin) {
            btnAdmin.onclick = function() {
                cerrarModal("modalPerfil");
                renderAdmin();
                abrirModal("modalAdmin");
            };
        }
    }

    const btnCerrar = document.getElementById("btnCerrarSesion");

    if (btnCerrar) {
        btnCerrar.onclick = cerrarSesion;
    }
}

/* =========================
   CERRAR SESIÓN REAL
========================= */
async function cerrarSesion() {
    const boton = document.getElementById("btnCerrarSesion");

    if (boton) boton.disabled = true;

    try {
        await solicitarAuth({
            accion: "logout"
        });

        usuario = null;

        guardarEstado();

        cerrarModal("modalPerfil");
        cerrarModal("modalAdmin");

        renderPerfil();

        mostrarToast("Sesión cerrada correctamente.");

    } catch (error) {
        mostrarToast(error.message || "No se pudo cerrar la sesión.");

        if (boton) boton.disabled = false;
    }
}

/* =========================
   PANEL ADMINISTRATIVO
========================= */
function renderAdmin() {
    const cont = document.getElementById("contenidoAdmin");

    if (!cont) return;

    if (!usuario || usuario.rol !== "admin") {
        cont.innerHTML =
            '<p style="text-align:center;color:#c00;">' +
                'No tienes permisos para acceder al panel administrativo.' +
            '</p>';

        mostrarToast("Acceso reservado al administrador.");
        return;
    }

    const totalProductos = productosCargados.length;
    const totalPedidos = historial.length;

    const totalVendido = historial.reduce(function(sum, p) {
        return sum + Number(p.total || 0);
    }, 0);

    let productosHTML = "";

    productosCargados.forEach(function(p) {
        productosHTML +=
            '<div class="admin-item">' +
                '<span>' + escaparHTML(p.nombre) + '</span>' +
                '<span class="precio">' + formatearPrecio(p.precio) + '</span>' +
            '</div>';
    });

    if (!productosHTML) {
        productosHTML =
            '<div class="admin-item">' +
                '<span style="color:#888">No hay productos disponibles</span>' +
            '</div>';
    }

    let pedidosHTML = "";

    if (historial.length === 0) {
        pedidosHTML =
            '<div class="admin-item">' +
                '<span style="color:#888">No hay pedidos aún</span>' +
            '</div>';
    } else {
        historial.slice().reverse().forEach(function(p) {
            const items = Array.isArray(p.items) ? p.items : [];

            pedidosHTML +=
                '<div class="admin-item">' +
                    '<div>' +
                        '<strong>' + escaparHTML(p.fecha) + '</strong><br>' +
                        '<small>' + items.map(escaparHTML).join(", ") + '</small>' +
                    '</div>' +
                    '<span class="precio">' + formatearPrecio(p.total) + '</span>' +
                '</div>';
        });
    }

    cont.innerHTML =
        '<div class="admin-stats">' +
            '<div class="stat-card">' +
                '<h4>Productos</h4>' +
                '<div class="numero">' + totalProductos + '</div>' +
            '</div>' +
            '<div class="stat-card">' +
                '<h4>Pedidos</h4>' +
                '<div class="numero">' + totalPedidos + '</div>' +
            '</div>' +
            '<div class="stat-card">' +
                '<h4>Total vendido</h4>' +
                '<div class="numero">' + formatearPrecio(totalVendido) + '</div>' +
            '</div>' +
        '</div>' +
        '<div class="admin-section">' +
            '<h3>📦 Productos del menú</h3>' +
            '<div class="admin-lista">' + productosHTML + '</div>' +
        '</div>' +
        '<div class="admin-section">' +
            '<h3>🧾 Historial de pedidos</h3>' +
            '<div class="admin-lista">' + pedidosHTML + '</div>' +
        '</div>' +
        '<p style="text-align:center;color:#888;font-size:0.85rem;margin-top:20px;">' +
            'Panel administrativo de Melo Food' +
        '</p>';
}

/* =========================
   BUSCADOR
========================= */
function buscarProductos() {
    const buscador = document.getElementById("buscador");

    if (!buscador) return;

    function normalizar(texto) {
        return String(texto || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    const busqueda = normalizar(buscador.value.trim());
    const tarjetas = document.querySelectorAll("#menuScroll .card");

    if (!busqueda) {
        tarjetas.forEach(function(card) {
            card.style.display = "";
        });

        return;
    }

    let encontrados = 0;

    tarjetas.forEach(function(card) {
        const nombre = normalizar(card.dataset.nombre);
        const descripcion = normalizar(card.dataset.desc);

        const coincide =
            nombre.includes(busqueda) ||
            descripcion.includes(busqueda);

        card.style.display = coincide ? "" : "none";

        if (coincide) encontrados++;
    });

    mostrarToast(
        encontrados > 0
            ? "Se encontraron " + encontrados + " productos"
            : "No se encontraron productos"
    );

    const seccionMenu = document.getElementById("menu");

    if (seccionMenu) {
        seccionMenu.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}

/* =========================
   INICIO DE SESIÓN REAL
========================= */
async function iniciarSesion(e) {
    e.preventDefault();

    const campoEmail = document.getElementById("loginEmail");
    const campoPassword = document.getElementById("loginPassword");

    const email = campoEmail ? campoEmail.value.trim() : "";
    const password = campoPassword ? campoPassword.value : "";

    if (!email || !password) {
        mostrarToast("Escribe tu correo y contraseña.");
        return;
    }

    const formulario = e.target;
    const boton = formulario.querySelector('[type="submit"]');

    if (boton) boton.disabled = true;

    try {
        const resultado = await solicitarAuth({
            accion: "login",
            email: email,
            password: password
        });

        usuario = resultado.usuario;

        guardarEstado();

        cerrarModal("modalLogin");
        formulario.reset();

        renderPerfil();

        mostrarToast("¡Bienvenido/a, " + usuario.nombre + "!");

    } catch (error) {
        console.error("ERROR DE LOGIN:", error);
        mostrarToast(error.message || "No se pudo iniciar sesión.");

    } finally {
        if (boton) boton.disabled = false;
    }
}

/* =========================
   REGISTRO REAL
========================= */
async function registrarUsuario(e) {
    e.preventDefault();

    const campoNombre = document.getElementById("registroNombre");
    const campoEmail = document.getElementById("registroEmail");
    const campoPassword = document.getElementById("registroPassword");

    const nombre = campoNombre ? campoNombre.value.trim() : "";
    const email = campoEmail ? campoEmail.value.trim() : "";
    const password = campoPassword ? campoPassword.value : "";

    if (!nombre || !email || !password) {
        mostrarToast("Completa todos los campos.");
        return;
    }

    if (password.length < 8) {
        mostrarToast("La contraseña debe tener al menos 8 caracteres.");
        return;
    }

    const formulario = e.target;
    const boton = formulario.querySelector('[type="submit"]');

    if (boton) boton.disabled = true;

    try {
        await solicitarAuth({
            accion: "registro",
            nombre: nombre,
            email: email,
            password: password
        });

        formulario.reset();

        cerrarModal("modalRegistro");
        abrirModal("modalLogin");

        const loginEmail = document.getElementById("loginEmail");

        if (loginEmail) {
            loginEmail.value = email;
        }

        mostrarToast("Cuenta creada. Ahora puedes iniciar sesión.");

    } catch (error) {
        console.error("ERROR DE REGISTRO:", error);
        mostrarToast(error.message || "No se pudo crear la cuenta.");

    } finally {
        if (boton) boton.disabled = false;
    }
}

/* =========================
   INICIALIZACIÓN
========================= */
document.addEventListener("DOMContentLoaded", function() {

    // El catálogo lo genera React.
    // Se conserva el contenedor menuScroll.

    actualizarContador();
    renderCarrito();

    comprobarSesion();

    /* AGREGAR DESDE EL MODAL */
    const btnAgregarModal = document.getElementById("btnAgregarDesdeModal");

    if (btnAgregarModal) {
        btnAgregarModal.addEventListener("click", function() {
            if (!productoActual) return;

            const campoComentario = document.getElementById("comentarioProducto");
            const comentario = campoComentario ? campoComentario.value : "";

            agregarAlCarrito(
                productoActual.id,
                productoActual.nombre,
                productoActual.precio,
                comentario
            );

            cerrarModal("modalProducto");
        });
    }

    /* ABRIR CARRITO */
    const abrirCarrito = document.getElementById("abrirCarrito");

    if (abrirCarrito) {
        abrirCarrito.addEventListener("click", function(e) {
            e.preventDefault();

            renderCarrito();
            abrirModal("modalCarrito");
        });
    }

    /* ABRIR PERFIL */
    const abrirPerfil = document.getElementById("abrirPerfil");

    if (abrirPerfil) {
        abrirPerfil.addEventListener("click", function(e) {
            e.preventDefault();

            renderPerfil();
            abrirModal("modalPerfil");
        });
    }

    /* CERRAR MODALES */
    document.querySelectorAll(".cerrar-modal").forEach(function(btn) {
        btn.addEventListener("click", function() {
            cerrarModal(btn.dataset.cerrar);
        });
    });

    document.querySelectorAll(".modal-overlay").forEach(function(overlay) {
        overlay.addEventListener("click", function(e) {
            if (e.target === overlay) {
                overlay.classList.remove("activo");
            }
        });
    });

    /* PROCEDER AL PAGO */
    const btnPagar = document.getElementById("btnPagar");

    if (btnPagar) {
        btnPagar.addEventListener("click", function() {
            if (!usuario) {
                cerrarModal("modalCarrito");
                abrirModal("modalLogin");

                mostrarToast("Inicia sesión para realizar tu pedido");
                return;
            }

            if (carrito.length === 0) return;

            const total = carrito.reduce(function(s, i) {
                return s + Number(i.precio);
            }, 0);

            const totalPago = document.getElementById("totalPago");

            if (totalPago) {
                totalPago.textContent = formatearPrecio(total);
            }

            cerrarModal("modalCarrito");
            abrirModal("modalPago");
        });
    }

    /* MÉTODOS DE PAGO */
    document.querySelectorAll('input[name="metodo"]').forEach(function(radio) {
        radio.addEventListener("change", function() {
            const campos = document.getElementById("camposTarjeta");
            const seleccionado = document.querySelector('input[name="metodo"]:checked');

            if (campos) {
                campos.style.display =
                    seleccionado && seleccionado.value === "tarjeta"
                        ? "block"
                        : "none";
            }
        });
    });

    /* GUARDAR PEDIDO */
    const formPago = document.getElementById("formPago");

    if (formPago) {
        formPago.addEventListener("submit", async function(e) {
            e.preventDefault();

            if (!usuario || carrito.length === 0) {
                mostrarToast("No hay un usuario o pedido válido.");
                return;
            }

            const radioMetodo = document.querySelector(
                'input[name="metodo"]:checked'
            );

            if (!radioMetodo) {
                mostrarToast("Selecciona un método de pago.");
                return;
            }

            const total = carrito.reduce(function(s, i) {
                return s + Number(i.precio);
            }, 0);

            const datosPedido = {
                usuario: {
                    nombre: usuario.nombre,
                    email: usuario.email
                },
                productos: carrito.map(function(item) {
                    return {
                        id: Number(item.id),
                        nombre: item.nombre,
                        precio: Number(item.precio),
                        comentario: item.comentario || ""
                    };
                }),
                metodo: radioMetodo.value,
                total: total
            };

            const boton = e.target.querySelector('[type="submit"]');

            if (boton) boton.disabled = true;

            try {
                const respuesta = await fetch("guardar_pedido.php", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "same-origin",
                    body: JSON.stringify(datosPedido)
                });

                const texto = await respuesta.text();
                let resultado;

                try {
                    resultado = JSON.parse(texto);
                } catch (error) {
                    throw new Error("El servidor no devolvió un JSON válido.");
                }

                if (!respuesta.ok || !resultado.success) {
                    throw new Error(
                        resultado.message || "No se pudo guardar el pedido."
                    );
                }

                historial.push({
                    fecha: new Date().toLocaleString("es-CO"),
                    items: carrito.map(function(i) {
                        return i.nombre;
                    }),
                    total: total,
                    metodo: radioMetodo.value
                });

                carrito = [];

                guardarEstado();
                actualizarContador();
                renderCarrito();

                cerrarModal("modalPago");

                mostrarToast(
                    "¡Pedido guardado! Número: " + resultado.pedido_id
                );

                e.target.reset();

                const campos = document.getElementById("camposTarjeta");

                if (campos) {
                    campos.style.display = "none";
                }

            } catch (error) {
                console.error("ERROR AL GUARDAR PEDIDO:", error);

                mostrarToast(
                    error.message || "Error al guardar el pedido."
                );

            } finally {
                if (boton) boton.disabled = false;
            }
        });
    }

    /* FORMULARIO DE LOGIN */
    const formLogin = document.getElementById("formLogin");

    if (formLogin) {
        formLogin.addEventListener("submit", iniciarSesion);
    }

    /* FORMULARIO DE REGISTRO */
    const formRegistro = document.getElementById("formRegistro");

    if (formRegistro) {
        formRegistro.addEventListener("submit", registrarUsuario);
    }

    /* IR AL REGISTRO */
    const btnIrRegistro = document.getElementById("btnIrRegistro");

    if (btnIrRegistro) {
        btnIrRegistro.addEventListener("click", function(e) {
            e.preventDefault();

            cerrarModal("modalLogin");
            abrirModal("modalRegistro");
        });
    }

    /* VOLVER AL LOGIN */
    const btnVolverLogin = document.getElementById("btnVolverLogin");

    if (btnVolverLogin) {
        btnVolverLogin.addEventListener("click", function(e) {
            e.preventDefault();

            cerrarModal("modalRegistro");
            abrirModal("modalLogin");
        });
    }

    /* BUSCADOR */
    const btnBuscar = document.getElementById("btnBuscar");

    if (btnBuscar) {
        btnBuscar.addEventListener("click", buscarProductos);
    }

    const buscador = document.getElementById("buscador");

    if (buscador) {
        buscador.addEventListener("keydown", function(e) {
            if (e.key === "Enter") {
                e.preventDefault();
                buscarProductos();
            }
        });
    }

});
