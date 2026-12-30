# HULA Bus

App para compartir coche entre compañeros que van de A Coruña a Lugo. Cada uno marca su semana, la app reparte quién conduce y quién va con quién, y lleva la cuenta para que todos conduzcan parecido.

Es una web que se instala en el móvil. No necesita compilar nada: se publica tal cual en GitHub Pages. Los datos no están aquí, sino en un servidor propio con contraseña.

## Las reglas
- Cada trayecto de acompañante suma 1 y cada trayecto con el coche propio resta 1, aunque se vaya solo. Venir de otro sitio o irse a otro no cuenta.
- Al repartir se usan los menos coches posibles, con plaza para todos, y conduce quien tiene el número más alto.
- Quien sube con su coche vuelve con él, salvo que diga que lo deja en Lugo.
- Si el coche sale de O Burgo o vuelve solo hasta allí, la persona de Coruña con el número más alto baja el suyo y acerca a los demás.
- Cualquiera del grupo puede rellenar, repartir y corregir. Queda apuntado quién hizo cada cambio.

- En cada coche se puede poner la hora, si va por naiss o TRIBBU y el enlace del viaje, para que los demás se unan con un toque. La app no crea viajes ni mueve dinero.

## Archivos
| Archivo | Qué hace |
|---|---|
| `js/config.js` | Dirección del servidor. Vacía, la app va en modo de prueba |
| `js/motor.js` | El reparto de coches |
| `js/nucleo.js` | Los datos y sus comprobaciones. El servidor usa una copia, `coche-nucleo.js` |
| `js/ejemplo.js` | Grupo inventado para el modo de prueba |
| `js/app.js`, `js/datos.js`, `js/imagen.js` | Pantallas, conexión e imagen para WhatsApp |

No subas nunca aquí la contraseña del grupo ni el archivo con los datos reales.

## Licencia
AGPL-3.0-or-later. © 2026 Javier Casas Nebra. Proyecto personal, sin relación con el SERGAS ni con el HULA. Tipografía Overpass, licencia SIL OFL 1.1.
