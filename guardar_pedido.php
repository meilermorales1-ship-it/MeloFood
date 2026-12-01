<?php
header('Content-Type: application/json; charset=utf-8');
require_once "conexion.php";

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    if ($_SERVER["REQUEST_METHOD"] !== "POST") {
        throw new Exception("Método no permitido.");
    }

    $datos = json_decode(file_get_contents("php://input"), true);

    if (!is_array($datos)) {
        throw new Exception("Datos inválidos.");
    }

    $nombre = trim($datos["usuario"]["nombre"] ?? "");
    $email = strtolower(trim($datos["usuario"]["email"] ?? ""));
    $productos = $datos["productos"] ?? [];
    $metodo = trim($datos["metodo"] ?? "");
    $total = floatval($datos["total"] ?? 0);

    if ($nombre === "" || $email === "" || empty($productos) || $total <= 0) {
        throw new Exception("Faltan datos del pedido.");
    }

    // Buscar o crear cliente
    $consulta = $conexion->prepare("SELECT id_cliente FROM cliente WHERE email = ? LIMIT 1");
    $consulta->bind_param("s", $email);
    $consulta->execute();
    $resultado = $consulta->get_result()->fetch_assoc();

    if ($resultado) {
        $id_cliente = $resultado["id_cliente"];
    } else {
        $insertarCliente = $conexion->prepare("INSERT INTO cliente (nombre, email) VALUES (?, ?)");
        $insertarCliente->bind_param("ss", $nombre, $email);
        $insertarCliente->execute();
        $id_cliente = $insertarCliente->insert_id;
    }

    // Insertar pedido
    $estado = "Pendiente";
    $fecha = date("Y-m-d H:i:s");

    $insertarPedido = $conexion->prepare("
        INSERT INTO pedido (id_cliente, fecha, total, metodo_pago, estado)
        VALUES (?, ?, ?, ?, ?)
    ");
    $insertarPedido->bind_param("isdss", $id_cliente, $fecha, $total, $metodo, $estado);
    $insertarPedido->execute();

    $pedido_id = $insertarPedido->insert_id;

    echo json_encode([
        "success" => true,
        "message" => "Pedido guardado correctamente.",
        "pedido_id" => $pedido_id
    ]);

} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);
}