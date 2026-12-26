# Revisiones de diseño y seguridad

Estado de cada revisión y lo que queda por hacer. Se actualiza con cada cambio que resuelva un punto.

## 2026-12-26 · Seguridad · corregido, falta activar la dirección nueva
Versión revisada: `4fe9854`, la publicada. Incluye el código, los permisos de la base de datos y los de las fotos.

### Crítico o alto
- Nada encontrado. Las 11 tablas y las fotos solo aceptan la cuenta autorizada, las fotos son privadas y no hay claves secretas en el código.

### Medio
- [ ] (Publicada en https://alevin-d.vercel.app; falta autorizarla en las Redirect URLs de Supabase, cambiar el enlace de la home y redirigir la dirección antigua.) La app comparte dirección (`andalar10.github.io`) con otros proyectos, así que comparten también el almacén del navegador donde está la sesión. Conviene darle una dirección propia.
- [x] Sin política de contenido (CSP) ni protección para que otra web la incruste. GitHub Pages no permite añadir esas cabeceras.
- [x] Nombres y alias de jugadores, tipos y motivos se escriben en pantalla sin limpiar en varias vistas (`nombreConAlias`, `opcionesTiposJugador` y otras). Hoy solo puede escribirlos la cuenta autorizada.
- [x] jsPDF 2.5.1 tiene fallos conocidos; la app solo usa `addImage`. Actualizar a 4.2.1.

### Endurecimiento
- [x] Quitar el acceso con contraseña y «Crear cuenta»: la cuenta autorizada entra con Google, y el aviso de esa pantalla recomienda desactivar la confirmación de correo.
- [x] Exigir en la base de datos que la sesión venga de Google.
- [x] Limitar tamaño y tipo de los archivos que se suben.
- [x] Al eliminar un partido, borrar también sus imágenes y su PDF.
- [x] Quitar a los visitantes sin sesión los permisos de tabla que no usan.

### Hecho el 2026-12-26
- [x] Librerías servidas desde la propia app, con versión fija, y PDF que no pueden ejecutar código.

### Riesgo que queda
- La política de contenido admite el código escrito dentro de `index.html` (`unsafe-inline`), porque la app es un solo archivo. Limita con qué servidores se puede conectar, pero no impediría por sí sola ejecutar código inyectado; de eso protege la limpieza de textos.
- Mientras siga publicada la copia de `andalar10.github.io/alevin-d/`, quien entre por ella sigue compartiendo dirección con otros proyectos.

## 2026-12-22 · Diseño (UX) · hecho
- [x] Rediseño para móvil, tablet, ordenador y TV (ver `CHANGELOG.md`).
