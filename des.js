/* =========================
   SCROLL MENÚ
========================= */
function scrollMenu(direction) {
    const container = document.getElementById("menuScroll");
    if (!container) return;
    container.scrollBy({ left: direction * 260, behavior: "smooth" });
}

/* =========================
   ESTADO GENERAL
========================= */
let carrito = JSON.parse(localStorage.getItem("carrito")) || [];
let usuario = JSON.parse(localStorage.getItem("usuario")) || null;
let historial = JSON.parse(localStorage.getItem("historial")) || [];

let productoActual = null;
let productosCargados = [];

/* =========================
   UTILIDADES
========================= */
function formatearPrecio(num) {
    return "$" + Number(num).toLocaleString("es-CO");
}

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[c]);
}

function mostrarToast(mensaje) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = mensaje;
    toast.classList.add("mostrar");
    setTimeout(() => toast.classList.remove("mostrar"), 2500);
}

function guardarEstado() {
    localStorage.setItem("carrito", JSON.stringify(carrito));
    localStorage.setItem("usuario", JSON.stringify(usuario));
    localStorage.setItem("historial", JSON.stringify(historial));
}

/* =========================
   LEER PRODUCTOS DEL HTML
========================= */
function cargarProductos() {
    const tarjetas = document.querySelectorAll("#menuScroll .card");
    productosCargados = Array.from(tarjetas).map(card => ({
        id: card.dataset.id,
        nombre: card.dataset.nombre,
        precio: Number(card.dataset.precio),
        descripcion: card.dataset.desc,
        imagen: card.querySelector("img")?.getAttribute("src") || ""
    }));
    activarEventosProductos();
}

/* =========================
   EVENTOS DE LOS PRODUCTOS
========================= */
function activarEventosProductos() {
    const tarjetas = document.querySelectorAll("#menuScroll .card");
    tarjetas.forEach(card => {
        card.addEventListener("click", (e) => {
            if (e.target.closest(".btn-agregar")) return;
            abrirDetalleProducto(card);
        });
        const boton = card.querySelector(".btn-agregar");
        if (boton) {
            boton.addEventListener("click", (e) => {
                e.stopPropagation();
                agregarAlCarrito(card.dataset.id, card.dataset.nombre, card.dataset.precio);
            });
        }
    });
}

/* =========================
   CARRITO
========================= */
function actualizarContador() {
    const contador = document.getElementById("contadorCarrito");
    if (contador) contador.textContent = carrito.length;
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
    lista.innerHTML = carrito.map((item, i) => {
        total += Number(item.precio);
        return `
            <div class="item-carrito">
                <div class="info">
                    <h4>${escaparHTML(item.nombre)}</h4>
                    <span>${formatearPrecio(item.precio)}</span>
                    ${item.comentario ? `<div class="comentario">📝 ${escaparHTML(item.comentario)}</div>` : ""}
                </div>
                <button class="btn-eliminar" onclick="eliminarDelCarrito(${i})">Eliminar</button>
            </div>
        `;
    }).join("");

    totalEl.textContent = formatearPrecio(total);
    btnPagar.disabled = false;
}

function agregarAlCarrito(id, nombre, precio, comentario = "") {
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        mostrarToast("No se pudo agregar el producto.");
        return;
    }
    carrito.push({ id: Number(id), nombre, precio: Number(precio), comentario: comentario.trim() });
    guardarEstado();
    actualizarContador();
    renderCarrito();
    mostrarToast(nombre + " agregado 🛒");
}

function eliminarDelCarrito(index) {
    carrito.splice(index, 1);
    guardarEstado();
    actualizarContador();
    renderCarrito();
}

/* =========================
   MODALES
========================= */
function abrirModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add("activo");
}

function cerrarModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove("activo");
}

/* =========================
   DETALLE DEL PRODUCTO
========================= */
function abrirDetalleProducto(card) {
    productoActual = {
        id: card.dataset.id,
        nombre: card.dataset.nombre,
        precio: card.dataset.precio,
        desc: card.dataset.desc,
        img: card.querySelector("img")?.getAttribute("src") || ""
    };
    document.getElementById("productoTitulo").textContent = productoActual.nombre;
    document.getElementById("productoImagen").src = productoActual.img;
    document.getElementById("productoImagen").alt = productoActual.nombre;
    document.getElementById("productoDesc").textContent = "Ingredientes: " + productoActual.desc;
    document.getElementById("productoPrecio").textContent = formatearPrecio(productoActual.precio);
    document.getElementById("comentarioProducto").value = "";
    abrirModal("modalProducto");
}

