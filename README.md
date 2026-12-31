# Awb0t

Bot de Discord construido con Node.js y discord.js. Incluye el comando slash `/perfilbot` para cambiar el nombre global, el avatar (PFP) o el banner del bot.

## Requisitos

- Node.js 20 o superior.
- Una aplicación y un bot creados en [Discord Developer Portal](https://discord.com/developers/applications).
- El bot invitado al servidor con los scopes `bot` y `applications.commands`.

## Variables de entorno

Configura estas variables en **Railway → servicio → Variables**:

- `DISCORD_TOKEN`: token del bot. Manténlo secreto y no lo guardes en GitHub.
- `CLIENT_ID`: Application ID de la aplicación de Discord.
- `OWNER_ID`: tu ID de usuario de Discord; solo esta cuenta puede ejecutar `/perfilbot`.
- `GUILD_ID` (opcional): ID del servidor de pruebas. Al configurarlo, el comando se registra en ese servidor y normalmente aparece enseguida. Sin él, se registra globalmente y Discord puede tardar en propagarlo.

Puedes copiar `.env.example` como `.env` para ejecutar localmente. No subas `.env` a GitHub.

## Ejecutar

```bash
npm install
npm start
```

Railway puede iniciar el bot con `npm start`. El servicio de bot no necesita exponer un puerto HTTP.

## Comando `/perfilbot`

Dentro de un servidor, usa una o más opciones:

- `nombre`: nuevo nombre global del bot, entre 2 y 32 caracteres.
- `avatar`: adjunta una imagen PNG, JPG o GIF de hasta 8 MB.
- `banner`: adjunta una imagen PNG, JPG o GIF de hasta 8 MB.

El comando requiere permisos de administrador en el servidor y, además, valida que quien lo ejecute coincida con `OWNER_ID`. Los cambios afectan el perfil global del bot, no solo un servidor. La API de Discord puede aplicar límites de frecuencia o rechazar ciertos nombres e imágenes; si eso ocurre, la respuesta indicará que el cambio falló.

El comando se registra al iniciar el bot. Si se prueba en un servidor nuevo, configura temporalmente `GUILD_ID` en Railway y reinicia el servicio; cuando termines las pruebas, puedes quitarlo para registrar el comando globalmente.


## Comando `.ban @usuario motivo`

El comando de baneo usa prefijo de texto, no `/`. Ejemplo: `.ban @usuario spam repetido`. La persona que lo ejecuta y el bot deben tener el permiso **Banear miembros**; además, el rol del bot debe estar por encima del usuario que se intenta banear. El motivo se añade al registro de auditoría del servidor.

Para que el bot lea el prefijo, activa **Message Content Intent** en Discord Developer Portal → aplicación → **Bot** → **Privileged Gateway Intents**. El bot también necesita el permiso **Ban Members** al invitarlo o mediante su rol en el servidor. Si no está desplegado en Railway todavía, integra la rama `feature/perfilbot` en la rama que Railway ejecuta y reinicia el servicio.
