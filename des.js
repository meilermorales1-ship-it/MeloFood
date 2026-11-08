
/* =========================
   SCROLL MENÚ
========================= */
function scrollMenu(direction) {
    const container = document.getElementById("menuScroll");
    container.scrollBy({
        left: direction * 260,
        behavior: "smooth"
    });
}

/* =========================
   ESTADO
========================= */
let carrito = JSON.parse(localStorage.getItem("carrito")) || [];
let usuario = JSON.parse(localStorage.getItem("usuario")) || null;
let historial = JSON.parse(localStorage.getItem("historial")) || [];

let productoActual = null;

/* =========================
   UTILIDADES
========================= */
function formatearPrecio(num) {
    return "$" + Number(num).toLocaleString("es-CO");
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
        total += Number(item.precio);

        return `
            <div class="item-carrito">
                <div class="info">
                    <h4>${item.nombre}</h4>
                    <span>${formatearPrecio(item.precio)}</span>
                    ${item.comentario ? `<div class="comentario">📝 ${item.comentario}</div>` : ""}
                </div>
                <button class="btn-eliminar" onclick="eliminarDelCarrito(${i})">Eliminar</button>
            </div>
        `;
    }).join("");

    totalEl.textContent = formatearPrecio(total);
    btnPagar.disabled = false;
}