/* =========================
   PERFIL + BOTÓN ADMIN
========================= */
function renderPerfil() {
    const cont = document.getElementById("contenidoPerfil");
    if (!cont) return;

    if (!usuario) {
        cont.innerHTML = `
            <p style="text-align:center; margin-bottom:16px;">No has iniciado sesión</p>
            <button class="btn-primario" id="btnIrLogin">Iniciar sesión</button>
        `;
        document.getElementById("btnIrLogin").onclick = () => {
            cerrarModal("modalPerfil");
            abrirModal("modalLogin");
        };
        return;
    }

    const iniciales = escaparHTML(usuario.nombre.charAt(0).toUpperCase());

    let historialHTML = "";
    if (historial.length === 0) {
        historialHTML = `<p style="color:#888; font-size:14px;">Aún no tienes pedidos</p>`;
    } else {
        historialHTML = historial.slice().reverse().map(p => `
            <div class="pedido" style="background:#fff8f0;padding:10px 12px;border-radius:12px;margin-bottom:8px;font-size:14px;">
                <strong>${escaparHTML(p.fecha)}</strong><br>
                ${p.items.map(escaparHTML).join(", ")} — ${formatearPrecio(p.total)}
            </div>
        `).join("");
    }

    cont.innerHTML = `
        <div style="text-align:center;">
            <div style="width:70px;height:70px;background:linear-gradient(135deg,#ff3c00,#ff7a00);border-radius:50%;display:flex;align-items:center;justify-content:center;color:white;font-size:28px;margin:0 auto 14px;">
                ${iniciales}
            </div>
            <h3>${escaparHTML(usuario.nombre)}</h3>
            <p style="color:#666;margin-bottom:16px;">${escaparHTML(usuario.email)}</p>
        </div>

        <div>
            <h4 style="color:#ff3c00;margin-bottom:10px;">Historial de pedidos</h4>
            ${historialHTML}
        </div>

        <!-- BOTÓN PANEL ADMINISTRATIVO -->
        <button class="btn-primario" id="btnPanelAdmin" style="margin-top:18px;">
            ⚙️ Panel Administrativo
        </button>

        <button class="btn-primario" style="margin-top:10px;background:#eee;color:#333;" id="btnCerrarSesion">
            Cerrar sesión
        </button>
    `;

    // Evento del botón Panel Admin
    document.getElementById("btnPanelAdmin").onclick = () => {
        cerrarModal("modalPerfil");
        renderAdmin();
        abrirModal("modalAdmin");
    };

    document.getElementById("btnCerrarSesion").onclick = () => {
        usuario = null;
        guardarEstado();
        mostrarToast("Sesión cerrada");
        renderPerfil();
    };
}

/* =========================
   PANEL ADMINISTRATIVO
========================= */
function renderAdmin() {
    const cont = document.getElementById("contenidoAdmin");
    if (!cont) return;

    // Estadísticas
    const totalProductos = productosCargados.length;
    const totalPedidos = historial.length;
    const totalVendido = historial.reduce((sum, p) => sum + Number(p.total || 0), 0);

    // Lista de productos
    let productosHTML = productosCargados.map(p => `
        <div class="admin-item">
            <span>${escaparHTML(p.nombre)}</span>
            <span class="precio">${formatearPrecio(p.precio)}</span>
        </div>
    `).join("");

    // Lista de pedidos
    let pedidosHTML = "";
    if (historial.length === 0) {
        pedidosHTML = `<div class="admin-item"><span style="color:#888">No hay pedidos aún</span></div>`;
    } else {
        pedidosHTML = historial.slice().reverse().map(p => `
            <div class="admin-item">
                <div>
                    <strong>${escaparHTML(p.fecha)}</strong><br>
                    <small>${p.items.map(escaparHTML).join(", ")}</small>
                </div>
                <span class="precio">${formatearPrecio(p.total)}</span>
            </div>
        `).join("");
    }

    cont.innerHTML = `
        <div class="admin-stats">
            <div class="stat-card">
                <h4>Productos</h4>
                <div class="numero">${totalProductos}</div>
            </div>
            <div class="stat-card">
                <h4>Pedidos</h4>
                <div class="numero">${totalPedidos}</div>
            </div>
            <div class="stat-card">
                <h4>Total vendido</h4>
                <div class="numero">${formatearPrecio(totalVendido)}</div>
            </div>
        </div>

        <div class="admin-section">
            <h3>📦 Productos del menú</h3>
            <div class="admin-lista">
                ${productosHTML}
            </div>
        </div>

        <div class="admin-section">
            <h3>🧾 Historial de pedidos</h3>
            <div class="admin-lista">
                ${pedidosHTML}
            </div>
        </div>

        <p style="text-align:center; color:#888; font-size:0.85rem; margin-top:20px;">
            Panel en modo demostración · Sin contraseña por ahora
        </p>
    `;
}

