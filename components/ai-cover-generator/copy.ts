export type AiCoverCopy = {
  title: string;
  description: string;
  sourceAudio: string;
  sourceAudioHint: string;
  chooseFile: string;
  replaceFile: string;
  removeFile: string;
  uploadLimits: string;
  directionLabel: string;
  directionHint: string;
  directionPlaceholder: string;
  stylesLabel: string;
  stylesHint: string;
  rights: string;
  generate: string;
  generating: string;
  retry: string;
  download: string;
  result: string;
  statusUpload: string;
  statusCreate: string;
  statusProcess: string;
  statusFinal: string;
  complete: string;
  invalidFormat: string;
  tooLarge: string;
  tooLong: string;
  unreadable: string;
  audioRequired: string;
  directionRequired: string;
  promptTooShort: string;
  promptTooLong: string;
  styleTooMany: string;
  uploadFailed: string;
  signIn: string;
  credits: string;
  tooMany: string;
  provider: string;
  timeout: string;
  generic: string;
};

const en: AiCoverCopy = {
  title: "AI Cover Generator",
  description: "Upload a song, describe a new musical direction, and create a fresh style cover while keeping the core melody recognizable.",
  sourceAudio: "Original song",
  sourceAudioHint: "Upload the track you want to restyle",
  chooseFile: "Choose audio",
  replaceFile: "Replace",
  removeFile: "Remove",
  uploadLimits: "MP3, WAV, M4A or MP4 · under 10 MB · under 8 minutes",
  directionLabel: "Cover direction",
  directionHint: "Describe the style, vocal feel, instruments, rhythm, or mood",
  directionPlaceholder: "For example: Keep the main melody, use warm vocals, add piano and saxophone, and turn the track into a relaxed jazz cover.",
  stylesLabel: "Quick styles",
  stylesHint: "Choose up to 3, or write your own direction above",
  rights: "Only upload audio you own or have permission to use.",
  generate: "Generate AI cover",
  generating: "Generating your cover...",
  retry: "Try again",
  download: "Download",
  result: "Your AI cover",
  statusUpload: "Uploading your song",
  statusCreate: "Creating the cover task",
  statusProcess: "Applying your new style",
  statusFinal: "Saving your AI cover",
  complete: "Your AI cover is ready",
  invalidFormat: "Please upload a genuine MP3, WAV, M4A, or MP4 audio file.",
  tooLarge: "The audio file must be smaller than 10 MB.",
  tooLong: "The audio must be shorter than 8 minutes.",
  unreadable: "We could not read this audio file. Please choose another file.",
  audioRequired: "Please upload a song first.",
  directionRequired: "Describe the cover direction or choose at least one style.",
  promptTooShort: "The description is too short. Please add a little more detail.",
  promptTooLong: "The combined cover direction exceeds the 500-character limit.",
  styleTooMany: "You can select up to 3 music styles.",
  uploadFailed: "Audio upload failed. Please try again.",
  signIn: "Please sign in before generating a cover.",
  credits: "You do not have enough credits for this cover.",
  tooMany: "You already have too many tasks running. Please try again shortly.",
  provider: "The music service could not create this cover. Your credits will be returned.",
  timeout: "This cover is taking longer than expected. Please check again later.",
  generic: "Something went wrong. Please try again.",
};

