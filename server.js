const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('./config/db.config');

const app = express();
const PORT = 3000;

// Middleware para procesar JSON
app.use(express.json());
// Servir archivos estáticos desde la carpeta 'public'
app.use('/', express.static(path.join(__dirname, 'public'), { index: false }));

// Ruta para la landing page pública
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'landing.html'));
});

// Ruta para el juego principal (post-login)
app.get('/game', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Middleware para manejar errores
app.use((err, req, res, next) => {
  console.error('Error en la aplicación:', err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// Validar formato de email
function isValidEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

// Obtener todas las zonas disponibles
app.get('/api/zonas', async (req, res) => {
  try {
    const [zonas] = await db.query('SELECT * FROM zonas');
    res.json(zonas);
  } catch (error) {
    console.error('Error al obtener zonas:', error);
    res.status(500).json({ error: 'Error al obtener zonas' });
  }
});

// Registro de usuario (MySQL)
app.post('/api/register', async (req, res) => {
  const { nombre, email, password } = req.body;
  try {
    if (!nombre || !email || !password) {
      return res.status(400).json({ error: 'Nombre, email y contraseña son requeridos' });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'El formato del email no es válido' });
    }

    const [existing] = await db.query('SELECT * FROM jugadores WHERE nombre = ? OR email = ?', [nombre, email]);
    if (existing.length > 0) {
      const user = existing[0];
      if (user.nombre === nombre) return res.status(409).json({ error: 'El nombre ya está en uso' });
      if (user.email === email) return res.status(409).json({ error: 'El email ya está registrado' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await db.query('INSERT INTO jugadores (nombre, email, password, nivel_actual, puntos_totales, fecha_registro) VALUES (?, ?, ?, 1, 0, CURDATE())', [nombre, email, hashed]);

    // Devolver usuario creado (sin password)
    res.status(201).json({ id_jugador: result.insertId, nombre, email });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Login de usuario
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [users] = await db.query('SELECT * FROM jugadores WHERE email = ?', [email]);
    if (users.length === 0) return res.status(401).json({ error: 'Usuario no encontrado' });

    const jugador = users[0];
    const valid = await bcrypt.compare(password, jugador.password);
    if (!valid) return res.status(401).json({ error: 'Contraseña incorrecta' });

    res.json({ id_jugador: jugador.id_jugador, nombre: jugador.nombre });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener los desafíos de una zona
app.get('/api/desafios/:id_zona', async (req, res) => {
  try {
    const id_zona = parseInt(req.params.id_zona, 10);
    const [desafios] = await db.query('SELECT * FROM desafios WHERE id_zona = ?', [id_zona]);
    res.json(desafios);
  } catch (error) {
    console.error('Error al obtener desafíos:', error);
    res.status(500).json({ error: 'Error al obtener desafíos' });
  }
});

// Obtener desafíos ya respondidos por un jugador
app.get('/api/desafios-respondidos/:id_jugador', async (req, res) => {
  try {
    const id_jugador = parseInt(req.params.id_jugador, 10);
    if (isNaN(id_jugador)) {
      return res.status(400).json({ error: 'ID de jugador inválido' });
    }

    // Obtener desafíos respondidos correctamente
    const [intentos] = await db.query(
      'SELECT DISTINCT id_desafio FROM intentos WHERE id_jugador = ? AND correcto = 1',
      [id_jugador]
    );

    // Devolver siempre un array (vacío si no hay resultados)
    res.json(intentos || []);
  } catch (error) {
    console.error('Error al obtener desafíos respondidos:', error);
    // Devolver array vacío en caso de error para que no falle la aplicación
    res.json([]);
  }
});

// Obtener información del jugador
app.get('/api/jugador/:id_jugador', async (req, res) => {
  try {
    const id_jugador = parseInt(req.params.id_jugador, 10);
    const [jugadores] = await db.query('SELECT id_jugador, nombre, email, nivel_actual, puntos_totales, fecha_registro FROM jugadores WHERE id_jugador = ?', [id_jugador]);
    if (jugadores.length > 0) return res.json(jugadores[0]);
    res.status(404).json({ error: 'Jugador no encontrado' });
  } catch (error) {
    console.error('Error al obtener jugador:', error);
    res.status(500).json({ error: 'Error al obtener jugador' });
  }
});

// Verificar respuesta y registrar intento
app.post('/api/verificar-respuesta', async (req, res) => {
  const { id_jugador, id_desafio, respuesta } = req.body;
  try {
    const [desafios] = await db.query('SELECT * FROM desafios WHERE id_desafio = ?', [id_desafio]);
    if (desafios.length === 0) return res.status(404).json({ error: 'Desafío no encontrado' });
    const desafio = desafios[0];
    const correcto = desafio.respuesta_correcta === respuesta;

    await db.query('INSERT INTO intentos (id_jugador, id_desafio, respuesta_dada, correcto) VALUES (?, ?, ?, ?)', [id_jugador, id_desafio, respuesta, correcto]);

    if (correcto) {
      await db.query('UPDATE jugadores SET puntos_totales = puntos_totales + ? WHERE id_jugador = ?', [desafio.puntos, id_jugador]);
      const [jugadores] = await db.query('SELECT puntos_totales FROM jugadores WHERE id_jugador = ?', [id_jugador]);
      const puntos_actuales = jugadores[0].puntos_totales;

      const [logrosDisponibles] = await db.query(`SELECT l.* FROM logros l
         LEFT JOIN jugador_logro jl ON l.id_logro = jl.id_logro AND jl.id_jugador = ?
         WHERE l.puntos_requeridos <= ? AND jl.id_jugador IS NULL`, [id_jugador, puntos_actuales]);

      for (const logro of logrosDisponibles) {
        await db.query('INSERT INTO jugador_logro (id_jugador, id_logro) VALUES (?, ?)', [id_jugador, logro.id_logro]);
      }
    }

    res.json({
      correcto,
      puntos: correcto ? desafio.puntos : 0,
      pista: correcto ? null : desafio.pista,
      explicacion: desafio.explicacion || 'Explicación no disponible.'
    });
  } catch (error) {
    console.error('Error al verificar respuesta:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener logros del jugador
app.get('/api/logros/:id_jugador', async (req, res) => {
  try {
    const id_jugador = parseInt(req.params.id_jugador, 10);
    const [logros] = await db.query(`SELECT l.*, jl.fecha_obtenido FROM logros l INNER JOIN jugador_logro jl ON l.id_logro = jl.id_logro WHERE jl.id_jugador = ?`, [id_jugador]);
    res.json(logros);
  } catch (error) {
    console.error('Error al obtener logros:', error);
    res.status(500).json({ error: 'Error al obtener logros' });
  }
});

// Obtener todos los logros y marcar si el jugador los tiene
app.get('/api/logros-todos/:id_jugador', async (req, res) => {
  try {
    const id_jugador = parseInt(req.params.id_jugador, 10);
    const [logros] = await db.query(`
      SELECT l.*, jl.fecha_obtenido, CASE WHEN jl.id_jugador IS NULL THEN 0 ELSE 1 END AS desbloqueado
      FROM logros l
      LEFT JOIN jugador_logro jl ON l.id_logro = jl.id_logro AND jl.id_jugador = ?
      ORDER BY l.puntos_requeridos ASC, l.id_logro ASC
    `, [id_jugador]);

    // Normalizar formato: desbloqueado boolean y fecha_obtenido puede ser null
    const resultado = logros.map(l => ({
      id_logro: l.id_logro,
      nombre: l.nombre,
      descripcion: l.descripcion,
      puntos_requeridos: l.puntos_requeridos,
      fecha_obtenido: l.fecha_obtenido || null,
      desbloqueado: !!l.desbloqueado
    }));

    res.json(resultado);
  } catch (error) {
    console.error('Error al obtener todos los logros:', error);
    res.status(500).json({ error: 'Error al obtener todos los logros' });
  }
});

// Obtener clasificación de jugadores
app.get('/api/clasificacion', async (req, res) => {
  try {
    const [jugadores] = await db.query(`
      SELECT 
        id_jugador,
        nombre,
        puntos_totales,
        nivel_actual,
        (SELECT COUNT(*) + 1 FROM jugadores j2 WHERE j2.puntos_totales > j1.puntos_totales) as posicion,
        (SELECT COUNT(*) FROM jugador_logro WHERE id_jugador = j1.id_jugador) as total_logros
      FROM jugadores j1
      ORDER BY puntos_totales DESC, total_logros DESC, fecha_registro ASC
      LIMIT 100
    `);
    res.json(jugadores);
  } catch (error) {
    console.error('Error al obtener clasificación:', error);
    res.status(500).json({ error: 'Error al obtener clasificación' });
  }
});

// Obtener estadísticas detalladas del jugador
app.get('/api/estadisticas/:id_jugador', async (req, res) => {
  try {
    const id_jugador = parseInt(req.params.id_jugador, 10);

    // Respuestas correctas e incorrectas
    const [intentos] = await db.query(`
      SELECT 
        SUM(CASE WHEN correcto = 1 THEN 1 ELSE 0 END) as respuestas_correctas,
        SUM(CASE WHEN correcto = 0 THEN 1 ELSE 0 END) as respuestas_incorrectas
      FROM intentos
      WHERE id_jugador = ?
    `, [id_jugador]);

    // Logros desbloqueados
    const [logros] = await db.query(`
      SELECT COUNT(*) as total
      FROM jugador_logro
      WHERE id_jugador = ?
    `, [id_jugador]);

    // Posición en el ranking
    const [ranking] = await db.query(`
      SELECT COUNT(*) + 1 as posicion
      FROM jugadores
      WHERE puntos_totales > (SELECT puntos_totales FROM jugadores WHERE id_jugador = ?)
    `, [id_jugador]);

    res.json({
      respuestas_correctas: intentos[0].respuestas_correctas || 0,
      respuestas_incorrectas: intentos[0].respuestas_incorrectas || 0,
      logros_desbloqueados: logros[0].total || 0,
      posicion: ranking[0].posicion || 1
    });
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
});

// Cambiar contraseña
app.post('/api/cambiar-password', async (req, res) => {
  const { id_jugador, password_actual, password_nueva } = req.body;
  try {
    // Verificar contraseña actual
    const [jugadores] = await db.query('SELECT password FROM jugadores WHERE id_jugador = ?', [id_jugador]);
    if (jugadores.length === 0) {
      return res.status(404).json({ error: 'Jugador no encontrado' });
    }

    const valid = await bcrypt.compare(password_actual, jugadores[0].password);
    if (!valid) {
      return res.status(401).json({ error: 'Contraseña actual incorrecta' });
    }

    // Actualizar contraseña
    const hashedNew = await bcrypt.hash(password_nueva, 10);
    await db.query('UPDATE jugadores SET password = ? WHERE id_jugador = ?', [hashedNew, id_jugador]);

    res.json({ success: true, message: 'Contraseña actualizada correctamente' });
  } catch (error) {
    console.error('Error al cambiar contraseña:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ===== ENDPOINTS DE ADMINISTRACIÓN =====

// Login de administrador
app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const [admins] = await db.query('SELECT * FROM admin_users WHERE username = ?', [username]);
    if (admins.length === 0) {
      return res.status(401).json({ error: 'Usuario no encontrado' });
    }

    const admin = admins[0];
    const valid = await bcrypt.compare(password, admin.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Contraseña incorrecta' });
    }

    res.json({ success: true, admin: { id: admin.id_admin, username: admin.username } });
  } catch (error) {
    console.error('Error en login de admin:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// === GESTIÓN DE ZONAS ===

// Obtener todas las zonas (para admin)
app.get('/api/admin/zonas', async (req, res) => {
  try {
    const [zonas] = await db.query('SELECT * FROM zonas ORDER BY requisito_puntos ASC');
    res.json(zonas);
  } catch (error) {
    console.error('Error al obtener zonas:', error);
    res.status(500).json({ error: 'Error al obtener zonas' });
  }
});

// Crear nueva zona
app.post('/api/admin/zonas', async (req, res) => {
  const { nombre, descripcion, requisito_puntos } = req.body;
  try {
    if (!nombre) {
      return res.status(400).json({ error: 'El nombre es requerido' });
    }

    const [result] = await db.query(
      'INSERT INTO zonas (nombre, descripcion, requisito_puntos) VALUES (?, ?, ?)',
      [nombre, descripcion || '', requisito_puntos || 0]
    );

    res.status(201).json({ success: true, id_zona: result.insertId });
  } catch (error) {
    console.error('Error al crear zona:', error);
    res.status(500).json({ error: 'Error al crear zona' });
  }
});

// Editar zona
app.put('/api/admin/zonas/:id', async (req, res) => {
  const { id } = req.params;
  const { nombre, descripcion, requisito_puntos } = req.body;
  try {
    await db.query(
      'UPDATE zonas SET nombre = ?, descripcion = ?, requisito_puntos = ? WHERE id_zona = ?',
      [nombre, descripcion, requisito_puntos, id]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error al editar zona:', error);
    res.status(500).json({ error: 'Error al editar zona' });
  }
});

// Eliminar zona
app.delete('/api/admin/zonas/:id', async (req, res) => {
  const { id } = req.params;
  try {
    // Primero eliminar desafíos asociados
    await db.query('DELETE FROM desafios WHERE id_zona = ?', [id]);
    // Luego eliminar la zona
    await db.query('DELETE FROM zonas WHERE id_zona = ?', [id]);

    res.json({ success: true });
  } catch (error) {
    console.error('Error al eliminar zona:', error);
    res.status(500).json({ error: 'Error al eliminar zona' });
  }
});

// === GESTIÓN DE DESAFÍOS ===

// Obtener todos los desafíos (para admin)
app.get('/api/admin/desafios', async (req, res) => {
  try {
    const [desafios] = await db.query(`
      SELECT d.*, z.nombre as zona_nombre 
      FROM desafios d 
      LEFT JOIN zonas z ON d.id_zona = z.id_zona 
      ORDER BY d.id_zona, d.id_desafio
    `);
    res.json(desafios);
  } catch (error) {
    console.error('Error al obtener desafíos:', error);
    res.status(500).json({ error: 'Error al obtener desafíos' });
  }
});

// Crear nuevo desafío
app.post('/api/admin/desafios', async (req, res) => {
  const { id_zona, enunciado, respuesta_correcta, pista, explicacion, puntos } = req.body;
  try {
    if (!id_zona || !enunciado || !respuesta_correcta) {
      return res.status(400).json({ error: 'Zona, enunciado y respuesta son requeridos' });
    }

    const [result] = await db.query(
      'INSERT INTO desafios (id_zona, enunciado, respuesta_correcta, pista, explicacion, puntos) VALUES (?, ?, ?, ?, ?, ?)',
      [id_zona, enunciado, respuesta_correcta, pista || '', explicacion || '', puntos || 10]
    );

    res.status(201).json({ success: true, id_desafio: result.insertId });
  } catch (error) {
    console.error('Error al crear desafío:', error);
    res.status(500).json({ error: 'Error al crear desafío' });
  }
});

// Editar desafío
app.put('/api/admin/desafios/:id', async (req, res) => {
  const { id } = req.params;
  const { id_zona, enunciado, respuesta_correcta, pista, explicacion, puntos } = req.body;
  try {
    await db.query(
      'UPDATE desafios SET id_zona = ?, enunciado = ?, respuesta_correcta = ?, pista = ?, explicacion = ?, puntos = ? WHERE id_desafio = ?',
      [id_zona, enunciado, respuesta_correcta, pista, explicacion, puntos, id]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error al editar desafío:', error);
    res.status(500).json({ error: 'Error al editar desafío' });
  }
});

// Eliminar desafío
app.delete('/api/admin/desafios/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('DELETE FROM desafios WHERE id_desafio = ?', [id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error al eliminar desafío:', error);
    res.status(500).json({ error: 'Error al eliminar desafío' });
  }
});

// === GESTIÓN DE LOGROS ===

// Obtener todos los logros (para admin)
app.get('/api/admin/logros', async (req, res) => {
  try {
    const [logros] = await db.query('SELECT * FROM logros ORDER BY puntos_requeridos ASC');
    res.json(logros);
  } catch (error) {
    console.error('Error al obtener logros:', error);
    res.status(500).json({ error: 'Error al obtener logros' });
  }
});

// Crear nuevo logro
app.post('/api/admin/logros', async (req, res) => {
  const { nombre, descripcion, puntos_requeridos } = req.body;
  try {
    if (!nombre || puntos_requeridos === undefined) {
      return res.status(400).json({ error: 'Nombre y puntos requeridos son obligatorios' });
    }

    const [result] = await db.query(
      'INSERT INTO logros (nombre, descripcion, puntos_requeridos) VALUES (?, ?, ?)',
      [nombre, descripcion || '', puntos_requeridos]
    );

    res.status(201).json({ success: true, id_logro: result.insertId });
  } catch (error) {
    console.error('Error al crear logro:', error);
    res.status(500).json({ error: 'Error al crear logro' });
  }
});

// Editar logro
app.put('/api/admin/logros/:id', async (req, res) => {
  const { id } = req.params;
  const { nombre, descripcion, puntos_requeridos } = req.body;
  try {
    await db.query(
      'UPDATE logros SET nombre = ?, descripcion = ?, puntos_requeridos = ? WHERE id_logro = ?',
      [nombre, descripcion, puntos_requeridos, id]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error al editar logro:', error);
    res.status(500).json({ error: 'Error al editar logro' });
  }
});

// Eliminar logro
app.delete('/api/admin/logros/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('DELETE FROM logros WHERE id_logro = ?', [id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error al eliminar logro:', error);
    res.status(500).json({ error: 'Error al eliminar logro' });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor del juego escuchando en http://localhost:${PORT}`);
});