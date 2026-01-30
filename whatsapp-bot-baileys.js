const { google } = require("googleapis");
const dayjs = require("dayjs");

const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  jidNormalizedUser,
  isJidUser,
} = require("@whiskeysockets/baileys");

// ============ GOOGLE SHEETS ============
const auth = new google.auth.GoogleAuth({
  keyFile: "credentials.json",
  scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
});

const SPREADSHEET_ID = "146bOmWbu5t2ei5qeAj8dJc2kfNx9qzc0nxjisxsjmrU";
const SHEET_NAME = "ESCALA_2026";
const RANGE = `${SHEET_NAME}!A3:E2000`;

function normalizeDateBR(s) {
  if (!s) return "";
  const parts = String(s).trim().split("/");
  if (parts.length !== 3) return String(s).trim();
  const [d, m, y] = parts;
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${String(y)}`;
}

function normalizeZapBR(zap) {
  let digits = String(zap || "").replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) digits = "55" + digits;
  return digits;
}

async function getResponsavelHoje() {
  const client = await auth.getClient();
  const sheets = google.sheets({ version: "v4", auth: client });

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: RANGE,
  });

  const rows = res.data.values || [];
  const hoje = normalizeDateBR(dayjs().format("DD/MM/YYYY"));

  console.log("Hoje:", hoje);
  console.log("Lendo range:", RANGE);
  console.log("Primeiras datas lidas:", rows.slice(0, 10).map((r) => r[0]));

  return rows.find((row) => normalizeDateBR(row?.[0]) === hoje) || null;
}

// ============ WHATSAPP (BAILEYS) ============
async function main() {
  console.log("Rodou (Baileys)!");

  const { state, saveCreds } = await useMultiFileAuthState("./baileys_auth");

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: true,
    // reduz logs chatos
    logger: { level: "silent" },
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === "open") {
      console.log("WhatsApp conectado!");

      const linha = await getResponsavelHoje();
      if (!linha) {
        console.log("Não achei linha para hoje na planilha.");
        await sock.logout();
        process.exit(0);
      }

      const data = normalizeDateBR(linha[0]);
      const ap = linha[2];
      const status = linha[3];
      const zapRaw = linha[4];

      if (!zapRaw) {
        console.log("Achei o responsável, mas o WhatsApp está vazio na planilha.");
        await sock.logout();
        process.exit(0);
      }

      const zapDigits = normalizeZapBR(zapRaw);
      const jidPlanilha = `${zapDigits}@s.whatsapp.net`;

      const mensagem =
        `Olá! Hoje (${data}) é dia do ${ap} lavar a lixeira do condomínio.\n` +
        `Status: ${status}`;

      // JID do próprio usuário logado
      const myJid = sock.user?.id ? jidNormalizedUser(sock.user.id) : null;

      // Se estiver testando com o próprio número, manda pra "você"
      const destino =
        myJid && jidNormalizedUser(jidPlanilha) === myJid ? myJid : jidPlanilha;

      console.log("Enviando para:", destino);

      try {
        await sock.sendMessage(destino, { text: mensagem });
        console.log("Mensagem enviada com sucesso!");
      } catch (e) {
        console.error("Erro ao enviar:", e);
      }

      // dá 2s pra garantir envio e fecha limpo
      setTimeout(async () => {
        try {
          await sock.logout();
        } catch {}
        process.exit(0);
      }, 2000);
    }

    if (connection === "close") {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      console.log("Conexão fechou. Reconectar?", shouldReconnect);

      if (!shouldReconnect) process.exit(0);
    }
  });
}

main().catch((e) => {
  console.error("Erro geral:", e);
  process.exit(1);
});
