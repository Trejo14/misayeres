import { useEffect, useState } from 'react';

// Cuenta regresiva para fin de año (medianoche del 1 de enero, hora local).
function siguienteAnioNuevo(ahora) {
  return new Date(ahora.getFullYear() + 1, 0, 1, 0, 0, 0);
}

function calcular() {
  const ahora = new Date();
  // Durante el 1 de enero se muestra la felicitacion en lugar de reiniciar la cuenta.
  if (ahora.getMonth() === 0 && ahora.getDate() === 1) {
    return { feliz: true, anio: ahora.getFullYear() };
  }
  const meta = siguienteAnioNuevo(ahora);
  const diff = Math.max(0, meta - ahora);
  return {
    feliz: false,
    anio: meta.getFullYear(),
    dias: Math.floor(diff / 86400000),
    horas: Math.floor(diff / 3600000) % 24,
    minutos: Math.floor(diff / 60000) % 60,
    segundos: Math.floor(diff / 1000) % 60,
  };
}

const dos = (n) => String(n).padStart(2, '0');

export default function CuentaRegresiva() {
  const [t, setT] = useState(calcular);

  useEffect(() => {
    const id = setInterval(() => setT(calcular()), 1000);
    return () => clearInterval(id);
  }, []);

  if (t.feliz) {
    return (
      <div className="cuenta-regresiva" role="status">
        <span className="cuenta-regresiva-titulo">¡Feliz Año Nuevo {t.anio}!</span>
      </div>
    );
  }

  const partes = [
    [t.dias, 'días'],
    [dos(t.horas), 'hrs'],
    [dos(t.minutos), 'min'],
    [dos(t.segundos), 'seg'],
  ];

  return (
    <div className="cuenta-regresiva" aria-label={`Faltan ${t.dias} días, ${t.horas} horas y ${t.minutos} minutos para ${t.anio}`}>
      <span className="cuenta-regresiva-titulo">Faltan para {t.anio}</span>
      <div className="cuenta-regresiva-valores" aria-hidden="true">
        {partes.map(([valor, etiqueta]) => (
          <span key={etiqueta} className="cuenta-regresiva-item">
            <strong>{valor}</strong>
            <small>{etiqueta}</small>
          </span>
        ))}
      </div>
    </div>
  );
}
