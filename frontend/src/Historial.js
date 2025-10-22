import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";

function Historial() {
  const [ordenes, setOrdenes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const token = localStorage.getItem("token");

  useEffect(() => {
    fetch("http://localhost:3001/ordenes", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setOrdenes(data);
        setCargando(false);
      })
      .catch((err) => {
        console.error("Error al cargar historial:", err);
        toast.error("❌ Error al cargar el historial de compras");
        setCargando(false);
      });
  }, [token]);

  if (cargando) return <p className="cargando">Cargando historial...</p>;

  if (ordenes.length === 0)
    return <p className="sin-compras">No realizaste compras todavía.</p>;

  return (
    <div className="compras-container">
      <h2>🧾 Historial de Compras</h2>

      {ordenes.map((orden, i) => (
        <div key={i} className="orden-card">
          {/* ENCABEZADO */}
          <div className="orden-header">
            <p className="fecha-compra">
              📅 {new Date(orden.fecha).toLocaleDateString()} –{" "}
              {new Date(orden.fecha).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
            <span
              className={`estado-badge ${
                orden.estado?.toLowerCase() || "pendiente"
              }`}
            >
              {orden.estado || "Pendiente"}
            </span>
          </div>

          {/* PRODUCTOS */}
          <div className="productos-lista">
            {orden.productos.map((item, j) => (
              <div key={j} className="producto-item">
                <img
                  src={item.camiseta?.imagen || ""}
                  alt={item.camiseta?.nombre}
                />
                <div className="info">
                  <strong>{item.camiseta?.nombre}</strong>
                  <p>Talle: {item.talle || "–"}</p>
                  <p>Cantidad: {item.cantidad}</p>
                  <p className="precio">
                    ${item.camiseta?.precio?.toLocaleString() || "—"}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* CUPÓN Y TOTAL */}
          <div className="detalle-compra">
            {orden.codigoCupon && (
              <p className="cupon-info">
                🎟️ Cupón aplicado:{" "}
                <strong>{orden.codigoCupon}</strong> –{" "}
                {orden.descuentoAplicado}% de descuento
              </p>
            )}

            <p className="total-compra">
              💰 Total pagado:{" "}
              <strong>
                ${orden.total?.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </strong>
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

export default Historial;
