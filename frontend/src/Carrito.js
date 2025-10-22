import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";

function Carrito() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [codigoCupon, setCodigoCupon] = useState("");
  const [descuentoAplicado, setDescuentoAplicado] = useState(0);
  const token = localStorage.getItem("token");

  // 🔹 Cargar productos del carrito al montar
  useEffect(() => {
    cargarCarrito();
  }, []);

  const cargarCarrito = async () => {
    try {
      const res = await fetch("http://localhost:3001/carrito", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setProductos(data);
      setCargando(false);
    } catch (error) {
      console.error("Error al cargar el carrito:", error);
      toast.error("❌ Error al cargar el carrito");
      setCargando(false);
    }
  };

  // 🔹 Calcular total del carrito
  const total = productos.reduce(
    (acc, p) => acc + (p.camiseta?.precio || 0) * (p.cantidad || 1),
    0
  );

  // 🔹 Aplicar cupón
  const aplicarCupon = async () => {
    if (!codigoCupon.trim()) {
      toast.error("⚠️ Ingresá un código de cupón");
      return;
    }

    try {
      const res = await fetch(`http://localhost:3001/cupones/validar/${codigoCupon}`);
      const data = await res.json();

      if (res.ok && data.valido) {
        setDescuentoAplicado(data.descuento);
        toast.success(`✅ Cupón válido (${data.descuento}% de descuento)`);
      } else {
        setDescuentoAplicado(0);
        toast.error(data.mensaje || "Cupón no válido");
      }
    } catch (error) {
      console.error("Error al validar cupón:", error);
      toast.error("❌ Error al validar cupón");
    }
  };

  // 🔹 Eliminar producto del carrito
  const eliminarDelCarrito = async (id) => {
    if (!window.confirm("¿Eliminar este producto del carrito?")) return;

    try {
      const res = await fetch(`http://localhost:3001/carrito/eliminar/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        toast.info("🗑️ Producto eliminado del carrito");
        cargarCarrito();
      } else {
        toast.error("Error al eliminar producto");
      }
    } catch (error) {
      console.error("Error al eliminar:", error);
      toast.error("Error de conexión");
    }
  };

  // 🔹 Finalizar compra
  const finalizarCompra = async () => {
    if (productos.length === 0) {
      toast.error("⚠️ Tu carrito está vacío");
      return;
    }

    try {
      const res = await fetch("http://localhost:3001/comprar", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          codigoCupon,
          descuentoAplicado,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success(
          `✅ Compra finalizada${
            codigoCupon ? ` con cupón ${codigoCupon}` : ""
          }`
        );
        setProductos([]);
        setCodigoCupon("");
        setDescuentoAplicado(0);
      } else {
        toast.error(data.mensaje || "Error al finalizar la compra");
      }
    } catch (error) {
      console.error("Error al finalizar compra:", error);
      toast.error("❌ Error de conexión al finalizar compra");
    }
  };

  if (cargando) return <p className="cargando">Cargando carrito...</p>;

  if (productos.length === 0)
    return <p className="sin-productos">🛒 Tu carrito está vacío</p>;

  return (
    <div className="carrito-container">
      <h2>🛒 Tu Carrito</h2>

      <div className="lista-productos">
        {productos.map((item, i) => (
          <div key={i} className="item-carrito">
            <img
              src={item.camiseta?.imagen}
              alt={item.camiseta?.nombre}
              className="img-carrito"
            />
            <div className="info-carrito">
              <h3>{item.camiseta?.nombre}</h3>
              <p>Talle: {item.talle}</p>
              <p>Cantidad: {item.cantidad}</p>
              <p>Precio: ${item.camiseta?.precio?.toLocaleString()}</p>
            </div>
            <button
              className="btn-eliminar"
              onClick={() => eliminarDelCarrito(item.camiseta._id)}
            >
              ❌
            </button>
          </div>
        ))}
      </div>

      {/* CUPÓN */}
      <div className="cupon-section">
        <h3>🎟️ Aplicar Cupón de Descuento</h3>
        <input
          type="text"
          placeholder="Código de cupón"
          value={codigoCupon}
          onChange={(e) => setCodigoCupon(e.target.value)}
        />
        <button onClick={aplicarCupon}>Aplicar cupón</button>

        {descuentoAplicado > 0 && (
          <p className="descuento-info">
            Descuento aplicado: <strong>{descuentoAplicado}%</strong>
          </p>
        )}
      </div>

      {/* TOTAL */}
      <div className="total-section">
        <h3>Total</h3>
        {descuentoAplicado > 0 ? (
          <>
            <p>
              Subtotal: ${total.toLocaleString()}
              <br />
              Descuento: -{descuentoAplicado}%
              <br />
              <strong>
                Total con descuento: $
                {(
                  total -
                  (total * descuentoAplicado) / 100
                ).toLocaleString()}
              </strong>
            </p>
          </>
        ) : (
          <p>
            <strong>Total: ${total.toLocaleString()}</strong>
          </p>
        )}
      </div>

      {/* BOTÓN FINALIZAR */}
      <button className="btn-finalizar" onClick={finalizarCompra}>
        🧾 Finalizar compra
      </button>
    </div>
  );
}

export default Carrito;
