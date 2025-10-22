const mongoose = require('mongoose');

const camisetaSchema = new mongoose.Schema({
  nombre: String,
  equipo: String,
  precio: Number,
  imagen: String,
  stock: {
    type: Number,
    default: 0
  },
  talles: [String],
  valoraciones: [
    {
      usuario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario'
      },
      estrellas: Number
    }
  ],
  promedioEstrellas: {
    type: Number,
    default: 0
  },
  cantidadValoraciones: {
    type: Number,
    default: 0
  },
  comentarios: [
    {
      usuario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario'
      },
      texto: {
        type: String,
        trim: true
      },
      fecha: {
        type: Date,
        default: Date.now
      }
    }
  ]
});

module.exports = mongoose.model('Camiseta', camisetaSchema);
