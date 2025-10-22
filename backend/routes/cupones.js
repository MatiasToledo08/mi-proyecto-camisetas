const express = require("express");
const router = express.Router();
const Cupon = require("../models/Cupon");

// 🔹 Obtener todos los cupones
router.get("/", async (req, res) => {
  try {
    const cupones = await Cupon.find();
    res.json(cupones);
  } catch (error) {
    res.status(500).json({ mensaje: "Error al obtener cupones" });
  }
});

// 🔹 Crear un nuevo cupón
router.post("/", async (req, res) => {
  try {
    const { codigo, descuento, fechaExpiracion, activo } = req.body;
    const nuevoCupon = new Cupon({ codigo, descuento, fechaExpiracion, activo });
    await nuevoCupon.save();
    res.json({ mensaje: "Cupón creado con éxito", cupon: nuevoCupon });
  } catch (error) {
    res.status(500).json({ mensaje: "Error al crear cupón", error });
  }
});

// 🔹 Validar cupón por código
router.get("/validar/:codigo", async (req, res) => {
  try {
    const cupon = await Cupon.findOne({ codigo: req.params.codigo, activo: true });
    if (!cupon) return res.status(404).json({ mensaje: "Cupón no válido" });

    if (cupon.fechaExpiracion && new Date() > cupon.fechaExpiracion) {
      return res.status(400).json({ mensaje: "Cupón expirado" });
    }

    res.json({ valido: true, descuento: cupon.descuento });
  } catch (error) {
    res.status(500).json({ mensaje: "Error al validar cupón" });
  }
});

// 🔹 Eliminar cupón
router.delete("/:id", async (req, res) => {
  try {
    await Cupon.findByIdAndDelete(req.params.id);
    res.json({ mensaje: "Cupón eliminado con éxito" });
  } catch (error) {
    res.status(500).json({ mensaje: "Error al eliminar cupón" });
  }
});

module.exports = router;
