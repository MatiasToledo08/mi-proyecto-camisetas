import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

const Perfil = ({ usuario, setUsuario }) => {
  const [password, setPassword] = useState("");
  const [fotoPerfil, setFotoPerfil] = useState("");
  const [preview, setPreview] = useState("");     // 👀 vista previa inmediata
  const [ordenes, setOrdenes] = useState([]);     // 🧾 “Mis compras”
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      try {
        const token = localStorage.getItem("token");

        // 1) Traer perfil
        const resPerfil = await axios.get("http://localhost:3001/perfil", {
          headers: { Authorization: `Bearer ${token}` },
        });

        // Actualiza usuario global (nombre/email/foto)
        setUsuario((prev) => ({
          ...prev,
          nombre: resPerfil.data.nombre ?? prev?.nombre,
          email: resPerfil.data.email,
          foto: resPerfil.data.foto,
        }));

        setFotoPerfil(resPerfil.data.foto || "");
        setPreview(resPerfil.data.foto || "");

        // 2) Traer historial de compras
        const resOrdenes = await axios.get("http://localhost:3001/ordenes", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setOrdenes(resOrdenes.data || []);
      } catch (e) {
        console.error("Error cargando perfil/ordenes:", e);
        toast.error("No se pudo cargar el perfil");
      } finally {
        setCargando(false);
      }
    };

    cargar();
  }, [setUsuario]);

  // Subida de foto con vista previa instantánea
  const onSelectFoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Vista previa local
    const localURL = URL.createObjectURL(file);
    setPreview(localURL);

    // Subir al backend
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("foto", file);

      const res = await axios.post("http://localhost:3001/subir-foto", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      // Guardamos URL servida por el backend
      setFotoPerfil(res.data.url);
      setUsuario((prev) => ({ ...prev, foto: res.data.url })); // refleja en el header
      toast.success("✅ Imagen subida correctamente");
    } catch (err) {
      console.error(err);
      toast.error("❌ Error al subir la imagen");
      // Si falló, volvemos a la foto anterior
      setPreview(usuario?.foto || "");
    }
  };

  const actualizarPerfil = async () => {
    try {
      const token = localStorage.getItem("token");
      const payload = {
  nombre: usuario.nombre,   // 👈 importante agregar esto
  email: usuario.email,
  password,
  foto: fotoPerfil,
};

      const res = await axios.put("http://localhost:3001/perfil", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Refrescamos datos globales
      setUsuario((prev) => ({
        ...prev,
        email: res.data.usuario?.email ?? prev.email,
        foto: res.data.usuario?.foto ?? prev.foto,
      }));

      setPassword("");
      toast.success("✅ Perfil actualizado");
    } catch (e) {
      console.error(e);
      toast.error("❌ Error al actualizar el perfil");
    }
  };

  if (cargando) {
    return (
      <div className="perfil-container">
        <p>Cargando perfil...</p>
      </div>
    );
  }

  return (
    <div className="perfil-container">
      <h2 style={{ textAlign: "center", color: "white" }}>👤 Mi Perfil</h2>

      {/* Avatar */}
      <div style={{ marginBottom: "20px", textAlign: "center" }}>
        <img
          src={preview || usuario?.foto || "/avatar-placeholder.png"}
          alt="Foto de perfil"
          style={{ width: 120, height: 120, borderRadius: "50%", objectFit: "cover", border: "2px solid #00bfff" }}
        />
      </div>

      {/* Datos del usuario */}
      <div className="perfil-form">
        <label style={{ color: "white" }}>Nombre:</label>
        <input
  type="text"
  value={usuario?.nombre || ""}
  onChange={(e) => setUsuario((prev) => ({ ...prev, nombre: e.target.value }))}
/>

        <label style={{ color: "white" }}>Email:</label>
        <input
          type="email"
          value={usuario?.email || ""}
          onChange={(e) => setUsuario((prev) => ({ ...prev, email: e.target.value }))}
        />

        <label style={{ color: "white" }}>Nueva contraseña:</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />

        <label style={{ color: "white" }}>Foto de perfil:</label>
        <input type="file" accept="image/*" onChange={onSelectFoto} />

        <button onClick={actualizarPerfil} style={{ marginTop: 12 }}>Actualizar perfil</button>
      </div>

      {/* Mis compras */}
      <div style={{ marginTop: "2rem" }}>
        <h3 style={{ color: "#87cefa", textAlign: "center" }}>🧾 Mis compras</h3>
        {ordenes.length === 0 ? (
          <p style={{ textAlign: "center", marginTop: 8 }}>Todavía no tenés compras.</p>
        ) : (
          <div className="perfil-ordenes">
            {ordenes.map((ord) => (
              <div key={ord._id} className="orden-card">
                <div className="orden-header">
                  <span>Fecha: {new Date(ord.fecha || ord.createdAt || Date.now()).toLocaleString()}</span>
                </div>
                <div className="orden-items">
                  {ord.productos?.map((item, idx) => (
                    <div key={idx} className="orden-item">
                      <img
                        src={item.camiseta?.imagen}
                        alt={item.camiseta?.nombre}
                        width={40}
                        height={40}
                        style={{ objectFit: "cover", borderRadius: 6 }}
                      />
                      <div className="orden-item-info">
                        <strong>{item.camiseta?.nombre}</strong>
                        <small>Cant: {item.cantidad} · Talle: {item.talle}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Perfil;
