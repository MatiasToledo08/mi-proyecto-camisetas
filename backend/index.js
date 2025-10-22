const multer = require('multer');
const path = require('path');

// Carpeta donde se guardarán las imágenes
const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const filename = Date.now() + ext;
    cb(null, filename);
  }
});
const upload = multer({ storage });


const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config(); // 📌 Cargar variables desde .env

const Usuario = require('./models/Usuario');
const Orden = require('./models/Orden');
const Camiseta = require('./models/Camiseta');
const Carrito = require('./models/Carrito');
const authMiddleware = require('./middleware/authMiddleware');
const authRoutes = require('./routes/auth');
const transporter = require("./emailService");
const crypto = require("crypto");
const admin = require('./config/firebaseAdmin');
const cuponRoutes = require("./routes/cupones");


const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use("/cupones", cuponRoutes);

// 🔗 Conexión a MongoDB usando .env
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("🟢 Conectado a MongoDB"))
  .catch(err => console.error("🔴 Error al conectar a MongoDB", err));

// 🧪 Ruta de prueba
app.get('/', (req, res) => {
  res.send('API funcionando 🚀');
});

// 🔐 Middleware para verificar si es admin
function esAdmin(req, res, next) {
  if (req.usuarioRol !== 'admin') {
    return res.status(403).json({ mensaje: 'Acceso solo para administrador' });
  }
  next();
}

// 📌 Ruta para debug de sesión
app.get('/yo', authMiddleware, (req, res) => {
  res.json({ usuarioId: req.usuarioId, email: req.usuarioEmail });
});

// 🧍 Registro
app.post('/registro', async (req, res) => {
  const { nombre, email, password } = req.body;
  try {
    const existe = await Usuario.findOne({ email });
    if (existe) return res.status(400).json({ mensaje: 'El email ya está registrado' });

    const nuevoUsuario = new Usuario({ nombre, email, password });
    await nuevoUsuario.save();

    res.status(201).json({ mensaje: 'Usuario registrado correctamente' });
  } catch (err) {
    console.error("Error en registro:", err);
    res.status(500).json({ mensaje: 'Error al registrar usuario' });
  }
});

// 🔑 Login
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const usuario = await Usuario.findOne({ email }).select('+password');
    if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

    const valido = await bcrypt.compare(password, usuario.password);
    if (!valido) return res.status(401).json({ mensaje: 'Contraseña incorrecta' });

    const token = jwt.sign(
      { id: usuario._id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol },
      process.env.JWT_SECRET,   // ✅ Usa el secreto de .env
      { expiresIn: '14d' }
    );

    res.json({ mensaje: 'Login exitoso', token, nombre: usuario.nombre, rol: usuario.rol, foto: usuario.foto });
  } catch (err) {
    console.error("Error en login:", err);
    res.status(500).json({ mensaje: 'Error en el login' });
  }
});

// 👕 Crear camiseta
app.post('/camisetas', authMiddleware, async (req, res) => {
  try {
    const nuevaCamiseta = new Camiseta(req.body);
    await nuevaCamiseta.save();
    res.status(201).json(nuevaCamiseta);
  } catch (error) {
    res.status(400).json({ error: 'Error al crear la camiseta' });
  }
});

// 👕 Obtener camisetas con promedio
app.get('/camisetas', async (req, res) => {
  const camisetas = await Camiseta.find();
  const conPromedio = camisetas.map(c => {
    const total = c.valoraciones.reduce((acc, v) => acc + v.estrellas, 0);
    const promedio = c.valoraciones.length ? total / c.valoraciones.length : 0;
    return {
      ...c.toObject(),
      promedioEstrellas: promedio
    };
  });
  res.json(conPromedio);
});

// 👕 Obtener una camiseta por ID
app.get('/camisetas/:id', async (req, res) => {
  try {
    const camiseta = await Camiseta.findById(req.params.id);
    if (!camiseta) {
      return res.status(404).json({ mensaje: 'Camiseta no encontrada' });
    }

    const total = camiseta.valoraciones.reduce((acc, v) => acc + v.estrellas, 0);
    const promedio = camiseta.valoraciones.length ? total / camiseta.valoraciones.length : 0;

    res.json({
      ...camiseta.toObject(),
      promedioEstrellas: promedio
    });
  } catch (err) {
    console.error('Error al buscar la camiseta:', err);
    res.status(500).json({ mensaje: 'Error interno del servidor' });
  }
});