function agregarAlCarrito(id, nombre, precio, comentario = "") {
    carrito.push({
        id: Number(id),
        nombre,
        precio: Number(precio),
        comentario: comentario.trim()
    });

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
   DETALLE DE PRODUCTO
========================= */
function abrirDetalleProducto(card) {
    productoActual = {
        id: card.dataset.id,
        nombre: card.dataset.nombre,
        precio: card.dataset.precio,
        desc: card.dataset.desc,
        img: card.querySelector("img").src
    };

    document.getElementById("productoTitulo").textContent = productoActual.nombre;
    document.getElementById("productoImagen").src = productoActual.img;
    document.getElementById("productoDesc").textContent = productoActual.desc;
    document.getElementById("productoPrecio").textContent = formatearPrecio(productoActual.precio);
    document.getElementById("comentarioProducto").value = "";

    abrirModal("modalProducto");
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
            <div class="pedido" style="background:#fff8f0; padding:10px 12px; border-radius:12px; margin-bottom:8px; font-size:14px;">
                <strong>${p.fecha}</strong><br>
                ${p.items.join(", ")} — ${formatearPrecio(p.total)}
            </div>
        `).join("");
    }

    cont.innerHTML = `
        <div style="text-align:center;">
            <div style="width:70px;height:70px;background:linear-gradient(135deg,#ff3c00,#ff7a00);border-radius:50%;display:flex;align-items:center;justify-content:center;color:white;font-size:28px;margin:0 auto 14px;">
                ${iniciales}
            </div>
            <h3>${usuario.nombre}</h3>
            <p style="color:#666; margin-bottom:16px;">${usuario.email}</p>
        </div>
        <div>
            <h4 style="color:#ff3c00; margin-bottom:10px;">Historial de pedidos</h4>
            ${historialHTML}
        </div>
        <button class="btn-primario" style="margin-top:18px; background:#eee; color:#333;" id="btnCerrarSesion">Cerrar sesión</button>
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

    // Clic en toda la tarjeta → abrir detalle
    document.querySelectorAll(".card").forEach(card => {
        card.addEventListener("click", (e) => {
            if (e.target.classList.contains("btn-agregar")) return;
            abrirDetalleProducto(card);
        });
    });

    // Botón Agregar rápido
    document.querySelectorAll(".btn-agregar").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();

            const card = btn.closest(".card");

            agregarAlCarrito(
                card.dataset.id,
                card.dataset.nombre,
                card.dataset.precio
            );
        });
    });

    // Agregar desde el modal de detalle
    document.getElementById("btnAgregarDesdeModal").addEventListener("click", () => {
        if (!productoActual) return;

        const comentario = document.getElementById("comentarioProducto").value;

        agregarAlCarrito(
            productoActual.id,
            productoActual.nombre,
            productoActual.precio,
            comentario
        );

        cerrarModal("modalProducto");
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

        if (carrito.length === 0) return;

        const total = carrito.reduce((s, i) => s + Number(i.precio), 0);

        document.getElementById("totalPago").textContent = formatearPrecio(total);

        cerrarModal("modalCarrito");
        abrirModal("modalPago");
    });

    // Mostrar / ocultar campos de tarjeta
    document.querySelectorAll('input[name="metodo"]').forEach(radio => {
        radio.addEventListener("change", () => {
            const campos = document.getElementById("camposTarjeta");
            campos.style.display = radio.value === "tarjeta" ? "block" : "none";
        });
    });

  
    // Formulario de pago y envío del pedido a PHP
    document.getElementById("formPago").addEventListener("submit", async (e) => {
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

        const metodo = radioMetodo.value;

        const productosSinId = carrito.some(item =>
            !Number.isInteger(Number(item.id)) || Number(item.id) <= 0
        );

        if (productosSinId) {
            mostrarToast("Hay productos sin ID. Revisa el menú.");
            return;
        }

        const total = carrito.reduce(
            (s, i) => s + Number(i.precio), 0
        );

        const datosPedido = {
            usuario: {
                nombre: usuario.nombre,
                email: usuario.email
            },
            productos: carrito.map(item => ({
                id: Number(item.id),
                nombre: item.nombre,
                precio: Number(item.precio),
                comentario: item.comentario || ""
            })),
            metodo: metodo,
            total: total
        };

        const btnConfirmar = e.target.querySelector('[type="submit"]');

        if (btnConfirmar) {
            btnConfirmar.disabled = true;
        }

        try {
            const respuesta = await fetch("guardar_pedido.php", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(datosPedido)
            });

            // Leer primero la respuesta como texto
            const textoRespuesta = await respuesta.text();

            console.log("ESTADO HTTP:", respuesta.status);
            console.log("RESPUESTA DE PHP:", textoRespuesta);

            // Convertir el texto a JSON
            let resultado;

            try {
                resultado = JSON.parse(textoRespuesta);
            } catch (errorJSON) {
                console.error("Error al convertir la respuesta:", errorJSON);

                throw new Error(
                    "PHP no devolvió un JSON válido. Revisa la consola (F12) para ver la respuesta."
                );
            }

            // Comprobar que PHP haya guardado el pedido
            if (!respuesta.ok || !resultado.success) {
                throw new Error(
                    resultado.message || "No se pudo guardar el pedido."
                );
            }

            // Guardar historial local únicamente después de confirmar
            const items = carrito.map(i =>
                i.nombre + (i.comentario ? ` (${i.comentario})` : "")
            );

            historial.push({
                fecha: new Date().toLocaleString("es-CO"),
                items,
                total,
                metodo
            });

            carrito = [];

            guardarEstado();
            actualizarContador();

            cerrarModal("modalPago");

            mostrarToast(
                "¡Pedido guardado correctamente! Número: " +
                resultado.pedido_id
            );

            e.target.reset();

            document.getElementById("camposTarjeta").style.display = "none";

        } catch (error) {
            console.error("ERROR AL GUARDAR PEDIDO:", error);
            mostrarToast(error.message || "Error al guardar el pedido");

        } finally {
            if (btnConfirmar) {
                btnConfirmar.disabled = false;
            }
        }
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

    // Buscador
    document.getElementById("btnBuscar").addEventListener("click", () => {
        const q = document.getElementById("buscador").value.toLowerCase().trim();

        document.querySelectorAll(".card").forEach(card => {
            const nombre = card.dataset.nombre.toLowerCase();
            card.style.display = nombre.includes(q) || q === "" ? "block" : "none";
        });
    });

});
