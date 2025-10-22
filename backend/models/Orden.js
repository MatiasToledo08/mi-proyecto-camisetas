const mongoose = require('mongoose');

const OrdenSchema = new mongoose.Schema({
  usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  productos: [
    {
      camiseta: { type: mongoose.Schema.Types.ObjectId, ref: 'Camiseta' },
      cantidad: Number,
      talle: String,
    },
  ],
  fecha: { type: Date, default: Date.now },
  total: { type: Number },
  estado: {
    type: String,
    enum: ["Pendiente", "Enviado", "Entregado"],
    default: "Pendiente",
  },
  // 🔹 Campos nuevos para el sistema de cupones
  codigoCupon: { type: String, default: null },
  descuentoAplicado: { type: Number, default: 0 },
});

module.exports = mongoose.model('Orden', OrdenSchema);
