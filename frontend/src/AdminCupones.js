import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

export default function AdminCupones() {
  const [cupones, setCupones] = useState([]);
  const [codigo, setCodigo] = useState("");
  const [descuento, setDescuento] = useState("");
  const [fechaExpiracion, setFechaExpiracion] = useState("");

  // 🔹 Cargar cupones existentes
  const cargarCupones = async () => {
    try {
      const res = await axios.get("http://localhost:3001/cupones");
      setCupones(res.data);
    } catch {
      toast.error("❌ Error al cargar cupones");
    }
  };

  useEffect(() => {
    cargarCupones();
  }, []);

  // 🔹 Crear un nuevo cupón
  const crearCupon = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("http://localhost:3001/cupones", {
        codigo,
        descuento,
        fechaExpiracion: fechaExpiracion || null,
      });
      toast.success("✅ Cupón creado correctamente");
      setCodigo("");
      setDescuento("");
      setFechaExpiracion("");
      cargarCupones();
    } catch {
      toast.error("⚠️ Error al crear cupón");
    }
  };

  // 🔹 Eliminar cupón
  const eliminarCupon = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar este cupón?")) return;
    try {
      await axios.delete(`http://localhost:3001/cupones/${id}`);
      toast.info("🗑️ Cupón eliminado");
      cargarCupones();
    } catch {
      toast.error("❌ Error al eliminar cupón");
    }
  };

  return (
    <div className="admin-cupones">
      <h2>🎟️ Gestión de Cupones</h2>

      <form className="form-cupon" onSubmit={crearCupon}>
        <input
          type="text"
          placeholder="Código del cupón"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          required
        />
        <input
          type="number"
          placeholder="% Descuento"
          value={descuento}
          onChange={(e) => setDescuento(e.target.value)}
          required
        />
        <input
          type="date"
          value={fechaExpiracion}
          onChange={(e) => setFechaExpiracion(e.target.value)}
        />
        <button type="submit">Agregar cupón</button>
      </form>

      <div className="lista-cupones">
        {cupones.length === 0 ? (
          <p>No hay cupones registrados</p>
        ) : (
          cupones.map((c) => (
            <div key={c._id} className="cupon-card">
              <p>
                <strong>{c.codigo}</strong> — {c.descuento}%{" "}
                {c.fechaExpiracion && (
                  <span>
                    (vence: {new Date(c.fechaExpiracion).toLocaleDateString()})
                  </span>
                )}
              </p>
              <button onClick={() => eliminarCupon(c._id)}>Eliminar</button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
