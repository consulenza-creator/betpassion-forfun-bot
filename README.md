# Betpassion For Fun Bot

Bot Telegram con lo stesso flusso di @vittora_nd_bot, adattato a Betpassion e solo for fun:

`/start` → scelta lingua (IT/EN) → conferma 18+ → benvenuto con nome e immagine → pulsanti **Gioca for fun** (Mini App), **Vai su Betpassion** e **Gioco responsabile**.

## File
- `bot.py`: il bot (python-telegram-bot 21)
- `docs/index.html`: la Mini App, cioè la griglia dei giochi for fun con i colori Betpassion
- `requirements.txt`

## Cosa ti serve prima di metterlo online
1. **Token**: su Telegram apri @BotFather, `/newbot`, scegli nome e username e copia il token.
2. **Giochi e monete**: i giochi (Slot, Roulette, Blackjack sbloccabile) e il negozio dei temi sono dentro `docs/index.html`. Monete iniziali, bonus giornaliero, ricarica e prezzi si cambiano nella sezione `CONFIGURAZIONE` in cima allo script. Il saldo di ogni utente è salvato nel CloudStorage di Telegram: non serve un database.
3. **Immagine di benvenuto**: è già in `docs/welcome.jpg`. Una volta pubblicata la cartella `docs` su GitHub Pages, imposta `WELCOME_IMAGE` = `<WEBAPP_URL>/welcome.jpg`.

## Pubblicazione
**Mini App**: deve stare su HTTPS. Il modo più semplice è GitHub Pages: crea un repo, carica tutto il progetto e attiva Pages sul ramo `main`, cartella `/docs`. L'URL che ottieni è `WEBAPP_URL`.

**Bot**: su Render crea un nuovo *Background Worker* collegato al repo.
- Build command: `pip install -r requirements.txt`
- Start command: `python bot.py`
- Variabili d'ambiente:
  - `BOT_TOKEN`: il token di BotFather
  - `WEBAPP_URL`: l'URL della Mini App
  - `WELCOME_IMAGE`: facoltativa
  - `SITE_URL`: facoltativa, di default https://www.betpassion.it
  - `RESPONSIBLE_URL`: facoltativa

## Prova in locale (PowerShell)
```powershell
pip install -r requirements.txt
$env:BOT_TOKEN="123456:ABC..."
$env:WEBAPP_URL="https://tuo-utente.github.io/forfun/"
python bot.py
```
