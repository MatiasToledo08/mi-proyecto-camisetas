import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';


function DetalleCamiseta() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [camiseta, setCamiseta] = useState(null);
  const [talleSeleccionado, setTalleSeleccionado] = useState('');
  const usuario = localStorage.getItem('usuario');
  console.log('Usuario en detalle:', usuario); // 👈 agregá esta línea

  useEffect(() => {
    fetch(`http://localhost:3001/camisetas/${id}`)
      .then(res => res.json())
      .then(data => setCamiseta(data))
      .catch(err => console.error('Error al cargar la camiseta:', err));
  }, [id]);

  if (!camiseta) {
    return <p>Cargando camiseta...</p>;
  }

const agregarAlCarrito = () => {
  if (!usuario) {
    toast.warning('⚠️ Tenés que iniciar sesión para comprar');
    return;
  }

  if (!talleSeleccionado) {
    toast.error('⚠️ Por favor, seleccioná un talle');
    return;
  }

  fetch(`http://localhost:3001/carrito/agregar/${camiseta._id}`, {
    method: 'POST',
    headers: {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer ' + localStorage.getItem('token')
},
    body: JSON.stringify({ talle: talleSeleccionado }),
  })
    .then(res => {
      if (!res.ok) throw new Error('Error al agregar al carrito');
      return res.json();
    })
    .then(data => {
      console.log('✅ Producto agregado:', data);
      toast.success('✅ Camiseta agregada al carrito');
    })
    .catch(err => {
      console.error('Error:', err);
      toast.error('❌ Error al agregar al carrito');
    });
};

  return (
  <div className="detalle-camiseta">
    <h2>{camiseta.nombre}</h2>
    <img src={camiseta.imagen} alt={camiseta.nombre} />
    <p><strong>Equipo:</strong> {camiseta.equipo}</p>
    <p><strong>Precio:</strong> ${camiseta.precio}</p>
    <p><strong>Stock:</strong> {camiseta.stock}</p>
    <p><strong>Talles disponibles:</strong> {camiseta.talles.join(', ')}</p>

    {/* Mostrar selector y botón solo si hay usuario */}
    {usuario && (
      <>
        <label>
          Talle:
          <select
            value={talleSeleccionado}
            onChange={(e) => setTalleSeleccionado(e.target.value)}
          >
            <option value="">Seleccionar talle</option>
            {camiseta.talles.map((talle, i) => (
              <option key={i} value={talle}>{talle}</option>
            ))}
          </select>
        </label>

        <button
          className="agregar-btn"
          onClick={() => agregarAlCarrito(camiseta._id)}
          disabled={!talleSeleccionado}
        >
          🛒 Agregar al carrito
        </button>
      </>
    )}

    <button className="volver-btn" onClick={() => navigate('/')}>
      ⬅️ Volver al inicio
    </button>
  </div>
);
}

export default DetalleCamiseta;
