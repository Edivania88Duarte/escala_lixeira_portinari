require("dotenv").config();

const {
  makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} = require("@whiskeysockets/baileys");

const qrcode = require("qrcode-terminal");
const P = require("pino");

const DEFAULT_DDI = process.env.DEFAULT_DDI || "55";
const TEST_PHONE = (process.env.TEST_PHONE || "").trim();

function normalizeZapBR(zap) {
  let digits = String(zap || "").replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) digits = `${DEFAULT_DDI}${digits}`;
  return digits;
}

async function start() {
  console.log("Rodou (Baileys - FAST)!");

  if (!TEST_PHONE) {
    console.error("ERRO: preencha TEST_PHONE no .env (ex: 5585997968284)");
    process.exit(1);
  }

  const { state, saveCreds } = await useMultiFileAuthState("./auth_info");
  const logger = P({ level: "silent" });
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger,
    printQRInTerminal: false,
    syncFullHistory: false,
    markOnlineOnConnect: false,
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      qrcode.generate(qr, { small: true });
      console.log("Escaneie o QR Code no WhatsApp.");
    }

    if (connection === "close") {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      console.log("Conexão fechou. Reconectar?", shouldReconnect);
      if (shouldReconnect) start();
      return;
    }

    if (connection === "open") {
      console.log("WhatsApp conectado!");

      const jid = `${normalizeZapBR(TEST_PHONE)}@s.whatsapp.net`;
      console.log("Enviando para:", jid);

      try {
        await sock.sendMessage(jid, { text: "Teste do bot da lixeira: funcionou ✅" });
        console.log("Mensagem enviada!");
      } catch (e) {
        console.error("Erro ao enviar:", e?.message || e);
      } finally {
        try { sock.end?.(); } catch (_) {}
        setTimeout(() => process.exit(0), 800);
      }
    }
  });
}

start().catch((e) => {
  console.error("Erro geral:", e?.message || e);
  process.exit(1);
});
