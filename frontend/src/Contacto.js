import React, { useState } from 'react';
import emailjs from 'emailjs-com';

function Contacto() {
  const [enviado, setEnviado] = useState(false);

  const manejarEnvio = (e) => {
    e.preventDefault();

    emailjs.sendForm(
      'service_9f8rggj',     // Reemplazá esto
      'template_7lhd60f',    // Reemplazá esto
      e.target,
      'lILFZied2JIRlOTqV'      // Reemplazá esto
    )
    .then(() => {
      setEnviado(true);
    })
    .catch((error) => {
      console.error('Error al enviar el mensaje:', error);
      alert('❌ Hubo un error al enviar tu mensaje.');
    });
  };

  return (
    <div className="contacto-container">
      <h2>📬 Contactanos</h2>
      {enviado ? (
        <p className="mensaje-exito">✅ ¡Gracias por tu mensaje! Te responderemos pronto.</p>
      ) : (
        <>
          <p>¿Tenés dudas, sugerencias o querés contactarnos? Completá el siguiente formulario:</p>
          <form className="contacto-form" onSubmit={manejarEnvio}>
            <label>
              Nombre:
              <input type="text" name="nombre" required />
            </label>
            <label>
              Correo electrónico:
              <input type="email" name="email" required />
            </label>
            <label>
              Mensaje:
              <textarea name="mensaje" rows="4" required></textarea>
            </label>
            <button type="submit">Enviar mensaje</button>
          </form>
        </>
      )}
    </div>
  );
}

export default Contacto;
