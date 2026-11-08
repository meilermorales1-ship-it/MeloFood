<?php

ob_start();

header('Content-Type: application/json; charset=utf-8');
ini_set('display_errors', '0');
error_reporting(E_ALL);

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

$transaccionIniciada = false;
$conexion = null;

// Capturar errores fatales para intentar devolver JSON
register_shutdown_function(function () {
    $error = error_get_last();

    if ($error !== null && in_array($error['type'], [
        E_ERROR,
        E_PARSE,
        E_CORE_ERROR,
        E_COMPILE_ERROR
    ], true)) {
        while (ob_get_level() > 0) {
            ob_end_clean();
        }

        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');

        echo json_encode([
            "success" => false,
            "message" => "Error interno de PHP: " . $error['message']
        ]);
    }
});

try {

    // Conectar con la base de datos
    require_once __DIR__ . "/conexion.php";

    if (!isset($conexion) || $conexion->connect_error) {
        throw new Exception("No se pudo conectar con la base de datos.");
    }

    // Recibir datos enviados desde JavaScript
    $contenido = file_get_contents("php://input");
    $datos = json_decode($contenido, true);

    if (json_last_error() !== JSON_ERROR_NONE || !is_array($datos)) {
        throw new Exception("Los datos recibidos no son válidos.");
    }

    $usuario = $datos["usuario"] ?? [];
    $productos = $datos["productos"] ?? [];
    $metodo = $datos["metodo"] ?? "";

    $nombre = trim($usuario["nombre"] ?? "");
    $email = trim($usuario["email"] ?? "");

    if ($nombre === "" || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new Exception("Los datos del cliente no son válidos.");
    }

    if (!is_array($productos) || count($productos) === 0) {
        throw new Exception("El carrito está vacío.");
    }

    $metodosPermitidos = ["nequi", "daviplata", "paypal", "tarjeta"];

    if (!in_array($metodo, $metodosPermitidos, true)) {
        throw new Exception("El método de pago no es válido.");
    }

    // Iniciar transacción
    $conexion->begin_transaction();
    $transaccionIniciada = true;

    // Buscar cliente por correo
    $consultaCliente = $conexion->prepare(
        "SELECT id_cliente FROM cliente WHERE email = ? LIMIT 1"
    );

    $consultaCliente->bind_param("s", $email);
    $consultaCliente->execute();

    $resultadoCliente = $consultaCliente->get_result();

    if ($fila = $resultadoCliente->fetch_assoc()) {

        $idCliente = (int)$fila["id_cliente"];

        $actualizarCliente = $conexion->prepare(
            "UPDATE cliente SET nombre = ? WHERE id_cliente = ?"
        );

        $actualizarCliente->bind_param("si", $nombre, $idCliente);
        $actualizarCliente->execute();

    } else {

        $insertarCliente = $conexion->prepare(
            "INSERT INTO cliente (nombre, email) VALUES (?, ?)"
        );

        $insertarCliente->bind_param("ss", $nombre, $email);
        $insertarCliente->execute();

        $idCliente = $conexion->insert_id;
    }

    // Consultar productos y calcular total desde MySQL
    $detalles = [];
    $total = 0;

    $consultaProducto = $conexion->prepare(
        "SELECT precio FROM producto WHERE id_producto = ?"
    );

    foreach ($productos as $producto) {

        $idProducto = filter_var(
            $producto["id"] ?? null,
            FILTER_VALIDATE_INT
        );

        if (!$idProducto || $idProducto <= 0) {
            throw new Exception("Hay un producto con ID inválido.");
        }

        $consultaProducto->bind_param("i", $idProducto);
        $consultaProducto->execute();

        $resultadoProducto = $consultaProducto->get_result();
        $filaProducto = $resultadoProducto->fetch_assoc();

        if (!$filaProducto) {
            throw new Exception(
                "El producto con ID $idProducto no existe."
            );
        }

        $precio = (float)$filaProducto["precio"];

        if ($precio < 0) {
            throw new Exception("El precio del producto no es válido.");
        }

        $comentario = trim($producto["comentario"] ?? "");

        $detalles[] = [
            "id_producto" => $idProducto,
            "precio" => $precio,
            "comentario" => $comentario
        ];

        $total += $precio;
    }

    // Registrar pedido
    $estado = "Pendiente";

    $insertarPedido = $conexion->prepare(
        "INSERT INTO pedido
        (fecha, id_cliente, total, estado, metodo_pago)
        VALUES (CURDATE(), ?, ?, ?, ?)"
    );

    $insertarPedido->bind_param(
        "idss",
        $idCliente,
        $total,
        $estado,
        $metodo
    );

    $insertarPedido->execute();

    $idPedido = $conexion->insert_id;

    // Registrar detalles
    $insertarDetalle = $conexion->prepare(
        "INSERT INTO detalle_pedido
        (id_pedido, id_producto, cantidad, precio_unitario, comentario)
        VALUES (?, ?, 1, ?, ?)"
    );

    foreach ($detalles as $detalle) {

        $idProducto = $detalle["id_producto"];
        $precio = $detalle["precio"];
        $comentario = $detalle["comentario"];

        $insertarDetalle->bind_param(
            "iids",
            $idPedido,
            $idProducto,
            $precio,
            $comentario
        );

        $insertarDetalle->execute();
    }

    // Confirmar transacción
    $conexion->commit();
    $transaccionIniciada = false;

    while (ob_get_level() > 0) {
        ob_end_clean();
    }

    echo json_encode([
        "success" => true,
        "message" => "Pedido guardado correctamente.",
        "pedido_id" => $idPedido
    ]);

} catch (Throwable $e) {

    if ($transaccionIniciada && $conexion instanceof mysqli) {
        try {
            $conexion->rollback();
        } catch (Throwable $errorRollback) {
            error_log($errorRollback->getMessage());
        }
    }

    while (ob_get_level() > 0) {
        ob_end_clean();
    }

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);
}