const copies: Record<string, AiCoverCopy> = {
  en,
  "pt-BR": {
    ...en,
    title: "Gerador de Cover com IA",
    description: "Envie uma música, descreva uma nova direção musical e crie uma versão em outro estilo sem perder a melodia principal.",
    sourceAudio: "Música original", sourceAudioHint: "Envie a faixa que deseja transformar", chooseFile: "Escolher áudio", replaceFile: "Substituir", removeFile: "Remover",
    uploadLimits: "MP3, WAV, M4A ou MP4 · menos de 10 MB · menos de 8 minutos",
    directionLabel: "Direção do cover", directionHint: "Descreva estilo, voz, instrumentos, ritmo ou clima", directionPlaceholder: "Exemplo: mantenha a melodia, use uma voz suave, adicione piano e saxofone e crie um cover de jazz relaxante.",
    stylesLabel: "Estilos rápidos", stylesHint: "Escolha até 3 ou escreva sua própria direção acima", rights: "Envie apenas áudios que sejam seus ou que você tenha permissão para usar.",
    generate: "Gerar cover com IA", generating: "Gerando seu cover...", retry: "Tentar novamente", download: "Baixar", result: "Seu cover com IA", statusUpload: "Enviando sua música", statusCreate: "Criando a tarefa", statusProcess: "Aplicando o novo estilo", statusFinal: "Salvando seu cover", complete: "Seu cover está pronto",
    invalidFormat: "Envie um arquivo MP3, WAV, M4A ou MP4 válido.", tooLarge: "O áudio deve ter menos de 10 MB.", tooLong: "O áudio deve durar menos de 8 minutos.", unreadable: "Não foi possível ler este áudio. Escolha outro arquivo.", audioRequired: "Envie uma música primeiro.", directionRequired: "Descreva o cover ou escolha pelo menos um estilo.", promptTooShort: "A descrição é curta demais. Adicione mais detalhes.", promptTooLong: "A direção completa excede o limite de 500 caracteres.", styleTooMany: "Você pode escolher até 3 estilos.", uploadFailed: "Falha no envio do áudio. Tente novamente.", signIn: "Entre na conta antes de gerar um cover.", credits: "Você não tem créditos suficientes.", tooMany: "Há tarefas demais em execução. Tente novamente em instantes.", provider: "O serviço não conseguiu criar o cover. Seus créditos serão devolvidos.", timeout: "O cover está demorando mais que o esperado. Verifique novamente mais tarde.", generic: "Algo deu errado. Tente novamente.",
  },
  nl: {
    ...en,
    title: "AI-covergenerator", description: "Upload een nummer, beschrijf een nieuwe muzikale richting en maak een cover in een andere stijl met behoud van de kernmelodie.", sourceAudio: "Origineel nummer", sourceAudioHint: "Upload het nummer dat je een nieuwe stijl wilt geven", chooseFile: "Audio kiezen", replaceFile: "Vervangen", removeFile: "Verwijderen", uploadLimits: "MP3, WAV, M4A of MP4 · kleiner dan 10 MB · korter dan 8 minuten", directionLabel: "Coverrichting", directionHint: "Beschrijf stijl, zanggevoel, instrumenten, ritme of sfeer", directionPlaceholder: "Bijvoorbeeld: behoud de melodie, gebruik warme zang, voeg piano en saxofoon toe en maak er een ontspannen jazzcover van.", stylesLabel: "Snelle stijlen", stylesHint: "Kies er maximaal 3 of schrijf hierboven je eigen richting", rights: "Upload alleen audio waarvan je eigenaar bent of waarvoor je toestemming hebt.", generate: "AI-cover genereren", generating: "Je cover wordt gemaakt...", retry: "Opnieuw proberen", download: "Downloaden", result: "Jouw AI-cover", statusUpload: "Je nummer uploaden", statusCreate: "Covertaak maken", statusProcess: "De nieuwe stijl toepassen", statusFinal: "Je cover opslaan", complete: "Je AI-cover is klaar", invalidFormat: "Upload een geldig MP3-, WAV-, M4A- of MP4-bestand.", tooLarge: "De audio moet kleiner zijn dan 10 MB.", tooLong: "De audio moet korter zijn dan 8 minuten.", unreadable: "Dit audiobestand kan niet worden gelezen. Kies een ander bestand.", audioRequired: "Upload eerst een nummer.", directionRequired: "Beschrijf de coverrichting of kies minstens één stijl.", promptTooShort: "De beschrijving is te kort. Voeg meer details toe.", promptTooLong: "De volledige coverrichting overschrijdt 500 tekens.", styleTooMany: "Je kunt maximaal 3 stijlen kiezen.", uploadFailed: "Uploaden mislukt. Probeer het opnieuw.", signIn: "Log in voordat je een cover maakt.", credits: "Je hebt niet genoeg credits.", tooMany: "Er worden al te veel taken uitgevoerd. Probeer het zo opnieuw.", provider: "De muziekservice kon deze cover niet maken. Je credits worden teruggestort.", timeout: "Deze cover duurt langer dan verwacht. Controleer later opnieuw.", generic: "Er is iets misgegaan. Probeer het opnieuw.",
  },
  ko: {
    ...en,
    title: "AI 커버 생성기", description: "노래를 업로드하고 새로운 음악 방향을 설명해 핵심 멜로디를 유지한 스타일 커버를 만드세요.", sourceAudio: "원본 노래", sourceAudioHint: "스타일을 바꿀 곡을 업로드하세요", chooseFile: "오디오 선택", replaceFile: "교체", removeFile: "삭제", uploadLimits: "MP3, WAV, M4A 또는 MP4 · 10MB 미만 · 8분 미만", directionLabel: "커버 방향", directionHint: "스타일, 보컬 느낌, 악기, 리듬 또는 분위기를 설명하세요", directionPlaceholder: "예: 주요 멜로디를 유지하고 따뜻한 보컬과 피아노, 색소폰을 더해 편안한 재즈 커버로 만들어 주세요.", stylesLabel: "빠른 스타일", stylesHint: "최대 3개를 선택하거나 위에 직접 입력하세요", rights: "소유하거나 사용 허가를 받은 오디오만 업로드하세요.", generate: "AI 커버 생성", generating: "커버 생성 중...", retry: "다시 시도", download: "다운로드", result: "내 AI 커버", statusUpload: "노래 업로드 중", statusCreate: "커버 작업 생성 중", statusProcess: "새 스타일 적용 중", statusFinal: "AI 커버 저장 중", complete: "AI 커버가 준비되었습니다", invalidFormat: "올바른 MP3, WAV, M4A 또는 MP4 파일을 업로드하세요.", tooLarge: "오디오는 10MB 미만이어야 합니다.", tooLong: "오디오는 8분 미만이어야 합니다.", unreadable: "오디오를 읽을 수 없습니다. 다른 파일을 선택하세요.", audioRequired: "먼저 노래를 업로드하세요.", directionRequired: "커버 방향을 설명하거나 스타일을 하나 이상 선택하세요.", promptTooShort: "설명이 너무 짧습니다. 내용을 조금 더 추가하세요.", promptTooLong: "전체 커버 방향이 500자 제한을 초과했습니다.", styleTooMany: "음악 스타일은 최대 3개까지 선택할 수 있습니다.", uploadFailed: "오디오 업로드에 실패했습니다.", signIn: "커버 생성 전에 로그인하세요.", credits: "크레딧이 부족합니다.", tooMany: "진행 중인 작업이 너무 많습니다. 잠시 후 다시 시도하세요.", provider: "음악 서비스가 커버를 만들지 못했습니다. 크레딧은 반환됩니다.", timeout: "예상보다 오래 걸리고 있습니다. 나중에 다시 확인하세요.", generic: "문제가 발생했습니다. 다시 시도하세요.",
  },
  de: {
    ...en,
    title: "KI-Cover-Generator", description: "Lade einen Song hoch, beschreibe eine neue musikalische Richtung und erstelle eine Stil-Coverversion mit erkennbarer Kernmelodie.", sourceAudio: "Originalsong", sourceAudioHint: "Lade den Song hoch, den du neu gestalten möchtest", chooseFile: "Audio auswählen", replaceFile: "Ersetzen", removeFile: "Entfernen", uploadLimits: "MP3, WAV, M4A oder MP4 · unter 10 MB · unter 8 Minuten", directionLabel: "Cover-Richtung", directionHint: "Beschreibe Stil, Gesangsgefühl, Instrumente, Rhythmus oder Stimmung", directionPlaceholder: "Beispiel: Behalte die Hauptmelodie, nutze warmen Gesang, ergänze Klavier und Saxofon und erstelle ein entspanntes Jazz-Cover.", stylesLabel: "Schnelle Stile", stylesHint: "Wähle bis zu 3 oder beschreibe oben deine eigene Richtung", rights: "Lade nur Audio hoch, das dir gehört oder für das du eine Erlaubnis hast.", generate: "KI-Cover erstellen", generating: "Cover wird erstellt...", retry: "Erneut versuchen", download: "Herunterladen", result: "Dein KI-Cover", statusUpload: "Song wird hochgeladen", statusCreate: "Cover-Aufgabe wird erstellt", statusProcess: "Neuer Stil wird angewendet", statusFinal: "Cover wird gespeichert", complete: "Dein KI-Cover ist fertig", invalidFormat: "Bitte lade eine gültige MP3-, WAV-, M4A- oder MP4-Datei hoch.", tooLarge: "Die Audiodatei muss kleiner als 10 MB sein.", tooLong: "Die Audiodatei muss kürzer als 8 Minuten sein.", unreadable: "Die Audiodatei konnte nicht gelesen werden.", audioRequired: "Bitte lade zuerst einen Song hoch.", directionRequired: "Beschreibe die Cover-Richtung oder wähle mindestens einen Stil.", promptTooShort: "Die Beschreibung ist zu kurz. Ergänze weitere Details.", promptTooLong: "Die gesamte Cover-Richtung überschreitet 500 Zeichen.", styleTooMany: "Du kannst höchstens 3 Stile wählen.", uploadFailed: "Audio-Upload fehlgeschlagen.", signIn: "Bitte melde dich vor dem Erstellen an.", credits: "Du hast nicht genügend Credits.", tooMany: "Zu viele Aufgaben laufen bereits. Bitte versuche es gleich erneut.", provider: "Der Musikdienst konnte das Cover nicht erstellen. Deine Credits werden zurückgegeben.", timeout: "Das Cover dauert länger als erwartet. Prüfe es später erneut.", generic: "Etwas ist schiefgelaufen. Bitte versuche es erneut.",
  },
  th: {
    ...en,
    title: "เครื่องมือสร้างเพลงคัฟเวอร์ AI", description: "อัปโหลดเพลง อธิบายทิศทางดนตรีใหม่ แล้วสร้างเพลงคัฟเวอร์สไตล์ใหม่โดยยังคงทำนองหลักไว้", sourceAudio: "เพลงต้นฉบับ", sourceAudioHint: "อัปโหลดเพลงที่ต้องการเปลี่ยนสไตล์", chooseFile: "เลือกไฟล์เสียง", replaceFile: "เปลี่ยน", removeFile: "ลบ", uploadLimits: "MP3, WAV, M4A หรือ MP4 · น้อยกว่า 10 MB · สั้นกว่า 8 นาที", directionLabel: "ทิศทางเพลงคัฟเวอร์", directionHint: "อธิบายสไตล์ ลักษณะเสียงร้อง เครื่องดนตรี จังหวะ หรือบรรยากาศ", directionPlaceholder: "ตัวอย่าง: คงทำนองหลัก ใช้เสียงร้องอบอุ่น เพิ่มเปียโนและแซกโซโฟน แล้วทำเป็นเพลงคัฟเวอร์แจ๊สสบาย ๆ", stylesLabel: "สไตล์ด่วน", stylesHint: "เลือกได้สูงสุด 3 แบบ หรือเขียนรายละเอียดด้านบน", rights: "อัปโหลดเฉพาะเสียงที่คุณเป็นเจ้าของหรือได้รับอนุญาตให้ใช้", generate: "สร้างเพลงคัฟเวอร์ AI", generating: "กำลังสร้างเพลงคัฟเวอร์...", retry: "ลองอีกครั้ง", download: "ดาวน์โหลด", result: "เพลงคัฟเวอร์ AI ของคุณ", statusUpload: "กำลังอัปโหลดเพลง", statusCreate: "กำลังสร้างงาน", statusProcess: "กำลังใช้สไตล์ใหม่", statusFinal: "กำลังบันทึกเพลงคัฟเวอร์", complete: "เพลงคัฟเวอร์ AI พร้อมแล้ว", invalidFormat: "โปรดอัปโหลดไฟล์ MP3, WAV, M4A หรือ MP4 ที่ถูกต้อง", tooLarge: "ไฟล์เสียงต้องมีขนาดน้อยกว่า 10 MB", tooLong: "ไฟล์เสียงต้องสั้นกว่า 8 นาที", unreadable: "ไม่สามารถอ่านไฟล์เสียงนี้ได้", audioRequired: "โปรดอัปโหลดเพลงก่อน", directionRequired: "อธิบายทิศทางหรือเลือกอย่างน้อยหนึ่งสไตล์", promptTooShort: "คำอธิบายสั้นเกินไป โปรดเพิ่มรายละเอียด", promptTooLong: "ทิศทางทั้งหมดเกินขีดจำกัด 500 ตัวอักษร", styleTooMany: "เลือกสไตล์ได้สูงสุด 3 แบบ", uploadFailed: "อัปโหลดเสียงไม่สำเร็จ", signIn: "โปรดเข้าสู่ระบบก่อนสร้างเพลง", credits: "เครดิตไม่เพียงพอ", tooMany: "มีงานกำลังทำมากเกินไป โปรดลองอีกครั้งภายหลัง", provider: "บริการเพลงไม่สามารถสร้างคัฟเวอร์ได้ เครดิตจะถูกคืน", timeout: "ใช้เวลานานกว่าที่คาด โปรดกลับมาตรวจสอบภายหลัง", generic: "เกิดข้อผิดพลาด โปรดลองอีกครั้ง",
  },
  es: {
    ...en,
    title: "Generador de covers con IA", description: "Sube una canción, describe una nueva dirección musical y crea un cover con otro estilo manteniendo reconocible la melodía principal.", sourceAudio: "Canción original", sourceAudioHint: "Sube la canción que quieres transformar", chooseFile: "Elegir audio", replaceFile: "Reemplazar", removeFile: "Eliminar", uploadLimits: "MP3, WAV, M4A o MP4 · menos de 10 MB · menos de 8 minutos", directionLabel: "Dirección del cover", directionHint: "Describe el estilo, la voz, los instrumentos, el ritmo o el ambiente", directionPlaceholder: "Ejemplo: conserva la melodía principal, usa una voz cálida, añade piano y saxofón y crea un cover de jazz relajado.", stylesLabel: "Estilos rápidos", stylesHint: "Elige hasta 3 o escribe tu propia dirección arriba", rights: "Sube únicamente audio de tu propiedad o que tengas permiso para usar.", generate: "Generar cover con IA", generating: "Generando tu cover...", retry: "Intentar de nuevo", download: "Descargar", result: "Tu cover con IA", statusUpload: "Subiendo tu canción", statusCreate: "Creando la tarea", statusProcess: "Aplicando el nuevo estilo", statusFinal: "Guardando tu cover", complete: "Tu cover está listo", invalidFormat: "Sube un archivo MP3, WAV, M4A o MP4 válido.", tooLarge: "El audio debe ocupar menos de 10 MB.", tooLong: "El audio debe durar menos de 8 minutos.", unreadable: "No pudimos leer este audio. Elige otro archivo.", audioRequired: "Sube primero una canción.", directionRequired: "Describe el cover o elige al menos un estilo.", promptTooShort: "La descripción es demasiado corta. Añade más detalles.", promptTooLong: "La dirección completa supera el límite de 500 caracteres.", styleTooMany: "Puedes seleccionar hasta 3 estilos.", uploadFailed: "La carga del audio falló.", signIn: "Inicia sesión antes de generar un cover.", credits: "No tienes créditos suficientes.", tooMany: "Ya hay demasiadas tareas en curso. Inténtalo de nuevo en unos instantes.", provider: "El servicio no pudo crear el cover. Se devolverán tus créditos.", timeout: "El cover está tardando más de lo esperado. Revísalo más tarde.", generic: "Algo salió mal. Inténtalo de nuevo.",
  },
};

export function getAiCoverCopy(locale: string) {
  return copies[locale] || copies[locale.split("-")[0]] || en;
}