/* =========================
   BUSCADOR
========================= */
function buscarProductos() {
    const buscador = document.getElementById("buscador");
    const contenedor = document.getElementById("menuScroll");
    if (!buscador || !contenedor) return;

    const normalizar = texto => String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const busqueda = normalizar(buscador.value.trim());
    const tarjetas = Array.from(document.querySelectorAll("#menuScroll .card"));

    if (!busqueda) {
        tarjetas.forEach(card => card.style.display = "");
        return;
    }

    let encontrados = 0;
    tarjetas.forEach(card => {
        const nombre = normalizar(card.dataset.nombre);
        const descripcion = normalizar(card.dataset.desc);
        const coincide = nombre.includes(busqueda) || descripcion.includes(busqueda);
        card.style.display = coincide ? "" : "none";
        if (coincide) encontrados++;
    });

    mostrarToast(encontrados > 0 ? `Se encontraron ${encontrados} productos` : "No se encontraron productos");
    document.getElementById("menu").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* =========================
   INICIALIZACIÓN
========================= */
document.addEventListener("DOMContentLoaded", () => {
    cargarProductos();
    actualizarContador();
    renderCarrito();

    document.getElementById("btnAgregarDesdeModal")?.addEventListener("click", () => {
        if (!productoActual) return;
        const comentario = document.getElementById("comentarioProducto").value;
        agregarAlCarrito(productoActual.id, productoActual.nombre, productoActual.precio, comentario);
        cerrarModal("modalProducto");
    });

    document.getElementById("abrirCarrito")?.addEventListener("click", (e) => {
        e.preventDefault();
        renderCarrito();
        abrirModal("modalCarrito");
    });

    document.getElementById("abrirPerfil")?.addEventListener("click", (e) => {
        e.preventDefault();
        renderPerfil();
        abrirModal("modalPerfil");
    });

    document.querySelectorAll(".cerrar-modal").forEach(btn => {
        btn.addEventListener("click", () => cerrarModal(btn.dataset.cerrar));
    });

    document.querySelectorAll(".modal-overlay").forEach(overlay => {
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) overlay.classList.remove("activo");
        });
    });

    document.getElementById("btnPagar")?.addEventListener("click", () => {
        if (!usuario) {
            cerrarModal("modalCarrito");
            abrirModal("modalLogin");
            mostrarToast("Inicia sesión para realizar tu pedido");
            return;
        }
        if (carrito.length === 0) return;
        const total = carrito.reduce((s, i) => s + Number(i.precio), 0);
        document.getElementById("totalPago").textContent = formatearPrecio(total);
        cerrarModal("modalCarrito");
        abrirModal("modalPago");
    });

    document.querySelectorAll('input[name="metodo"]').forEach(radio => {
        radio.addEventListener("change", () => {
            const campos = document.getElementById("camposTarjeta");
            if (campos) campos.style.display = radio.value === "tarjeta" ? "block" : "none";
        });
    });

    document.getElementById("formPago")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!usuario || carrito.length === 0) {
            mostrarToast("No hay un usuario o pedido válido");
            return;
        }
        const radioMetodo = document.querySelector('input[name="metodo"]:checked');
        if (!radioMetodo) {
            mostrarToast("Selecciona un método de pago");
            return;
        }
        const total = carrito.reduce((s, i) => s + Number(i.precio), 0);
        const datosPedido = {
            usuario: { nombre: usuario.nombre, email: usuario.email },
            productos: carrito.map(item => ({
                id: Number(item.id),
                nombre: item.nombre,
                precio: Number(item.precio),
                comentario: item.comentario || ""
            })),
            metodo: radioMetodo.value,
            total: total
        };

        const boton = e.target.querySelector('[type="submit"]');
        if (boton) boton.disabled = true;

        try {
            const respuesta = await fetch("guardar_pedido.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(datosPedido)
            });
            const texto = await respuesta.text();
            let resultado;
            try { resultado = JSON.parse(texto); } 
            catch { throw new Error("El servidor no devolvió un JSON válido."); }

            if (!respuesta.ok || !resultado.success) {
                throw new Error(resultado.message || "No se pudo guardar el pedido.");
            }

            historial.push({
                fecha: new Date().toLocaleString("es-CO"),
                items: carrito.map(i => i.nombre),
                total,
                metodo: radioMetodo.value
            });
            carrito = [];
            guardarEstado();
            actualizarContador();
            renderCarrito();
            cerrarModal("modalPago");
            mostrarToast("¡Pedido guardado! Número: " + resultado.pedido_id);
            e.target.reset();
            document.getElementById("camposTarjeta").style.display = "none";
        } catch (error) {
            console.error("ERROR AL GUARDAR PEDIDO:", error);
            mostrarToast(error.message || "Error al guardar el pedido");
        } finally {
            if (boton) boton.disabled = false;
        }
    });

    document.getElementById("formLogin")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const nombre = document.getElementById("loginNombre").value.trim();
        const email = document.getElementById("loginEmail").value.trim();
        if (!nombre || !email) {
            mostrarToast("Completa todos los campos");
            return;
        }
        usuario = { nombre, email };
        guardarEstado();
        cerrarModal("modalLogin");
        mostrarToast("Bienvenido/a, " + nombre);
    });

    document.getElementById("btnBuscar")?.addEventListener("click", buscarProductos);
    document.getElementById("buscador")?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            buscarProductos();
        }
    });
});