
<?php
header('Content-Type: application/json; charset=utf-8');

require_once "conexion.php";

try {
    // Recibir los datos enviados desde JavaScript
    $datos = json_decode(file_get_contents("php://input"), true);

    if (!$datos) {
        throw new Exception("No se recibieron datos válidos.");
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

    $conexion->begin_transaction();

    // Buscar al cliente por su correo
    $consultaCliente = $conexion->prepare(
        "SELECT id_cliente FROM cliente WHERE email = ? LIMIT 1"
    );

    $consultaCliente->bind_param("s", $email);
    $consultaCliente->execute();

    $resultadoCliente = $consultaCliente->get_result();

    if ($fila = $resultadoCliente->fetch_assoc()) {
        $idCliente = (int)$fila["id_cliente"];

        // Actualizar el nombre del cliente
        $actualizarCliente = $conexion->prepare(
            "UPDATE cliente SET nombre = ? WHERE id_cliente = ?"
        );

        $actualizarCliente->bind_param("si", $nombre, $idCliente);
        $actualizarCliente->execute();

    } else {
        // Registrar un nuevo cliente
        $insertarCliente = $conexion->prepare(
            "INSERT INTO cliente (nombre, email) VALUES (?, ?)"
        );

        $insertarCliente->bind_param("ss", $nombre, $email);
        $insertarCliente->execute();

        $idCliente = $conexion->insert_id;
    }

    // Preparar los detalles y calcular el total desde la base de datos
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
            throw new Exception("Uno de los productos no existe.");
        }

        $precio = (float)$filaProducto["precio"];
        $comentario = trim($producto["comentario"] ?? "");

        if ($precio < 0) {
            throw new Exception("El precio de un producto no es válido.");
        }

        $detalles[] = [
            "id_producto" => $idProducto,
            "precio" => $precio,
            "comentario" => $comentario
        ];

        // Cada elemento del carrito se guarda como una unidad
        $total += $precio;
    }

    // Registrar el pedido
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

    // Registrar los productos del pedido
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

    $conexion->commit();

    echo json_encode([
        "success" => true,
        "message" => "Pedido guardado correctamente.",
        "pedido_id" => $idPedido
    ]);

} catch (Throwable $e) {

    if (isset($conexion) && $conexion->connect_errno === 0) {
        $conexion->rollback();
    }

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);
}
?>