// ✏️ Editar camiseta
app.put('/camisetas/:id', authMiddleware, esAdmin, async (req, res) => {
  try {
    const actualizada = await Camiseta.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(actualizada);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error al actualizar' });
  }
});

// 🗑️ Eliminar camiseta
app.delete('/camisetas/:id', authMiddleware, esAdmin, async (req, res) => {
  try {
    await Camiseta.findByIdAndDelete(req.params.id);
    res.json({ mensaje: 'Camiseta eliminada' });
  } catch (err) {
    res.status(500).json({ mensaje: 'Error al eliminar' });
  }
});

// ⭐ Valorar camiseta
app.post('/camisetas/:id/valorar', authMiddleware, async (req, res) => {
  const { estrellas } = req.body;
  const camisetaId = req.params.id;
  const usuarioId = req.usuarioId;

  if (estrellas < 1 || estrellas > 5) {
    return res.status(400).json({ mensaje: 'La valoración debe estar entre 1 y 5' });
  }

  try {
    const camiseta = await Camiseta.findById(camisetaId);
    if (!camiseta) return res.status(404).json({ mensaje: 'Camiseta no encontrada' });

    const yaValoro = camiseta.valoraciones.find(v => v.usuario.toString() === usuarioId);
    if (yaValoro) {
      yaValoro.estrellas = estrellas;
    } else {
      camiseta.valoraciones.push({ usuario: usuarioId, estrellas });
    }

    await camiseta.save();
    res.json({ mensaje: 'Valoración registrada' });
  } catch (err) {
    res.status(500).json({ mensaje: 'Error al valorar' });
  }
});

