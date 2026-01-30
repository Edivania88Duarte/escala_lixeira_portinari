# Bot Escala Lixeira (Google Sheets + WhatsApp)

Bot em Node.js que lê uma planilha do Google Sheets com a escala de responsáveis e envia automaticamente uma mensagem no WhatsApp para o responsável do dia.

## Funcionalidades
- Conecta no WhatsApp via Baileys (QR Code na primeira execução).
- Lê o Google Sheets (somente leitura) usando `credentials.json`.
- Normaliza datas no formato `DD/MM/YYYY` (ex: `10/1/2026` -> `10/01/2026`).
- Normaliza telefone (se vier sem DDI, adiciona `55`).
- Modo teste: envia mensagem para um número fixo (sem depender da planilha).
- Modo simulação: permite forçar a data do “hoje”.

---

## Pré-requisitos
- Node.js (recomendado 18+)
- Uma planilha do Google Sheets com colunas:
  - A: DATA (DD/MM/YYYY)
  - B: DIA
  - C: AP
  - D: STATUS
  - E: WHATSAPP

---

## Setup do Google Sheets
1. Crie um projeto no Google Cloud.
2. Ative a API do Google Sheets.
3. Crie uma Service Account e baixe o arquivo `credentials.json`.
4. Compartilhe a planilha com o e-mail da Service Account (permissão de leitura).
5. Coloque o `credentials.json` na raiz do projeto (não versionar).

---

## Instalação
```bash
npm install
