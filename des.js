/* =========================
   SCROLL MENÚ
========================= */
function scrollMenu(direction) {
    const container = document.getElementById("menuScroll");
    container.scrollBy({
        left: direction * 250,
        behavior: "smooth"
    });
}

/* =========================
   ESTADO
========================= */
let carrito = JSON.parse(localStorage.getItem("carrito")) || [];
let usuario = JSON.parse(localStorage.getItem("usuario")) || null;
let historial = JSON.parse(localStorage.getItem("historial")) || [];

/* =========================
   UTILIDADES
========================= */
function formatearPrecio(num) {
    return "$" + num.toLocaleString("es-CO");
}

function mostrarToast(mensaje) {
    const toast = document.getElementById("toast");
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
   CARRITO
========================= */
function actualizarContador() {
    document.getElementById("contadorCarrito").textContent = carrito.length;
}

function renderCarrito() {
    const lista = document.getElementById("listaCarrito");
    const totalEl = document.getElementById("totalCarrito");
    const btnPagar = document.getElementById("btnPagar");

    if (carrito.length === 0) {
        lista.innerHTML = '<p class="vacio">Tu carrito está vacío</p>';
        totalEl.textContent = "$0";
        btnPagar.disabled = true;
        return;
    }

    let total = 0;
    lista.innerHTML = carrito.map((item, i) => {
        total += item.precio;
        return `
            <div class="item-carrito">
                <div class="info">
                    <h4>${item.nombre}</h4>
                    <span>${formatearPrecio(item.precio)}</span>
                </div>
                <button class="btn-eliminar" onclick="eliminarDelCarrito(${i})">Eliminar</button>
            </div>
        `;
    }).join("");

    totalEl.textContent = formatearPrecio(total);
    btnPagar.disabled = false;
}

function agregarAlCarrito(nombre, precio) {
    carrito.push({ nombre, precio: Number(precio) });
    guardarEstado();
    actualizarContador();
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
    document.getElementById(id).classList.add("activo");
}

function cerrarModal(id) {
    document.getElementById(id).classList.remove("activo");
}

/* =========================
   PERFIL / LOGIN
========================= */
function renderPerfil() {
    const cont = document.getElementById("contenidoPerfil");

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

    const iniciales = usuario.nombre.charAt(0).toUpperCase();
    let historialHTML = "";

    if (historial.length === 0) {
        historialHTML = "<p style='color:#888; font-size:14px;'>Aún no tienes pedidos</p>";
    } else {
        historialHTML = historial.slice().reverse().map(p => `
            <div class="pedido">
                <strong>${p.fecha}</strong><br>
                ${p.items.join(", ")} — ${formatearPrecio(p.total)}
            </div>
        `).join("");
    }

    cont.innerHTML = `
        <div class="perfil-info">
            <div class="avatar">${iniciales}</div>
            <h3>${usuario.nombre}</h3>
            <p>${usuario.email}</p>
        </div>
        <div class="historial">
            <h4>Historial de pedidos</h4>
            ${historialHTML}
        </div>
        <button class="btn-cerrar-sesion" id="btnCerrarSesion">Cerrar sesión</button>
    `;

    document.getElementById("btnCerrarSesion").onclick = () => {
        usuario = null;
        guardarEstado();
        mostrarToast("Sesión cerrada");
        renderPerfil();
    };
}

/* =========================
   INICIALIZACIÓN
========================= */
document.addEventListener("DOMContentLoaded", () => {
    actualizarContador();

    // Botones agregar
    document.querySelectorAll(".btn-agregar").forEach(btn => {
        btn.addEventListener("click", () => {
            const card = btn.closest(".card");
            const nombre = card.dataset.nombre;
            const precio = card.dataset.precio;
            agregarAlCarrito(nombre, precio);
        });
    });

    // Abrir carrito
    document.getElementById("abrirCarrito").addEventListener("click", (e) => {
        e.preventDefault();
        renderCarrito();
        abrirModal("modalCarrito");
    });

    // Abrir perfil
    document.getElementById("abrirPerfil").addEventListener("click", (e) => {
        e.preventDefault();
        renderPerfil();
        abrirModal("modalPerfil");
    });

    // Cerrar modales
    document.querySelectorAll(".cerrar-modal").forEach(btn => {
        btn.addEventListener("click", () => {
            cerrarModal(btn.dataset.cerrar);
        });
    });

    // Cerrar al hacer clic fuera
    document.querySelectorAll(".modal-overlay").forEach(overlay => {
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) {
                overlay.classList.remove("activo");
            }
        });
    });

    // Ir a pagar
    document.getElementById("btnPagar").addEventListener("click", () => {
        if (!usuario) {
            cerrarModal("modalCarrito");
            abrirModal("modalLogin");
            mostrarToast("Inicia sesión para pagar");
            return;
        }
        const total = carrito.reduce((s, i) => s + i.precio, 0);
        document.getElementById("totalPago").textContent = formatearPrecio(total);
        cerrarModal("modalCarrito");
        abrirModal("modalPago");
    });

    // Formulario de pago
    document.getElementById("formPago").addEventListener("submit", (e) => {
        e.preventDefault();
        const total = carrito.reduce((s, i) => s + i.precio, 0);
        const items = carrito.map(i => i.nombre);

        historial.push({
            fecha: new Date().toLocaleString("es-CO"),
            items,
            total
        });

        carrito = [];
        guardarEstado();
        actualizarContador();

        cerrarModal("modalPago");
        mostrarToast("¡Pago exitoso! Gracias por tu compra 🎉");
        e.target.reset();
    });

    // Login
    document.getElementById("formLogin").addEventListener("submit", (e) => {
        e.preventDefault();
        const nombre = document.getElementById("loginNombre").value.trim();
        const email = document.getElementById("loginEmail").value.trim();

        usuario = { nombre, email };
        guardarEstado();
        cerrarModal("modalLogin");
        mostrarToast("Bienvenido/a, " + nombre);
    });

    // Buscador simple
    document.getElementById("btnBuscar").addEventListener("click", () => {
        const q = document.getElementById("buscador").value.toLowerCase().trim();
        document.querySelectorAll(".card").forEach(card => {
            const nombre = card.dataset.nombre.toLowerCase();
            card.style.display = nombre.includes(q) || q === "" ? "block" : "none";
        });
    });
});