// ➕ Agregar al carrito
app.post('/carrito/agregar/:id', authMiddleware, async (req, res) => {
  try {
    const camiseta = await Camiseta.findById(req.params.id);
    if (!camiseta) return res.status(404).json({ mensaje: 'Camiseta no encontrada' });

    if (camiseta.stock <= 0) {
      return res.status(400).json({ mensaje: '⚠️ Esta camiseta no tiene stock disponible' });
    }

    const { talle } = req.body;
    if (!talle || !camiseta.talles.includes(talle)) {
      return res.status(400).json({ mensaje: '⚠️ Talle inválido o no disponible' });
    }

    let carrito = await Carrito.findOne({ usuario: req.usuarioId });
    if (!carrito) {
      carrito = new Carrito({ usuario: req.usuarioId, productos: [] });
    }

    const existente = carrito.productos.find(p =>
      p.camiseta.equals(req.params.id) && p.talle === talle
    );

    if (existente) {
      existente.cantidad += 1;
    } else {
      carrito.productos.push({ camiseta: req.params.id, cantidad: 1, talle });
    }

    await carrito.save();
    res.json({ mensaje: 'Camiseta agregada al carrito' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error al agregar al carrito' });
  }
});

// 🛒 Ver carrito
app.get('/carrito', authMiddleware, async (req, res) => {
  try {
    const carrito = await Carrito.findOne({ usuario: req.usuarioId }).populate('productos.camiseta');

    if (!carrito) return res.json([]);

    const productosValidos = carrito.productos.filter(p => p.camiseta !== null);

    if (productosValidos.length !== carrito.productos.length) {
      carrito.productos = productosValidos;
      await carrito.save();
    }

    res.json(productosValidos);
  } catch (err) {
    console.error('Error al obtener el carrito:', err);
    res.status(500).json({ mensaje: 'Error al obtener el carrito' });
  }
});

// ❌ Eliminar del carrito
app.delete('/carrito/eliminar/:id', authMiddleware, async (req, res) => {
  const carrito = await Carrito.findOne({ usuario: req.usuarioId });
  carrito.productos = carrito.productos.filter(p => p.camiseta.toString() !== req.params.id);
  await carrito.save();
  res.json({ mensaje: 'Camiseta eliminada del carrito' });
});

// 🛍️ Finalizar compra
// 🛍️ Finalizar compra
app.post('/comprar', authMiddleware, async (req, res) => {
  try {
    const { codigoCupon, descuentoAplicado } = req.body;

    // Buscar el carrito del usuario con los productos poblados
    const carrito = await Carrito.findOne({ usuario: req.usuarioId }).populate('productos.camiseta');

    if (!carrito || carrito.productos.length === 0) {
      return res.status(400).json({ mensaje: 'El carrito está vacío' });
    }

    // Validar stock
    for (const item of carrito.productos) {
      if (!item.camiseta) {
        return res.status(400).json({ mensaje: 'Hay un producto en tu carrito que ya no existe.' });
      }
      if (item.camiseta.stock < item.cantidad) {
        return res.status(400).json({
          mensaje: `No hay suficiente stock de "${item.camiseta.nombre}".`,
        });
      }
    }

    // 🔢 Calcular total sin descuento
    let total = carrito.productos.reduce(
      (sum, p) => sum + (p.camiseta.precio || 0) * (p.cantidad || 1),
      0
    );

    // 📉 Aplicar descuento si hay cupón válido
    if (descuentoAplicado && descuentoAplicado > 0) {
      total = total - (total * descuentoAplicado) / 100;
    }

    // 📦 Crear nueva orden
    const nuevaOrden = new Orden({
      usuario: req.usuarioId,
      productos: carrito.productos.map((p) => ({
        camiseta: p.camiseta,
        cantidad: p.cantidad,
        talle: p.talle,
      })),
      total: Math.round(total * 100) / 100, // redondear
      codigoCupon: codigoCupon || null,
      descuentoAplicado: descuentoAplicado || 0,
    });

    await nuevaOrden.save();

    // 🔄 Reducir stock de camisetas
    for (const item of carrito.productos) {
      const camiseta = await Camiseta.findById(item.camiseta._id);
      if (camiseta) {
        camiseta.stock = Math.max(0, camiseta.stock - item.cantidad);
        await camiseta.save();
      }
    }

    // 🧹 Vaciar carrito después de la compra
    carrito.productos = [];
    await carrito.save();

    // ✅ Respuesta al cliente
    res.json({
      mensaje: 'Compra finalizada con éxito',
      total: nuevaOrden.total,
      codigoCupon: nuevaOrden.codigoCupon,
      descuentoAplicado: nuevaOrden.descuentoAplicado,
    });
  } catch (error) {
    console.error('Error al finalizar compra:', error);
    res.status(500).json({ mensaje: 'Error al finalizar la compra' });
  }
});


// 📄 Ver historial de órdenes
app.get('/ordenes', authMiddleware, async (req, res) => {
  try {
    const ordenes = await Orden.find({ usuario: req.usuarioId })
      .populate('productos.camiseta')
      .sort({ fecha: -1 });

    res.json(ordenes);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error al obtener el historial' });
  }
});

// ✅ Actualizar perfil (nombre, email, password, foto)
app.put('/perfil', authMiddleware, async (req, res) => {
  try {
    const { nombre, email, password, foto } = req.body;

    const usuario = await Usuario.findById(req.usuarioId);
    if (!usuario) return res.status(404).json({ mensaje: "Usuario no encontrado" });

    // 🔹 Actualizar nombre si viene en el body
    if (nombre && nombre.trim() !== "") {
      usuario.nombre = nombre.trim();
    }

    // 🔹 Actualizar email solo si no está duplicado
    if (email && email !== usuario.email) {
      const existe = await Usuario.findOne({ email });
      if (existe) return res.status(400).json({ mensaje: "El email ya está en uso" });
      usuario.email = email;
    }

    // 🔹 Actualizar contraseña solo si se envía una nueva
    if (password && password.trim() !== "") {
      usuario.password = password;
    }

    // 🔹 Actualizar foto si viene
    if (foto) usuario.foto = foto;

    await usuario.save();

    res.json({
      mensaje: "Perfil actualizado correctamente",
      usuario: {
        id: usuario._id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        foto: usuario.foto,
      },
    });
  } catch (error) {
    console.error("Error al actualizar perfil:", error);
    res.status(500).json({ mensaje: "Error del servidor al actualizar perfil" });
  }
});

// 📸 Obtener perfil del usuario logueado
app.get('/perfil', authMiddleware, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuarioId);
    if (!usuario) return res.status(404).json({ mensaje: "Usuario no encontrado" });
    res.json(usuario);
  } catch (error) {
    console.error("Error al obtener perfil:", error);
    res.status(500).json({ mensaje: "Error al obtener perfil" });
  }
});

