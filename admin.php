<?php
// CAMBIÁ esta clave antes de subir el sitio (mínimo 8 caracteres)
const CLAVE = 'cambiar';
session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Strict']);
$datos = __DIR__ . '/data/catalogo.js';
$txt = is_file($datos) ? file_get_contents($datos) : '';
$lista = json_decode(rtrim(substr($txt, strpos($txt, '[') ?: 0), "; \n"), true) ?: [];
$_SESSION['token'] ??= bin2hex(random_bytes(16));
$msg = '';
$msgTipo = 'info';

function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function guardar($l) {
  global $datos;
  file_put_contents(
    $datos,
    'window.CATALOGO = ' . json_encode(array_values($l), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . ";\n",
    LOCK_EX
  );
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && hash_equals($_SESSION['token'], $_POST['token'] ?? '')) {
  if (isset($_POST['salir'])) {
    $_SESSION = [];
    session_destroy();
    header('Location: admin.php');
    exit;
  } elseif (isset($_POST['clave'])) {
    sleep(1);
    if (strlen(CLAVE) >= 8 && hash_equals(CLAVE, $_POST['clave'])) {
      session_regenerate_id(true);
      $_SESSION['ok'] = true;
    } else {
      $msg = 'Clave incorrecta (o todavía no cambiaste la clave por defecto en admin.php).';
      $msgTipo = 'error';
    }
  } elseif (!empty($_SESSION['ok'])) {
    if (isset($_POST['borrar'])) {
      $i = (int)$_POST['borrar'];
      $a = $lista[$i]['archivo'] ?? '';
      if (str_starts_with($a, 'uploads/')) @unlink(__DIR__ . '/uploads/' . basename($a));
      unset($lista[$i]);
      guardar($lista);
      $lista = array_values($lista);
      $msg = 'Invitación borrada correctamente.';
      $msgTipo = 'ok';
    } else {
      $tipos = ['jpg'=>'imagen','jpeg'=>'imagen','png'=>'imagen','webp'=>'imagen','gif'=>'imagen','mp4'=>'video','webm'=>'video','html'=>'web'];
      $url = trim($_POST['url'] ?? '');
      $archivo = '';
      $tipo = '';
      $f = $_FILES['archivo'] ?? null;
      if ($f && $f['error'] === UPLOAD_ERR_OK) {
        $ext = strtolower(pathinfo($f['name'], PATHINFO_EXTENSION));
        if (isset($tipos[$ext])) {
          $nombre = bin2hex(random_bytes(8)) . ".$ext";
          if (move_uploaded_file($f['tmp_name'], __DIR__ . "/uploads/$nombre")) {
            $archivo = "uploads/$nombre";
            $tipo = $tipos[$ext];
          }
        }
      } elseif (preg_match('#^https://#i', $url)) {
        $archivo = $url;
        $tipo = 'web';
      }
      if ($archivo) {
        $nuevo = [
          'titulo' => trim($_POST['titulo']),
          'categoria' => $_POST['categoria'],
          'tipo' => $tipo,
          'archivo' => $archivo,
          'descripcion' => trim($_POST['descripcion'] ?? ''),
          'destacado' => !empty($_POST['destacado'])
        ];
        array_unshift($lista, $nuevo);
        guardar($lista);
        $msg = '¡Invitación publicada en el catálogo!';
        $msgTipo = 'ok';
      } else {
        $msg = 'No se pudo publicar. Revisá el formato, el tamaño máximo o que el enlace empiece con https://';
        $msgTipo = 'error';
      }
    }
  }
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $msg = 'La sesión venció o el archivo supera el límite del servidor. Probá de nuevo.';
  $msgTipo = 'error';
}
?>
<!doctype html>
<html lang="es-AR" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Panel MP — Administrar Catálogo</title>
  <link rel="icon" href="img/logo.png">
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/estilos.css">
  <style>
    .admin-wrap{max-width:740px;margin:40px auto;padding:0 18px}
    .admin-card{background:var(--bg-card);border:1px solid var(--border-gold);border-radius:24px;padding:28px;box-shadow:var(--shadow-md);margin-bottom:24px}
    .admin-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:22px}
    .alert{padding:12px 16px;border-radius:14px;margin-bottom:18px;font-weight:600;font-size:.92rem;border:1px solid var(--border-gold);background:rgba(245,196,81,.12)}
    .alert.error{border-color:rgba(248,113,113,.5);background:rgba(248,113,113,.12);color:#fecaca}
    .alert.ok{border-color:rgba(52,211,153,.5);background:rgba(52,211,153,.12);color:#a7f3d0}
    .dropzone{border:1.5px dashed var(--border-gold);border-radius:16px;padding:22px;text-align:center;background:var(--bg-input);cursor:pointer;transition:border-color .2s,background .2s}
    .dropzone.over{border-color:var(--gold);background:rgba(245,196,81,.12)}
    .pub-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:14px;background:var(--bg-input);border:1px solid var(--border);margin-bottom:10px}
    .pub-row small{display:block;color:var(--gold);font-weight:700}
    .check-inline{display:flex;align-items:center;gap:10px;font-size:.92rem;color:var(--text-soft);cursor:pointer;margin:6px 0 14px}
    .check-inline input{width:auto;margin:0}
  </style>
</head>
<body>
<div class="bg-aura"></div>
<main class="admin-wrap">
  <div class="admin-top">
    <a href="index.html" class="marca"><img src="img/logo.png" alt=""><span>Panel MP <small>Gestión del Catálogo</small></span></a>
    <div style="display:flex;gap:8px;align-items:center">
      <a href="index.html" class="boton sm borde">Ver sitio ↗</a>
      <?php if (!empty($_SESSION['ok'])): ?>
      <form method="post" style="margin:0"><input type="hidden" name="token" value="<?= h($_SESSION['token']) ?>"><button class="boton sm borde" name="salir" value="1">Salir</button></form>
      <?php endif; ?>
    </div>
  </div>

  <?php if ($msg): ?><div class="alert <?= h($msgTipo) ?>"><?= h($msg) ?></div><?php endif; ?>

  <?php $t = '<input type="hidden" name="token" value="' . h($_SESSION['token']) . '">'; ?>
  <?php if (empty($_SESSION['ok'])): ?>
    <div class="admin-card">
      <h2 style="font-size:1.6rem;margin-bottom:16px">Ingresar al panel</h2>
      <form method="post" class="sim-form">
        <?= $t ?>
        <div class="field"><label>Clave de administrador</label><input type="password" name="clave" required autofocus></div>
        <button class="boton">Entrar al panel</button>
      </form>
    </div>
  <?php else: ?>
    <div class="admin-card">
      <h2 style="font-size:1.55rem;margin-bottom:18px">Publicar nueva invitación</h2>
      <form method="post" enctype="multipart/form-data" class="sim-form">
        <?= $t ?>
        <div class="field-row">
          <div class="field"><label>Nombre del diseño</label><input name="titulo" required placeholder="Ej: Valentina, mis 15"></div>
          <div class="field"><label>Categoría</label>
            <select name="categoria">
              <?php foreach (['15 años','Casamientos','Cumpleaños','Infantiles','Bautismos','Baby shower','Aniversarios','Otros'] as $c) echo "<option>" . h($c) . "</option>"; ?>
            </select>
          </div>
        </div>
        <div class="field"><label>Descripción corta (opcional)</label><input name="descripcion" maxlength="160" placeholder="Ej: Con cuenta regresiva, música y botón GPS"></div>
        <div class="field">
          <label>Archivo (Imagen, Video MP4/WEBM o HTML) · Máx: <?= h(ini_get('upload_max_filesize')) ?></label>
          <div class="dropzone" id="dropzone">
            <div id="drop-label">Arrastrá un archivo acá o hacé clic para elegir</div>
            <input type="file" name="archivo" id="file-input" style="margin-top:10px">
          </div>
        </div>
        <div class="field"><label>O enlace de una invitación web externa</label><input type="url" name="url" placeholder="https://..."></div>
        <label class="check-inline"><input type="checkbox" name="destacado" value="1"> Marcar con insignia “★ Top” en el catálogo</label>
        <button class="boton">Publicar invitación ✨</button>
      </form>
    </div>

    <div class="admin-card">
      <h2 style="font-size:1.45rem;margin-bottom:16px">Publicadas (<?= count($lista) ?>)</h2>
      <?php if (!$lista): ?><p style="color:var(--text-soft)">Todavía no hay invitaciones cargadas.</p><?php endif; ?>
      <?php foreach ($lista as $i => $x): ?>
        <form method="post" class="pub-row" onsubmit="return confirm('¿Borrar esta invitación del catálogo?')">
          <?= $t ?>
          <div>
            <strong><?= h($x['titulo']) ?><?= !empty($x['destacado']) ? ' ★' : '' ?></strong>
            <small><?= h($x['categoria']) ?> · <?= h(strtoupper($x['tipo'])) ?></small>
          </div>
          <button class="boton sm borde" name="borrar" value="<?= $i ?>">Borrar</button>
        </form>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>
</main>
<script>
const dz = document.getElementById('dropzone'), fi = document.getElementById('file-input'), dl = document.getElementById('drop-label');
if (dz && fi) {
  ['dragenter','dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave','drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', e => {
    if (e.dataTransfer.files.length) { fi.files = e.dataTransfer.files; dl.textContent = 'Archivo seleccionado: ' + fi.files[0].name; }
  });
  fi.addEventListener('change', () => { if (fi.files.length) dl.textContent = 'Archivo seleccionado: ' + fi.files[0].name; });
}
</script>
</body>
</html>
