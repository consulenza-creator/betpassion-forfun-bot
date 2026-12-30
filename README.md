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

## Struttura della Mini App (cartella `docs`)
- `index.html`: lobby, slot (classica e 5 rulli: Ippo Stadium, Natale con Ippo, Ippo Gladiatore), roulette, blackjack, negozio.
- `js/audio.js`: musiche ed effetti generati nel browser (nessun file audio). Tasto 🔊 in alto: tutto / solo effetti / spento.
- `js/progress.js`: livelli e XP, missioni del giorno con forziere, Ruota di Ippo, Viaggio di Ippo (mappa a tappe), Armadio (accessori).
- `js/games.js`: Rigori di Ippo, Alta o bassa, Gratta di Ippo (griglia 3×3, una casella alla volta), Plinko.
- `js/slotsx-engine.js` e `js/slotsx.js`: slot a griglia con cascate — Tasselli di Ippo (a tasselli, 1.024 modi), Gemme di Ippo (8+ uguali ovunque), Ippo Derby (gruppi di 5+).
- `assets/`: logo, pose di Ippo, simboli delle slot.
- `assets/3d/`: grafica 3D generata con ElevenLabs (simboli, copertine, icone, fiches, accessori di Ippo, sfondi). `js/art3d.js` applica fiches, sfondi e misure degli accessori.
- Roulette nascosta dalla lobby: in `index.html` c'è `window.ROULETTE_ON = false`. Rimettendolo a `true` tornano la carta in lobby e le missioni della roulette.
- `docs/js/extra.js`: calendario di 7 giorni, trofei e record personali, pulsante "Sfida un amico" (tutto salvato nel telefono del giocatore, nessun server).
- Nome dell'app: PassionFun. Logo in `docs/assets/logo-passionfun.png`, icona in `docs/assets/icon-passionfun-512.png` (anche per la foto del bot).
- `docs/js/city.js`: Viaggio stile Royal Match (12 città da costruire con le stelle, immagini in `docs/assets/3d/city/`), stelle anche giocando (1 ogni 15 partite, max 8 al giorno), Regalo di Ippo ogni 4 ore. Il vecchio disegno del Viaggio in `progress.js` resta come riserva.
- `docs/js/events.js`: barra eventi in home con Album di figurine (12 pagine, 60 figurine), Pass del mese gratuito (30 gradini), Serie di Ippo (bonus fino a +30% sulle vincite di fila) e Ippo nei guai (rompicapo a perni, 6 livelli, premi 3 volte al giorno).
- Immagine di benvenuto del bot: `docs/welcome.jpg` (versione PassionFun).

I parametri principali (premi, prezzi, livelli, probabilità) sono in cima a ogni file. Tutti i giochi restituiscono in media circa il 90% delle monete puntate.
