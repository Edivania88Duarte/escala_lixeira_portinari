// const qrcode = require('qrcode-terminal');
// const { Client, LocalAuth } = require('whatsapp-web.js');
// const { google } = require('googleapis');
// const dayjs = require('dayjs');

// // CONFIG GOOGLE SHEETS
// const auth = new google.auth.GoogleAuth({
//   keyFile: "credentials.json",
//   scopes: ["https://www.googleapis.com/auth/spreadsheets"],
// });
// const SPREADSHEET_ID = "146bOmWbu5t2ei5qeAj8dJc2kfNx9qzc0nxjisxsjmrU";
// const RANGE = "A3:E16"; // Ajuste conforme a quantidade de linhas na sua escala!

// async function getResponsavelHoje() {
//   const client = await auth.getClient();
//   const sheets = google.sheets({ version: "v4", auth: client });
//   const res = await sheets.spreadsheets.values.get({
//     spreadsheetId: SPREADSHEET_ID,
//     range: RANGE,
//   });
//   const rows = res.data.values;
//   const hoje = dayjs().format("DD/MM/YYYY");
//   // Procura a linha do dia
//   const linha = rows.find((row) => row[0] === hoje);
//   if (linha && linha[4]) {
//     return {
//       data: linha[0],
//       dia: linha[1],
//       ap: linha[2],
//       status: linha[3],
//       zap: linha[4]
//     };
//   }
//   return null;
// }

// // ATUALIZA O STATUS NA PLANILHA
// async function marcarComoFeito(data, numero) {
//   const client = await auth.getClient();
//   const sheets = google.sheets({ version: "v4", auth: client });
//   const res = await sheets.spreadsheets.values.get({
//     spreadsheetId: SPREADSHEET_ID,
//     range: RANGE,
//   });
//   const rows = res.data.values;
//   // Procura a linha certa (data de hoje + número igual da coluna E)
//   const linhaIndex = rows.findIndex(row => row[0] === data && row[4] === numero);
//   if (linhaIndex === -1) return false;
//   // Ex: linhaIndex 0 => D3, linhaIndex 1 => D4, etc (porque começa na linha 3)
//   const rangeStatus = `D${linhaIndex + 3}`;
//   // Atualiza status
//   await sheets.spreadsheets.values.update({
//     spreadsheetId: SPREADSHEET_ID,
//     range: rangeStatus,
//     valueInputOption: 'RAW',
//     requestBody: { values: [["Feito"]] }
//   });
//   return true;
// }

// // --- WHATSAPP ---
// const client = new Client({
//   authStrategy: new LocalAuth(),
//   puppeteer: { headless: false }
// });

// client.on('qr', (qr) => {
//   qrcode.generate(qr, { small: true });
//   console.log('QR Code gerado, escaneie com seu WhatsApp');
// });

// client.on('ready', async () => {
//   console.log('Client is ready!');
//   const responsavel = await getResponsavelHoje();
//   if (responsavel) {
//     const numeroZap = `${responsavel.zap}@c.us`;
//     const mensagem = `Olá! Hoje (${responsavel.data}) é dia do ${responsavel.ap} lavar a lixeira do condomínio. 🧹\nStatus: ${responsavel.status}\n\nQuando terminar, responda *OK* aqui pra registrar!`;
//     client.sendMessage(numeroZap, mensagem)
//       .then(response => {
//         console.log('Mensagem enviada com sucesso:', response.id._serialized);
//       })
//       .catch(err => {
//         console.error('Erro ao enviar mensagem:', err);
//       });
//   } else {
//     console.log('Não há responsável para hoje ou número de WhatsApp não preenchido!');
//   }
// });

// // QUANDO RECEBER RESPOSTA
// client.on('message', async msg => {
//   // Somente "ok" ou "feito" (insensível a maiúscula)
//   if (msg.body.toLowerCase().trim() === "ok" || msg.body.toLowerCase().trim() === "feito") {
//     // msg.from vem como '5585997968284@c.us'
//     const numeroZap = msg.from.replace("@c.us", "");
//     const hoje = dayjs().format("DD/MM/YYYY");
//     const sucesso = await marcarComoFeito(hoje, numeroZap);
//     if (sucesso) {
//       msg.reply("Status atualizado na planilha, obrigado! 🧹✅");
//       console.log("Status atualizado para Feito na planilha!");
//     } else {
//       msg.reply("Não encontrei sua escala para hoje ou seu número na planilha.");
//       console.log("Não foi possível atualizar status.");
//     }
//   }
// });

// client.on('auth_failure', msg => {
//   console.error('Falha de autenticação:', msg);
// });

// client.on('disconnected', reason => {
//   console.log('Cliente desconectado:', reason);
//   process.exit(1);
// });

// client.initialize();


const qrcode = require('qrcode-terminal');
const { Client, LocalAuth } = require('whatsapp-web.js');
const { google } = require("googleapis");
const dayjs = require("dayjs");

// Autenticação Google
const auth = new google.auth.GoogleAuth({
  keyFile: "credentials.json",
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});

// ID da planilha e range
const SPREADSHEET_ID = "146bOmWbu5t2ei5qeAj8dJc2kfNx9qzc0nxjisxsjmrU";
const RANGE = "A3:E16";

// Função para buscar linha do dia
async function getResponsavelHoje() {
  const client = await auth.getClient();
  const sheets = google.sheets({ version: "v4", auth: client });
  const hoje = dayjs().format("DD/MM/YYYY");
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: RANGE,
  });
  const rows = res.data.values;
  // acha o índice da linha do dia
  const rowIndex = rows.findIndex(row => row[0] === hoje);
  return { row: rows[rowIndex], rowIndex }; // retorna a linha e o índice!
}

// Função para atualizar status na planilha
async function atualizarStatus(rowIndex, novoStatus = "Feito") {
  const client = await auth.getClient();
  const sheets = google.sheets({ version: "v4", auth: client });
  const cell = `D${rowIndex + 3}`; // Ajuste: +3 por causa do cabeçalho (linha 3 = index 0)
  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: cell,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [[novoStatus]] },
  });
  console.log(`Status atualizado para "${novoStatus}" na célula ${cell}`);
}

const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: { headless: false }
});

client.on('qr', (qr) => {
  qrcode.generate(qr, { small: true });
  console.log('QR Code gerado, escaneie com seu WhatsApp');
});

client.on('ready', async () => {
  console.log('Client is ready!');
  // Manda mensagem do dia
  const { row, rowIndex } = await getResponsavelHoje();
  if (row && row[4]) {
    const numeroZap = `${row[4]}@c.us`;
    const mensagem = `Olá! Hoje (${row[0]}) é dia do ${row[2]} lavar a lixeira do condomínio. 🧹\nStatus: ${row[3]}\n\nQuando terminar, responda *OK* aqui pra registrar!`;
    await client.sendMessage(numeroZap, mensagem);
    console.log("Mensagem enviada com sucesso!");
  } else {
    console.log("Não há responsável ou número para hoje.");
  }
});

// OUVINDO as respostas!
client.on('message', async msg => {
  // Testa se é o dia atual
  const { row, rowIndex } = await getResponsavelHoje();
  // Verifica se veio "OK" e do número certo
  if (
    row &&
    msg.body.trim().toUpperCase() === "OK" &&
    msg.from.replace("@c.us", "") === row[4]
  ) {
    await atualizarStatus(rowIndex);
    await msg.reply("Status atualizado para FEITO na planilha! ✅");
  }
});

client.initialize();
