export type ImageToMusicCopy = ReturnType<typeof getImageToMusicCopy>;

const translations: Record<string, Record<string, string>> = {
  en: {
    uploadTitle: "Upload your image", chooseImage: "Choose image", imageRules: "JPG, PNG or WebP · up to 10 MB",
    detailLabel: "Add details · Optional", detailPlaceholder: "Describe the story, emotion, setting, or musical direction behind this image.", detailHint: "Extra context helps shape the mood while the image remains the main inspiration.",
    instrumental: "Instrumental only", instrumentalHint: "Generate without vocals.", language: "Lyrics language", generate: "Create music from image", analyzing: "Analyzing image…", generating: "Creating music…",
    samples: "Sample Works", result: "Your image soundtrack", another: "Create another", download: "Download",
    image_required: "Please upload an image first.", invalid_image_format: "Please upload a JPG, PNG, or WebP image.", image_too_large: "The image must be 10 MB or smaller.", detail_too_long: "Details cannot exceed 500 characters.",
    sign_in_required: "Please sign in before creating music.", image_analysis_not_configured: "Image analysis is not configured yet.", image_analysis_failed: "We could not analyze this image. Please try another image.",
    insufficient_credits: "You do not have enough credits.", free_users_use_runware: "This music model requires a paid credit balance.", generation_failed: "Music generation failed. Please try again.", default: "Something went wrong. Please try again.",
  },
  "pt-BR": {
    uploadTitle: "Envie sua imagem", chooseImage: "Escolher imagem", imageRules: "JPG, PNG ou WebP · até 10 MB",
    detailLabel: "Adicionar detalhes · Opcional", detailPlaceholder: "Descreva a história, a emoção, o cenário ou a direção musical da imagem.", detailHint: "Os detalhes ajudam a definir o clima, enquanto a imagem continua sendo a principal inspiração.",
    instrumental: "Somente instrumental", instrumentalHint: "Criar música sem voz.", language: "Idioma da letra", generate: "Criar música a partir da imagem", analyzing: "Analisando a imagem…", generating: "Criando a música…",
    samples: "Músicas de exemplo", result: "Sua música criada a partir da imagem", another: "Criar outra música", download: "Baixar",
    image_required: "Envie uma imagem primeiro.", invalid_image_format: "Envie uma imagem JPG, PNG ou WebP.", image_too_large: "A imagem deve ter no máximo 10 MB.", detail_too_long: "Os detalhes não podem ultrapassar 500 caracteres.",
    sign_in_required: "Entre na sua conta antes de criar música.", image_analysis_not_configured: "A análise de imagem ainda não está configurada.", image_analysis_failed: "Não foi possível analisar esta imagem. Tente usar outra.",
    insufficient_credits: "Você não tem créditos suficientes.", free_users_use_runware: "Este modelo de música requer saldo de créditos pagos.", generation_failed: "Não foi possível criar a música. Tente novamente.", default: "Algo deu errado. Tente novamente.",
  },
  nl: {
    uploadTitle: "Upload je afbeelding", chooseImage: "Afbeelding kiezen", imageRules: "JPG, PNG of WebP · maximaal 10 MB",
    detailLabel: "Details toevoegen · Optioneel", detailPlaceholder: "Beschrijf het verhaal, de emotie, de omgeving of de muzikale richting van deze afbeelding.", detailHint: "Extra uitleg helpt de sfeer te bepalen; de afbeelding blijft de belangrijkste inspiratiebron.",
    instrumental: "Alleen instrumentaal", instrumentalHint: "Maak muziek zonder zang.", language: "Taal van de songtekst", generate: "Muziek maken van een afbeelding", analyzing: "Afbeelding analyseren…", generating: "Muziek maken…",
    samples: "Voorbeeldmuziek", result: "Muziek bij je afbeelding", another: "Nog een nummer maken", download: "Downloaden",
    image_required: "Upload eerst een afbeelding.", invalid_image_format: "Upload een JPG-, PNG- of WebP-afbeelding.", image_too_large: "De afbeelding mag maximaal 10 MB zijn.", detail_too_long: "De toelichting mag niet langer zijn dan 500 tekens.",
    sign_in_required: "Log in voordat je muziek maakt.", image_analysis_not_configured: "Afbeeldingsanalyse is nog niet ingesteld.", image_analysis_failed: "Deze afbeelding kon niet worden geanalyseerd. Probeer een andere afbeelding.",
    insufficient_credits: "Je hebt niet genoeg credits.", free_users_use_runware: "Voor dit muziekmodel heb je betaalde credits nodig.", generation_failed: "De muziek kon niet worden gemaakt. Probeer het opnieuw.", default: "Er is iets misgegaan. Probeer het opnieuw.",
  },
  ko: {
    uploadTitle: "이미지 업로드", chooseImage: "이미지 선택", imageRules: "JPG, PNG 또는 WebP · 최대 10MB",
    detailLabel: "세부 내용 추가 · 선택 사항", detailPlaceholder: "이미지에 담긴 이야기, 감정, 배경 또는 원하는 음악 방향을 설명하세요.", detailHint: "설명을 추가하면 이미지의 분위기에 더 잘 맞는 음악을 만드는 데 도움이 됩니다.",
    instrumental: "연주곡만", instrumentalHint: "보컬 없이 음악을 만듭니다.", language: "가사 언어", generate: "이미지로 음악 만들기", analyzing: "이미지 분석 중…", generating: "음악 생성 중…",
    samples: "예시 음악", result: "이미지로 만든 음악", another: "다른 음악 만들기", download: "다운로드",
    image_required: "먼저 이미지를 업로드하세요.", invalid_image_format: "JPG, PNG 또는 WebP 이미지를 업로드하세요.", image_too_large: "이미지는 10MB 이하여야 합니다.", detail_too_long: "세부 설명은 500자를 넘을 수 없습니다.",
    sign_in_required: "음악을 만들기 전에 로그인하세요.", image_analysis_not_configured: "이미지 분석 기능이 아직 설정되지 않았습니다.", image_analysis_failed: "이미지를 분석하지 못했습니다. 다른 이미지로 다시 시도하세요.",
    insufficient_credits: "크레딧이 부족합니다.", free_users_use_runware: "이 음악 모델을 사용하려면 유료 크레딧이 필요합니다.", generation_failed: "음악을 생성하지 못했습니다. 다시 시도하세요.", default: "문제가 발생했습니다. 다시 시도하세요.",
  },
  de: {
    uploadTitle: "Bild hochladen", chooseImage: "Bild auswählen", imageRules: "JPG, PNG oder WebP · bis 10 MB",
    detailLabel: "Details hinzufügen · Optional", detailPlaceholder: "Beschreibe die Geschichte, Stimmung, Szene oder musikalische Richtung dieses Bildes.", detailHint: "Zusätzliche Angaben helfen bei der Stimmung; das Bild bleibt die wichtigste Grundlage.",
    instrumental: "Nur instrumental", instrumentalHint: "Musik ohne Gesang erstellen.", language: "Sprache des Songtexts", generate: "Musik aus einem Bild erstellen", analyzing: "Bild wird analysiert…", generating: "Musik wird erstellt…",
    samples: "Beispielmusik", result: "Musik zu deinem Bild", another: "Weitere Musik erstellen", download: "Herunterladen",
    image_required: "Lade zuerst ein Bild hoch.", invalid_image_format: "Lade ein JPG-, PNG- oder WebP-Bild hoch.", image_too_large: "Das Bild darf höchstens 10 MB groß sein.", detail_too_long: "Die Beschreibung darf höchstens 500 Zeichen lang sein.",
    sign_in_required: "Melde dich an, bevor du Musik erstellst.", image_analysis_not_configured: "Die Bildanalyse ist noch nicht eingerichtet.", image_analysis_failed: "Dieses Bild konnte nicht analysiert werden. Versuche es mit einem anderen Bild.",
    insufficient_credits: "Du hast nicht genügend Credits.", free_users_use_runware: "Für dieses Musikmodell sind bezahlte Credits erforderlich.", generation_failed: "Die Musik konnte nicht erstellt werden. Versuche es erneut.", default: "Etwas ist schiefgelaufen. Versuche es erneut.",
  },
  th: {
    uploadTitle: "อัปโหลดรูปภาพ", chooseImage: "เลือกรูปภาพ", imageRules: "JPG, PNG หรือ WebP · สูงสุด 10 MB",
    detailLabel: "เพิ่มรายละเอียด · ไม่บังคับ", detailPlaceholder: "อธิบายเรื่องราว อารมณ์ ฉาก หรือแนวทางดนตรีที่ต้องการจากรูปภาพนี้", detailHint: "รายละเอียดเพิ่มเติมช่วยกำหนดอารมณ์เพลง โดยรูปภาพยังคงเป็นแรงบันดาลใจหลัก",
    instrumental: "ดนตรีบรรเลงเท่านั้น", instrumentalHint: "สร้างเพลงโดยไม่มีเสียงร้อง", language: "ภาษาของเนื้อเพลง", generate: "สร้างเพลงจากรูปภาพ", analyzing: "กำลังวิเคราะห์รูปภาพ…", generating: "กำลังสร้างเพลง…",
    samples: "เพลงตัวอย่าง", result: "เพลงที่สร้างจากรูปภาพ", another: "สร้างเพลงใหม่", download: "ดาวน์โหลด",
    image_required: "กรุณาอัปโหลดรูปภาพก่อน", invalid_image_format: "กรุณาอัปโหลดรูปภาพ JPG, PNG หรือ WebP", image_too_large: "รูปภาพต้องมีขนาดไม่เกิน 10 MB", detail_too_long: "รายละเอียดต้องไม่เกิน 500 ตัวอักษร",
    sign_in_required: "กรุณาเข้าสู่ระบบก่อนสร้างเพลง", image_analysis_not_configured: "ระบบวิเคราะห์รูปภาพยังไม่ได้ตั้งค่า", image_analysis_failed: "ไม่สามารถวิเคราะห์รูปภาพนี้ได้ กรุณาลองใช้รูปอื่น",
    insufficient_credits: "เครดิตของคุณไม่เพียงพอ", free_users_use_runware: "โมเดลเพลงนี้ต้องใช้เครดิตแบบชำระเงิน", generation_failed: "ไม่สามารถสร้างเพลงได้ กรุณาลองอีกครั้ง", default: "เกิดข้อผิดพลาด กรุณาลองอีกครั้ง",
  },
  es: {
    uploadTitle: "Sube tu imagen", chooseImage: "Elegir imagen", imageRules: "JPG, PNG o WebP · hasta 10 MB",
    detailLabel: "Añadir detalles · Opcional", detailPlaceholder: "Describe la historia, la emoción, el escenario o la dirección musical de esta imagen.", detailHint: "Los detalles ayudan a definir el ambiente, mientras la imagen sigue siendo la inspiración principal.",
    instrumental: "Solo instrumental", instrumentalHint: "Crear música sin voz.", language: "Idioma de la letra", generate: "Crear música a partir de una imagen", analyzing: "Analizando la imagen…", generating: "Creando la música…",
    samples: "Música de ejemplo", result: "Música creada a partir de tu imagen", another: "Crear otra canción", download: "Descargar",
    image_required: "Sube una imagen primero.", invalid_image_format: "Sube una imagen JPG, PNG o WebP.", image_too_large: "La imagen debe ocupar 10 MB o menos.", detail_too_long: "Los detalles no pueden superar los 500 caracteres.",
    sign_in_required: "Inicia sesión antes de crear música.", image_analysis_not_configured: "El análisis de imágenes todavía no está configurado.", image_analysis_failed: "No pudimos analizar esta imagen. Prueba con otra.",
    insufficient_credits: "No tienes créditos suficientes.", free_users_use_runware: "Este modelo de música requiere saldo de créditos de pago.", generation_failed: "No se pudo crear la música. Inténtalo de nuevo.", default: "Algo salió mal. Inténtalo de nuevo.",
  },
};

export function getImageToMusicCopy(locale: string) {
  const base = translations.en;
  const current = translations[locale] || translations[locale.split("-")[0]] || {};
  const value = (key: string) => current[key] || base[key] || key;
  return {
    uploadTitle: value("uploadTitle"), chooseImage: value("chooseImage"), imageRules: value("imageRules"), detailLabel: value("detailLabel"),
    detailPlaceholder: value("detailPlaceholder"), detailHint: value("detailHint"), instrumental: value("instrumental"), instrumentalHint: value("instrumentalHint"),
    language: value("language"), generate: value("generate"), analyzing: value("analyzing"), generating: value("generating"), samples: value("samples"),
    result: value("result"), another: value("another"), download: value("download"),
    errors: {
      image_required: value("image_required"), invalid_image_format: value("invalid_image_format"), image_too_large: value("image_too_large"), detail_too_long: value("detail_too_long"),
      sign_in_required: value("sign_in_required"), image_analysis_not_configured: value("image_analysis_not_configured"), image_analysis_failed: value("image_analysis_failed"),
      insufficient_credits: value("insufficient_credits"), free_users_use_runware: value("free_users_use_runware"), generation_failed: value("generation_failed"), default: value("default"),
    } as Record<string, string>,
  };
}
