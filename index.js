const { 
    Client, 
    GatewayIntentBits, 
    SlashCommandBuilder, 
    Routes,
    REST 
} = require('discord.js');

const dayjs = require('dayjs');

const TOKEN = ";
const CLIENT_ID = "";
const GUILD_ID = "";

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});


// ====== KONFIGURACJA ======

const channelsConfig = {
    "1475170766780633193": { name: "katix", webhook: "1475214435118354622" },
    "1475170818165313686": { name: "kowalll", webhook: "1475234560689180924" },
    "1475222379360948244": { name: "duszek", webhook: "1475222651134803978" },
    "1475246974981771276": { name: "szalwi", webhook: "1475250613754269708" }
};

// ====== REJESTRACJA KOMENDY ======

const commands = [
    new SlashCommandBuilder()
        .setName('podsumuj')
        .setDescription('Zlicza wartość zakupów użytkownika')
        .addStringOption(option =>
            option.setName('użytkownik')
                .setDescription('nick z configu (katix/kowalll/duszek/szalwi)')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('od')
                .setDescription('Data od (YYYY-MM-DD HH:mm)')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('do')
                .setDescription('Data do (YYYY-MM-DD HH:mm)')
                .setRequired(false))
].map(cmd => cmd.toJSON());

const rest = new REST({ version: '10' }).setToken(TOKEN);

(async () => {
    await rest.put(
        Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
        { body: commands }
    );
})();


// ====== FUNKCJA ZAMIANY CENY ======

function parsePrice(text) {
    const match = text.match(/Cena\s*\n\s*([0-9.,]+k?)/i);
    if (!match) return 0;

    let value = match[1].toLowerCase().replace(',', '.');

    if (value.includes('k')) {
        return parseFloat(value.replace('k', '')) * 1000;
    }

    return parseFloat(value);
}


// ====== OBSŁUGA KOMENDY ======

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === 'podsumuj') {
        await interaction.deferReply();

        const channelId = interaction.channel.id;

        if (!channelsConfig[channelId]) {
            return interaction.editReply("❌ Ta komenda działa tylko na wyznaczonych kanałach.");
        }

        const nickOption = interaction.options.getString('użytkownik');
        const fromOption = interaction.options.getString('od');
        const toOption = interaction.options.getString('do');

        const targetName = nickOption || channelsConfig[channelId].name;

        const fromDate = fromOption ? dayjs(fromOption) : null;
        const toDate = toOption ? dayjs(toOption) : null;

        let lastId;
        let total = 0;

        while (true) {
            const messages = await interaction.channel.messages.fetch({ limit: 100, before: lastId });
            if (messages.size === 0) break;

            for (const msg of messages.values()) {

                if (!msg.content.includes("Kupiono przedmiot!")) continue;

                if (!msg.content.toLowerCase().includes(targetName.toLowerCase())) continue;

                if (fromDate && dayjs(msg.createdAt).isBefore(fromDate)) continue;
                if (toDate && dayjs(msg.createdAt).isAfter(toDate)) continue;

                total += parsePrice(msg.content);
            }

            lastId = messages.last().id;
        }

        interaction.editReply(
            `📊 Podsumowanie dla **${targetName}**\n` +
            `💰 Łączna kwota: **${total.toLocaleString()}$**`
        );
    }
});

client.login(TOKEN);