import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { saveAs } from "file-saver";
import Papa from "papaparse";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import CountUp from "react-countup";
import AdminCupones from "./AdminCupones";


function AdminPanel({ recargar, token = localStorage.getItem("token") }) {
  // pestaña activa
  const [vista, setVista] = useState("camisetas");

  // --- CAMISETAS ---
  const [camisetas, setCamisetas] = useState([]);
  const [editandoId, setEditandoId] = useState(null);
  const [formEdit, setFormEdit] = useState({
    nombre: "",
    equipo: "",
    precio: "",
    imagen: "",
    stock: "",
  });

  const cargarCamisetas = async () => {
    try {
      const { data } = await axios.get("http://localhost:3001/camisetas");
      setCamisetas(data);
    } catch (err) {
      toast.error("Error al cargar camisetas");
    }
  };

  const empezarEdicion = (cam) => {
    setEditandoId(cam._id);
    setFormEdit({
      nombre: cam.nombre,
      equipo: cam.equipo,
      precio: cam.precio,
      imagen: cam.imagen,
      stock: cam.stock,
    });
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setFormEdit({ nombre: "", equipo: "", precio: "", imagen: "", stock: "" });
  };

  const guardarCambios = async () => {
    try {
      await axios.put(
        `http://localhost:3001/camisetas/${editandoId}`,
        {
          ...formEdit,
          precio: Number(formEdit.precio),
          stock: Number(formEdit.stock),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Camiseta actualizada");
      cancelarEdicion();
      cargarCamisetas();
      if (typeof recargar === "function") recargar();
    } catch (err) {
      toast.error("Error al actualizar");
    }
  };

  const eliminarCamiseta = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar esta camiseta?")) return;
    try {
      await axios.delete(`http://localhost:3001/camisetas/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Camiseta eliminada");
      cargarCamisetas();
      if (typeof recargar === "function") recargar();
    } catch {
      toast.error("Error al eliminar");
    }
  };

  // --- ÓRDENES ---
  const [ordenes, setOrdenes] = useState([]);

  const cargarOrdenes = async () => {
    try {
      const { data } = await axios.get("http://localhost:3001/ordenes-admin", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrdenes(data);
    } catch {
      toast.error("Error al cargar órdenes");
    }
  };

  const cambiarEstado = async (id, estado) => {
    try {
      await axios.put(
        `http://localhost:3001/ordenes/${id}/estado`,
        { estado },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Estado actualizado");
      cargarOrdenes();
    } catch {
      toast.error("Error al cambiar estado");
    }
  };

  // --- USUARIOS ---
  const [usuarios, setUsuarios] = useState([]);

  const cargarUsuarios = async () => {
    try {
      const { data } = await axios.get("http://localhost:3001/usuarios-admin", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsuarios(data);
    } catch {
      toast.error("Error al cargar usuarios");
    }
  };

  const cambiarRol = async (id, nuevoRol) => {
    try {
      await axios.put(
        `http://localhost:3001/usuarios/${id}/rol`,
        { rol: nuevoRol },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Rol actualizado");
      cargarUsuarios();
    } catch {
      toast.error("Error al cambiar rol");
    }
  };

  const eliminarUsuario = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar este usuario?")) return;
    try {
      await axios.delete(`http://localhost:3001/usuarios/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Usuario eliminado");
      cargarUsuarios();
    } catch {
      toast.error("Error al eliminar usuario");
    }
  };

  // cargar según pestaña
  useEffect(() => {
    if (vista === "camisetas") cargarCamisetas();
    if (vista === "ordenes") cargarOrdenes();
    if (vista === "usuarios") cargarUsuarios();
  }, [vista]);

  useEffect(() => {
  cargarCamisetas();
  cargarOrdenes();
  cargarUsuarios();
}, []);

// === MÉTRICAS DEL DASHBOARD ===
const totalVentas = ordenes.reduce((acc, o) => acc + (o.total || 0), 0);
const totalOrdenes = ordenes.length;
const totalUsuarios = usuarios.length;
const totalCamisetas = camisetas.length;


const ventasPorMes = React.useMemo(() => {
  const meses = [
    "Ene", "Feb", "Mar", "Abr", "May", "Jun",
    "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"
  ];

  const totales = new Array(12).fill(0);

  ordenes.forEach((o) => {
    if (!o.fecha || !o.total) return;
    const mes = new Date(o.fecha).getMonth();
    totales[mes] += o.total;
  });

  return meses.map((mes, i) => ({
    mes,
    total: totales[i],
  }));
}, [ordenes]);


const exportarCSV = (ordenes) => {
  if (!ordenes || ordenes.length === 0) {
    toast.error("No hay órdenes para exportar");
    return;
  }

  // Formatear los datos
  const datos = ordenes.map((o) => ({
    Usuario: o.usuario?.nombre || "—",
    Email: o.usuario?.email || "—",
    Fecha: new Date(o.fecha).toLocaleDateString(),
    Estado: o.estado,
    Total: o.total?.toLocaleString() || 0,
  }));

  const csv = Papa.unparse(datos); // convertir a CSV

  // Crear blob y descargar
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  saveAs(blob, `ventas_${new Date().toISOString().slice(0, 10)}.csv`);

  toast.success("Ventas exportadas correctamente");
};


const exportarPDF = async (ordenes) => {
  if (!ordenes || ordenes.length === 0) {
    toast.error("No hay órdenes para exportar");
    return;
  }

  const doc = new jsPDF();

  const logoUrl = "/logo.png";
  const img = new Image();
  img.src = logoUrl;

  img.onload = () => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const logoWidth = 40;
    const logoHeight = 20;
    const centerX = (pageWidth - logoWidth) / 2;

    // 🖼️ Logo y encabezado
    doc.addImage(img, "PNG", centerX, 10, logoWidth, logoHeight);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Reporte de Ventas - ALBIGOL", pageWidth / 2, 40, { align: "center" });
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(`Fecha: ${new Date().toLocaleDateString()}`, pageWidth / 2, 48, { align: "center" });

    // 🧾 Tabla
  const datos = ordenes.map((o, i) => [
  i + 1,
  o.usuario?.nombre || "—",
  o.usuario?.email || "—",
  new Date(o.fecha).toLocaleDateString(),
  o.estado,
  o.codigoCupon
    ? `${o.codigoCupon} (${o.descuentoAplicado}%)`
    : "—",
  `$${(o.total || 0).toLocaleString()}`,
]);

    autoTable(doc, {
      head: [["#", "Usuario", "Email", "Fecha", "Estado", "Cupón", "Total"]],
      body: datos,
      startY: 60,
      theme: "striped",
      styles: { fontSize: 10 },
      headStyles: { fillColor: [0, 191, 255] },
      alternateRowStyles: { fillColor: [240, 248, 255] },
    });

    // 📊 Resumen limpio
    const totalVentas = ordenes.reduce((acc, o) => acc + (o.total || 0), 0);
    const completadas = ordenes.filter((o) => o.estado === "Entregado").length;
    const pendientes = ordenes.filter((o) => o.estado === "Pendiente").length;

    const finalY = doc.lastAutoTable.finalY + 15;

    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Resumen de Ventas", pageWidth / 2, finalY, { align: "center" });
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");

    const resumen = [
      `Ventas totales: $${totalVentas.toLocaleString()}`,
      `Órdenes completadas: ${completadas}`,
      `Órdenes pendientes: ${pendientes}`,
    ];

    resumen.forEach((linea, i) => {
      doc.text(linea, pageWidth / 2, finalY + 10 + i * 8, { align: "center" });
    });

    const nombreArchivo = `ventas_${new Date().toISOString().slice(0, 10)}.pdf`;
    doc.save(nombreArchivo);

    toast.success("Ventas exportadas a PDF correctamente");
  };
};

const actualizarEstadoOrden = async (id, nuevoEstado) => {
  try {
    const token = localStorage.getItem("token");

    await axios.put(
      `http://localhost:3001/ordenes/${id}`,
      { estado: nuevoEstado },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    toast.success(`Estado actualizado a "${nuevoEstado}"`);

    // 🔄 Recargar lista de órdenes
    cargarOrdenes();
  } catch (error) {
    console.error("Error al actualizar estado:", error);
    toast.error("Error al actualizar el estado de la orden");
  }
};

  return (
    <div className="admin-panel">
      <h2>⚙️ Panel de Administrador</h2>

      {/* === RESUMEN === */}
<div className="admin-resumen">
  <div className="resumen-card">
    <h4>🧥 Camisetas</h4>
    <p>{camisetas.length}</p>
  </div>
  <div className="resumen-card">
    <h4>👥 Usuarios</h4>
    <p>{usuarios.length}</p>
  </div>
  <div className="resumen-card">
    <h4>🧾 Órdenes</h4>
    <p>{ordenes.length}</p>
  </div>
  <div className="resumen-dashboard">
  <div className="card-resumen ventas">
    💰 <strong>Total de Ventas:</strong> $
    <CountUp end={totalVentas} duration={1.5} separator="." />
  </div>

  <div className="card-resumen ordenes">
    📦 <strong>Órdenes:</strong> <CountUp end={totalOrdenes} duration={1.5} />
  </div>

  <div className="card-resumen usuarios">
    👥 <strong>Usuarios:</strong> <CountUp end={totalUsuarios} duration={1.5} />
  </div>

  <div className="card-resumen camisetas">
    👕 <strong>Camisetas:</strong> <CountUp end={totalCamisetas} duration={1.5} />
  </div>
</div>
  <div className="resumen-card total-ventas">
    <h4>💰 Total Ventas</h4>
    <p>
      ${ordenes.reduce((acc, o) => acc + (o.total || 0), 0).toLocaleString()}
    </p>
  </div>
</div>

{/* === GRÁFICO DE VENTAS === */}
<div className="grafico-ventas">
  <h3>📊 Ventas por mes</h3>
  <ResponsiveContainer width="100%" height={300}>
    <BarChart data={ventasPorMes}>
      <CartesianGrid strokeDasharray="3 3" stroke="#1f2a38" />
      <XAxis dataKey="mes" stroke="#87cefa" />
      <YAxis stroke="#87cefa" />
      <Tooltip
        contentStyle={{ backgroundColor: "#1f2a38", borderRadius: "8px", border: "1px solid #00bfff" }}
        labelStyle={{ color: "#87cefa" }}
      />
      <Bar dataKey="total" fill="#00bfff" radius={[6, 6, 0, 0]} />
    </BarChart>
  </ResponsiveContainer>
</div>

      <div className="admin-tabs">
        <button
          className={vista === "camisetas" ? "activo" : ""}
          onClick={() => setVista("camisetas")}
        >
          🧥 Camisetas
        </button>
        <button
          className={vista === "ordenes" ? "activo" : ""}
          onClick={() => setVista("ordenes")}
        >
          🧾 Órdenes
        </button>
        <button
          className={vista === "usuarios" ? "activo" : ""}
          onClick={() => setVista("usuarios")}
        >
          👥 Usuarios
        </button>
        <button
  className={vista === "cupones" ? "activo" : ""}
  onClick={() => setVista("cupones")}
>
  🎟️ Cupones
</button>
      </div>

      {/* === CAMISETAS === */}
      {vista === "camisetas" && (
        <div className="admin-section">
          <h3>📦 Lista de Camisetas</h3>
          <div className="admin-lista">
            {camisetas.map((cam) => (
              <div key={cam._id} className="admin-card">
                {editandoId === cam._id ? (
                  <>
                    <input
                      type="text"
                      value={formEdit.nombre}
                      onChange={(e) =>
                        setFormEdit({ ...formEdit, nombre: e.target.value })
                      }
                      placeholder="Nombre"
                    />
                    <input
                      type="number"
                      value={formEdit.stock}
                      onChange={(e) =>
                        setFormEdit({ ...formEdit, stock: e.target.value })
                      }
                      placeholder="Stock"
                    />
                    <input
                      type="text"
                      value={formEdit.equipo}
                      onChange={(e) =>
                        setFormEdit({ ...formEdit, equipo: e.target.value })
                      }
                      placeholder="Equipo"
                    />
                    <input
                      type="number"
                      value={formEdit.precio}
                      onChange={(e) =>
                        setFormEdit({ ...formEdit, precio: e.target.value })
                      }
                      placeholder="Precio"
                    />
                    <input
                      type="text"
                      value={formEdit.imagen}
                      onChange={(e) =>
                        setFormEdit({ ...formEdit, imagen: e.target.value })
                      }
                      placeholder="Imagen URL"
                    />
                    <button onClick={guardarCambios}>💾 Guardar</button>
                    <button onClick={cancelarEdicion}>❌ Cancelar</button>
                  </>
                ) : (
                  <>
                    <img src={cam.imagen} alt={cam.nombre} />
                    <div>
                      <strong>{cam.nombre}</strong>
                      <p>
                        <b>Equipo:</b> {cam.equipo}
                      </p>
                      <p>
                        <b>Precio:</b> ${cam.precio}
                      </p>
                      <p>
                        <b>Stock:</b> {cam.stock}
                      </p>
                    </div>
                    <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                      <button onClick={() => empezarEdicion(cam)}>✏️ Editar</button>
                      <button
                        onClick={() => eliminarCamiseta(cam._id)}
                        style={{ backgroundColor: "#dc3545" }}
                      >
                        🗑️ Eliminar
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === ÓRDENES === */}
      {vista === "ordenes" && (
        <div className="admin-section">
          <h3>🧾 Órdenes de Usuarios</h3>
          <button
  className="exportar-btn"
  onClick={() => exportarCSV(ordenes)}
>
  📤 Exportar ventas (CSV)
</button>
<button className="exportar-btn pdf" onClick={() => exportarPDF(ordenes)}>
  📄 Exportar ventas (PDF)
</button>
          <div className="admin-lista">
            {ordenes.map((o) => (
              <div key={o._id} className="admin-card orden-admin">
                <div>
                  <p>
                    <strong>Usuario:</strong> {o.usuario?.nombre || "—"}
                  </p>
                  <p>
                    <strong>Fecha:</strong> {new Date(o.fecha).toLocaleDateString()}
                  </p>
                  <p>
                    <strong>Total:</strong> ${o.total}
                  </p>
                            {ordenes.codigoCupon && (
            <p style={{ color: "#87cefa" }}>
              🎟️ <strong>Cupón:</strong> {ordenes.codigoCupon} —{" "}
              {ordenes.descuentoAplicado}% de descuento
            </p>
          )}
                  <p>
                    <strong>Estado:</strong>{" "}
                    <select
  value={o.estado}
  onChange={(e) => actualizarEstadoOrden(o._id, e.target.value)}
>
                      <option value="Pendiente">Pendiente</option>
                      <option value="Enviado">Enviado</option>
                      <option value="Entregado">Entregado</option>
                    </select>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === USUARIOS === */}
      {vista === "usuarios" && (
        <div className="admin-section">
          <h3>👥 Usuarios Registrados</h3>
          <div className="admin-lista">
            {usuarios.map((u) => (
              <div key={u._id} className="admin-card usuario-card">
                <div>
                  <p>
                    <strong>Nombre:</strong> {u.nombre}
                  </p>
                  <p>
                    <strong>Email:</strong> {u.email}
                  </p>
                  <p>
                    <strong>Rol:</strong>{" "}
                    <select
                      value={u.rol}
                      onChange={(e) => cambiarRol(u._id, e.target.value)}
                    >
                      <option value="user">Usuario</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </p>
                  <p>
                    <strong>Creado:</strong>{" "}
                    {new Date(u.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={() => eliminarUsuario(u._id)}
                  style={{ backgroundColor: "#dc3545" }}
                >
                  🗑️ Eliminar
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* === CUPONES === */}
{vista === "cupones" && (
  <div className="admin-section">
    <AdminCupones />
  </div>
)}
    </div>

  );
}

export default AdminPanel;
