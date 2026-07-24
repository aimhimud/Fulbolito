# ⚽ FULBOLITO · El Ídolo

**Hacé tu carrera del potrero a la gloria.** Un juego de carrera futbolera pensado para el celular: arrancás a los 16 en la Primera Nacional argentina y decidís todo — contratos, clásicos, entrevistas, compras, química con tus socios — hasta colgar los botines y medir tu lugar en la historia.

Inspirado en el espíritu de los juegos de carrera de 5 minutos, pero más profundo: más equipos, más decisiones, más eventos, minijuegos de verdad y contenido dorado raro.

## 🎮 Qué tiene

- **Carrera completa (16 → 40 años)**: temporadas con pretemporada, tramos de torneo, clásicos jugables, finales, mercado de pases, premios y balance anual.
- **10 ligas con clubes nombrados**: Primera Nacional y Liga Profesional argentina, Brasileirão, ligas sudamericanas, España, Inglaterra, Italia, Alemania, Francia, Portugal/Países Bajos y ligas destino (MLS, Arabia, México).
- **Todas las copas de todas las divisiones**: Copa Argentina, Libertadores, Champions, Copa del Rey, FA Cup, Mundial de Clubes y más — cada una con su peso en tu legado.
- **6 minijuegos en canvas**: penal (mira + potencia), tiro libre con comba, mano a mano, cabezazo, atajadas para arqueros y tanda de penales.
- **Selección nacional**: convocatoria, **Copa América** y **Mundial** jugables ronda a ronda.
- **Gala del Balón de Oro**: si tu temporada es histórica, revivís tus mejores momentos en la gala para ganarte los votos.
- **Decisiones Doradas** ⭐: eventos rarísimos de alto impacto, con estética propia.
- **Tienda**: rendimiento (entrenador, nutricionista, psicólogo…), estilo de vida (la casa para tu vieja, la quinta con parrilla…), inversiones con riesgo y **Potenciadores Dorados** que rotan.
- **26 cartas coleccionables** (comunes, raras y doradas) que dan mejoras permanentes.
- **Química y conexiones**: tus socios en la cancha suben de nivel jugando juntos y te dan bonus.
- **Entrevistas con tiempo límite**: lo que declarás mueve prensa, hinchada, DT y vestuario.
- **Eventos aleatorios** con riesgo real: jodas un jueves, propuestas oscuras, la 10 del club, el frío europeo.
- **Dos modos**: *Mi Carrera* (tu propia suerte) y *Carrera del Día* ☀️ (la misma semilla para todos, gana el que decide mejor).
- **Ranking local de leyendas** y niveles de legado (de *Jugador de culto* a *Leyenda Eterna*).

## 📱 Cómo jugarlo

Es un sitio estático, sin dependencias ni build:

```bash
# opción 1: abrir directo
open index.html

# opción 2: servirlo (recomendado)
python3 -m http.server 8000
# → http://localhost:8000
```

**En el celular**: publicalo con GitHub Pages (Settings → Pages → rama principal, carpeta `/`) y agregalo a tu pantalla de inicio — tiene manifest de PWA y funciona en modo standalone.

## 🧱 Estructura

```
index.html            entrada
css/style.css         sistema visual (potrero nocturno: verde botella, tiza, celeste, oro)
assets/fonts/         Anton + Figtree auto-hospedadas
js/util.js            RNG con semilla, helpers, storage
js/data.js            ligas, clubes, copas, naciones, estrellas
js/content.js         eventos, doradas, entrevistas, tienda, cartas
js/engine.js          motor de carrera y simulación
js/minigames.js       minijuegos en canvas
js/ui.js              pantallas y componentes
js/main.js            arranque
```

Todo el estado se guarda en `localStorage`: podés cerrar y seguir después.

## ⚖️ Nota

Proyecto de fans, sin afiliación con ningún club, liga ni marca. Los nombres de clubes se usan con fines descriptivos; los futbolistas del juego son ficticios.