// ➕/➖ Agregar o quitar camiseta de favoritos
app.put('/favoritos/:id', authMiddleware, async (req, res) => {
  console.log("🟢 Usuario:", req.usuarioId, "Cam a agregar/quitar:", req.params.id);
  try {
    const camisetaId = req.params.id;
    const usuario = await Usuario.findById(req.usuarioId);

    if (!usuario) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }

    const index = usuario.favoritos.indexOf(camisetaId);

    if (index === -1) {
      usuario.favoritos.push(camisetaId);
    } else {
      usuario.favoritos.splice(index, 1);
    }

    await usuario.save();

    res.json({ favoritos: usuario.favoritos, mensaje: 'Favoritos actualizados' });
  } catch (error) {
    console.error('Error al actualizar favoritos:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor' });
  }
});


// 📄 Obtener camisetas favoritas del usuario
app.get('/favoritos', authMiddleware, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuarioId).populate('favoritos');
    if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

    res.json(usuario.favoritos);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error al obtener favoritos' });
  }
});

app.post('/subir-foto', authMiddleware, upload.single('foto'), (req, res) => {
  if (!req.file) return res.status(400).json({ mensaje: "No se subió ninguna imagen" });

  const url = `http://localhost:3001/uploads/${req.file.filename}`;
  res.json({ url });
});

app.use('/uploads', express.static('uploads'));

// GET /ordenes-admin (todas las órdenes, solo admin)
app.get('/ordenes-admin', authMiddleware, async (req, res) => {
  const usuario = await Usuario.findById(req.usuarioId);
  if (usuario.rol !== "admin") return res.status(403).json({ mensaje: "Acceso no autorizado" });
  const ordenes = await Orden.find().populate("usuario").populate("productos.camiseta").sort({ fecha: -1 });
  res.json(ordenes);
});

