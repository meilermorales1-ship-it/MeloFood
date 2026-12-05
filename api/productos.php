
<?php

header("Content-Type: application/json; charset=UTF-8");

// Solo permitir solicitudes GET.
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "mensaje" => "Método no permitido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Conectar con la base de datos.
    require_once __DIR__ . "/../conexion.php";

    // Configurar los caracteres de la conexión.
    $conexion->set_charset("utf8mb4");

    // Consultar todos los productos registrados.
    $sql = "SELECT
                id_producto AS id,
                nombre,
                precio,
                `descripción` AS descripcion,
                imagen
            FROM producto
            ORDER BY id_producto ASC";

    $resultado = $conexion->query($sql);

    if (!$resultado) {
        throw new Exception($conexion->error);
    }

    // Guardar los productos.
    $productos = [];

    while ($fila = $resultado->fetch_assoc()) {
        $productos[] = $fila;
    }

    // Enviar la respuesta en formato JSON.
    echo json_encode([
        "success" => true,
        "total" => count($productos),
        "productos" => $productos
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

} catch (Throwable $error) {

    http_response_code(500);

    error_log("Error en api/productos.php: " . $error->getMessage());

    echo json_encode([
        "success" => false,
        "mensaje" => "Error al consultar los productos."
    ], JSON_UNESCAPED_UNICODE);

}

?>
