# Awb0t

Bot de Discord mínimo con un solo comando de prefijo: `?ban @usuario motivo`.

## Requisitos y variables

- Node.js 20 o superior.
- En Railway configura `DISCORD_TOKEN` en **Service → Variables**. No publiques ni compartas este token.
- En Discord Developer Portal → aplicación → **Bot → Privileged Gateway Intents**, activa **Message Content Intent** y guarda los cambios.

## Permisos

El usuario que ejecute el comando necesita **Ban Members / Banear miembros**. El rol de Awb0t también debe tener **Ban Members**, además de poder ver el canal y enviar mensajes. Coloca el rol del bot por encima del usuario que quieras banear.

## Uso

En un canal del servidor escribe:

```text
?ban @usuario motivo del baneo
```

El usuario debe mencionarse seleccionándolo como mención real de Discord. El motivo se incluye en el registro de auditoría. El bot no puede banear al propietario del servidor ni a sí mismo.

## Railway

Este repositorio usa `package.json` y el comando `npm start`; no necesita un archivo `start.sh`. En el servicio de Railway deja **Root Directory** en `/` (o vacío), borra cualquier **Build Command** personalizado como `start.sh` y usa `npm start` como **Start Command**. Railpack podrá detectar Node.js por `package.json`.

La versión actual ya está en `main`. Si Railway despliega desde `main`, debería iniciar un nuevo despliegue automáticamente; después revisa los logs del despliegue y del servicio.
