# Revisiones de diseño y seguridad

Estado de cada revisión y lo que queda por hacer. Se actualiza con cada cambio que resuelva un punto.

## 2026-12-26 · Seguridad · diagnóstico completo, correcciones pendientes
Versión revisada: `4fe9854`, la publicada. Incluye el código, los permisos de la base de datos y los de las fotos.

### Crítico o alto
- Nada encontrado. Las 11 tablas y las fotos solo aceptan la cuenta autorizada, las fotos son privadas y no hay claves secretas en el código.

### Medio
- [ ] La app comparte dirección (`andalar10.github.io`) con otros proyectos, así que comparten también el almacén del navegador donde está la sesión. Conviene darle una dirección propia.
- [ ] Sin política de contenido (CSP) ni protección para que otra web la incruste. GitHub Pages no permite añadir esas cabeceras.
- [ ] Nombres y alias de jugadores, tipos y motivos se escriben en pantalla sin limpiar en varias vistas (`nombreConAlias`, `opcionesTiposJugador` y otras). Hoy solo puede escribirlos la cuenta autorizada.
- [ ] jsPDF 2.5.1 tiene fallos conocidos; la app solo usa `addImage`. Actualizar a 4.2.1.

### Endurecimiento
- [ ] Quitar el acceso con contraseña y «Crear cuenta»: la cuenta autorizada entra con Google, y el aviso de esa pantalla recomienda desactivar la confirmación de correo.
- [ ] Exigir en la base de datos que la sesión venga de Google.
- [ ] Limitar tamaño y tipo de los archivos que se suben.
- [ ] Al eliminar un partido, borrar también sus imágenes y su PDF.
- [ ] Quitar a los visitantes sin sesión los permisos de tabla que no usan.

### Hecho el 2026-12-26
- [x] Librerías servidas desde la propia app, con versión fija, y PDF que no pueden ejecutar código.

## 2026-12-22 · Diseño (UX) · hecho
- [x] Rediseño para móvil, tablet, ordenador y TV (ver `CHANGELOG.md`).
