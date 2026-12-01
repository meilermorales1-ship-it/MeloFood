<?php
ob_start();
header('Content-Type: application/json; charset=utf-8');
ini_set('display_errors', '0');
error_reporting(E_ALL);
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

function responderAdmin($success, $message, $extra = [], $status = 200) {
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    http_response_code($status);
    echo json_encode(array_merge([
        "success" => $success,
        "message" => $message
    ], $extra), JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    require_once __DIR__ . "/conexion.php";

    if (!isset($conexion) || !($conexion instanceof mysqli)) {
        throw new Exception("No se pudo conectar con la base de datos.");
    }

    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_set_cookie_params([
            "httponly" => true,
            "samesite" => "Lax",
            "secure" => !empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off"
        ]);
        session_start();
    }

    // Solo administradores
    if (!isset($_SESSION["usuario"]) || ($_SESSION["usuario"]["rol"] ?? "") !== "admin") {
        responderAdmin(false, "No tienes permisos para realizar esta acción.", [], 403);
    }

    $contenido = file_get_contents("php://input");
    $datos = json_decode($contenido, true);

    if (!is_array($datos)) {
        responderAdmin(false, "Los datos recibidos no son válidos.", [], 400);
    }

    $accion = $datos["accion"] ?? "";

    // ====================== RESUMEN ======================
    if ($accion === "resumen") {
        $pendientes = (int)$conexion->query("
            SELECT COUNT(*) AS cantidad FROM pedido WHERE estado = 'Pendiente'
        ")->fetch_assoc()["cantidad"];

        $completados = (int)$conexion->query("
            SELECT COUNT(*) AS cantidad FROM pedido WHERE estado = 'Completado'
        ")->fetch_assoc()["cantidad"];

        $ventas = (float)$conexion->query("
            SELECT COALESCE(SUM(total), 0) AS cantidad FROM pedido WHERE estado <> 'Cancelado'
        ")->fetch_assoc()["cantidad"];

        $clientes = (int)$conexion->query("
            SELECT COUNT(*) AS cantidad FROM cliente
        ")->fetch_assoc()["cantidad"];

        responderAdmin(true, "Resumen cargado.", [
            "resumen" => [
                "pendientes" => $pendientes,
                "completados" => $completados,
                "ventas" => $ventas,
                "clientes" => $clientes
            ]
        ]);
    }

    // ====================== LISTAR PEDIDOS ======================
    if ($accion === "listar_pedidos") {
        $resultado = $conexion->query("
            SELECT
                p.id_pedido AS id,
                c.nombre AS cliente,
                p.fecha AS fecha,
                p.total AS total,
                p.metodo_pago AS metodo,
                p.estado AS estado
            FROM pedido p
            LEFT JOIN cliente c ON p.id_cliente = c.id_cliente
            ORDER BY p.id_pedido DESC
        ");

        $pedidos = [];
        while ($fila = $resultado->fetch_assoc()) {
            $pedidos[] = [
                "id" => (int)$fila["id"],
                "cliente" => $fila["cliente"] ?? "Sin nombre",
                "fecha" => $fila["fecha"],
                "total" => (float)$fila["total"],
                "metodo" => $fila["metodo"],
                "estado" => $fila["estado"]
            ];
        }

        responderAdmin(true, "Pedidos cargados.", ["pedidos" => $pedidos]);
    }

    // ====================== ACTUALIZAR ESTADO ======================
    if ($accion === "actualizar_estado") {
        $pedidoId = filter_var($datos["pedido_id"] ?? null, FILTER_VALIDATE_INT);
        $estado = trim($datos["estado"] ?? "");

        $estadosPermitidos = ["Pendiente", "En preparación", "En camino", "Completado", "Cancelado"];

        if (!$pedidoId || $pedidoId <= 0) {
            responderAdmin(false, "El número del pedido no es válido.", [], 400);
        }

        if (!in_array($estado, $estadosPermitidos, true)) {
            responderAdmin(false, "El estado seleccionado no es válido.", [], 400);
        }

        $consulta = $conexion->prepare("UPDATE pedido SET estado = ? WHERE id_pedido = ?");
        $consulta->bind_param("si", $estado, $pedidoId);
        $consulta->execute();

        responderAdmin(true, "Estado del pedido actualizado.");
    }

    // ====================== LISTAR CLIENTES ======================
    if ($accion === "listar_clientes") {
        $resultado = $conexion->query("
            SELECT
                c.id_cliente,
                c.nombre,
                c.email,
                COUNT(p.id_pedido) AS pedidos
            FROM cliente c
            LEFT JOIN pedido p ON c.id_cliente = p.id_cliente
            GROUP BY c.id_cliente, c.nombre, c.email
            ORDER BY c.id_cliente DESC
        ");

        $clientes = [];
        while ($fila = $resultado->fetch_assoc()) {
            $clientes[] = [
                "nombre" => $fila["nombre"] ?? "Sin nombre",
                "email" => $fila["email"] ?? "",
                "pedidos" => (int)$fila["pedidos"]
            ];
        }

        responderAdmin(true, "Clientes cargados.", ["clientes" => $clientes]);
    }

    // ====================== LISTAR ADMINISTRADORES ======================
    if ($accion === "listar_administradores") {
        $resultado = $conexion->query("
            SELECT nombre, email, rol
            FROM usuarios
            WHERE rol = 'admin'
            ORDER BY id_usuario ASC
        ");

        $administradores = [];
        while ($fila = $resultado->fetch_assoc()) {
            $administradores[] = [
                "nombre" => $fila["nombre"],
                "email" => $fila["email"],
                "rol" => $fila["rol"]
            ];
        }

        responderAdmin(true, "Administradores cargados.", ["administradores" => $administradores]);
    }

    // ====================== CREAR ADMINISTRADOR ======================
    if ($accion === "crear_administrador") {
        $nombre = trim($datos["nombre"] ?? "");
        $email = strtolower(trim($datos["email"] ?? ""));
        $password = $datos["password"] ?? "";

        if ($nombre === "" || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            responderAdmin(false, "El nombre o correo no son válidos.", [], 400);
        }

        if (strlen($password) < 8) {
            responderAdmin(false, "La contraseña debe tener al menos 8 caracteres.", [], 400);
        }

        $verificar = $conexion->prepare("SELECT id_usuario FROM usuarios WHERE email = ? LIMIT 1");
        $verificar->bind_param("s", $email);
        $verificar->execute();

        if ($verificar->get_result()->fetch_assoc()) {
            responderAdmin(false, "Ya existe una cuenta con ese correo.", [], 409);
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);

        $insertar = $conexion->prepare("
            INSERT INTO usuarios (nombre, email, password, rol)
            VALUES (?, ?, ?, 'admin')
        ");
        $insertar->bind_param("sss", $nombre, $email, $hash);
        $insertar->execute();

        responderAdmin(true, "Nuevo administrador creado correctamente.");
    }

    responderAdmin(false, "Acción no reconocida.", [], 400);

} catch (Throwable $e) {
    error_log("Error en admin_api.php: " . $e->getMessage());
    responderAdmin(false, "Ocurrió un error interno en el panel de administración.", [], 500);
}