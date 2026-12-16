export type InstrumentalCopy = {
  metadataTitle: string;
  metadataDescription: string;
  heroTitle: string;
  heroDescription: string;
  textTab: string;
  addTab: string;
  promptLabel: string;
  promptPlaceholder: string;
  typeLabel: string;
  moodLabel: string;
  instrumentLabel: string;
  environmentLabel: string;
  sourceLabel: string;
  sourceDescription: string;
  chooseAudio: string;
  audioRules: string;
  titleLabel: string;
  titlePlaceholder: string;
  styleLabel: string;
  stylePlaceholder: string;
  avoidLabel: string;
  avoidPlaceholder: string;
  generateText: string;
  generateAdd: string;
  generating: string;
  samplesTitle: string;
  resultTitle: string;
  emptyResult: string;
  download: string;
  createAnother: string;
  rightsNotice: string;
  errors: Record<string, string>;
};

const en: InstrumentalCopy = {
  metadataTitle: "AI Instrumental Generator | Create Instrumental Music",
  metadataDescription:
    "Describe an instrumental track or add new instruments to your own audio. Create and download AI instrumental music in your browser.",
  heroTitle: "AI Instrumental Generator",
  heroDescription:
    "Create an original instrumental from a description, or upload your own track and add a new instrumental arrangement.",
  textTab: "Text to Instrumental",
  addTab: "Add Instruments to Music",
  promptLabel: "Music description",
  promptPlaceholder:
    "Describe the instrumental you want, including genre, mood, instruments, tempo, or scene...",
  typeLabel: "Type",
  moodLabel: "Mood",
  instrumentLabel: "Instrument",
  environmentLabel: "Scene",
  sourceLabel: "Source audio",
  sourceDescription: "Upload a track you own or have permission to use",
  chooseAudio: "Choose audio",
  audioRules: "MP3, WAV, M4A or MP4 · under 10 MB · under 8 minutes",
  titleLabel: "Track title",
  titlePlaceholder: "My instrumental version",
  styleLabel: "Instrumental direction",
  stylePlaceholder:
    "Describe the new instruments, genre, rhythm, mood, or arrangement you want...",
  avoidLabel: "Avoid (optional)",
  avoidPlaceholder: "For example: vocals, heavy drums, distorted guitar",
  generateText: "Generate instrumental",
  generateAdd: "Add instruments",
  generating: "Creating your instrumental...",
  samplesTitle: "Sample Works",
  resultTitle: "Your instrumental",
  emptyResult: "Your generated instrumental will appear here.",
  download: "Download",
  createAnother: "Create another",
  rightsNotice: "Only upload audio you own or have permission to use.",
  errors: {
    prompt_too_short: "The description is too short. Add more detail before generating.",
    prompt_too_long: "The description exceeds the 500-character limit.",
    audio_file_required: "Choose an audio file first.",
    invalid_audio_format: "Use a genuine MP3, WAV, M4A, or MP4 audio file.",
    audio_too_large: "The audio must be smaller than 10 MB.",
    invalid_audio_duration: "The audio must be shorter than 8 minutes.",
    audio_unreadable: "This audio file could not be read. Try another file.",
    title_required: "Enter a track title.",
    title_too_long: "The title exceeds the 80-character limit.",
    style_too_short: "Describe the instruments or arrangement in more detail.",
    style_too_long: "The instrumental direction is too long.",
    negative_tags_too_long: "The avoid field is too long.",
    sign_in_required: "Sign in before creating music.",
    free_users_use_runware: "This music workflow requires a paid account.",
    insufficient_credits: "You do not have enough credits for this task.",
    too_many_active_generations: "Two music tasks are already running. Try again shortly.",
    provider_rate_limited: "The music service is busy. Please try again shortly.",
    provider_input_rejected: "The request was not accepted. Revise the description and try again.",
    audio_matched_existing_work: "This audio could not be processed. Use audio you own or have permission to edit.",
    submission_unknown: "The task status is uncertain. Keep this page open while the system checks it.",
    service_not_configured: "The music service is not configured in this environment.",
    upload_failed: "The audio upload failed. Please try again.",
    generation_failed: "The instrumental could not be created. Please try again.",
    status_query_failed: "The task status could not be checked. Please try again.",
    default: "Something went wrong. Please try again.",
  },
};

