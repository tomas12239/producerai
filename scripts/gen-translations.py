#!/usr/bin/env python3
"""Generate all translation files using embedded translation data."""
import json, copy
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MSG = ROOT / "i18n" / "messages"
LAND = ROOT / "i18n" / "pages" / "landing"
TOOLS = MSG / "tools"

def load_json(path):
    with open(path) as f: return json.load(f)

def save_json(data, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")

def walk(obj, path=""):
    """Walk JSON, yield (path, value) for string leaves."""
    if isinstance(obj, str):
        yield path, obj
    elif isinstance(obj, dict):
        for k, v in obj.items():
            yield from walk(v, f"{path}.{k}" if path else k)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from walk(v, f"{path}[{i}]")

def apply_translations(src, trans_map):
    """Apply translations to a deep copy of src."""
    dst = copy.deepcopy(src)
    key_idx = {}

    def _apply(obj, path=""):
        if isinstance(obj, dict):
            for k, v in obj.items():
                full = f"{path}.{k}" if path else k
                if isinstance(v, str):
                    t = trans_map.get(full) or trans_map.get(v)
                    if t:
                        obj[k] = t
                else:
                    _apply(v, full)
        elif isinstance(obj, list):
            for i, v in enumerate(obj):
                full = f"{path}[{i}]"
                if isinstance(v, str):
                    t = trans_map.get(full) or trans_map.get(v)
                    if t:
                        obj[i] = t
                else:
                    _apply(v, full)

    _apply(dst)
    return dst


# ========== ITALIAN ==========
IT_TRANS = {
    "metadata.title": "producer ai - Generatore di Musica AI Gratuito | producer ai AI",
    "metadata.description": "producer ai è il generatore di musica AI che trasforma le tue idee in canzoni professionali. Usa producer ai AI per creare musica originale da testo o lyrics, scarica tracce royalty-free e condividi il tuo suono — tutto dal browser, senza esperienza necessaria.",
    "metadata.keywords": "producer ai, producer ai AI, producer ai Generator, Google producer ai, producer ai APP, producer ai club, producer ai free, producer ai maker, generatore di musica AI, testo in musica, creatore di musica gratuito",
    "user.sign_in": "Accedi",
    "user.sign_out": "Esci",
    "user.credits": "Crediti",
    "user.api_keys": "Chiavi API",
    "user.my_orders": "I Miei Ordini",
    "user.user_center": "Centro Utente",
    "user.admin_system": "Sistema Amministrativo",
    "header.home": "Home",
    "header.my_creations": "Le Mie Creazioni",
    "header.credits_remaining": "{count} Crediti",
    "header.add_credits": "Aggiungi Crediti",
    "header.showcase": "Showcase",
    "header.free_credits": "Crediti Gratuiti",
    "header.free_credits_tooltip_title": "Ottieni Crediti Gratuiti",
    "header.free_credits_tooltip_desc": "Accedi per ricevere {count} crediti gratuiti e iniziare a creare con producer ai AI.",
    "header.get_more_credits_title": "Ottieni più crediti",
    "header.get_more_credits_desc": "Vai ai Piani per aggiungere più crediti",
    "header.claim_now": "Richiedi Ora",
    "header.get_free_credits": "Ottieni {count} crediti",
    "header.for_free": "Gratuitamente",
    "creations.login_required_title": "Effettua il Login Prima",
    "creations.login_required_description": "Accedi per visualizzare le tue opere musicali",
    "creations.login_button": "Vai al Login",
    "sidebar.upgrade_plan": "Aggiorna Piano",
    "sidebar.save_discount": "Risparmia il 20%",
    "sidebar.upgrade_card_title": "Sblocca Premium",
    "sidebar.upgrade_card_description": "Ottieni accesso illimitato a tutte le funzionalità",
    "sidebar.upgrade_card_discount": "20% DI SCONTO",
    "sidebar.upgrade_card_button": "Aggiorna Ora",
    "sidebar.credits_card_title": "I Tuoi Crediti",
    "sidebar.credits_remaining": "{count} Crediti Rimanenti",
    "sidebar.credits_card_description": "Ottieni più crediti per continuare a creare",
    "sidebar.credits_card_button": "Aggiungi Più Crediti",
    "banner.new_user_title": "I nuovi utenti ricevono crediti gratuiti alla registrazione",
    "banner.annual_sale_50": "Offerta Annuale! Risparmia il 20%",
    "banner.claim_now": "Richiedi Ora",
    "banner.get_more_credits": "Ottieni più crediti",
    "banner.limited_offer": "Offerta Limitata",
    "banner.spots_left": "{count} posti rimasti",
    "banner.get_50_off_annual": "Ottieni il 50% DI SCONTO sui Piani Annuali",
    "banner.get_50_off_now": "Ottieni il 50% di Sconto Ora",
    "sign_modal.sign_in_title": "Accedi",
    "sign_modal.sign_in_description": "Accedi al tuo account",
    "sign_modal.bonus_banner": "Accedi ora e ricevi crediti gratuiti!",
    "sign_modal.sign_up_title": "Registrati",
    "sign_modal.sign_up_description": "Crea un account",
    "sign_modal.email_title": "Email",
    "sign_modal.email_placeholder": "Inserisci la tua email qui",
    "sign_modal.password_title": "Password",
    "sign_modal.password_placeholder": "Inserisci la tua password qui",
    "sign_modal.forgot_password": "Password dimenticata?",
    "sign_modal.or": "Oppure",
    "sign_modal.continue": "Continua",
    "sign_modal.no_account": "Non hai un account?",
    "sign_modal.email_sign_in": "Accedi con Email",
    "sign_modal.google_sign_in": "Accedi con Google",
    "sign_modal.github_sign_in": "Accedi con GitHub",
    "sign_modal.close_title": "Chiudi",
    "sign_modal.cancel_title": "Annulla",
    "hero.title": "Google producer ai - Generatore di Musica AI Gratuito",
    "hero.subtitle": "Generazione Musicale AI • Piattaforma Musicale Creativa",
    "hero.description": "Trasforma una frase in una canzone completa.",
    "hero.button": "Genera la Tua Prima Canzone Gratis",
    "hero.ai_badge": "producer ai AI",
    "hero.social_users": "da 99+ utenti soddisfatti • 30+ recensioni verificate",
    "hero.banner": "Accedi per ricevere crediti gratuiti e iniziare a creare musica con producer ai AI!",
}

def generate_all():
    """Generate all language files."""
    src = load_json(MSG / "en.json")

    # Generate Italian
    it_dst = apply_translations(src, IT_TRANS)
    save_json(it_dst, MSG / "it.json")
    print("✓ it.json")

if __name__ == "__main__":
    generate_all()