// PUT /ordenes/:id/estado (solo admin) -> ahora también envía mail
// ✉️ Actualizar estado de una orden (solo admin, con envío de correo)
app.put('/ordenes/:id', authMiddleware, async (req, res) => {
  try {
    const { estado } = req.body;

    // ✅ Verificar que el usuario sea admin
    const usuario = await Usuario.findById(req.usuarioId);
    if (!usuario || usuario.rol !== "admin") {
      return res.status(403).json({ mensaje: "Solo el administrador puede actualizar órdenes" });
    }

    // ✅ Buscar la orden y su usuario
    const orden = await Orden.findById(req.params.id)
    .populate("usuario")
    .populate("productos.camiseta");
    if (!orden) {
      return res.status(404).json({ mensaje: "Orden no encontrada" });
    }

    // ✅ Validar que el usuario tenga un correo
    if (!orden.usuario || !orden.usuario.email) {
      console.error("⚠️ La orden no tiene email asociado.");
      return res.status(400).json({ mensaje: "El usuario de esta orden no tiene correo electrónico registrado." });
    }

    // ✅ Actualizar el estado
    orden.estado = estado;
    await orden.save();

    // ✅ Armar el correo
  const mailOptions = {
  from: `"ALBIGOL" <${process.env.EMAIL_USER}>`,
  to: orden.usuario.email,
  subject: `🧾 Actualización de tu pedido – ALBIGOL`,
  html: `
    <div style="
      font-family: Arial, sans-serif;
      background-color: #f4f8fb;
      color: #333;
      border-radius: 10px;
      padding: 20px;
      max-width: 650px;
      margin: auto;
      border: 1px solid #dce3ea;
    ">
      <div style="text-align: center; margin-bottom: 20px;">
        <img src="https://imgur.com/a/UMuY0FA" alt="ALBIGOL" style="width: 120px; margin-bottom: 10px;" />
        <h2 style="color: #1e90ff;">Actualización de tu pedido</h2>
      </div>

      <p style="font-size: 16px;">Hola, <strong>${orden.usuario.nombre || "cliente"}</strong> 👋</p>

      <p style="font-size: 15px; line-height: 1.5;">
        Tu pedido ha sido actualizado. A continuación encontrarás los detalles:
      </p>

      <div style="
        background-color: #ffffff;
        border-radius: 8px;
        padding: 15px;
        margin-top: 10px;
        border: 1px solid #ddd;
      ">
        <p style="margin: 5px 0;"><strong>🆔 Número de pedido:</strong> ${orden._id}</p>
        <p style="margin: 5px 0;"><strong>📅 Fecha:</strong> ${new Date(orden.fecha).toLocaleDateString()}</p>
        <p style="margin: 5px 0;"><strong>🚚 Estado actual:</strong> 
          <span style="
            color: white;
            background-color: ${
              orden.estado === "Pendiente" ? "#ffc107" :
              orden.estado === "Enviado" ? "#007bff" : "#28a745"
            };
            padding: 6px 10px;
            border-radius: 5px;
            font-weight: bold;
          ">
            ${orden.estado}
          </span>
        </p>
      </div>

      <h3 style="color:#1e90ff; margin-top:30px;">🧾 Resumen del pedido</h3>
      <table style="width:100%; border-collapse:collapse; margin-top:10px;">
        <thead>
          <tr style="background-color:#e3f2fd; text-align:left;">
            <th style="padding:8px; border-bottom:1px solid #ccc;">Producto</th>
            <th style="padding:8px; border-bottom:1px solid #ccc;">Talle</th>
            <th style="padding:8px; border-bottom:1px solid #ccc;">Cant.</th>
            <th style="padding:8px; border-bottom:1px solid #ccc;">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${orden.productos
            .map((p) => `
              <tr>
                <td style="padding:8px; border-bottom:1px solid #eee;">${p.camiseta?.nombre || "Camiseta"}</td>
                <td style="padding:8px; border-bottom:1px solid #eee;">${p.talle || "-"}</td>
                <td style="padding:8px; border-bottom:1px solid #eee;">${p.cantidad}</td>
                <td style="padding:8px; border-bottom:1px solid #eee;">$${((p.camiseta?.precio || 0) * (p.cantidad || 1)).toLocaleString()}</td>
              </tr>
            `)
            .join("")}
        </tbody>
      </table>

      <div style="text-align:right; margin-top:15px;">
        <strong style="font-size:16px;">Total:</strong>
        <span style="font-size:16px; color:#1e90ff; font-weight:bold;">
          $${orden.total?.toLocaleString() || 0}
        </span>
      </div>

      <div style="text-align:center; margin:30px 0;">
        <a href="http://localhost:3000/historial" style="
          background-color:#1e90ff;
          color:white;
          padding:12px 20px;
          border-radius:8px;
          text-decoration:none;
          font-weight:bold;
          font-size:15px;
          display:inline-block;
        ">
          🔍 Ver mi pedido
        </a>
      </div>

      <p style="font-size: 15px; line-height: 1.6;">
        Gracias por confiar en <strong style="color:#1e90ff;">ALBIGOL</strong> 💙🤍  
        Podés revisar el estado de tu pedido desde tu cuenta en cualquier momento.
      </p>

      <hr style="margin: 25px 0; border: none; border-top: 1px solid #ccc;" />

      <div style="text-align: center; font-size: 13px; color: #777;">
        © ${new Date().getFullYear()} ALBIGOL - Todos los derechos reservados.<br/>
        <a href="https://albigol.com" style="color: #1e90ff; text-decoration: none;">www.albigol.com</a>
      </div>
    </div>
  `,
};

    // ✅ Enviar correo
    try {
      await transporter.sendMail(mailOptions);
      console.log(`📧 Correo enviado a ${orden.usuario.email}`);
    } catch (err) {
      console.error("❌ Error al enviar el correo:", err);
      return res.status(500).json({ mensaje: "Error al enviar el correo al usuario." });
    }

    res.json({ mensaje: "Orden actualizada y correo enviado correctamente" });
  } catch (error) {
    console.error("💥 Error general al actualizar la orden:", error);
    res.status(500).json({ mensaje: "Error interno del servidor al actualizar la orden." });
  }
});

// ✅ Obtener todos los usuarios (solo admin)
app.get('/usuarios-admin', authMiddleware, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuarioId);
    if (usuario.rol !== "admin") {
      return res.status(403).json({ mensaje: "Acceso no autorizado" });
    }

    const usuarios = await Usuario.find().select("-password").sort({ createdAt: -1 });
    res.json(usuarios);
  } catch (error) {
    console.error("Error al obtener usuarios:", error);
    res.status(500).json({ mensaje: "Error del servidor al obtener usuarios" });
  }
});

