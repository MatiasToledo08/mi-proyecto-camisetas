import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { FaStar } from 'react-icons/fa';
import './App.css';
import Carrito from './Carrito';
import Historial from './Historial';
import AdminPanel from './AdminPanel';
import DetalleCamiseta from './DetalleCamiseta';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Contacto from './Contacto';
import Perfil from "./Perfil";
import ForgotPassword from "./ForgotPassword";
import ResetPassword from "./ResetPassword";
import WhatsAppButton from "./WhatsAppButton";
import { auth, googleProvider } from "./firebase";
import { signInWithPopup } from "firebase/auth";
import axios from 'axios';
import AdminCupones from "./AdminCupones";


function App() {
  const [favoritos, setFavoritos] = useState([]);
  const [camisetas, setCamisetas] = useState([]);
  const [formData, setFormData] = useState({
    nombre: '', equipo: '', precio: '', imagen: '', stock: '', talles: ''
  });
  const [registro, setRegistro] = useState({ nombre: '', email: '', password: '' });
  const [login, setLogin] = useState({ email: '', password: '' });
  const [usuario, setUsuario] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [busqueda, setBusqueda] = useState('');
  const [orden, setOrden] = useState('');
  const [equipoFiltro, setEquipoFiltro] = useState('');
  const [talleSeleccionado, setTalleSeleccionado] = useState({});

  // 🔹 Cargar usuario guardado (por Google) al iniciar
useEffect(() => {
  const u = localStorage.getItem("usuario");
  if (u) setUsuario(JSON.parse(u));
}, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    cargarCamisetas();
    cargarFavoritos();

    

    const handleStockUpdate = () => {
      cargarCamisetas();
    };

    window.addEventListener('stockActualizado', handleStockUpdate);

    return () => {
      window.removeEventListener('stockActualizado', handleStockUpdate);
    };
  }, []);

  useEffect(() => {
  if (token) {
    cargarFavoritos();
  }
}, [token]);


  const cargarCamisetas = async () => {
    try {
      const res = await fetch('http://localhost:3001/camisetas');
      const data = await res.json();
      setCamisetas(data);
    } catch (error) {
      console.error('Error al cargar camisetas:', error);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAuthChange = (e, tipo) => {
    const { name, value } = e.target;
    if (tipo === 'registro') setRegistro(prev => ({ ...prev, [name]: value }));
    else setLogin(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:3001/camisetas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          precio: parseFloat(formData.precio),
          stock: parseInt(formData.stock),
          talles: formData.talles.split(',').map(t => t.trim())
        })
      });

      const nueva = await res.json();
      setCamisetas(prev => [...prev, nueva]);
      setFormData({ nombre: '', equipo: '', precio: '', imagen: '', stock: '', talles: '' });
    } catch (error) {
      console.error('Error al agregar camiseta:', error);
    }
  };

  const handleRegistro = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:3001/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registro)
      });
      const data = await res.json();
      alert(data.mensaje);
      setRegistro({ nombre: '', email: '', password: '' });
    } catch (err) {
      toast.error('❌ Error al registrar usuario');
    }
  };

  const handleLogin = async (e) => {
  e.preventDefault();
  try {
    const res = await fetch('http://localhost:3001/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(login)
    });
    const data = await res.json();

    if (data.token) {
  setUsuario({ nombre: data.nombre, rol: data.rol, foto: data.foto });
  setToken(data.token);
  localStorage.setItem("token", data.token);
  toast.success("✅ Inicio de sesión exitoso");
  setLogin({ email: "", password: "" });
  await cargarFavoritos();
    } else {
      toast.error(data.mensaje || 'Credenciales incorrectas');
    }
  } catch (err) {
    toast.error('❌ Error al iniciar sesión');
  }
};

const iniciarConGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const idToken = await result.user.getIdToken();

    // Enviar token de Firebase al backend para recibir el JWT válido
    const res = await axios.post("http://localhost:3001/auth/google-login", { token: idToken });
    const data = res.data;

    // Guardar token del backend y usuario
    localStorage.setItem("token", data.token);
    localStorage.setItem("usuario", JSON.stringify(data.usuario));

    setUsuario(data.usuario);
    toast.success(`✅ Bienvenido ${data.usuario.nombre}`);
  } catch (error) {
    console.error("Error al iniciar sesión con Google:", error);
    toast.error("❌ Error al iniciar con Google");
  }
};


  const cerrarSesion = () => {
  setUsuario(null);
  setToken('');
  setFavoritos([]);
  localStorage.removeItem('token');
  localStorage.removeItem('usuario'); // 🔹 limpiar usuario de Google
};
  const valorarCamiseta = async (id, estrellas) => {
    try {
      const res = await fetch(`http://localhost:3001/camisetas/${id}/valorar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ estrellas })
      });

      if (res.ok) {
        cargarCamisetas();
      } else {
        alert('No se pudo valorar');
      }
    } catch (err) {
      console.error(err);
      alert('Error al enviar valoración');
    }
  };

  const agregarAlCarrito = async (id) => {
    const talle = talleSeleccionado[id];
    if (!talle) {
      toast.error('⚠️ Debés seleccionar un talle');
      return;
    }

    try {
      const res = await fetch(`http://localhost:3001/carrito/agregar/${id}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ talle: talleSeleccionado[id] })
      });

      const data = await res.json();

      if (res.ok) {
        toast.success('🛒 Camiseta agregada al carrito');
      } else {
        alert(`⚠️ ${data.mensaje}`);
      }
    } catch (err) {
      alert('⚠️ Debes iniciar sesión');
    }
  };

  const eliminarCamiseta = async (id) => {
    const confirmado = window.confirm('¿Estás seguro de eliminar esta camiseta?');
    if (!confirmado) return;

    try {
      const res = await fetch(`http://localhost:3001/camisetas/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        alert('Camiseta eliminada correctamente');
        setCamisetas(prev => prev.filter(c => c._id !== id));
      } else {
        const data = await res.json();
        alert(data.mensaje || 'No se pudo eliminar la camiseta');
      }
    } catch (err) {
      console.error(err);
      alert('Error al eliminar la camiseta');
    }
  };

  // 📥 Cargar favoritos
const cargarFavoritos = async () => {
  if (!token) return;
  try {
    const res = await fetch("http://localhost:3001/favoritos", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) setFavoritos(data.map(f => f._id));
  } catch (err) {
    console.error("Error al cargar favoritos:", err);
  }
};

// ⭐ Alternar favorito
const toggleFavorito = async (camisetaId) => {
  try {
    // 🛑 Si no hay token (no hay sesión iniciada)
    if (!token) {
      toast.error("⚠️ Debes iniciar sesión para agregar favoritos");
      return;
    }

    const res = await fetch(`http://localhost:3001/favoritos/${camisetaId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await res.json();

    if (res.ok) {
      // Verificamos si la camiseta ya estaba en favoritos
      const estabaEnFavoritos = favoritos.includes(camisetaId);
      setFavoritos(data.favoritos);

      if (estabaEnFavoritos) {
        toast.info("❌ Camiseta eliminada de favoritos");
      } else {
        toast.success("⭐ Camiseta agregada a favoritos");
      }
    } else {
      toast.error(data.mensaje || "Error al actualizar favoritos");
    }
  } catch (error) {
    console.error("❌ Error general en toggleFavorito:", error);
    toast.error("Error al comunicarse con el servidor");
  }
};

function WhatsAppWrapper() {
  const location = useLocation();

  const ocultarEn = [
    "/login",
    "/registro",
    "/perfil",
    "/admin",
    "/forgot-password",
  ];

  const esReset = location.pathname.startsWith("/reset-password");

  if (!ocultarEn.includes(location.pathname) && !esReset) {
    return <WhatsAppButton />;
  }
  return null;
}

  return (
    <Router>
      <div className="landing-page">
        <header className="header">
          <Link to="/" className="logo-link">
            <img src="/logo.png" alt="Albigol" className="logo-img" />
          </Link>
          <nav className="nav">
            <Link to="/">Inicio</Link>
            {usuario && <Link to="/carrito">🛒 Carrito</Link>}
            {usuario && <Link to="/favoritos">⭐ Favoritos</Link>}
            {usuario && <Link to="/historial">🧾 Historial</Link>}
            {usuario?.rol === 'admin' && <Link to="/admin">⚙️ Admin</Link>}
            {usuario && (
  <Link to="/perfil" className="perfil-link" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
    {usuario.foto && (
      <img
        src={usuario.foto}
        alt="Foto de perfil"
        style={{
          width: "35px",
          height: "35px",
          borderRadius: "50%",
          objectFit: "cover",
          border: "2px solid #00BFFF"
        }}
      />
    )}
    <span style={{ color: 'white', fontWeight: 'bold' }}>{usuario.nombre}</span>
  </Link>
)}
            <Link to="/contacto">📨 Contacto</Link>
          </nav>
        </header>

        <section className="banner-bienvenida">
          <div className="banner-contenido">
            <h2>⚽ Bienvenido a ALBIGOL</h2>
            <p>Tu tienda de camisetas futboleras con alma celeste y blanca 🇦🇷</p>
          </div>
        </section>

      <WhatsAppWrapper />


        <main className="main-content">
          <Routes>
            <Route path="/favoritos" element={
  <div className="galeria">
    {camisetas.filter(cam => favoritos.includes(cam._id)).map(cam => (
      <div key={cam._id} className="tarjeta">
        <img src={cam.imagen} alt={cam.nombre} />
        <h3>{cam.nombre}</h3>
        <p><strong>Equipo:</strong> {cam.equipo}</p>
        <p><strong>Precio:</strong> ${cam.precio}</p>
      </div>
    ))}
  </div>
} />
            <Route path="/contacto" element={<Contacto />} />
            <Route path="/" element={
              <>
                {usuario ? (
                  <div style={{ marginBottom: '1rem' }}>
                    <p>👋 Bienvenido, <strong>{usuario.nombre}</strong></p>
                    <button className="btn-cerrar-sesion" onClick={cerrarSesion}>Cerrar sesión</button>
                  </div>
                ) : (
                  <>
                    {/* Registro */}
                    <form onSubmit={handleRegistro} className="formulario auth-form">
                      <h2>Registro</h2>
                      <input type="text" name="nombre" placeholder="Nombre" value={registro.nombre} onChange={(e) => handleAuthChange(e, 'registro')} required />
                      <input type="email" name="email" placeholder="Email" value={registro.email} onChange={(e) => handleAuthChange(e, 'registro')} required />
                      <input type="password" name="password" placeholder="Contraseña" value={registro.password} onChange={(e) => handleAuthChange(e, 'registro')} required />
                      <button type="submit">Registrarse</button>
                    </form>

                    {/* Login */}
                    <form onSubmit={handleLogin} className="formulario auth-form">
                      <h2>Login</h2>
                      <input type="email" name="email" placeholder="Email" value={login.email} onChange={(e) => handleAuthChange(e, 'login')} required />
                      <input type="password" name="password" placeholder="Contraseña" value={login.password} onChange={(e) => handleAuthChange(e, 'login')} required />
                      <button type="submit">Iniciar sesión</button>
                      <p>
  <a href="/forgot-password" style={{ color: "#1e90ff" }}>
    ¿Olvidaste tu contraseña?
  </a>
</p>
                    </form>
                  </>
                )}

                {!usuario && (
  <button className="google-btn" onClick={iniciarConGoogle}>
    <img
      src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
      alt="Google"
      style={{ width: "20px", marginRight: "8px" }}
    />
    Iniciar sesión con Google
  </button>
)}

                {usuario && (
                  <form onSubmit={handleSubmit} className="formulario">
                    <input type="text" name="nombre" placeholder="Nombre" value={formData.nombre} onChange={handleChange} required />
                    <input type="text" name="equipo" placeholder="Equipo" value={formData.equipo} onChange={handleChange} required />
                    <input type="number" name="precio" placeholder="Precio" value={formData.precio} onChange={handleChange} required />
                    <input type="text" name="imagen" placeholder="URL Imagen" value={formData.imagen} onChange={handleChange} required />
                    <input type="number" name="stock" placeholder="Stock" value={formData.stock} onChange={handleChange} required />
                    <input type="text" name="talles" placeholder="Talles (separados por coma, ej: S,M,L)" value={formData.talles} onChange={handleChange} />
                    <button type="submit">Agregar Camiseta</button>
                  </form>
                )}

                {/* Buscador y filtros */}
                <input
                  type="text"
                  placeholder="🔍 Buscar camisetas por nombre o equipo"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    marginBottom: '1rem',
                    border: '1px solid #ccc',
                    borderRadius: '8px'
                  }}
                />

                <select
                  value={orden}
                  onChange={(e) => setOrden(e.target.value)}
                  style={{
                    padding: '10px',
                    marginBottom: '1rem',
                    border: '1px solid #ccc',
                    borderRadius: '8px',
                    marginLeft: '0.5rem'
                  }}
                >
                  <option value="">Ordenar por...</option>
                  <option value="precio_asc">Precio (menor a mayor)</option>
                  <option value="precio_desc">Precio (mayor a menor)</option>
                  <option value="estrellas">Más valoradas</option>
                </select>

                <select
                  value={equipoFiltro}
                  onChange={(e) => setEquipoFiltro(e.target.value)}
                  style={{
                    padding: '10px',
                    marginBottom: '1rem',
                    border: '1px solid #ccc',
                    borderRadius: '8px',
                    marginLeft: '0.5rem'
                  }}
                >
                  <option value="">Filtrar por equipo</option>
                  {[...new Set(camisetas.map(c => c.equipo))].map((equipo, i) => (
                    <option key={i} value={equipo}>{equipo}</option>
                  ))}
                </select>

                <div className="galeria">
                  {camisetas
                    .filter(cam =>
                      (cam.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                        cam.equipo.toLowerCase().includes(busqueda.toLowerCase())) &&
                      (equipoFiltro === '' || cam.equipo === equipoFiltro)
                    )
                    .sort((a, b) => {
                      if (orden === 'precio_asc') return a.precio - b.precio;
                      if (orden === 'precio_desc') return b.precio - a.precio;
                      if (orden === 'estrellas') return (b.promedioEstrellas || 0) - (a.promedioEstrellas || 0);
                      return 0;
                    })
                    .map((cam, i) => (
                      <div key={i} className="tarjeta" style={{ position: "relative" }}>
 {token && (
  <button
    type="button"
    className={`estrella-favorito ${favoritos.includes(cam._id) ? "activo" : ""}`}
    onClick={(e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleFavorito(cam._id);
    }}
  >
    ⭐
  </button>
)}


  <img src={cam.imagen} alt={cam.nombre} />
  <Link to={`/camiseta/${cam._id}`}>
    <h3 style={{ cursor: 'pointer', color: '#00BFFF', textDecoration: 'underline' }}>
      {cam.nombre}
    </h3>
  </Link>
  <p><strong>Equipo:</strong> {cam.equipo}</p>
  <p><strong>Precio:</strong> ${cam.precio}</p>

                        <div>
                          {[...Array(5)].map((_, j) => (
                            <FaStar
                              key={j}
                              color={j < Math.round(cam.promedioEstrellas) ? '#f5c518' : '#ccc'}
                            />
                          ))}
                          <span style={{ marginLeft: '5px' }}>
                            {(cam.promedioEstrellas || 0).toFixed(1)} / 5
                          </span>
                        </div>

                        {usuario && (
                          <>
                            <div style={{ marginTop: '0.5rem' }}>
                              {[...Array(5)].map((_, j) => (
                                <FaStar
                                  key={j}
                                  color="#f5c518"
                                  style={{ cursor: 'pointer' }}
                                  onClick={() => valorarCamiseta(cam._id, j + 1)}
                                />
                              ))}
                              <small style={{ display: 'block' }}>Tu voto</small>
                            </div>

                            <p><strong>Stock:</strong> {cam.stock}</p>

                            <label>
                              Talle:
                              <select
                                onChange={(e) => setTalleSeleccionado(prev => ({
                                  ...prev,
                                  [cam._id]: e.target.value
                                }))}
                              >
                                <option value="">Seleccionar talle</option>
                                {cam.talles.map((t, i) => (
                                  <option key={i} value={t}>{t}</option>
                                ))}
                              </select>
                            </label>

                            {cam.stock > 0 ? (
                              <button
                                onClick={() => agregarAlCarrito(cam._id)}
                                style={{ marginTop: '0.5rem' }}
                              >
                                🛒 Agregar al carrito
                              </button>
                            ) : (
                              <p style={{ color: 'red', marginTop: '0.5rem' }}>⚠️ Sin stock</p>
                            )}

                            {usuario?.rol === 'admin' && (
                              <button
                                onClick={() => eliminarCamiseta(cam._id)}
                                style={{
                                  marginTop: '0.5rem',
                                  backgroundColor: '#dc3545',
                                  color: '#fff',
                                  padding: '8px',
                                  border: 'none',
                                  borderRadius: '6px',
                                  cursor: 'pointer'
                                }}
                              >
                                🗑️ Eliminar
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                </div>
              </>
            } />
            <Route path="/camiseta/:id" element={<DetalleCamiseta />} />
            <Route path="/carrito" element={<Carrito />} />
            <Route path="/perfil" element={<Perfil usuario={usuario} setUsuario={setUsuario} />} />
            <Route path="/historial" element={<Historial />} />
            {usuario?.rol === 'admin' && <Route path="/admin" element={<AdminPanel recargar={cargarCamisetas} />} />}
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/admin/cupones" element={<AdminCupones />} />
          </Routes>
        </main>

        <footer className="footer">
          <p>&copy; 2025 La Pasión Futbolera. Todos los derechos reservados.</p>
        </footer>
      </div>
      <ToastContainer position="bottom-right" autoClose={3000} />
    </Router>
  );
}

export default App;
