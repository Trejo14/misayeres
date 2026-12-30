import { useEffect, useRef, useState } from 'react';

// En el marco del hero muestra la foto normal. 12 segundos antes de la
// medianoche cambia al video de las 12 uvas (sincronizado con el reloj) y a
// las 12:00 pone el video de "Feliz Año Nuevo" con la canción.
// Para probar: agrega ?simular=30 a la URL y la "medianoche" llega en 30 s.

const CUENTA = 12; // segundos, una uva por segundo
const PREPARAR = 10 * 60; // carga los videos 10 min antes

const SIM = (() => {
  try {
    const n = Number(new URLSearchParams(window.location.search).get('simular'));
    return n > 0 ? Date.now() + n * 1000 : null;
  } catch {
    return null;
  }
})();

function medianoche(ahora) {
  if (SIM) return SIM;
  const d = new Date(ahora);
  return new Date(d.getFullYear() + 1, 0, 1, 0, 0, 0).getTime();
}

function estado(ahora) {
  const d = new Date(ahora);
  const esPrimero = !SIM && d.getMonth() === 0 && d.getDate() === 1;
  if (esPrimero || (SIM && ahora >= SIM)) return { fase: 'feliz', faltan: 0 };
  const faltan = (medianoche(ahora) - ahora) / 1000;
  return { fase: faltan <= CUENTA ? 'uvas' : 'foto', faltan };
}

const dos = (n) => String(n).padStart(2, '0');

// La cuenta grande se muestra en diciembre (o al simular); el resto del año, la foto.
function mostrarCuenta() {
  return Boolean(SIM) || new Date().getMonth() === 11;
}

function Cuenta({ faltan }) {
  const s = Math.max(0, Math.ceil(faltan));
  const anio = SIM ? new Date().getFullYear() + 1 : new Date(medianoche(Date.now())).getFullYear();
  const partes = [
    [Math.floor(s / 86400), 'días'],
    [dos(Math.floor(s / 3600) % 24), 'horas'],
    [dos(Math.floor(s / 60) % 60), 'min'],
    [dos(s % 60), 'seg'],
  ];
  const ultimo = s <= 60;
  return (
    <div className="anio-nuevo-cuenta" role="timer" aria-label={`Faltan ${s} segundos para ${anio}`}>
      <span className="anio-nuevo-cuenta-titulo">Faltan para {anio}</span>
      {ultimo ? (
        <strong className="anio-nuevo-cuenta-ultimo">{s}</strong>
      ) : (
        <div className="anio-nuevo-cuenta-valores">
          {partes.map(([v, et]) => (
            <span key={et} className="anio-nuevo-cuenta-item">
              <strong>{v}</strong>
              <small>{et}</small>
            </span>
          ))}
        </div>
      )}
      <span className="anio-nuevo-cuenta-sub">
        {ultimo ? '¡Ten listas tus 12 uvas!' : 'Prepara tus 12 uvas · Mis Ayeres'}
      </span>
    </div>
  );
}

export default function VideoAnioNuevo({ children }) {
  const [e, setE] = useState(() => estado(Date.now()));
  const [vivo, setVivo] = useState(false); // estaba en la página cuando empezó la cuenta
  const [sinSonido, setSinSonido] = useState(false);
  const [activado, setActivado] = useState(false);
  const uvas = useRef(null);
  const feliz = useRef(null);

  useEffect(() => {
    const id = setInterval(() => {
      setE((prev) => {
        const sig = estado(Date.now());
        if (prev.fase === 'foto' && sig.fase !== 'foto') setVivo(true);
        return sig;
      });
    }, 200);
    return () => clearInterval(id);
  }, []);

  const reproducir = async (v, conSonido) => {
    if (!v) return;
    v.muted = !conSonido;
    try {
      await v.play();
      setSinSonido(v.muted);
    } catch {
      // El navegador no deja sonar sin que la persona haya tocado la página.
      v.muted = true;
      setSinSonido(true);
      try { await v.play(); } catch { /* sin reproducción */ }
    }
  };

  useEffect(() => {
    if (e.fase === 'uvas') {
      const v = uvas.current;
      if (v) {
        v.currentTime = Math.max(0, Math.min(CUENTA - 0.05, CUENTA - e.faltan));
        reproducir(v, true);
      }
    } else if (e.fase === 'feliz') {
      if (uvas.current) uvas.current.pause();
      const v = feliz.current;
      if (v) {
        v.loop = false;
        v.currentTime = 0;
        reproducir(v, vivo || activado);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e.fase]);

  // Un toque antes de medianoche desbloquea el sonido en todos los navegadores.
  const activarSonido = async () => {
    setActivado(true);
    for (const v of [uvas.current, feliz.current]) {
      if (!v) continue;
      const enUso = !v.paused;
      v.muted = false;
      if (!enUso) {
        try { await v.play(); v.pause(); v.currentTime = 0; } catch { /* nada */ }
      }
    }
    if (e.fase === 'uvas' && uvas.current) {
      uvas.current.muted = false;
      uvas.current.play().catch(() => {});
    }
    if (e.fase === 'feliz' && feliz.current) {
      feliz.current.muted = false;
      feliz.current.play().catch(() => {});
    }
    setSinSonido(false);
  };

  const alTerminarFeliz = () => {
    const v = feliz.current;
    if (!v) return;
    v.muted = true;
    v.loop = true;
    v.play().catch(() => {});
    setSinSonido(false);
  };

  const cerca = e.fase !== 'foto' || e.faltan <= PREPARAR;

  return (
    <>
      <figure className="home-hero-frame">
        {e.fase === 'foto' && (
          <>
            {children}
            {mostrarCuenta() && <Cuenta faltan={e.faltan} />}
          </>
        )}
        {cerca && (
          <>
            <video
              ref={uvas}
              src="/ano-nuevo/uvas-cuenta.mp4"
              playsInline
              preload="auto"
              aria-label="Cuenta regresiva de las 12 uvas"
              style={{ display: e.fase === 'uvas' ? 'block' : 'none' }}
            />
            <video
              ref={feliz}
              src="/ano-nuevo/feliz-2027.mp4"
              playsInline
              preload="auto"
              onEnded={alTerminarFeliz}
              aria-label="Feliz Año Nuevo 2027"
              style={{ display: e.fase === 'feliz' ? 'block' : 'none' }}
            />
          </>
        )}
        {e.fase !== 'foto' && sinSonido && (
          <button type="button" className="anio-nuevo-sonido" onClick={activarSonido}>
            🔊 Activar sonido
          </button>
        )}
      </figure>
      {e.fase === 'foto' && cerca && !activado && (
        <button type="button" className="anio-nuevo-aviso" onClick={activarSonido}>
          🔊 Toca aquí para escuchar las campanadas de las uvas
        </button>
      )}
    </>
  );
}