const overrides: Record<string, Partial<InstrumentalCopy>> = {
  "pt-BR": {
    metadataTitle: "Gerador de música instrumental com IA | Producer AI",
    metadataDescription: "Crie música instrumental com IA a partir de uma descrição ou adicione novos instrumentos ao seu áudio e baixe a faixa pronta.",
    heroTitle: "Gerador de música instrumental com IA",
    heroDescription: "Descreva a música instrumental que deseja ou envie uma faixa para acrescentar novos instrumentos e criar um arranjo completo.",
    textTab: "Criar música instrumental", addTab: "Adicionar instrumentos", promptLabel: "Descrição da música",
    promptPlaceholder: "Descreva o gênero, o clima, os instrumentos, o andamento ou a cena...", typeLabel: "Tipo", moodLabel: "Clima", instrumentLabel: "Instrumento", environmentLabel: "Uso ou cena",
    sourceLabel: "Áudio original", sourceDescription: "Envie uma faixa própria ou que você tenha autorização para usar", chooseAudio: "Escolher áudio", audioRules: "MP3, WAV, M4A ou MP4 · menos de 10 MB · menos de 8 minutos",
    titleLabel: "Título da faixa", titlePlaceholder: "Minha música instrumental", styleLabel: "Direção instrumental", stylePlaceholder: "Descreva os instrumentos, o gênero, o ritmo, o clima ou o arranjo que deseja...",
    avoidLabel: "Evitar (opcional)", avoidPlaceholder: "Por exemplo: voz, bateria pesada, guitarra distorcida", generateText: "Criar música instrumental", generateAdd: "Adicionar instrumentos", generating: "Criando sua música instrumental...",
    samplesTitle: "Músicas de exemplo", resultTitle: "Sua música instrumental", emptyResult: "A música instrumental criada aparecerá aqui.", download: "Baixar", createAnother: "Criar outra", rightsNotice: "Envie somente áudio próprio ou que você tenha autorização para usar.",
    errors: {
      prompt_too_short: "A descrição está muito curta. Adicione mais detalhes.", prompt_too_long: "A descrição ultrapassa o limite de 500 caracteres.", audio_file_required: "Escolha um arquivo de áudio primeiro.", invalid_audio_format: "Use um arquivo MP3, WAV, M4A ou MP4 válido.", audio_too_large: "O áudio deve ter menos de 10 MB.", invalid_audio_duration: "O áudio deve ter menos de 8 minutos.", audio_unreadable: "Não foi possível ler este áudio. Escolha outro arquivo.", title_required: "Digite o título da faixa.", title_too_long: "O título ultrapassa o limite de 80 caracteres.", style_too_short: "Descreva melhor os instrumentos ou o arranjo.", style_too_long: "A direção instrumental está muito longa.", negative_tags_too_long: "O campo Evitar está muito longo.", sign_in_required: "Entre na sua conta antes de criar música.", free_users_use_runware: "Este recurso requer uma conta paga.", insufficient_credits: "Você não tem créditos suficientes para esta criação.", too_many_active_generations: "Já existem duas criações em andamento. Tente novamente em instantes.", provider_rate_limited: "O serviço de música está ocupado. Tente novamente em instantes.", provider_input_rejected: "A solicitação não foi aceita. Ajuste a descrição e tente novamente.", audio_matched_existing_work: "Este áudio não pôde ser processado. Use uma faixa própria ou com autorização para edição.", submission_unknown: "O status ainda não foi confirmado. Mantenha esta página aberta enquanto verificamos.", service_not_configured: "O serviço de música não está configurado neste ambiente.", upload_failed: "Falha no envio do áudio. Tente novamente.", generation_failed: "Não foi possível criar a música instrumental. Tente novamente.", status_query_failed: "Não foi possível consultar o status. Tente novamente.", default: "Algo deu errado. Tente novamente."
    },
  },
  nl: {
    metadataTitle: "Instrumentale muziek maken met AI | Producer AI", metadataDescription: "Maak instrumentale muziek met AI vanuit een beschrijving of voeg instrumenten toe aan je eigen audio en download het resultaat.",
    heroTitle: "Instrumentale muziek maken met AI", heroDescription: "Beschrijf de instrumentale muziek die je zoekt of upload een track om nieuwe instrumenten en een compleet arrangement toe te voegen.",
    textTab: "Instrumentale muziek maken", addTab: "Instrumenten toevoegen", promptLabel: "Muziekbeschrijving", promptPlaceholder: "Beschrijf het genre, de sfeer, instrumenten, het tempo of de scène...", typeLabel: "Type", moodLabel: "Sfeer", instrumentLabel: "Instrument", environmentLabel: "Gebruik of scène",
    sourceLabel: "Originele audio", sourceDescription: "Upload audio die van jou is of waarvoor je toestemming hebt", chooseAudio: "Audio kiezen", audioRules: "MP3, WAV, M4A of MP4 · kleiner dan 10 MB · korter dan 8 minuten",
    titleLabel: "Titel van de track", titlePlaceholder: "Mijn instrumentale nummer", styleLabel: "Instrumentale richting", stylePlaceholder: "Beschrijf de gewenste instrumenten, het genre, ritme, de sfeer of het arrangement...", avoidLabel: "Vermijden (optioneel)", avoidPlaceholder: "Bijvoorbeeld: zang, zware drums, vervormde gitaar",
    generateText: "Instrumentale muziek maken", generateAdd: "Instrumenten toevoegen", generating: "Je instrumentale muziek wordt gemaakt...", samplesTitle: "Voorbeeldmuziek", resultTitle: "Jouw instrumentale muziek", emptyResult: "Je gemaakte instrumentale muziek verschijnt hier.", download: "Downloaden", createAnother: "Nog een nummer maken", rightsNotice: "Upload alleen audio die van jou is of waarvoor je toestemming hebt.",
    errors: {
      prompt_too_short: "De beschrijving is te kort. Voeg meer details toe.", prompt_too_long: "De beschrijving is langer dan 500 tekens.", audio_file_required: "Kies eerst een audiobestand.", invalid_audio_format: "Gebruik een geldig MP3-, WAV-, M4A- of MP4-bestand.", audio_too_large: "Het audiobestand moet kleiner zijn dan 10 MB.", invalid_audio_duration: "De audio moet korter zijn dan 8 minuten.", audio_unreadable: "Dit audiobestand kon niet worden gelezen. Kies een ander bestand.", title_required: "Vul een titel in.", title_too_long: "De titel is langer dan 80 tekens.", style_too_short: "Beschrijf de instrumenten of het arrangement uitgebreider.", style_too_long: "De instrumentale richting is te lang.", negative_tags_too_long: "Het veld Vermijden is te lang.", sign_in_required: "Log in voordat je muziek maakt.", free_users_use_runware: "Voor deze functie heb je een betaald account nodig.", insufficient_credits: "Je hebt niet genoeg credits voor deze taak.", too_many_active_generations: "Er worden al twee muziektaken uitgevoerd. Probeer het zo opnieuw.", provider_rate_limited: "De muziekservice is druk. Probeer het zo opnieuw.", provider_input_rejected: "De aanvraag is niet geaccepteerd. Pas de beschrijving aan en probeer opnieuw.", audio_matched_existing_work: "Deze audio kon niet worden verwerkt. Gebruik audio die van jou is of die je mag bewerken.", submission_unknown: "De taakstatus is nog niet zeker. Laat deze pagina open terwijl we dit controleren.", service_not_configured: "De muziekservice is in deze omgeving niet ingesteld.", upload_failed: "Het uploaden van de audio is mislukt. Probeer opnieuw.", generation_failed: "De instrumentale muziek kon niet worden gemaakt. Probeer opnieuw.", status_query_failed: "De taakstatus kon niet worden opgehaald. Probeer opnieuw.", default: "Er is iets misgegaan. Probeer opnieuw."
    },
  },
  ko: {
    metadataTitle: "AI 연주곡 생성기 | 연주곡 만들기", metadataDescription: "원하는 음악을 설명해 AI 연주곡을 만들거나 내 오디오에 새로운 악기를 더해 완성된 트랙을 다운로드하세요.", heroTitle: "AI 연주곡 생성기", heroDescription: "원하는 장르와 분위기, 악기를 설명해 연주곡을 만들거나 업로드한 음악에 새로운 악기 편곡을 추가하세요.",
    textTab: "연주곡 만들기", addTab: "음악에 악기 추가", promptLabel: "음악 설명", promptPlaceholder: "원하는 장르, 분위기, 악기, 템포 또는 사용 장면을 설명하세요...", typeLabel: "종류", moodLabel: "분위기", instrumentLabel: "악기", environmentLabel: "사용 장면", sourceLabel: "원본 오디오", sourceDescription: "직접 소유하거나 사용 권한이 있는 음악을 업로드하세요", chooseAudio: "오디오 선택", audioRules: "MP3, WAV, M4A 또는 MP4 · 10MB 미만 · 8분 미만",
    titleLabel: "곡 제목", titlePlaceholder: "나의 연주곡", styleLabel: "악기 편곡 방향", stylePlaceholder: "추가할 악기, 장르, 리듬, 분위기 또는 편곡 방향을 설명하세요...", avoidLabel: "제외할 요소 (선택 사항)", avoidPlaceholder: "예: 보컬, 강한 드럼, 디스토션 기타", generateText: "연주곡 만들기", generateAdd: "악기 추가", generating: "연주곡을 만들고 있습니다...", samplesTitle: "예시 음악", resultTitle: "완성된 연주곡", emptyResult: "생성된 연주곡이 여기에 표시됩니다.", download: "다운로드", createAnother: "다른 곡 만들기", rightsNotice: "직접 소유하거나 사용 허가를 받은 오디오만 업로드하세요.",
    errors: {
      prompt_too_short: "설명이 너무 짧습니다. 원하는 음악을 더 자세히 입력하세요.", prompt_too_long: "설명이 500자를 초과했습니다.", audio_file_required: "먼저 오디오 파일을 선택하세요.", invalid_audio_format: "올바른 MP3, WAV, M4A 또는 MP4 파일을 사용하세요.", audio_too_large: "오디오 파일은 10MB 미만이어야 합니다.", invalid_audio_duration: "오디오는 8분 미만이어야 합니다.", audio_unreadable: "이 오디오를 읽을 수 없습니다. 다른 파일을 선택하세요.", title_required: "곡 제목을 입력하세요.", title_too_long: "제목은 80자를 넘을 수 없습니다.", style_too_short: "원하는 악기나 편곡을 더 자세히 설명하세요.", style_too_long: "악기 편곡 설명이 너무 깁니다.", negative_tags_too_long: "제외할 요소 입력이 너무 깁니다.", sign_in_required: "음악을 만들기 전에 로그인하세요.", free_users_use_runware: "이 기능은 유료 계정에서 사용할 수 있습니다.", insufficient_credits: "이 작업에 필요한 크레딧이 부족합니다.", too_many_active_generations: "이미 두 개의 음악 작업이 진행 중입니다. 잠시 후 다시 시도하세요.", provider_rate_limited: "음악 서비스가 혼잡합니다. 잠시 후 다시 시도하세요.", provider_input_rejected: "요청이 승인되지 않았습니다. 설명을 수정한 뒤 다시 시도하세요.", audio_matched_existing_work: "이 오디오는 처리할 수 없습니다. 직접 소유하거나 편집 권한이 있는 음악을 사용하세요.", submission_unknown: "작업 상태를 확인하고 있습니다. 확인이 끝날 때까지 이 페이지를 열어 두세요.", service_not_configured: "현재 환경에 음악 서비스가 설정되지 않았습니다.", upload_failed: "오디오 업로드에 실패했습니다. 다시 시도하세요.", generation_failed: "연주곡을 만들지 못했습니다. 다시 시도하세요.", status_query_failed: "작업 상태를 확인하지 못했습니다. 다시 시도하세요.", default: "문제가 발생했습니다. 다시 시도하세요."
    },
  },
  de: {
    metadataTitle: "Instrumentalmusik mit KI erstellen | Producer AI", metadataDescription: "Erstelle Instrumentalmusik mit KI aus einer Beschreibung oder füge deinem eigenen Audio neue Instrumente hinzu und lade den fertigen Track herunter.", heroTitle: "Instrumentalmusik mit KI erstellen", heroDescription: "Beschreibe Genre, Stimmung und Instrumente oder lade einen Track hoch, um neue Instrumente und ein vollständiges Arrangement hinzuzufügen.",
    textTab: "Instrumentalmusik erstellen", addTab: "Instrumente hinzufügen", promptLabel: "Musikbeschreibung", promptPlaceholder: "Beschreibe Genre, Stimmung, Instrumente, Tempo oder Einsatzbereich...", typeLabel: "Art", moodLabel: "Stimmung", instrumentLabel: "Instrument", environmentLabel: "Einsatzbereich", sourceLabel: "Original-Audio", sourceDescription: "Lade Audio hoch, das dir gehört oder das du verwenden darfst", chooseAudio: "Audio auswählen", audioRules: "MP3, WAV, M4A oder MP4 · unter 10 MB · unter 8 Minuten",
    titleLabel: "Tracktitel", titlePlaceholder: "Mein Instrumentalstück", styleLabel: "Instrumentale Richtung", stylePlaceholder: "Beschreibe Instrumente, Genre, Rhythmus, Stimmung oder Arrangement...", avoidLabel: "Vermeiden (optional)", avoidPlaceholder: "Zum Beispiel: Gesang, starke Drums, verzerrte Gitarre", generateText: "Instrumentalmusik erstellen", generateAdd: "Instrumente hinzufügen", generating: "Deine Instrumentalmusik wird erstellt...", samplesTitle: "Beispielmusik", resultTitle: "Deine Instrumentalmusik", emptyResult: "Die erstellte Instrumentalmusik erscheint hier.", download: "Herunterladen", createAnother: "Weiteren Track erstellen", rightsNotice: "Lade nur Audio hoch, das dir gehört oder das du verwenden darfst.",
    errors: {
      prompt_too_short: "Die Beschreibung ist zu kurz. Ergänze weitere Angaben.", prompt_too_long: "Die Beschreibung überschreitet 500 Zeichen.", audio_file_required: "Wähle zuerst eine Audiodatei aus.", invalid_audio_format: "Verwende eine gültige MP3-, WAV-, M4A- oder MP4-Datei.", audio_too_large: "Die Audiodatei muss kleiner als 10 MB sein.", invalid_audio_duration: "Die Audiodatei muss kürzer als 8 Minuten sein.", audio_unreadable: "Diese Audiodatei konnte nicht gelesen werden. Wähle eine andere Datei.", title_required: "Gib einen Tracktitel ein.", title_too_long: "Der Titel überschreitet 80 Zeichen.", style_too_short: "Beschreibe Instrumente oder Arrangement genauer.", style_too_long: "Die instrumentale Richtung ist zu lang.", negative_tags_too_long: "Das Feld Vermeiden ist zu lang.", sign_in_required: "Melde dich an, bevor du Musik erstellst.", free_users_use_runware: "Für diese Funktion ist ein bezahltes Konto erforderlich.", insufficient_credits: "Du hast nicht genügend Credits für diese Aufgabe.", too_many_active_generations: "Es laufen bereits zwei Musikaufgaben. Versuche es gleich erneut.", provider_rate_limited: "Der Musikdienst ist ausgelastet. Versuche es gleich erneut.", provider_input_rejected: "Die Anfrage wurde nicht angenommen. Überarbeite die Beschreibung und versuche es erneut.", audio_matched_existing_work: "Diese Audiodatei konnte nicht verarbeitet werden. Verwende Audio, das dir gehört oder das du bearbeiten darfst.", submission_unknown: "Der Aufgabenstatus ist noch unklar. Lass diese Seite während der Prüfung geöffnet.", service_not_configured: "Der Musikdienst ist in dieser Umgebung nicht eingerichtet.", upload_failed: "Der Audio-Upload ist fehlgeschlagen. Versuche es erneut.", generation_failed: "Die Instrumentalmusik konnte nicht erstellt werden. Versuche es erneut.", status_query_failed: "Der Aufgabenstatus konnte nicht abgerufen werden. Versuche es erneut.", default: "Etwas ist schiefgelaufen. Versuche es erneut."
    },
  },
  th: {
    metadataTitle: "สร้างเพลงบรรเลงด้วย AI | Producer AI", metadataDescription: "สร้างเพลงบรรเลงด้วย AI จากคำอธิบาย หรือเพิ่มเครื่องดนตรีใหม่ลงในไฟล์เสียงของคุณแล้วดาวน์โหลดเพลงที่เสร็จสมบูรณ์", heroTitle: "สร้างเพลงบรรเลงด้วย AI", heroDescription: "อธิบายแนวเพลง อารมณ์ และเครื่องดนตรีที่ต้องการ หรืออัปโหลดเพลงเพื่อเพิ่มเครื่องดนตรีและการเรียบเรียงใหม่",
    textTab: "สร้างเพลงบรรเลง", addTab: "เพิ่มเครื่องดนตรี", promptLabel: "คำอธิบายเพลง", promptPlaceholder: "อธิบายแนวเพลง อารมณ์ เครื่องดนตรี จังหวะ หรือการนำไปใช้...", typeLabel: "ประเภท", moodLabel: "อารมณ์", instrumentLabel: "เครื่องดนตรี", environmentLabel: "การนำไปใช้", sourceLabel: "ไฟล์เสียงต้นฉบับ", sourceDescription: "อัปโหลดเพลงที่คุณเป็นเจ้าของหรือได้รับอนุญาตให้ใช้", chooseAudio: "เลือกไฟล์เสียง", audioRules: "MP3, WAV, M4A หรือ MP4 · ต่ำกว่า 10 MB · สั้นกว่า 8 นาที",
    titleLabel: "ชื่อเพลง", titlePlaceholder: "เพลงบรรเลงของฉัน", styleLabel: "แนวทางดนตรีบรรเลง", stylePlaceholder: "อธิบายเครื่องดนตรี แนวเพลง จังหวะ อารมณ์ หรือการเรียบเรียงที่ต้องการ...", avoidLabel: "สิ่งที่ไม่ต้องการ (ไม่บังคับ)", avoidPlaceholder: "ตัวอย่าง: เสียงร้อง กลองหนัก กีตาร์แตก", generateText: "สร้างเพลงบรรเลง", generateAdd: "เพิ่มเครื่องดนตรี", generating: "กำลังสร้างเพลงบรรเลง...", samplesTitle: "เพลงตัวอย่าง", resultTitle: "เพลงบรรเลงของคุณ", emptyResult: "เพลงบรรเลงที่สร้างเสร็จจะแสดงที่นี่", download: "ดาวน์โหลด", createAnother: "สร้างเพลงใหม่", rightsNotice: "อัปโหลดเฉพาะเสียงที่คุณเป็นเจ้าของหรือได้รับอนุญาตให้ใช้เท่านั้น",
    errors: {
      prompt_too_short: "คำอธิบายสั้นเกินไป โปรดเพิ่มรายละเอียด", prompt_too_long: "คำอธิบายเกิน 500 ตัวอักษร", audio_file_required: "โปรดเลือกไฟล์เสียงก่อน", invalid_audio_format: "โปรดใช้ไฟล์ MP3, WAV, M4A หรือ MP4 ที่ถูกต้อง", audio_too_large: "ไฟล์เสียงต้องมีขนาดต่ำกว่า 10 MB", invalid_audio_duration: "ไฟล์เสียงต้องสั้นกว่า 8 นาที", audio_unreadable: "ไม่สามารถอ่านไฟล์เสียงนี้ได้ โปรดเลือกไฟล์อื่น", title_required: "โปรดใส่ชื่อเพลง", title_too_long: "ชื่อเพลงต้องไม่เกิน 80 ตัวอักษร", style_too_short: "โปรดอธิบายเครื่องดนตรีหรือการเรียบเรียงให้ละเอียดขึ้น", style_too_long: "คำอธิบายแนวทางดนตรีบรรเลงยาวเกินไป", negative_tags_too_long: "ช่องสิ่งที่ไม่ต้องการยาวเกินไป", sign_in_required: "โปรดเข้าสู่ระบบก่อนสร้างเพลง", free_users_use_runware: "ฟีเจอร์นี้ต้องใช้บัญชีแบบชำระเงิน", insufficient_credits: "เครดิตไม่เพียงพอสำหรับงานนี้", too_many_active_generations: "มีงานเพลงกำลังดำเนินการอยู่สองงาน โปรดลองอีกครั้งในอีกสักครู่", provider_rate_limited: "บริการเพลงกำลังมีผู้ใช้งานจำนวนมาก โปรดลองอีกครั้งในอีกสักครู่", provider_input_rejected: "ระบบไม่รับคำขอนี้ โปรดแก้ไขคำอธิบายแล้วลองใหม่", audio_matched_existing_work: "ไม่สามารถประมวลผลเสียงนี้ได้ โปรดใช้เสียงที่คุณเป็นเจ้าของหรือได้รับอนุญาตให้แก้ไข", submission_unknown: "ยังยืนยันสถานะงานไม่ได้ โปรดเปิดหน้านี้ไว้ระหว่างตรวจสอบ", service_not_configured: "ยังไม่ได้ตั้งค่าบริการเพลงในระบบนี้", upload_failed: "อัปโหลดเสียงไม่สำเร็จ โปรดลองอีกครั้ง", generation_failed: "ไม่สามารถสร้างเพลงบรรเลงได้ โปรดลองอีกครั้ง", status_query_failed: "ไม่สามารถตรวจสอบสถานะงานได้ โปรดลองอีกครั้ง", default: "เกิดข้อผิดพลาด โปรดลองอีกครั้ง"
    },
  },
  es: {
    metadataTitle: "Generador de música instrumental con IA | Producer AI", metadataDescription: "Crea música instrumental con IA a partir de una descripción o añade instrumentos a tu propio audio y descarga la pista terminada.", heroTitle: "Generador de música instrumental con IA", heroDescription: "Describe el género, el ambiente y los instrumentos que buscas o sube una pista para añadir nuevos instrumentos y un arreglo completo.",
    textTab: "Crear música instrumental", addTab: "Añadir instrumentos", promptLabel: "Descripción de la música", promptPlaceholder: "Describe el género, el ambiente, los instrumentos, el tempo o el uso de la música...", typeLabel: "Tipo", moodLabel: "Ambiente", instrumentLabel: "Instrumento", environmentLabel: "Uso o escena", sourceLabel: "Audio original", sourceDescription: "Sube una pista de tu propiedad o que tengas permiso para usar", chooseAudio: "Elegir audio", audioRules: "MP3, WAV, M4A o MP4 · menos de 10 MB · menos de 8 minutos",
    titleLabel: "Título de la pista", titlePlaceholder: "Mi canción instrumental", styleLabel: "Dirección instrumental", stylePlaceholder: "Describe los instrumentos, el género, el ritmo, el ambiente o el arreglo que quieres...", avoidLabel: "Evitar (opcional)", avoidPlaceholder: "Por ejemplo: voz, batería fuerte, guitarra distorsionada", generateText: "Crear música instrumental", generateAdd: "Añadir instrumentos", generating: "Creando tu música instrumental...", samplesTitle: "Música de ejemplo", resultTitle: "Tu música instrumental", emptyResult: "La música instrumental creada aparecerá aquí.", download: "Descargar", createAnother: "Crear otra", rightsNotice: "Sube únicamente audio de tu propiedad o que tengas permiso para usar.",
    errors: {
      prompt_too_short: "La descripción es demasiado corta. Añade más detalles.", prompt_too_long: "La descripción supera el límite de 500 caracteres.", audio_file_required: "Elige primero un archivo de audio.", invalid_audio_format: "Utiliza un archivo MP3, WAV, M4A o MP4 válido.", audio_too_large: "El audio debe ocupar menos de 10 MB.", invalid_audio_duration: "El audio debe durar menos de 8 minutos.", audio_unreadable: "No pudimos leer este audio. Elige otro archivo.", title_required: "Escribe el título de la pista.", title_too_long: "El título supera el límite de 80 caracteres.", style_too_short: "Describe los instrumentos o el arreglo con más detalle.", style_too_long: "La dirección instrumental es demasiado larga.", negative_tags_too_long: "El campo Evitar es demasiado largo.", sign_in_required: "Inicia sesión antes de crear música.", free_users_use_runware: "Esta función requiere una cuenta de pago.", insufficient_credits: "No tienes créditos suficientes para esta tarea.", too_many_active_generations: "Ya hay dos tareas de música en curso. Inténtalo de nuevo en unos instantes.", provider_rate_limited: "El servicio de música está ocupado. Inténtalo de nuevo en unos instantes.", provider_input_rejected: "La solicitud no fue aceptada. Modifica la descripción e inténtalo de nuevo.", audio_matched_existing_work: "Este audio no se pudo procesar. Usa audio de tu propiedad o que tengas permiso para editar.", submission_unknown: "El estado de la tarea aún no está confirmado. Mantén esta página abierta mientras lo comprobamos.", service_not_configured: "El servicio de música no está configurado en este entorno.", upload_failed: "La carga del audio falló. Inténtalo de nuevo.", generation_failed: "No se pudo crear la música instrumental. Inténtalo de nuevo.", status_query_failed: "No se pudo consultar el estado. Inténtalo de nuevo.", default: "Algo salió mal. Inténtalo de nuevo."
    },
  },
};

export function getInstrumentalCopy(locale: string): InstrumentalCopy {
  return { ...en, ...(overrides[locale] || {}) };
}
