// backend/routes/auth.js
const express = require('express');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const admin = require("../config/firebaseAdmin");

const JWT_SECRET = process.env.JWT_SECRET || 'devsecret';

function crearToken(usuario) {
  return jwt.sign(
    { id: usuario._id, email: usuario.email, nombre: usuario.nombre, rol: usuario.rol },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Registro
router.post('/register', async (req, res) => {
  try {
    const { nombre, email, password } = req.body;
    if (!nombre || !email || !password) {
      return res.status(400).json({ mensaje: 'Faltan campos' });
    }

    const existe = await Usuario.findOne({ email });
    if (existe) return res.status(409).json({ mensaje: 'El email ya está registrado' });

    const user = new Usuario({ nombre, email, password });
    await user.save();

    const token = crearToken(user);
    res.json({
      token,
      usuario: { id: user._id, nombre: user.nombre, email: user.email, rol: user.rol },
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ mensaje: 'Error al registrar' });
  }
});

// Login (versión revisada)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Buscar usuario y verificar contraseña
    const usuario = await Usuario.findOne({ email }).select('+password');
    if (!usuario) return res.status(400).json({ mensaje: "Credenciales inválidas" });

    const esValido = await usuario.compararPassword(password);
    if (!esValido) return res.status(400).json({ mensaje: "Credenciales inválidas" });

    // 🔁 Traer datos actualizados directamente desde MongoDB (sin usar cache del modelo)
    const usuarioActualizado = await Usuario.findById(usuario._id).lean();

    // Crear nuevo token con el nombre actualizado
    const token = jwt.sign(
      {
        id: usuarioActualizado._id,
        nombre: usuarioActualizado.nombre,
        email: usuarioActualizado.email,
        rol: usuarioActualizado.rol,
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      usuario: {
        id: usuarioActualizado._id,
        nombre: usuarioActualizado.nombre,
        email: usuarioActualizado.email,
        rol: usuarioActualizado.rol,
        foto: usuarioActualizado.foto,
      },
    });
  } catch (error) {
    console.error("Error al iniciar sesión:", error);
    res.status(500).json({ mensaje: "Error del servidor al iniciar sesión" });
  }
});

const nodemailer = require('nodemailer');
const crypto = require('crypto');

// 🔑 Ruta para solicitar restablecimiento de contraseña
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const usuario = await Usuario.findOne({ email });
    if (!usuario) {
      return res.status(404).json({ mensaje: 'No existe un usuario con ese correo' });
    }

    // Crear token temporal válido por 15 min
    const token = jwt.sign({ id: usuario._id }, JWT_SECRET, { expiresIn: '15m' });

    // URL del frontend para resetear contraseña
    const enlace = `http://localhost:3000/reset-password/${token}`;

    // Configurar el transporte del correo
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: `"ALBIGOL" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: '🔒 Recuperación de contraseña - ALBIGOL',
      html: `
        <div style="font-family: Arial; color: #333;">
          <h2>Hola ${usuario.nombre} 👋</h2>
          <p>Has solicitado restablecer tu contraseña.</p>
          <p>Haz clic en el siguiente enlace para continuar:</p>
          <a href="${enlace}" target="_blank">${enlace}</a>
          <p>Este enlace expirará en 15 minutos.</p>
          <hr/>
          <p style="color:#888;font-size:0.9em;">ALBIGOL ⚽</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    res.json({ mensaje: 'Correo de recuperación enviado correctamente' });
  } catch (error) {
    console.error('Error en forgot-password:', error);
    res.status(500).json({ mensaje: 'Error al enviar el enlace' });
  }
});

// 🔒 Ruta para restablecer contraseña
router.post('/reset-password/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;
    const decoded = jwt.verify(token, JWT_SECRET);
    const usuario = await Usuario.findById(decoded.id);

    if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

    usuario.password = password;
    await usuario.save();

    res.json({ mensaje: 'Contraseña actualizada correctamente' });
  } catch (error) {
    console.error('Error en reset-password:', error);
    res.status(500).json({ mensaje: 'Token inválido o expirado' });
  }
});

module.exports = router;

const bcrypt = require('bcryptjs'); // Asegurate de tener esto arriba

// Ruta para editar el perfil del usuario
router.put('/perfil', authMiddleware, async (req, res) => {
  try {
    const { nombre, email, password } = req.body;
    const usuarioId = req.usuario.id;

    const updateFields = {};
    if (nombre) updateFields.nombre = nombre;
    if (email) updateFields.email = email;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      updateFields.password = await bcrypt.hash(password, salt);
    }

    const usuarioActualizado = await Usuario.findByIdAndUpdate(
      usuarioId,
      { $set: updateFields },
      { new: true }
    ).select('-password');

    res.json(usuarioActualizado);
  } catch (error) {
    console.error('Error al actualizar perfil:', error);
    res.status(500).json({ mensaje: 'Error del servidor' });
  }
});


// 🔹 Login con Google
router.post("/google-login", async (req, res) => {
  try {
    const { tokenFirebase } = req.body;

    // Verificar token con Firebase Admin
    const decoded = await admin.auth().verifyIdToken(tokenFirebase);

    // Buscar si existe el usuario en MongoDB, si no lo crea
    let usuario = await Usuario.findOne({ email: decoded.email });
    if (!usuario) {
      usuario = await Usuario.create({
        nombre: decoded.name || decoded.email.split("@")[0],
        email: decoded.email,
        foto: decoded.picture || "",
        googleId: uid,
      });
    }

    // Generar JWT del backend
    const token = jwt.sign({ id: usuario._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.json({ token, usuario });
  } catch (error) {
    console.error("Error login Google:", error);
    res.status(401).json({ mensaje: "Token inválido o expirado" });
  }
});
