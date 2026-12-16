"""
Betpassion For Fun Bot
Flusso (ricalcato su @vittora_nd_bot, adattato a Betpassion):
  /start -> scelta lingua -> conferma 18+ -> benvenuto con immagine e nome
         -> pulsanti: Gioca for fun (Mini App) | Vai su Betpassion | Gioco responsabile

Avvio locale (PowerShell):
  $env:BOT_TOKEN="123:ABC"; $env:WEBAPP_URL="https://.../index.html"; python bot.py
"""

import logging
import os

from telegram import (
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    Update,
    WebAppInfo,
)
from telegram.ext import (
    Application,
    CallbackQueryHandler,
    CommandHandler,
    ContextTypes,
)

# --- Configurazione (variabili d'ambiente) -------------------------------
BOT_TOKEN = os.environ["BOT_TOKEN"]                      # da @BotFather
WEBAPP_URL = os.environ["WEBAPP_URL"]                    # pagina Mini App (HTTPS obbligatorio)
SITE_URL = os.environ.get("SITE_URL", "https://www.betpassion.it")
WELCOME_IMAGE = os.environ.get("WELCOME_IMAGE", "")      # URL immagine di benvenuto (opzionale)
RESPONSIBLE_URL = os.environ.get(
    "RESPONSIBLE_URL", "https://www.adm.gov.it/portale/gioco-responsabile"
)

logging.basicConfig(
    format="%(asctime)s %(levelname)s %(name)s: %(message)s", level=logging.INFO
)
log = logging.getLogger("forfun-bot")

# --- Testi ----------------------------------------------------------------
TEXTS = {
    "it": {
        "age_q": "Prima di iniziare: confermi di avere almeno 18 anni? 🔞",
        "age_yes": "✅ Sì, ho 18 anni o più",
        "age_no": "❌ No",
        "age_denied": (
            "Ci dispiace, questo servizio è riservato ai maggiorenni. "
            "Torna a trovarci quando avrai 18 anni 👋"
        ),
        "welcome": (
            "Ti diamo il benvenuto, {name} 👋\n\n"
            "<b>Betpassion For Fun</b> — prova i nostri giochi in modalità "
            "dimostrativa, <b>senza soldi veri</b>.\n\n"
            "🎮 <b>Solo divertimento</b> - Nessun deposito, nessuna puntata reale.\n"
            "🧠 <b>Impara le regole</b> - Scopri come funzionano i giochi con calma.\n"
            "💚 <b>Gioca consapevole</b> - Il gioco è uno svago, non un modo per guadagnare.\n\n"
            "Tocca il pulsante qui sotto e inizia a giocare 👇"
        ),
        "btn_play": "🎮 Gioca for fun",
        "btn_site": "🌐 Vai su Betpassion",
        "btn_resp": "💚 Gioco responsabile",
    },
    "en": {
        "age_q": "Before we start: can you confirm you are at least 18? 🔞",
        "age_yes": "✅ Yes, I am 18 or older",
        "age_no": "❌ No",
        "age_denied": (
            "Sorry, this service is for adults only. "
            "Come back when you turn 18 👋"
        ),
        "welcome": (
            "Welcome, {name} 👋\n\n"
            "<b>Betpassion For Fun</b> — try our games in demo mode, "
            "<b>no real money</b>.\n\n"
            "🎮 <b>Just for fun</b> - No deposit, no real stakes.\n"
            "🧠 <b>Learn the rules</b> - See how each game works at your own pace.\n"
            "💚 <b>Play responsibly</b> - Gaming is entertainment, not a way to earn.\n\n"
            "Tap the button below to start playing 👇"
        ),
        "btn_play": "🎮 Play for fun",
        "btn_site": "🌐 Go to Betpassion",
        "btn_resp": "💚 Responsible gaming",
    },
}


def t(context: ContextTypes.DEFAULT_TYPE, key: str) -> str:
    lang = context.user_data.get("lang", "it")
    return TEXTS[lang][key]


# --- Step 1: scelta lingua --------------------------------------------------
async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    keyboard = InlineKeyboardMarkup(
        [
            [InlineKeyboardButton("🇮🇹 Italiano", callback_data="lang:it")],
            [InlineKeyboardButton("🇬🇧 English", callback_data="lang:en")],
        ]
    )
    await update.message.reply_text(
        "Ciao! Scegli la lingua / Please choose your language 🌍",
        reply_markup=keyboard,
    )


# --- Step 2: conferma maggiore età ----------------------------------------
async def on_lang(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    query = update.callback_query
    await query.answer()
    context.user_data["lang"] = query.data.split(":", 1)[1]

    keyboard = InlineKeyboardMarkup(
        [
            [InlineKeyboardButton(t(context, "age_yes"), callback_data="age:yes")],
            [InlineKeyboardButton(t(context, "age_no"), callback_data="age:no")],
        ]
    )
    await query.edit_message_text(t(context, "age_q"), reply_markup=keyboard)


# --- Step 3: benvenuto ------------------------------------------------------
async def on_age(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    query = update.callback_query
    await query.answer()

    if query.data == "age:no":
        await query.edit_message_text(t(context, "age_denied"))
        return

    await query.edit_message_reply_markup(reply_markup=None)

    name = query.from_user.first_name or ""
    text = t(context, "welcome").format(name=name)
    keyboard = InlineKeyboardMarkup(
        [
            [InlineKeyboardButton(t(context, "btn_play"), web_app=WebAppInfo(url=WEBAPP_URL))],
            [InlineKeyboardButton(t(context, "btn_site"), url=SITE_URL)],
            [InlineKeyboardButton(t(context, "btn_resp"), url=RESPONSIBLE_URL)],
        ]
    )

    chat_id = query.message.chat_id
    if WELCOME_IMAGE:
        await context.bot.send_photo(
            chat_id, WELCOME_IMAGE, caption=text, parse_mode="HTML", reply_markup=keyboard
        )
    else:
        await context.bot.send_message(
            chat_id, text, parse_mode="HTML", reply_markup=keyboard
        )
    log.info("Benvenuto inviato a user_id=%s lang=%s", query.from_user.id, context.user_data["lang"])


def main() -> None:
    app = Application.builder().token(BOT_TOKEN).build()
    app.add_handler(CommandHandler("start", start))
    app.add_handler(CallbackQueryHandler(on_lang, pattern=r"^lang:"))
    app.add_handler(CallbackQueryHandler(on_age, pattern=r"^age:"))
    log.info("Bot avviato")
    app.run_polling(allowed_updates=Update.ALL_TYPES)


if __name__ == "__main__":
    main()
