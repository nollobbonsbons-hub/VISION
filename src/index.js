require("dotenv").config();
const {
  Client, GatewayIntentBits, PermissionFlagsBits, ChannelType,
  EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder,
  ButtonStyle, Events, MessageFlags
} = require("discord.js");
const { getData, save } = require("./store");

const { DISCORD_TOKEN, GUILD_ID } = process.env;
if (!DISCORD_TOKEN || !GUILD_ID) throw new Error("Missing DISCORD_TOKEN or GUILD_ID in .env");

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const BRAND = "VISION";
const data = getData();

function isAdmin(interaction) {
  return interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild);
}
function privateGuild(interaction) {
  return interaction.guildId === GUILD_ID;
}
function replyError(interaction, content) {
  return interaction.reply({ content, flags: MessageFlags.Ephemeral });
}
function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, "-").replace(/^-|-$/g, "").slice(0, 45) || "ticket";
}
function ticketEmbed(category, user) {
  return new EmbedBuilder()
    .setColor(0x222222)
    .setTitle(`VISION ・ ${category.name}`)
    .setDescription(`أهلاً ${user}\n\nتم إنشاء تذكرتك بنجاح. اشرح طلبك وسيقوم فريق الدعم بمساعدتك.\n\nيرجى الالتزام بالاحترام وعدم تكرار الرسائل.`)
    .setFooter({ text: "VISION Ticket System" })
    .setTimestamp();
}
function ticketButtons() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("vision:claim").setLabel("استلام").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("vision:release").setLabel("إلغاء الاستلام").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("vision:call").setLabel("استدعاء العضو").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("vision:close").setLabel("إغلاق").setStyle(ButtonStyle.Danger)
  );
}

client.once(Events.ClientReady, c => console.log(`VISION online as ${c.user.tag}`));