// ✅ Actualizar rol de un usuario
app.put('/usuarios/:id/rol', authMiddleware, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuarioId);
    if (usuario.rol !== "admin") {
      return res.status(403).json({ mensaje: "Solo el admin puede cambiar roles" });
    }

    const { rol } = req.body;
    const usuarioActualizado = await Usuario.findByIdAndUpdate(
      req.params.id,
      { rol },
      { new: true }
    ).select("-password");

    res.json(usuarioActualizado);
  } catch (error) {
    console.error("Error al cambiar rol:", error);
    res.status(500).json({ mensaje: "Error al cambiar rol" });
  }
});

// ✅ Eliminar usuario
app.delete('/usuarios/:id', authMiddleware, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuarioId);
    if (usuario.rol !== "admin") {
      return res.status(403).json({ mensaje: "Solo el admin puede eliminar usuarios" });
    }

    await Usuario.findByIdAndDelete(req.params.id);
    res.json({ mensaje: "Usuario eliminado correctamente" });
  } catch (error) {
    console.error("Error al eliminar usuario:", error);
    res.status(500).json({ mensaje: "Error al eliminar usuario" });
  }
});

// 🛠️ Recalcular totales de órdenes existentes (solo admin)
app.post('/admin/recalcular-totales', authMiddleware, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuarioId);
    if (!usuario || usuario.rol !== 'admin') {
      return res.status(403).json({ mensaje: 'Solo el administrador puede usar esta ruta' });
    }

    const ordenes = await Orden.find().populate('productos.camiseta');
    let actualizadas = 0;

    for (const o of ordenes) {
      // Calcular total si no está o si es 0
      const total = (o.productos || []).reduce(
        (acc, p) => acc + ((p.camiseta?.precio || 0) * (p.cantidad || 1)),
        0
      );

      if (!o.total || o.total !== total) {
        o.total = total;
        await o.save();
        actualizadas++;
      }
    }

    res.json({ mensaje: `Totales recalculados correctamente`, actualizadas });
  } catch (error) {
    console.error("Error al recalcular totales:", error);
    res.status(500).json({ mensaje: "Error al recalcular totales" });
  }
});

// ✉️ Actualizar estado de una orden (solo admin)
app.put('/ordenes/:id', authMiddleware, async (req, res) => {
  try {
    const { estado } = req.body;

    // Verificar que el usuario sea admin
    const usuario = await Usuario.findById(req.usuarioId);
    if (!usuario || usuario.rol !== "admin") {
      return res.status(403).json({ mensaje: "Solo el administrador puede actualizar órdenes" });
    }

    // Buscar la orden
    const orden = await Orden.findById(req.params.id)
    .populate("usuario")
    .populate("productos.camiseta");
    if (!orden) return res.status(404).json({ mensaje: "Orden no encontrada" });

    // Actualizar estado
    orden.estado = estado;
    await orden.save();

    // 📧 Enviar correo al usuario
    const mailOptions = {
      from: `"ALBIGOL" <${process.env.EMAIL_USER}>`,
      to: orden.usuario.email,
      subject: `🧾 Actualización de tu pedido – ALBIGOL`,
      html: `
        <div style="font-family: Arial, sans-serif; color: #333;">
          <h2>Hola, ${orden.usuario.nombre} 👋</h2>
          <p>Tu pedido ha cambiado de estado a <strong>${orden.estado}</strong>.</p>
          <p>Gracias por confiar en <strong>ALBIGOL</strong> 💙🤍</p>
          <hr/>
          <p style="font-size: 0.9em; color: #777;">Este mensaje fue enviado automáticamente por el sistema de ALBIGOL.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    res.json({ mensaje: "Orden actualizada y correo enviado correctamente" });
  } catch (error) {
    console.error("Error al actualizar la orden:", error);
    res.status(500).json({ mensaje: "Error al actualizar la orden" });
  }
});

app.post('/auth/forgot-password', async (req, res) => {
  const { email } = req.body;

  try {
    const usuario = await Usuario.findOne({ email });
    if (!usuario) return res.status(404).json({ mensaje: "Usuario no encontrado" });

    const token = jwt.sign({ id: usuario._id }, process.env.JWT_SECRET, { expiresIn: "1h" });
    const enlace = `http://localhost:3000/reset-password/${token}`;

    // Enviar correo
    await transporter.sendMail({
      from: `"ALBIGOL" <${process.env.EMAIL_USER}>`,
      to: usuario.email,
      subject: "🔑 Recuperación de contraseña - ALBIGOL",
      html: `
        <div style="background-color:#0b0f19;padding:30px;font-family:'Segoe UI',sans-serif;color:white;border-radius:10px;">
          <h2 style="color:#57b8ff;text-align:center;">Restablecé tu contraseña</h2>
          <p>Hola, <strong>${usuario.nombre}</strong> 👋</p>
          <p>Recibimos una solicitud para restablecer tu contraseña. Si fuiste vos, hacé clic en el siguiente botón:</p>

          <div style="text-align:center;margin:30px 0;">
            <a href="${enlace}" 
              style="background:#007bff;color:white;text-decoration:none;padding:12px 25px;border-radius:6px;font-weight:bold;display:inline-block;">
              🔒 Restablecer contraseña
            </a>
          </div>

          <p>Si no solicitaste este cambio, podés ignorar este correo.</p>

          <hr style="border:none;border-top:1px solid #1f2b3d;margin:30px 0;">

          <p style="text-align:center;">
            Gracias por confiar en <strong style="color:#57b8ff;">ALBIGOL</strong> 💙🤍<br>
            <small>Tu tienda de camisetas futboleras con alma celeste y blanca</small>
          </p>
        </div>
      `
    });

    res.json({ mensaje: "Correo enviado" });

  } catch (error) {
    console.error("❌ Error al enviar correo:", error);
    res.status(500).json({ mensaje: "Error interno del servidor" });
  }
});

// POST /auth/reset-password/:token
app.post("/auth/reset-password/:token", async (req, res) => {
  try {
    const { password } = req.body;
    const user = await Usuario.findOne({
      resetPasswordToken: req.params.token,
      resetPasswordExpires: { $gt: Date.now() }
    }).select("+password"); // si password tiene select:false

    if (!user) return res.status(400).json({ mensaje: "Token inválido o vencido" });

    user.password = password; // se hashea en tu pre('save') existente
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ mensaje: "Contraseña actualizada correctamente" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ mensaje: "Error al actualizar contraseña" });
  }
});

