// backend/middleware/authMiddleware.js
const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  console.log("🧩 Header recibido:", req.headers.authorization);
  const header = req.headers.authorization;
  if (!header) {
    return res.status(401).json({ mensaje: 'Falta token' });
  }

  const token = header.split(' ')[1];

  try {
    const decodificado = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');
    req.usuarioId = decodificado.id;
    req.usuarioEmail = decodificado.email;
    req.usuarioRol = decodificado.rol;
    next();
  } catch (error) {
    console.error('Error verificando token:', error.message);
    return res.status(401).json({ mensaje: 'Token inválido' });
  }
}

module.exports = authMiddleware;
