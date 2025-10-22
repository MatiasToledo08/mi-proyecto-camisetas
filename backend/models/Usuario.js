// backend/models/Usuario.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UsuarioSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  email:  { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: function() { return !this.googleId; }, minlength: 4, select: false },
  googleId: { type: String, default: null },
  rol: { type: String, enum: ['user', 'admin'], default: 'user' },
  foto: { type: String, default: "" },
  favoritos: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Camiseta' }],

  // 🟢 Campos nuevos para recuperación de contraseña:
  resetPasswordToken: { type: String },
  resetPasswordExpires: { type: Date }

}, { timestamps: true });

UsuarioSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

module.exports = mongoose.model('Usuario', UsuarioSchema);
