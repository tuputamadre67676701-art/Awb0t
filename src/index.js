const {
  Client,
  GatewayIntentBits,
  PermissionFlagsBits,
} = require('discord.js');

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;

if (!DISCORD_TOKEN) {
  console.error('Falta la variable DISCORD_TOKEN. Configúrala en Railway → Variables.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.once('ready', () => {
  console.log(`Awb0t está conectado como ${client.user.tag}.`);
});

client.on('messageCreate', async (message) => {
  if (!message.guild || message.author.bot) return;

  const parts = message.content.trim().split(/\s+/);
  if (parts[0]?.toLowerCase() !== '?ban') return;

  const mention = parts[1]?.match(/^<@!?(\d+)>$/);
  const target = mention ? message.mentions.users.get(mention[1]) : null;
  const reason = parts.slice(2).join(' ').trim();

  if (!target || !reason) {
    await message.reply('Uso: `?ban @usuario motivo`');
    return;
  }

  if (reason.length > 450) {
    await message.reply('El motivo debe tener 450 caracteres o menos.');
    return;
  }

  if (!message.member?.permissions.has(PermissionFlagsBits.BanMembers)) {
    await message.reply('Necesitas el permiso **Banear miembros** para usar este comando.');
    return;
  }

  const botMember = message.guild.members.me;
  if (!botMember?.permissions.has(PermissionFlagsBits.BanMembers)) {
    await message.reply('Awb0t necesita el permiso **Ban Members** en este servidor.');
    return;
  }

  if (target.id === message.guild.ownerId) {
    await message.reply('No se puede banear al propietario del servidor.');
    return;
  }

  if (target.id === client.user.id) {
    await message.reply('No puedo banearme a mí mismo.');
    return;
  }

  try {
    const auditReason = `Solicitado por ${message.author.tag}: ${reason}`.slice(0, 512);
    await message.guild.members.ban(target.id, { reason: auditReason });
    await message.reply(`**${target.tag}** fue baneado. Motivo: ${reason}`);
  } catch (error) {
    console.error('No se pudo completar el baneo:', error);
    const explanation = error?.code === 50013
      ? 'Awb0t no tiene permiso suficiente o su rol está por debajo del usuario objetivo.'
      : 'Discord rechazó el baneo. Comprueba los permisos y la jerarquía de roles del bot.';
    await message.reply(explanation);
  }
});

client.login(DISCORD_TOKEN).catch((error) => {
  console.error('No se pudo iniciar sesión con el bot:', error);
  process.exit(1);
});
