const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require("discord.js");

const ar = (name, description) => ({ name, description, name_localizations: { ar: name }, description_localizations: { ar: description } });

const commands = [
  new SlashCommandBuilder()
    .setName("publish-panel").setDescription("Publish the VISION ticket panel")
    .setNameLocalizations({ ar: "نشر-بانل" }).setDescriptionLocalizations({ ar: "نشر لوحة التذاكر" })
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption(o => o.setName("channel").setDescription("Channel to publish in").setRequired(true)
      .addChannelTypes(ChannelType.GuildText)
      .setNameLocalizations({ ar: "الروم" }).setDescriptionLocalizations({ ar: "روم نشر اللوحة" })),

  new SlashCommandBuilder()
    .setName("edit-panel").setDescription("Manage ticket categories")
    .setNameLocalizations({ ar: "تعديل-بانل" }).setDescriptionLocalizations({ ar: "إدارة أنواع التذاكر" })
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(s => s.setName("add").setDescription("Add a ticket type")
      .setNameLocalizations({ ar: "اضافة" }).setDescriptionLocalizations({ ar: "إضافة نوع تذكرة" })
      .addStringOption(o => o.setName("name").setDescription("Category name").setRequired(true).setMaxLength(80)
        .setNameLocalizations({ ar: "الاسم" }).setDescriptionLocalizations({ ar: "اسم نوع التذكرة" }))
      .addStringOption(o => o.setName("description").setDescription("Short description").setRequired(true).setMaxLength(100)
        .setNameLocalizations({ ar: "الوصف" }).setDescriptionLocalizations({ ar: "وصف مختصر" }))
      .addChannelOption(o => o.setName("category").setDescription("Parent category").setRequired(true).addChannelTypes(ChannelType.GuildCategory)
        .setNameLocalizations({ ar: "التصنيف" }).setDescriptionLocalizations({ ar: "تصنيف الرومات" }))
      .addRoleOption(o => o.setName("staff-role").setDescription("Support team role").setRequired(true)
        .setNameLocalizations({ ar: "رتبة-الدعم" }).setDescriptionLocalizations({ ar: "رتبة فريق الدعم" })))
    .addSubcommand(s => s.setName("remove").setDescription("Remove a ticket type")
      .setNameLocalizations({ ar: "حذف" }).setDescriptionLocalizations({ ar: "حذف نوع تذكرة" })
      .addStringOption(o => o.setName("name").setDescription("Exact category name").setRequired(true)
        .setNameLocalizations({ ar: "الاسم" }).setDescriptionLocalizations({ ar: "اسم النوع" })))
    .addSubcommand(s => s.setName("list").setDescription("List ticket types")
      .setNameLocalizations({ ar: "عرض" }).setDescriptionLocalizations({ ar: "عرض أنواع التذاكر" })),

  new SlashCommandBuilder()
    .setName("ticket-settings").setDescription("Show VISION setup status")
    .setNameLocalizations({ ar: "إعدادات-التذاكر" }).setDescriptionLocalizations({ ar: "عرض حالة إعدادات التذاكر" })
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
].map(c => c.toJSON());

module.exports = commands;
