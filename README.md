# Ciudad Discreta - Juego Educativo

Plataforma web interactiva para el aprendizaje de matemáticas discretas.

## Requisitos Previos

Para ejecutar esta aplicación necesitas tener instalado:

1.  **Node.js**: Entorno de ejecución para JavaScript.
    *   **Versión recomendada**: v18 LTS o superior (v16 mínimo).
    *   Descargar: [nodejs.org](https://nodejs.org/)
2.  **MySQL Server**: Base de datos.
    *   **Versión recomendada**: MySQL 8.0 o MariaDB 10.4+ (incluido en XAMPP).
    *   Puedes usar **XAMPP** (que incluye MySQL/MariaDB y Apache) o instalar MySQL Community Server por separado.
    *   Descargar XAMPP: [apachefriends.org](https://www.apachefriends.org/es/index.html)

## Configuración de la Base de Datos

1.  Inicia tu servidor MySQL (por ejemplo, desde el panel de control de XAMPP).
2.  Crea una base de datos llamada `ciudad_discreta`.
3.  La aplicación creará automáticamente las tablas necesarias al iniciar, pero asegúrate de que la base de datos exista.
4.  La configuración por defecto (en `config/db.config.js`) asume:
    *   Host: `localhost`
    *   Usuario: `root`
    *   Contraseña: (vacía)
    *   Puerto: `3306`

Si tu configuración de MySQL es diferente, edita el archivo `config/db.config.js` con tus credenciales.

## Instalación

1.  Abre una terminal en la carpeta del proyecto.
2.  Instala las dependencias ejecutando:
    ```bash
    npm install
    ```

## Ejecución

Para iniciar el servidor, ejecuta:

```bash
npm run dev
```

Esto iniciará la aplicación en `http://localhost:3000`.
El servidor se reiniciará automáticamente si haces cambios en el código.

## Uso

*   **Página Principal**: Accede a `http://localhost:3000` para ver la landing page.
*   **Panel de Administración**: Accede a `http://localhost:3000/admin-login.html`.
    *   Usuario por defecto: `admin`
    *   Contraseña por defecto: `admin123` (si usaste el script de creación inicial)
