
/* =========================
   COMPONENTE: TARJETA
========================= */

function ProductCard({ producto, onAgregar, onVerDetalle }) {
    const precio = Number(producto.precio || 0);

    function formatearPrecio(valor) {
        return "$" + Number(valor).toLocaleString("es-CO");
    }

    // Normalizar nombres para identificar cada producto.
    function normalizar(texto) {
        return String(texto || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    const nombreProducto = normalizar(producto.nombre);

    // Seleccionar la imagen según el nombre del producto.
    function obtenerImagenPredeterminada() {
        if (nombreProducto.includes("hamburguesa")) {
            return "./Hamburguesa%201.jpeg";
        }

        if (
            nombreProducto.includes("perro") ||
            nombreProducto.includes("caliente")
        ) {
            return "./perro.jpeg";
        }

        if (nombreProducto.includes("pizza")) {
            return "./pizza.jpeg";
        }

        if (nombreProducto.includes("salchipapa")) {
            return "./salchipapa.jpeg";
        }

        return "";
    }

    const imagenPredeterminada = obtenerImagenPredeterminada();

    const imagenBaseDatos = producto.imagen
        ? producto.imagen.trim()
        : "";

    // Intentar primero la imagen de la base de datos.
    const [imagenActual, setImagenActual] = React.useState(
        imagenBaseDatos || imagenPredeterminada
    );

    const [imagenError, setImagenError] = React.useState(false);

    // Actualizar imagen cuando cambie el producto.
    React.useEffect(() => {
        setImagenActual(imagenBaseDatos || imagenPredeterminada);
        setImagenError(false);
    }, [producto.id, imagenBaseDatos, imagenPredeterminada]);

    // Si falla la imagen original, utilizar la alternativa.
    function manejarErrorImagen() {
        if (
            imagenPredeterminada &&
            imagenActual !== imagenPredeterminada
        ) {
            setImagenActual(imagenPredeterminada);
        } else {
            setImagenError(true);
        }
    }

    return (
        <article
            className="card"
            style={{
                flex: "0 0 250px",
                width: "250px",
                minWidth: "250px",
                maxWidth: "250px",
                boxSizing: "border-box",
                margin: "0",
                cursor: "pointer"
            }}
            data-id={producto.id}
            data-nombre={producto.nombre}
            data-precio={precio}
            data-desc={producto.descripcion || "Producto de Melo Food."}
            onClick={() => onVerDetalle(producto)}
        >
            {imagenActual && !imagenError ? (
                <img
                    src={imagenActual}
                    alt={producto.nombre}
                    onError={manejarErrorImagen}
                    style={{
                        width: "100%",
                        height: "160px",
                        objectFit: "cover",
                        display: "block"
                    }}
                />
            ) : (
                <div
                    style={{
                        width: "100%",
                        height: "160px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "55px",
                        background: "#fff0e5",
                        borderRadius: "12px"
                    }}
                >
                    🍔
                </div>
            )}

            <h3>{producto.nombre}</h3>

            <p className="precio">
                {formatearPrecio(precio)}
            </p>

            <button
                type="button"
                className="btn-agregar"
                onClick={(evento) => {
                    evento.stopPropagation();
                    onAgregar(producto);
                }}
            >
                Agregar al carrito
            </button>
        </article>
    );
}


/* =========================
   LISTA DE PRODUCTOS
========================= */

function ProductList({ productos, onAgregar, onVerDetalle }) {
    if (productos.length === 0) {
        return <p>No hay productos disponibles.</p>;
    }

    return (
        <>
            {productos.map((producto, indice) => (
                <ProductCard
                    key={producto.id || indice}
                    producto={producto}
                    onAgregar={onAgregar}
                    onVerDetalle={onVerDetalle}
                />
            ))}
        </>
    );
}


/* =========================
   COMPONENTE PRINCIPAL
========================= */

function App() {
    const [productos, setProductos] = React.useState([]);
    const [cargando, setCargando] = React.useState(true);
    const [error, setError] = React.useState("");

    /* =========================
       CONSULTAR API GET
    ========================= */

    React.useEffect(() => {
        fetch("api/productos.php", {
            method: "GET",
            headers: {
                Accept: "application/json"
            }
        })
            .then((respuesta) => {
                if (!respuesta.ok) {
                    throw new Error(
                        "Error HTTP: " + respuesta.status
                    );
                }

                return respuesta.json();
            })
            .then((datos) => {
                if (
                    !datos.success ||
                    !Array.isArray(datos.productos)
                ) {
                    throw new Error(
                        "La API no devolvió una lista válida."
                    );
                }

                setProductos(datos.productos);

                // Compartir los productos con des.js.
                if (
                    typeof window.actualizarProductosReact === "function"
                ) {
                    window.actualizarProductosReact(datos.productos);
                }
            })
            .catch((error) => {
                console.error("Error al cargar productos:", error);

                setError(
                    "No fue posible cargar los productos."
                );
            })
            .finally(() => {
                setCargando(false);
            });
    }, []);

    /* =========================
       AGREGAR AL CARRITO
    ========================= */

    function agregarProducto(producto) {
        if (
            typeof window.agregarAlCarrito === "function"
        ) {
            window.agregarAlCarrito(
                producto.id,
                producto.nombre,
                producto.precio
            );
        } else {
            console.error(
                "No se encontró la función agregarAlCarrito."
            );
        }
    }

    /* =========================
       VER DETALLE
    ========================= */

    function verDetalle(producto) {
        if (
            typeof window.abrirDetalleDesdeReact === "function"
        ) {
            window.abrirDetalleDesdeReact(producto);
        } else {
            console.error(
                "No se encontró la función abrirDetalleDesdeReact."
            );
        }
    }

    /* =========================
       ESTADOS DE CARGA
    ========================= */

    if (cargando) {
        return (
            <p className="loading">
                Cargando productos...
            </p>
        );
    }

    if (error) {
        return (
            <p className="api-status">
                {error}
            </p>
        );
    }

    /* =========================
       MOSTRAR CATÁLOGO
    ========================= */

    return (
        <ProductList
            productos={productos}
            onAgregar={agregarProducto}
            onVerDetalle={verDetalle}
        />
    );
}
