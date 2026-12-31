const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags,
} = require('discord.js');

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const OWNER_ID = process.env.OWNER_ID;
const GUILD_ID = process.env.GUILD_ID;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif']);

if (!DISCORD_TOKEN || !CLIENT_ID) {
  console.error('Faltan variables requeridas: DISCORD_TOKEN y/o CLIENT_ID.');
  process.exit(1);
}

const profileCommand = new SlashCommandBuilder()
  .setName('perfilbot')
  .setDescription('Cambia el nombre, avatar o banner global de Awb0t.')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addStringOption((option) =>
    option
      .setName('nombre')
      .setDescription('Nuevo nombre global del bot (2–32 caracteres).')
      .setMinLength(2)
      .setMaxLength(32)
      .setRequired(false),
  )
  .addAttachmentOption((option) =>
    option
      .setName('avatar')
      .setDescription('Imagen nueva para el avatar/PFP del bot (PNG, JPG o GIF).')
      .setRequired(false),
  )
  .addAttachmentOption((option) =>
    option
      .setName('banner')
      .setDescription('Imagen nueva para el banner global del bot (PNG, JPG o GIF).')
      .setRequired(false),
  );

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);

async function registerCommands() {
  const route = GUILD_ID
    ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
    : Routes.applicationCommands(CLIENT_ID);

  await rest.put(route, { body: [profileCommand.toJSON()] });
  console.log(
    GUILD_ID
      ? `Comando /perfilbot registrado en el servidor ${GUILD_ID}.`
      : 'Comando /perfilbot registrado globalmente.',
  );
}

async function attachmentToDataUri(attachment) {
  if (!ALLOWED_IMAGE_TYPES.has(attachment.contentType)) {
    throw new Error('Usa una imagen PNG, JPG o GIF.');
  }
  if (attachment.size > MAX_IMAGE_BYTES) {
    throw new Error('La imagen no puede superar los 8 MB.');
  }

  const response = await fetch(attachment.url, {
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error('No pude descargar la imagen adjunta. Inténtalo otra vez.');
  }

  const contentType = response.headers.get('content-type')?.split(';')[0];
  if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
    throw new Error('Discord devolvió un formato de imagen no compatible.');
  }

  const image = Buffer.from(await response.arrayBuffer());
  if (image.length > MAX_IMAGE_BYTES) {
    throw new Error('La imagen descargada supera los 8 MB.');
  }

  return `data:${contentType};base64,${image.toString('base64')}`;
}

client.once('ready', () => {
  console.log(`Awb0t inició como ${client.user.tag}.`);
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== 'perfilbot') {
    return;
  }

  if (!interaction.inGuild()) {
    await interaction.reply({
      content: 'Este comando solo se puede usar dentro de un servidor.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (!OWNER_ID || interaction.user.id !== OWNER_ID) {
    await interaction.reply({
      content: OWNER_ID
        ? 'No tienes autorización para cambiar el perfil global del bot.'
        : 'El propietario debe configurar OWNER_ID en Railway antes de usar este comando.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const username = interaction.options.getString('nombre');
  const avatar = interaction.options.getAttachment('avatar');
  const banner = interaction.options.getAttachment('banner');

  if (!username && !avatar && !banner) {
    await interaction.reply({
      content: 'Indica al menos una opción: `nombre`, `avatar` o `banner`.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  try {
    const body = {};
    if (username) body.username = username.trim();
    if (avatar) body.avatar = await attachmentToDataUri(avatar);
    if (banner) body.banner = await attachmentToDataUri(banner);

    await rest.patch(Routes.user(), { body });

    const updated = [
      username && 'nombre',
      avatar && 'avatar',
      banner && 'banner',
    ].filter(Boolean);

    await interaction.editReply(`Perfil actualizado: ${updated.join(', ')}.`);
  } catch (error) {
    console.error('No se pudo actualizar el perfil:', error);
    const message = error instanceof Error ? error.message : 'Error inesperado.';
    await interaction.editReply(`No pude actualizar el perfil. ${message}`);
  }
});

client.on('messageCreate', async (message) => {
  if (!message.guild || message.author.bot) return;

  const parts = message.content.trim().split(/\s+/);
  if (parts[0]?.toLowerCase() !== '.ban') return;

  const target = message.mentions.users.first();
  const reason = parts.slice(2).join(' ').trim();

  if (!target || !reason) {
    await message.reply('Uso correcto: `.ban @usuario motivo`');
    return;
  }

  if (reason.length > 450) {
    await message.reply('El motivo debe tener 450 caracteres o menos.');
    return;
  }

  if (!message.member?.permissions.has(PermissionFlagsBits.BanMembers)) {
    await message.reply('Necesitas el permiso **Banear miembros** para usar `.ban`.');
    return;
  }

  const botMember = message.guild.members.me;
  if (!botMember?.permissions.has(PermissionFlagsBits.BanMembers)) {
    await message.reply('Awb0t necesita el permiso **Banear miembros** en este servidor.');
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
      ? 'Awb0t no tiene permisos suficientes o su rol está por debajo del usuario objetivo.'
      : 'Discord rechazó el baneo. Comprueba los permisos y la jerarquía de roles del bot.';
    await message.reply(explanation);
  }
});

async function main() {
  await registerCommands();
  await client.login(DISCORD_TOKEN);
}

main().catch((error) => {
  console.error('No se pudo iniciar Awb0t:', error);
  process.exit(1);
});
