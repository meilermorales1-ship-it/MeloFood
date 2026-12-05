```php
<?php
ob_start();

header('Content-Type: application/json; charset=utf-8');

ini_set('display_errors', '0');
error_reporting(E_ALL);

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

/* =========================================
   RESPUESTA JSON
========================================= */
function responder($success, $message, $extra = [], $status = 200) {
    while (ob_get_level() > 0) {
        ob_end_clean();
    }

    http_response_code($status);

    echo json_encode(
        array_merge([
            "success" => $success,
            "message" => $message
        ], $extra),
        JSON_UNESCAPED_UNICODE
    );

    exit;
}

try {

    /* =========================================
       CONEXIÓN A LA BASE DE DATOS
       conexion.php está en la carpeta principal
    ========================================= */
    require_once __DIR__ . "/../conexion.php";

    if (!isset($conexion) || !($conexion instanceof mysqli)) {
        throw new Exception("No se pudo conectar con la base de datos.");
    }

    $conexion->set_charset("utf8mb4");

    /* =========================================
       CREAR TABLA SI NO EXISTE
       No elimina ni modifica los usuarios existentes
    ========================================= */
    $conexion->query("
        CREATE TABLE IF NOT EXISTS usuarios (
            id_usuario INT AUTO_INCREMENT PRIMARY KEY,
            nombre VARCHAR(100) NOT NULL,
            email VARCHAR(100) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            rol VARCHAR(20) NOT NULL DEFAULT 'cliente',
            creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    /* =========================================
       INICIAR SESIÓN
    ========================================= */
    if (session_status() !== PHP_SESSION_ACTIVE) {

        session_set_cookie_params([
            "httponly" => true,
            "samesite" => "Lax",
            "secure" => !empty($_SERVER["HTTPS"]) &&
                       $_SERVER["HTTPS"] !== "off",
            "path" => "/"
        ]);

        session_start();
    }

    /* =========================================
       RECIBIR DATOS
    ========================================= */
    $contenido = file_get_contents("php://input");
    $datos = json_decode($contenido, true);

    if (!is_array($datos)) {
        responder(false, "Los datos recibidos no son válidos.", [], 400);
    }

    $accion = $datos["accion"] ?? "";

    /* =========================================
       COMPROBAR SESIÓN
    ========================================= */
    if ($accion === "sesion") {

        if (!isset($_SESSION["usuario"])) {
            responder(false, "No hay una sesión iniciada.", [], 401);
        }

        responder(true, "Sesión activa.", [
            "usuario" => $_SESSION["usuario"]
        ]);
    }

    /* =========================================
       CERRAR SESIÓN
    ========================================= */
    if ($accion === "logout") {

        $_SESSION = [];

        if (ini_get("session.use_cookies")) {

            $params = session_get_cookie_params();

            setcookie(
                session_name(),
                "",
                time() - 42000,
                $params["path"],
                $params["domain"],
                $params["secure"],
                $params["httponly"]
            );
        }

        session_destroy();

        responder(true, "Sesión cerrada correctamente.");
    }

    /* =========================================
       REGISTRO DE CLIENTES
    ========================================= */
    if ($accion === "registro") {

        $nombre = trim($datos["nombre"] ?? "");
        $email = strtolower(trim($datos["email"] ?? ""));
        $password = $datos["password"] ?? "";

        if ($nombre === "" || strlen($nombre) > 100) {
            responder(false, "Escribe un nombre válido.", [], 400);
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            responder(false, "Escribe un correo electrónico válido.", [], 400);
        }

        if ($email === "melofood@gmail.com") {
            responder(
                false,
                "Este correo está reservado para el administrador.",
                [],
                403
            );
        }

        if (!is_string($password) || strlen($password) < 8) {
            responder(
                false,
                "La contraseña debe tener al menos 8 caracteres.",
                [],
                400
            );
        }

        /* Comprobar si el correo ya existe */
        $consulta = $conexion->prepare("
            SELECT id_usuario
            FROM usuarios
            WHERE email = ?
            LIMIT 1
        ");

        $consulta->bind_param("s", $email);
        $consulta->execute();

        if ($consulta->get_result()->fetch_assoc()) {
            responder(
                false,
                "Este correo ya tiene una cuenta registrada.",
                [],
                409
            );
        }

        /* Encriptar contraseña */
        $hash = password_hash($password, PASSWORD_DEFAULT);

        /* Guardar cliente */
        $insertar = $conexion->prepare("
            INSERT INTO usuarios (nombre, email, password, rol)
            VALUES (?, ?, ?, 'cliente')
        ");

        $insertar->bind_param("sss", $nombre, $email, $hash);
        $insertar->execute();

        responder(
            true,
            "Cuenta de cliente creada correctamente."
        );
    }

    /* =========================================
       CREAR ADMINISTRADOR INICIAL
    ========================================= */
    if ($accion === "crear_admin_inicial") {

        $ip = $_SERVER["REMOTE_ADDR"] ?? "";

        if (!in_array($ip, ["127.0.0.1", "::1"], true)) {
            responder(
                false,
                "Esta operación solo se permite desde este computador.",
                [],
                403
            );
        }

        $nombre = trim($datos["nombre"] ?? "");
        $email = strtolower(trim($datos["email"] ?? ""));
        $password = $datos["password"] ?? "";

        if ($email !== "melofood@gmail.com") {
            responder(
                false,
                "El correo inicial no está autorizado.",
                [],
                403
            );
        }

        if ($nombre === "" || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            responder(
                false,
                "El nombre o correo no son válidos.",
                [],
                400
            );
        }

        if (!is_string($password) || strlen($password) < 8) {
            responder(
                false,
                "La contraseña debe tener al menos 8 caracteres.",
                [],
                400
            );
        }

        /* Comprobar administradores existentes */
        $resultado = $conexion->query("
            SELECT COUNT(*) AS cantidad
            FROM usuarios
            WHERE rol = 'admin'
        ");

        $cantidad = (int)$resultado->fetch_assoc()["cantidad"];

        if ($cantidad > 0) {
            responder(
                false,
                "El administrador principal ya fue creado.",
                [],
                403
            );
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);

        $consulta = $conexion->prepare("
            INSERT INTO usuarios (nombre, email, password, rol)
            VALUES (?, ?, ?, 'admin')
        ");

        $consulta->bind_param("sss", $nombre, $email, $hash);
        $consulta->execute();

        responder(
            true,
            "Administrador principal creado correctamente."
        );
    }

    /* =========================================
       INICIAR SESIÓN
    ========================================= */
    if ($accion === "login") {

        $email = strtolower(trim($datos["email"] ?? ""));
        $password = $datos["password"] ?? "";

        if (
            !filter_var($email, FILTER_VALIDATE_EMAIL) ||
            !is_string($password) ||
            $password === ""
        ) {
            responder(
                false,
                "Escribe un correo y una contraseña válidos.",
                [],
                400
            );
        }

        /* Buscar usuario en la base de datos */
        $consulta = $conexion->prepare("
            SELECT
                id_usuario,
                nombre,
                email,
                password,
                rol
            FROM usuarios
            WHERE email = ?
            LIMIT 1
        ");

        $consulta->bind_param("s", $email);
        $consulta->execute();

        $usuario = $consulta->get_result()->fetch_assoc();

        /* Verificar contraseña */
        if (
            !$usuario ||
            !password_verify($password, $usuario["password"])
        ) {
            responder(
                false,
                "Correo o contraseña incorrectos.",
                [],
                401
            );
        }

        /* Renovar identificador de sesión */
        session_regenerate_id(true);

        /* Guardar información del usuario */
        $_SESSION["usuario"] = [
            "id" => (int)$usuario["id_usuario"],
            "nombre" => $usuario["nombre"],
            "email" => $usuario["email"],
            "rol" => $usuario["rol"]
        ];

        responder(
            true,
            "Inicio de sesión correcto.",
            [
                "usuario" => $_SESSION["usuario"]
            ]
        );
    }

    /* =========================================
       ACCIÓN NO RECONOCIDA
    ========================================= */
    responder(
        false,
        "Acción no reconocida.",
        [],
        400
    );

} catch (Throwable $e) {

    error_log("Error en auth.php: " . $e->getMessage());

    responder(
        false,
        "Ocurrió un error interno al procesar la solicitud.",
        [],
        500
    );
}