client.on(Events.InteractionCreate, async interaction => {
  try {
    if (!privateGuild(interaction)) {
      if (interaction.isRepliable()) await replyError(interaction, "هذا البوت مخصص لسيرفر واحد فقط.");
      return;
    }

    if (interaction.isChatInputCommand()) {
      if (!isAdmin(interaction)) return replyError(interaction, "ما عندك صلاحية إدارة السيرفر.");

      if (interaction.commandName === "ticket-settings") {
        const desc = data.categories.length
          ? data.categories.map(c => `• **${c.name}** — <@&${c.roleId}>`).join("\n")
          : "ما تمت إضافة أنواع تذاكر حتى الآن.";
        return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x222222).setTitle("VISION | حالة النظام").setDescription(desc)], flags: MessageFlags.Ephemeral });
      }

      if (interaction.commandName === "edit-panel") {
        const sub = interaction.options.getSubcommand();
        if (sub === "add") {
          const name = interaction.options.getString("name", true);
          if (data.categories.some(c => c.name.toLowerCase() === name.toLowerCase())) return replyError(interaction, "هذا النوع موجود مسبقاً.");
          const category = interaction.options.getChannel("category", true);
          const role = interaction.options.getRole("staff-role", true);
          data.categories.push({
            id: `cat_${Date.now()}`, name,
            description: interaction.options.getString("description", true),
            channelId: category.id, roleId: role.id
          });
          save();
          return interaction.reply({ content: `تمت إضافة نوع التذكرة **${name}** بنجاح.`, flags: MessageFlags.Ephemeral });
        }
        if (sub === "remove") {
          const name = interaction.options.getString("name", true);
          const index = data.categories.findIndex(c => c.name.toLowerCase() === name.toLowerCase());
          if (index < 0) return replyError(interaction, "ما لقيت نوع التذكرة.");
          data.categories.splice(index, 1); save();
          return interaction.reply({ content: `تم حذف نوع التذكرة **${name}**.`, flags: MessageFlags.Ephemeral });
        }
        if (sub === "list") {
          const desc = data.categories.length ? data.categories.map(c => `• **${c.name}** — ${c.description}`).join("\n") : "لا توجد أنواع تذاكر.";
          return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x222222).setTitle("أنواع تذاكر VISION").setDescription(desc)], flags: MessageFlags.Ephemeral });
        }
      }

      if (interaction.commandName === "publish-panel") {
        if (!data.categories.length) return replyError(interaction, "أضف نوع تذكرة أولاً باستخدام /تعديل-بانل.");
        const channel = interaction.options.getChannel("channel", true);
        const menu = new StringSelectMenuBuilder()
          .setCustomId("vision:create")
          .setPlaceholder("اختر نوع التذكرة")
          .addOptions(data.categories.slice(0, 25).map(c => ({ label: c.name.slice(0, 100), description: c.description.slice(0, 100), value: c.id })));
        const embed = new EmbedBuilder().setColor(0x222222).setTitle("VISION | الدعم الفني")
          .setDescription("للحصول على المساعدة، اختر نوع التذكرة المناسب من القائمة أدناه.")
          .setFooter({ text: "VISION Ticket System" });
        await channel.send({ embeds: [embed], components: [new ActionRowBuilder().addComponents(menu)] });
        return interaction.reply({ content: `تم نشر بانل VISION في ${channel}.`, flags: MessageFlags.Ephemeral });
      }
    }

    if (interaction.isStringSelectMenu() && interaction.customId === "vision:create") {
      const selected = data.categories.find(c => c.id === interaction.values[0]);
      if (!selected) return replyError(interaction, "نوع التذكرة غير موجود أو تم حذفه.");
      const existing = Object.values(data.tickets).find(t => t.guildId === GUILD_ID && t.userId === interaction.user.id && t.status === "open");
      if (existing) return replyError(interaction, `لديك تذكرة مفتوحة بالفعل: <#${existing.channelId}>`);
      const parent = await interaction.guild.channels.fetch(selected.channelId).catch(() => null);
      if (!parent || parent.type !== ChannelType.GuildCategory) return replyError(interaction, "تصنيف التذاكر غير متاح. راجع إعدادات النوع.");
      const channel = await interaction.guild.channels.create({
        name: `${slug(selected.name)}-${slug(interaction.user.username)}`.slice(0, 90),
        type: ChannelType.GuildText,
        parent: parent.id,
        permissionOverwrites: [
          { id: interaction.guild.roles.everyone.id, deny: ["ViewChannel"] },
          { id: interaction.user.id, allow: ["ViewChannel", "SendMessages", "ReadMessageHistory", "AttachFiles"] },
          { id: selected.roleId, allow: ["ViewChannel", "SendMessages", "ReadMessageHistory"] },
          { id: client.user.id, allow: ["ViewChannel", "SendMessages", "ReadMessageHistory", "ManageChannels"] }
        ]
      });
      data.tickets[channel.id] = { guildId: GUILD_ID, channelId: channel.id, userId: interaction.user.id, categoryId: selected.id, roleId: selected.roleId, status: "open", claimedBy: null };
      save();
      await channel.send({ content: `<@${interaction.user.id}> <@&${selected.roleId}>`, embeds: [ticketEmbed(selected, interaction.user)], components: [ticketButtons()] });
      return interaction.reply({ content: `تم إنشاء تذكرتك: ${channel}`, flags: MessageFlags.Ephemeral });
    }

    if (interaction.isButton() && interaction.customId.startsWith("vision:")) {
      const ticket = data.tickets[interaction.channelId];
      if (!ticket || ticket.status !== "open") return replyError(interaction, "هذه التذكرة غير نشطة.");
      const staff = interaction.member.roles.cache.has(ticket.roleId) || isAdmin(interaction);
      const action = interaction.customId.split(":")[1];

      if (action === "claim" || action === "release") {
        if (!staff) return replyError(interaction, "هذا الإجراء مخصص لفريق الدعم.");
        if (action === "claim") {
          if (ticket.claimedBy) return replyError(interaction, `التذكرة مستلمة بالفعل من <@${ticket.claimedBy}>.`);
          ticket.claimedBy = interaction.user.id;
        } else {
          if (ticket.claimedBy !== interaction.user.id && !isAdmin(interaction)) return replyError(interaction, "فقط المستلم أو الإدارة يمكنهم إلغاء الاستلام.");
          ticket.claimedBy = null;
        }
        save();
        return interaction.reply({ content: action === "claim" ? `تم استلام التذكرة بواسطة ${interaction.user}.` : "تم إلغاء استلام التذكرة." });
      }
      if (action === "call") {
        if (!staff) return replyError(interaction, "هذا الإجراء مخصص لفريق الدعم.");
        await interaction.channel.send({ content: `<@${ticket.userId}> فريق الدعم بانتظار تفاعلك في التذكرة.` });
        return interaction.reply({ content: "تم استدعاء صاحب التذكرة.", flags: MessageFlags.Ephemeral });
      }
      if (action === "close") {
        if (!staff && interaction.user.id !== ticket.userId) return replyError(interaction, "فقط صاحب التذكرة أو فريق الدعم يمكنهم إغلاقها.");
        ticket.status = "closed"; save();
        await interaction.channel.permissionOverwrites.edit(ticket.userId, { ViewChannel: true, SendMessages: false });
        await interaction.channel.send({ content: "تم إغلاق التذكرة. يمكن لفريق الدعم إعادة فتحها يدوياً حالياً." });
        return interaction.reply({ content: "تم إغلاق التذكرة.", flags: MessageFlags.Ephemeral });
      }
    }
  } catch (error) {
    console.error("VISION interaction error:", error);
    const msg = "حدث خطأ أثناء تنفيذ العملية. راجع سجل تشغيل البوت.";
    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) await interaction.reply({ content: msg, flags: MessageFlags.Ephemeral }).catch(() => {});
  }
});

client.login(DISCORD_TOKEN);