app.post("/auth/google-login", async (req, res) => {
  try {
    const { token } = req.body; // token de Firebase
    const decoded = await admin.auth().verifyIdToken(token); // verifica el ID token
    const { email, name, picture } = decoded;

    let usuario = await Usuario.findOne({ email });
    if (!usuario) {
      usuario = new Usuario({
        nombre: name,
        email,
        password: "google_auth", // valor dummy
        foto: picture,
      });
      await usuario.save();
    }

    // 🔹 Generar JWT del backend (válido para las rutas protegidas)
    const jwtToken = jwt.sign(
      { id: usuario._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      mensaje: "Inicio de sesión con Google exitoso",
      token: jwtToken, // <--- este lo usará el frontend
      usuario,
    });
  } catch (error) {
    console.error("Error login Google:", error);
    res.status(401).json({ mensaje: "Error en login con Google" });
  }
});

const Cupon = require('./models/Cupon');

// 🟢 Crear cupón (solo admin)
app.post('/cupones', authMiddleware, async (req, res) => {
  try {
    const { codigo, descuento, fechaExpiracion } = req.body;
    const nuevoCupon = new Cupon({ codigo, descuento, fechaExpiracion });
    await nuevoCupon.save();
    res.json({ mensaje: "Cupón creado correctamente", cupon: nuevoCupon });
  } catch (error) {
    console.error("Error al crear cupón:", error);
    res.status(500).json({ mensaje: "Error al crear cupón" });
  }
});

// 🟢 Validar cupón
app.post('/cupones/validar', async (req, res) => {
  try {
    const { codigo } = req.body;
    const cupon = await Cupon.findOne({ codigo: codigo.toUpperCase(), activo: true });

    if (!cupon) return res.status(404).json({ mensaje: "Cupón no válido" });

    if (new Date() > cupon.fechaExpiracion) {
      return res.status(400).json({ mensaje: "El cupón ha expirado" });
    }

    res.json({ descuento: cupon.descuento, mensaje: "Cupón válido" });
  } catch (error) {
    console.error("Error al validar cupón:", error);
    res.status(500).json({ mensaje: "Error al validar cupón" });
  }
});

// 🚀 Iniciar servidor
app.listen(3001, () => {
  console.log('Servidor backend escuchando en http://localhost:3001');
});
