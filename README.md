# Garabatos

Aplicación de dibujo para tabletas, con las mismas funciones y dos temas: **Gatos** (`#gatos`) y **Misión** (`#mision`).
No necesita compilación: abra `index.html` o publique la carpeta tal cual.

- `temas.js`: lo que cambia de un tema a otro (nombres, stickers, láminas, ideas). Los colores de la interfaz están al inicio de `estilos.css`.
- `motor.js`: cada hoja es una lista de trazos vectoriales; al cambiar de tamaño se vuelven a dibujar, también los difuminos.
- `app.js`: pantallas, herramientas y cuaderno. Los dibujos y las fotos se guardan solo en el aparato (IndexedDB).
- Prueba: `node pruebas/prueba.js` (necesita Playwright).
