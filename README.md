# Garabatos

Aplicación de dibujo para tabletas, con las mismas funciones y dos temas: **Gatos** (`#gatos`) y **Misión** (`#mision`).
No necesita compilación: abra `docs/index.html` o publique la carpeta `docs/` tal cual.

En `docs/`:

- `temas.js`: lo que cambia de un tema a otro (nombres, stickers, láminas, ideas). Los colores de la interfaz están al inicio de `estilos.css`.
- `motor.js`: cada hoja es una lista de trazos vectoriales; al cambiar de tamaño se vuelven a dibujar, también los difuminos.
- `app.js`: pantallas, herramientas y cuaderno. Los dibujos y las fotos se guardan solo en el aparato (IndexedDB).

## Tabletas

- `npm ci && npm run sync` copia la app a los proyectos nativos (Capacitor 8).
- Android: `cd android && GARABATOS_CLAVE=/ruta/clave.properties ./gradlew assembleRelease`. La clave de firma no está en el repositorio; sin la misma clave, la tableta no acepta la actualización.
- iPad: abrir `ios/App/App.xcodeproj` en Xcode, escoger el equipo de firma y archivar.

## Prueba

`node pruebas/prueba.js` recorre todas las funciones en los dos temas (necesita Playwright).

`node pruebas/android.js` instala el APK en un emulador de Android encendido y lo usa con lápiz y toques del sistema. GitHub lo corre en cada pull request.

`node pruebas/nube.js` prueba la copia en Google Drive contra un Drive de mentira.

## Google Drive

`docs/nube.js` copia cada hoja en la carpeta Garabatos de la cuenta conectada: un PNG para verla y un archivo para editarla. Usa solo el permiso `drive.file`. El botón aparece cuando la app está registrada en Google Cloud:

1. Crear un proyecto y activar Google Drive API.
2. Publicar la pantalla de consentimiento como externa y en producción. En modo de prueba, el permiso vence a los siete días.
3. Crear un cliente de Android con el paquete `com.elperezosodigital.garabatos` y la huella SHA-1 de la clave de firma, y poner `android: true` en `REGISTRO`.
4. Crear un cliente de iOS con el mismo identificador y poner su ID en `REGISTRO.ios`.
