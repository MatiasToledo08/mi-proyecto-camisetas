const mongoose = require('mongoose');

const productoSchema = new mongoose.Schema({
  camiseta: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Camiseta',
    required: true
  },
  cantidad: {
    type: Number,
    default: 1
  },
  talle: {
    type: String,     // ✅ ESTE ES EL CAMPO QUE FALTABA
    required: true
  }
});

const carritoSchema = new mongoose.Schema({
  usuario: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
    required: true
  },
  productos: [productoSchema]
});

module.exports = mongoose.model('Carrito', carritoSchema);

