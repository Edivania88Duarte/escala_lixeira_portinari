const { google } = require("googleapis");
const dayjs = require("dayjs");
const fs = require("fs");

// 1. Carregar credenciais da API
const auth = new google.auth.GoogleAuth({
  keyFile: "credentials.json", // Baixa do Google Cloud
  scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
});

// 2. ID da planilha (pega na URL da planilha)
const SPREADSHEET_ID = "146bOmWbu5t2ei5qeAj8dJc2kfNx9qzc0nxjisxsjmrU";

// 3. Nome da aba/intervalo da planilha
const RANGE = "A3:D16"; 

// 4. Função principal
async function main() {
  const client = await auth.getClient();
  const sheets = google.sheets({ version: "v4", auth: client });

  // Lê as linhas da escala
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: RANGE,
  });

  const rows = res.data.values;
   console.log(rows)
  if (!rows.length) {
    console.log("Sem dados na planilha.");
    return;
  }

  // Pega a data de hoje
  const hoje = dayjs().format("DD/MM/YYYY");

  // Procura a linha do dia
  const linhaDoDia = rows.find((row) => {
    // Row[0] = data no formato 02/10/2025.
    return row[0] === hoje;
  });

  if (linhaDoDia) {
    console.log(`Hoje (${hoje}) é dia do ${linhaDoDia[2]}. Status: ${linhaDoDia[3]}`);
  } else {
    console.log(`Não achei ninguém responsável para hoje (${hoje}).`);
  }
}

main().catch(console.error);
