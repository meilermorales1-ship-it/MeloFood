
<?php
header('Content-Type: application/json; charset=utf-8');

require_once("conexion.php");

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    if ($_SERVER["REQUEST_METHOD"] !== "POST") {
        throw new Exception("Método no permitido.");
    }

    $datos = json_decode(file_get_contents("php://input"), true);

    $nombre = trim($datos["nombre"] ?? "");
    $email = trim($datos["email"] ?? "");
    $password = $datos["password"] ?? "";

    if ($nombre === "" || $email === "" || $password === "") {
        throw new Exception("Completa todos los campos.");
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new Exception("El correo electrónico no es válido.");
    }

    if (strlen($password) < 6) {
        throw new Exception("La contraseña debe tener al menos 6 caracteres.");
    }

    $consulta = $conexion->prepare(
        "SELECT id FROM usuarios WHERE email = ?"
    );
    $consulta->bind_param("s", $email);
    $consulta->execute();

    if ($consulta->get_result()->num_rows > 0) {
        throw new Exception("Este correo ya está registrado.");
    }

    $passwordHash = password_hash($password, PASSWORD_DEFAULT);
    $rol = "cliente";

    $insertar = $conexion->prepare(
        "INSERT INTO usuarios (nombre, email, password, rol)
         VALUES (?, ?, ?, ?)"
    );

    $insertar->bind_param(
        "ssss",
        $nombre,
        $email,
        $passwordHash,
        $rol
    );

    $insertar->execute();

    echo json_encode([
        "success" => true,
        "message" => "Usuario registrado correctamente.",
        "usuario" => [
            "id" => $insertar->insert_id,
            "nombre" => $nombre,
            "email" => $email,
            "rol" => $rol
        ]
    ]);

} catch (Throwable $error) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => $error->getMessage()
    ]);
}
