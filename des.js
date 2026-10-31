/* =========================
   SCROLL HORIZONTAL
========================= */
function scrollMenu(direction) {
    const container = document.getElementById("menuScroll");

    container.scrollBy({
        left: direction * 250,
        behavior: "smooth"
    });
}

/* =========================
   CARRITO
========================= */
let carrito = [];
let total = 0;

/* Crear contador visual en el icono */
document.addEventListener("DOMContentLoaded", () => {
    const icono = document.querySelector(".icon");

    const contador = document.createElement("span");
    contador.id = "contadorCarrito";
    contador.style.position = "absolute";
    contador.style.background = "red";
    contador.style.color = "white";
    contador.style.borderRadius = "50%";
    contador.style.padding = "3px 7px";
    contador.style.fontSize = "12px";
    contador.style.top = "0";
    contador.style.right = "0";
    contador.textContent = "0";

    icono.parentElement.style.position = "relative";
    icono.parentElement.appendChild(contador);
});

/* FUNCION AGREGAR */
function agregarCarrito(nombre, precio) {
    carrito.push({nombre, precio});
    total += precio;

    actualizarContador();

    alert(nombre + " agregado al carrito 🛒");
}

/* ACTUALIZAR CONTADOR */
function actualizarContador() {
    const contador = document.getElementById("contadorCarrito");
    contador.textContent = carrito.length;
}

/* =========================
   ASIGNAR BOTONES
========================= */
document.addEventListener("DOMContentLoaded", () => {
    const botones = document.querySelectorAll(".card button");

    botones.forEach((btn, index) => {
        btn.addEventListener("click", () => {

            const card = btn.closest(".card");
            const nombre = card.querySelector("h3").textContent;
            const precioTexto = card.querySelector("p").textContent;
            const precio = parseInt(precioTexto.replace(/\D/g, ""));

            agregarCarrito(nombre, precio);
        });
    });
});