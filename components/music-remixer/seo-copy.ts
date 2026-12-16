export type SeoCard = { title: string; description: string };
export type SeoFaq = { question: string; answer: string };

export type MusicRemixerSeoCopy = {
  metadataTitle: string;
  metadataDescription: string;
  heroTitle: string;
  heroDescription: string;
  howTitle: string;
  howDescription: string;
  howSteps: SeoCard[];
  featuresTitle: string;
  featuresDescription: string;
  features: SeoCard[];
  usesTitle: string;
  usesDescription: string;
  uses: SeoCard[];
  tipsTitle: string;
  tipsDescription: string;
  tips: SeoCard[];
  faqTitle: string;
  faqDescription: string;
  faqs: SeoFaq[];
  ctaTitle: string;
  ctaDescription: string;
  ctaButton: string;
  labels: {
    workflows: string;
    how: string;
    features: string;
    uses: string;
    faq: string;
    workflowRole: string;
  };
};

type MusicRemixerSeoContentCopy = Omit<MusicRemixerSeoCopy, "labels">;

const en: MusicRemixerSeoContentCopy = {
  metadataTitle: "AI Music Remixer – Remix Songs Online | Producer AI",
  metadataDescription: "Remix a song online with AI. Upload your track, choose a genre, describe the sound you want, and download a fresh version in your browser.",
  heroTitle: "AI Music Remixer Online",
  heroDescription: "Upload your song, pick up to three music styles, and tell the AI what to change. Hear the remix online and download the version that fits your direction.",
  howTitle: "How Do You Remix a Song with AI?",
  howDescription: "Go from an existing track to a new remix in three simple steps—no stems or complicated editing timeline required.",
  howSteps: [
    { title: "Upload your track", description: "Add an MP3, WAV, M4A, or MP4 file under 10 MB and eight minutes. Use music you own or have permission to remix." },
    { title: "Pick a new sound", description: "Choose one to three styles and, if needed, describe the beat, mood, instruments, or energy you want in the remix." },
    { title: "Listen and download", description: "Start the remix, follow its progress, and play each finished version before saving your favorite." },
  ],
  featuresTitle: "Why Choose Our AI Music Remixer?",
  featuresDescription: "Work from your own song, give the AI a focused direction, and compare complete remix versions without preparing stems or a manual timeline.",
  features: [
    { title: "One Song as the Source", description: "Build the new version around a single uploaded track, so its melody and core song structure stay at the center." },
    { title: "Genre and Style Choices", description: "Create electronic, rock, jazz, folk, pop, or another direction by selecting up to three compatible styles." },
    { title: "Custom Remix Instructions", description: "Use up to 500 characters to request changes such as heavier drums, warmer instruments, or a more relaxed mood." },
    { title: "Instrumental-Only Option", description: "Ask for a version without vocals when you need a backing track for a video, performance, remix, or other project." },
    { title: "Upload Validation", description: "The page checks the actual file type, size, and duration before it sends the track for processing." },
    { title: "Preview and Download", description: "Play the completed remixes on the page, compare their sound, and download the one worth keeping." },
  ],
  usesTitle: "What Can You Do with an AI Music Remixer?",
  usesDescription: "Create complete new versions of music you control for videos, podcasts, genre changes, and team projects.",
  uses: [
    { title: "Video Background Music", description: "Adapt a track you control to better match the pace and mood of a YouTube video, reel, trailer, or intro." },
    { title: "Podcast Theme Music", description: "Create a shorter, softer, brighter, or more energetic version of a track for a podcast opener or closing theme." },
    { title: "New Genre Versions", description: "Turn a song you control into a complete rock, electronic, jazz, folk, pop, or other genre version." },
    { title: "Music for Teams and Clients", description: "Share a finished remix with artists, editors, clients, or bandmates so everyone can hear the chosen direction." },
  ],
  tipsTitle: "How Do You Get a Better AI Remix?",
  tipsDescription: "Use a clean track and ask for changes people can actually hear. A focused request is easier to follow than a long list of conflicting instructions.",
  tips: [
    { title: "Start With Clear Audio", description: "Choose the cleanest supported file you have. Distortion, clipping, or heavy background noise can make the result harder to judge." },
    { title: "Choose Styles That Fit Together", description: "Begin with one main genre. Add a second or third only when they point toward the same musical direction." },
    { title: "Ask for Audible Details", description: "Write “stronger drums and warm bass” or “slower acoustic feel” instead of broad phrases such as “make it better.”" },
    { title: "Change One Thing at a Time", description: "When a result is close, adjust one style or instruction and generate again so you can hear what made the difference." },
  ],
  faqTitle: "AI Music Remixer FAQ",
  faqDescription: "Common questions about remixing songs online, supported audio, style prompts, instrumental versions, processing, and music rights.",
  faqs: [
    { question: "What is an AI music remixer?", answer: "It is a tool that uses your uploaded song as the source and creates a complete new version from the styles and instructions you choose. It does not work like a manual multitrack editor." },
    { question: "Can I remix a song online without a DAW?", answer: "Yes. Upload a supported track, select the sound you want, and let the online workflow produce versions you can compare. You do not need to separate stems or build a timeline first." },
    { question: "Which audio files can I upload?", answer: "You can upload a real MP3, WAV, M4A, or MP4 audio file. It must be smaller than 10 MB and shorter than eight minutes." },
    { question: "Are remix instructions required?", answer: "No. Your selected styles can guide the remix on their own. If you add instructions, write at least five characters and keep the full direction within 500 characters." },
    { question: "Can the AI music remixer remove vocals?", answer: "You can request an instrumental-only remix before generation. For direct vocal and instrumental separation from the original recording, use the dedicated vocal remover workflow." },
    { question: "Will the remix sound exactly like my original song?", answer: "Not always. The upload guides the new version, but the arrangement, instruments, vocals, timing, and other musical details may change during generation." },
    { question: "How long does it take to remix a song?", answer: "Timing depends on the track and current processing demand. The page displays progress and adds each completed version to the preview area when it is ready." },
    { question: "Can I publish an AI remix?", answer: "Only when you have the necessary rights to the source recording, composition, lyrics, performance, and final use. Creating a remix does not grant those rights automatically." },
  ],
  ctaTitle: "Ready to Remix Your Song?",
  ctaDescription: "Upload a track you can use, choose a clear musical direction, and hear what a new AI remix can do.",
  ctaButton: "Remix a song",
};

const copies: Record<string, MusicRemixerSeoContentCopy> = {
  en,
  "pt-BR": {
    metadataTitle: "AI Music Remixer — Mude o estilo de uma música | Producer AI",
    metadataDescription: "Envie uma faixa, escolha até três estilos e oriente uma nova versão com instruções opcionais no AI Music Remixer online.",
    heroTitle: "AI Music Remixer para novas direções musicais",
    heroDescription: "Envie sua faixa, escolha um estilo e crie um remix completo mantendo a ideia musical original reconhecível.",
    howTitle: "Como remixar uma música com IA?",
    howDescription: "Você não precisa organizar stems nem aprender uma linha do tempo complexa. Comece com um áudio autorizado, defina a direção e compare o resultado.",
    howSteps: [
      { title: "Envie sua faixa", description: "Escolha um MP3, WAV, M4A ou MP4 com menos de 10 MB e 8 minutos. O arquivo é verificado antes da criação da tarefa." },
      { title: "Escolha uma direção", description: "Selecione de um a três estilos e, se quiser, descreva ritmo, instrumentos, clima ou energia em instruções curtas." },
      { title: "Gere e avalie", description: "Acompanhe o processamento, ouça as versões retornadas e baixe a que melhor combina com sua ideia." },
    ],
    featuresTitle: "Por que usar nosso remixador de música com IA?",
    featuresDescription: "O remixador parte de uma faixa enviada para criar uma nova versão completa. Ele muda o estilo da música, mas não edita stems ou uma linha do tempo manualmente.",
    features: [
      { title: "Fluxo com uma faixa", description: "Comece com uma única gravação, sem combinar músicas diferentes. O upload orienta a nova direção musical." },
      { title: "Controle de estilo", description: "Escolha até três gêneros. Uma seleção coerente comunica melhor o destino sonoro do que uma lista contraditória." },
      { title: "Instruções opcionais", description: "Descreva clima, ritmo, instrumentos ou produção em até 500 caracteres, ou deixe o campo vazio." },
      { title: "Modo instrumental", description: "Crie uma versão sem vocais para vídeos, podcasts, estudo de arranjo ou música de fundo." },
      { title: "Validação do arquivo", description: "O envio verifica o formato real, o tamanho e a duração do áudio antes de criar a tarefa." },
      { title: "Progresso e resultados", description: "Acompanhe a tarefa assíncrona, ouça as versões e baixe o resultado que combina com a direção." },
    ],
    usesTitle: "O que você pode fazer com um remixador de música com IA?",
    usesDescription: "Uma mudança de estilo ajuda a comparar novas direções antes de investir em uma produção completa. O resultado é uma versão completa para ouvir e baixar.",
    uses: [
      { title: "Versões para produção", description: "Compare como a mesma melodia funciona em estilos diferentes antes de reconstruir o arranjo em uma DAW." },
      { title: "Música para vídeos", description: "Crie outro clima para um vídeo curto, uma abertura ou uma cena, respeitando os direitos do áudio." },
      { title: "Experimentos de gênero", description: "Teste mudanças de gênero e energia sem reconstruir manualmente cada instrumento." },
      { title: "Variações criativas", description: "Descubra novas possibilidades de andamento, instrumentos e arranjo para uma composição que parece travada." },
    ],
    tipsTitle: "Como conseguir um remix melhor com IA?",
    tipsDescription: "Entradas claras tendem a produzir direções mais úteis. Faça pedidos focados e avalie cada resultado como uma nova versão, não como uma edição exata.",
    tips: [
      { title: "Use áudio legível", description: "Envie um arquivo verdadeiro e compatível, com uma ideia musical clara e sem corrupção." },
      { title: "Escolha um estilo focado", description: "Um gênero forte costuma orientar melhor do que três opções que entram em conflito." },
      { title: "Peça mudanças audíveis", description: "Descreva bateria, instrumentos, clima ou energia em vez de usar elogios vagos." },
      { title: "Compare os resultados", description: "Ouça as versões, anote o que funcionou e ajuste o estilo ou as instruções em uma nova tentativa." },
    ],
    faqTitle: "Perguntas sobre o AI Music Remixer",
    faqDescription: "Respostas sobre áudio de origem, estilos, formatos, instruções, modo instrumental e uso responsável.",
    faqs: [
      { question: "O que faz um remixador de música com IA?", answer: "Ele usa a faixa enviada para gerar um remix completo guiado pelos estilos e instruções. Não é um editor manual de múltiplas pistas." },
      { question: "Posso mudar o gênero da minha própria música?", answer: "Sim. Envie um áudio que você possui ou pode usar e escolha o estilo desejado. Notas, vocais e detalhes do arranjo podem mudar." },
      { question: "Quais formatos e limites são aceitos?", answer: "São aceitos arquivos MP3, WAV, M4A e MP4 verdadeiros, menores que 10 MB e com menos de 8 minutos." },
      { question: "Preciso escrever instruções?", answer: "Não. O campo é opcional. Se escrever, use ao menos cinco caracteres e respeite o limite de 500 caracteres." },
      { question: "Posso criar um remix instrumental?", answer: "Sim. Ative a opção Somente instrumental antes de gerar para solicitar uma versão sem vocais." },
      { question: "O remix me dá direitos de publicação?", answer: "Não. Envie apenas conteúdo próprio ou autorizado e confirme os direitos aplicáveis antes de publicar ou distribuir o resultado." },
      { question: "Iniciantes podem usar este remixador?", answer: "Sim. Basta enviar um arquivo compatível, escolher de um a três estilos e adicionar instruções opcionais. Não é necessário editar stems nem usar uma DAW." },
      { question: "Quanto tempo leva um remix com IA?", answer: "O tempo varia conforme o áudio, a fila e a carga de geração. A página acompanha a tarefa assíncrona e mostra as versões quando o processamento termina." },
    ],
    ctaTitle: "Dê uma nova direção à sua faixa",
    ctaDescription: "Envie uma ideia musical, escolha o som que deseja explorar e gere uma versão para avaliar.",
    ctaButton: "Começar meu remix",
  },
  nl: {
    metadataTitle: "AI Music Remixer — Geef een track een nieuwe stijl | Producer AI",
    metadataDescription: "Upload één track, kies maximaal drie stijlen en stuur een nieuwe versie met optionele remixinstructies in de AI Music Remixer.",
    heroTitle: "AI Music Remixer voor nieuwe muzikale richtingen",
    heroDescription: "Upload je track, kies een stijl en stuur een nieuwe versie met het oorspronkelijke muzikale idee als basis.",
    howTitle: "Hoe remix je een nummer met AI?",
    howDescription: "Je hebt geen stems of ingewikkelde tijdlijn nodig. Begin met audio die je mag gebruiken, kies een richting en beoordeel de nieuwe versie.",
    howSteps: [
      { title: "Upload je track", description: "Kies een MP3, WAV, M4A of MP4 kleiner dan 10 MB en korter dan 8 minuten. Het bestand wordt vooraf gecontroleerd." },
      { title: "Kies een richting", description: "Selecteer één tot drie stijlen en beschrijf eventueel ritme, instrumenten, sfeer of energie." },
      { title: "Genereer en luister", description: "Volg de verwerking, beluister de resultaten en download de versie die het beste bij je idee past." },
    ],
    featuresTitle: "Waarom onze AI-muziekremixer gebruiken?",
    featuresDescription: "De remixer gebruikt één track als bron voor een nieuw gegenereerde versie. Hij is bedoeld voor stijlexperimenten, niet voor nauwkeurige tijdlijn- of stembewerking.",
    features: [
      { title: "Werken met één nummer", description: "Begin met één opname in plaats van verschillende nummers te combineren. De nieuwe versie blijft herkenbaar verbonden met je upload." },
      { title: "Stijlcontrole", description: "Kies maximaal drie genres. Een gerichte selectie geeft een duidelijkere bestemming dan conflicterende opties." },
      { title: "Optionele instructies", description: "Beschrijf sfeer, ritme, instrumenten of productie in maximaal 500 tekens, of laat het veld leeg." },
      { title: "Instrumentale modus", description: "Vraag een versie zonder zang aan voor achtergrondmuziek, arrangementstudies of productie-ideeën." },
      { title: "Bestandscontrole", description: "De upload controleert het echte formaat, de bestandsgrootte en de audiolengte voordat een taak start." },
      { title: "Taakstatus en resultaat", description: "Volg de asynchrone taak, beluister de versies en download het resultaat dat bij je richting past." },
    ],
    usesTitle: "Wat kun je doen met een AI-muziekremixer?",
    usesDescription: "Een stijlwissel helpt een idee te testen voordat je een volledige productie maakt. Behandel het resultaat als een creatieve schets.",
    uses: [
      { title: "Muziekversies voor productie", description: "Vergelijk dezelfde melodie in verschillende stijlen voordat je het arrangement in een DAW uitwerkt." },
      { title: "Muziek voor video", description: "Maak een andere sfeer voor een korte video, intro of scène en houd rekening met de gebruiksrechten." },
      { title: "Genre-experimenten", description: "Test een genre- of energiewissel zonder elk instrument handmatig opnieuw op te bouwen." },
      { title: "Creatieve variaties", description: "Ontdek een sterker tempo, instrumentpalet of arrangement voor een compositie die vastloopt." },
    ],
    tipsTitle: "Hoe krijg je een betere AI-remix?",
    tipsDescription: "Duidelijke invoer levert meestal bruikbaardere richtingen op. Houd verzoeken gericht en beoordeel elk resultaat als een nieuwe versie.",
    tips: [
      { title: "Gebruik leesbare audio", description: "Upload een echt ondersteund bestand met een helder muzikaal idee en zonder beschadigde gegevens." },
      { title: "Kies een gerichte stijl", description: "Eén sterk genre stuurt vaak beter dan drie keuzes die elkaar tegenspreken." },
      { title: "Beschrijf hoorbare wijzigingen", description: "Noem drums, instrumenten, sfeer of energie in plaats van vage kwaliteitswoorden." },
      { title: "Vergelijk resultaten", description: "Luister naar de versies en verfijn stijl of instructies bij een volgende poging." },
    ],
    faqTitle: "Veelgestelde vragen over AI Music Remixer",
    faqDescription: "Antwoorden over bronaudio, stijlwijzigingen, bestanden, instructies, instrumentale uitvoer en rechten.",
    faqs: [
      { question: "Wat doet een AI-muziekremixer?", answer: "Hij maakt van een geüploade track een volledige remix op basis van stijlen en instructies. Het is geen handmatige multitrack-editor." },
      { question: "Kan ik het genre van mijn eigen nummer veranderen?", answer: "Ja. Upload audio die je bezit of mag gebruiken en kies de doelstijl. Noten, zang en arrangementdetails kunnen veranderen." },
      { question: "Welke formaten en limieten worden ondersteund?", answer: "Echte MP3-, WAV-, M4A- en MP4-bestanden zijn toegestaan als ze kleiner zijn dan 10 MB en korter dan 8 minuten." },
      { question: "Moet ik remixinstructies schrijven?", answer: "Nee. Het veld is optioneel. Gebruik bij een beschrijving minimaal vijf en maximaal 500 tekens." },
      { question: "Kan ik een instrumentale remix maken?", answer: "Ja. Zet Alleen instrumentaal aan voordat je genereert om een versie zonder zang aan te vragen." },
      { question: "Krijg ik publicatierechten door een remix te maken?", answer: "Nee. Upload alleen eigen of toegestane audio en controleer de rechten voordat je een resultaat publiceert of verspreidt." },
      { question: "Kunnen beginners deze songremixer gebruiken?", answer: "Ja. Upload één ondersteund bestand, kies één tot drie stijlen en voeg eventueel instructies toe. Je hoeft geen stems te bewerken of een DAW te gebruiken." },
      { question: "Hoe lang duurt een AI-remix?", answer: "De verwerkingstijd hangt af van de bron, wachtrij en systeembelasting. De pagina volgt de asynchrone taak en toont de versies zodra ze klaar zijn." },
    ],
    ctaTitle: "Geef je track een nieuwe richting",
    ctaDescription: "Upload een muzikaal idee, kies het geluid dat je wilt onderzoeken en genereer een versie om te beoordelen.",
    ctaButton: "Start mijn remix",
  },
  ko: {
    metadataTitle: "AI Music Remixer — 노래 스타일 바꾸기 | Producer AI",
    metadataDescription: "한 곡을 업로드하고 최대 3개 스타일과 선택 지시문으로 새로운 버전을 만드는 AI Music Remixer를 사용해 보세요.",
    heroTitle: "새로운 음악 방향을 위한 AI Music Remixer",
    heroDescription: "한 곡을 업로드하고 스타일을 선택해 원래 음악 아이디어를 중심으로 새로운 버전을 만들어 보세요.",
    howTitle: "AI로 노래를 리믹스하는 방법은?",
    howDescription: "스템 편집이나 복잡한 타임라인 없이 사용할 권한이 있는 오디오를 업로드하고 방향을 정한 뒤 결과를 비교할 수 있습니다.",
    howSteps: [
      { title: "트랙 업로드", description: "10MB 미만, 8분 미만의 MP3, WAV, M4A 또는 MP4 파일을 선택하세요. 작업 생성 전에 파일을 검사합니다." },
      { title: "새 방향 선택", description: "1~3개의 스타일을 고르고 필요하면 리듬, 악기, 분위기 또는 에너지를 설명하세요." },
      { title: "생성 및 확인", description: "진행 상태를 확인하고 생성된 버전을 들어 본 뒤 아이디어에 맞는 결과를 다운로드하세요." },
    ],
    featuresTitle: "왜 AI 음악 리믹서를 사용하나요?",
    featuresDescription: "업로드한 한 곡을 기준으로 새 버전을 생성합니다. 정밀한 타임라인 편집이나 수동 스템 믹싱이 아닌 스타일 탐색 도구입니다.",
    features: [
      { title: "한 곡 중심 작업", description: "서로 다른 곡을 합치지 않고 하나의 녹음을 기준으로 새로운 음악 방향을 탐색합니다." },
      { title: "음악 스타일 제어", description: "최대 3개 장르를 선택할 수 있습니다. 서로 어울리는 선택일수록 목표가 분명해집니다." },
      { title: "선택형 리믹스 지시문", description: "분위기, 리듬, 악기 또는 프로덕션 특성을 500자 이내로 쓰거나 비워 둘 수 있습니다." },
      { title: "연주곡 모드", description: "영상, 팟캐스트, 편곡 학습 또는 배경 음악에 사용할 보컬 없는 버전을 만듭니다." },
      { title: "파일 검증", description: "작업을 만들기 전에 실제 형식, 파일 크기와 오디오 길이를 확인합니다." },
      { title: "작업 상태와 결과", description: "비동기 진행 상태를 확인하고 생성된 버전을 미리 들은 뒤 원하는 결과를 다운로드하세요." },
    ],
    usesTitle: "AI 음악 리믹서로 무엇을 할 수 있나요?",
    usesDescription: "본격적인 제작 전에 여러 스타일을 비교하고 완성된 리믹스 버전을 듣고 다운로드하세요.",
    uses: [
      { title: "프로덕션용 음악 버전", description: "DAW에서 편곡을 다시 만들기 전에 같은 멜로디가 여러 스타일에서 어떻게 들리는지 비교합니다." },
      { title: "영상 배경 음악", description: "사용 권한을 확인한 뒤 짧은 영상, 인트로 또는 장면에 맞는 새로운 분위기의 음악을 만듭니다." },
      { title: "장르 실험", description: "각 악기를 직접 다시 만들지 않고 장르나 에너지 변화를 시험합니다." },
      { title: "창작 변형", description: "막힌 곡에서 새로운 템포, 악기 구성 또는 편곡 방향을 발견합니다." },
    ],
    tipsTitle: "더 좋은 AI 리믹스를 만드는 방법은?",
    tipsDescription: "명확한 입력은 더 유용한 방향을 만듭니다. 각 결과를 정확한 편집이 아닌 검토할 새 버전으로 다루세요.",
    tips: [
      { title: "읽을 수 있는 오디오", description: "손상되지 않은 실제 지원 파일과 분명한 음악 아이디어를 사용하세요." },
      { title: "집중된 스타일", description: "서로 충돌하는 세 장르보다 하나의 강한 방향이 더 효과적일 수 있습니다." },
      { title: "들리는 변화 설명", description: "모호한 표현 대신 드럼, 악기, 분위기 또는 에너지를 구체적으로 적으세요." },
      { title: "결과 비교", description: "여러 버전을 듣고 잘된 부분을 기준으로 스타일이나 지시문을 조정하세요." },
    ],
    faqTitle: "AI Music Remixer 자주 묻는 질문",
    faqDescription: "원본 오디오, 스타일 변경, 파일, 지시문, 연주곡 출력과 권리에 대한 답변입니다.",
    faqs: [
      { question: "AI 음악 리믹서는 무엇을 하나요?", answer: "업로드한 곡을 선택한 스타일과 지시문에 맞춰 완성된 리믹스로 만듭니다. 수동 멀티트랙 편집기는 아닙니다." },
      { question: "내 노래의 장르를 바꿀 수 있나요?", answer: "네. 소유하거나 사용 권한이 있는 오디오를 올리고 목표 스타일을 선택하세요. 음표, 보컬과 편곡 세부 사항은 달라질 수 있습니다." },
      { question: "지원 형식과 제한은 무엇인가요?", answer: "실제 MP3, WAV, M4A, MP4 파일을 지원하며 10MB 미만, 8분 미만이어야 합니다." },
      { question: "리믹스 지시문을 꼭 써야 하나요?", answer: "아니요. 선택 사항입니다. 작성한다면 5자 이상 500자 이내로 입력하세요." },
      { question: "연주곡 리믹스를 만들 수 있나요?", answer: "네. 생성 전에 연주곡만 옵션을 켜 보컬 없는 버전을 요청할 수 있습니다." },
      { question: "리믹스하면 게시 권리가 생기나요?", answer: "아니요. 직접 소유하거나 허가받은 오디오만 업로드하고 게시 또는 배포 전에 관련 권리를 확인하세요." },
      { question: "초보자도 이 노래 리믹서를 사용할 수 있나요?", answer: "네. 지원 파일 하나를 올리고 한두 개의 스타일을 고른 뒤 필요할 때만 지시문을 추가하면 됩니다. 스템 편집이나 DAW 경험은 필요하지 않습니다." },
      { question: "AI 리믹스 생성에는 얼마나 걸리나요?", answer: "처리 시간은 원본 오디오, 대기열과 생성 부하에 따라 달라집니다. 페이지가 비동기 작업을 추적하고 완료된 버전을 표시합니다." },
    ],
    ctaTitle: "트랙에 새로운 방향을 더하세요",
    ctaDescription: "음악 아이디어를 업로드하고 탐색할 사운드를 선택한 뒤 검토할 새 버전을 생성하세요.",
    ctaButton: "리믹스 시작",
  },
  de: {
    metadataTitle: "AI Music Remixer — Musikstil eines Songs ändern | Producer AI",
    metadataDescription: "Lade einen Track hoch, wähle bis zu drei Stile und steuere eine neue Version mit optionalen Anweisungen im AI Music Remixer.",
    heroTitle: "AI Music Remixer für neue musikalische Richtungen",
    heroDescription: "Lade deinen Track hoch, wähle einen Stil und gestalte eine neue Version mit der ursprünglichen Musikidee als Bezugspunkt.",
    howTitle: "Wie remixt man einen Song mit KI?",
    howDescription: "Du brauchst weder Stems noch eine komplexe Timeline. Beginne mit erlaubtem Audio, lege die Richtung fest und höre dir das Ergebnis an.",
    howSteps: [
      { title: "Track hochladen", description: "Wähle MP3, WAV, M4A oder MP4 unter 10 MB und unter 8 Minuten. Die Datei wird vor dem Auftrag geprüft." },
      { title: "Neue Richtung wählen", description: "Wähle ein bis drei Stile und beschreibe optional Rhythmus, Instrumente, Stimmung oder Energie." },
      { title: "Erstellen und prüfen", description: "Verfolge den Fortschritt, höre die Versionen an und lade die passende Richtung herunter." },
    ],
    featuresTitle: "Warum unseren KI-Musik-Remixer verwenden?",
    featuresDescription: "Der Remixer nutzt einen hochgeladenen Track als Quelle für eine neue Version. Er dient der Stilerkundung, nicht der präzisen Timeline- oder Stem-Bearbeitung.",
    features: [
      { title: "Ein Song als Ausgangspunkt", description: "Starte mit einer Aufnahme statt verschiedene Songs zu kombinieren. Die neue Version bleibt mit deinem Upload musikalisch verbunden." },
      { title: "Stilkontrolle", description: "Wähle bis zu drei Genres. Eine klare Auswahl ist hilfreicher als widersprüchliche Richtungen." },
      { title: "Optionale Anweisungen", description: "Beschreibe Stimmung, Rhythmus, Instrumente oder Produktion in bis zu 500 Zeichen oder lasse das Feld leer." },
      { title: "Instrumentalmodus", description: "Fordere eine Version ohne Gesang für Hintergrundmusik, Arrangementstudien oder Produktionsideen an." },
      { title: "Dateiprüfung", description: "Der Upload prüft echtes Format, Dateigröße und Audiodauer, bevor eine Aufgabe erstellt wird." },
      { title: "Aufgabenstatus und Ergebnis", description: "Verfolge die asynchrone Aufgabe, höre die Versionen an und lade das passende Ergebnis herunter." },
    ],
    usesTitle: "Was kann man mit einem KI-Musik-Remixer machen?",
    usesDescription: "Ein Stilwechsel hilft, neue Richtungen vor einer vollständigen Produktion zu vergleichen. Das Ergebnis ist eine fertige Remix-Version zum Anhören und Herunterladen.",
    uses: [
      { title: "Musikversionen für die Produktion", description: "Vergleiche dieselbe Melodie in verschiedenen Stilen, bevor du das Arrangement in einer DAW ausarbeitest." },
      { title: "Musik für Videos", description: "Erstelle eine andere Stimmung für Kurzvideos, Intros oder Szenen und beachte die Nutzungsrechte." },
      { title: "Genreexperimente", description: "Teste Genre- und Energiewechsel, ohne jedes Instrument manuell neu aufzubauen." },
      { title: "Kreative Varianten", description: "Entdecke Tempo, Instrumentierung oder Arrangement neu, wenn eine Komposition feststeckt." },
    ],
    tipsTitle: "Wie gelingt ein besserer KI-Remix?",
    tipsDescription: "Klare Eingaben führen meist zu brauchbareren Richtungen. Behandle jedes Ergebnis als neue Version und nicht als exakten Schnitt.",
    tips: [
      { title: "Lesbares Audio nutzen", description: "Lade eine echte unterstützte, unbeschädigte Datei mit einer klaren Musikidee hoch." },
      { title: "Stil fokussieren", description: "Ein starkes Genre lenkt oft besser als drei Richtungen, die sich widersprechen." },
      { title: "Hörbare Änderungen nennen", description: "Beschreibe Drums, Instrumente, Stimmung oder Energie statt vager Qualitätswörter." },
      { title: "Ergebnisse vergleichen", description: "Höre die Versionen an und passe Stil oder Anweisungen für einen neuen Versuch an." },
    ],
    faqTitle: "Häufige Fragen zum AI Music Remixer",
    faqDescription: "Antworten zu Quellaudio, Stilwechsel, Dateien, Anweisungen, Instrumentalversionen und Rechten.",
    faqs: [
      { question: "Was macht ein AI Music Remixer?", answer: "Er erstellt aus einem hochgeladenen Track anhand von Stilen und Anweisungen einen vollständigen Remix. Er ist kein manueller Mehrspur-Editor." },
      { question: "Kann ich das Genre meines eigenen Songs ändern?", answer: "Ja. Lade eigenes oder erlaubtes Audio hoch und wähle den Zielstil. Noten, Gesang und Arrangementdetails können sich ändern." },
      { question: "Welche Formate und Grenzen gelten?", answer: "Echte MP3-, WAV-, M4A- und MP4-Dateien werden unterstützt, wenn sie kleiner als 10 MB und kürzer als 8 Minuten sind." },
      { question: "Muss ich Remix-Anweisungen schreiben?", answer: "Nein. Das Feld ist optional. Eine Beschreibung muss zwischen fünf und 500 Zeichen lang sein." },
      { question: "Kann ich einen instrumentalen Remix erstellen?", answer: "Ja. Aktiviere vor dem Generieren Nur instrumental, um eine Version ohne Gesang anzufordern." },
      { question: "Erhalte ich durch den Remix Veröffentlichungsrechte?", answer: "Nein. Lade nur eigenes oder autorisiertes Audio hoch und prüfe die Rechte vor Veröffentlichung oder Verbreitung." },
      { question: "Können Einsteiger diesen Song-Remixer verwenden?", answer: "Ja. Lade eine unterstützte Datei hoch, wähle ein bis drei Stile und ergänze bei Bedarf Anweisungen. Stem-Bearbeitung oder DAW-Erfahrung ist nicht erforderlich." },
      { question: "Wie lange dauert ein KI-Remix?", answer: "Die Dauer hängt von Quelldatei, Warteschlange und Auslastung ab. Die Seite verfolgt den asynchronen Auftrag und zeigt die Versionen nach Abschluss an." },
    ],
    ctaTitle: "Gib deinem Track eine neue Richtung",
    ctaDescription: "Lade eine Musikidee hoch, wähle den gewünschten Klang und erstelle eine Version zur Bewertung.",
    ctaButton: "Remix starten",
  },
  th: {
    metadataTitle: "AI Music Remixer — เปลี่ยนสไตล์เพลงออนไลน์ | Producer AI",
    metadataDescription: "อัปโหลดหนึ่งเพลง เลือกได้สูงสุดสามสไตล์ และกำหนดเวอร์ชันใหม่ด้วยคำแนะนำเสริมใน AI Music Remixer",
    heroTitle: "AI Music Remixer สำหรับทิศทางดนตรีใหม่",
    heroDescription: "อัปโหลดเพลง เลือกสไตล์ และสร้างเพลงรีมิกซ์ฉบับสมบูรณ์ที่ยังคงเอกลักษณ์ดนตรีเดิม",
    howTitle: "รีมิกซ์เพลงด้วย AI ได้อย่างไร?",
    howDescription: "ไม่ต้องแยกสเต็มหรือเรียนรู้ไทม์ไลน์ที่ซับซ้อน เพียงใช้ออดิโอที่คุณมีสิทธิ์ เลือกทิศทาง และฟังผลลัพธ์",
    howSteps: [
      { title: "อัปโหลดเพลง", description: "เลือก MP3, WAV, M4A หรือ MP4 ขนาดต่ำกว่า 10 MB และสั้นกว่า 8 นาที ระบบจะตรวจไฟล์ก่อนสร้างงาน" },
      { title: "เลือกทิศทางใหม่", description: "เลือกหนึ่งถึงสามสไตล์ และเพิ่มคำอธิบายจังหวะ เครื่องดนตรี อารมณ์ หรือพลังงานได้" },
      { title: "สร้างและตรวจฟัง", description: "ติดตามการประมวลผล ฟังเวอร์ชันที่ได้ และดาวน์โหลดแนวทางที่ตรงกับไอเดียของคุณ" },
    ],
    featuresTitle: "ทำไมต้องใช้เครื่องมือรีมิกซ์เพลง AI?",
    featuresDescription: "เครื่องมือใช้เพลงที่อัปโหลดหนึ่งเพลงเป็นต้นทางเพื่อสร้างเวอร์ชันใหม่ เหมาะกับการทดลองสไตล์ ไม่ใช่การแก้ไทม์ไลน์หรือสเต็มอย่างละเอียด",
    features: [
      { title: "เริ่มจากเพลงเดียว", description: "เริ่มจากการบันทึกเดียวแทนการรวมหลายเพลง โดยเวอร์ชันใหม่ยังคงเชื่อมโยงกับเพลงที่อัปโหลด" },
      { title: "ควบคุมสไตล์", description: "เลือกได้สูงสุดสามแนวเพลง ตัวเลือกที่ไปในทิศทางเดียวกันจะสื่อเป้าหมายได้ชัดกว่า" },
      { title: "คำแนะนำเสริม", description: "อธิบายอารมณ์ จังหวะ เครื่องดนตรี หรือการโปรดิวซ์ได้ไม่เกิน 500 ตัวอักษร หรือเว้นว่างไว้" },
      { title: "โหมดดนตรีบรรเลง", description: "สร้างเวอร์ชันไม่มีเสียงร้องสำหรับเพลงพื้นหลัง งานเรียบเรียง หรือการผลิตเพลง" },
      { title: "ตรวจสอบไฟล์", description: "ระบบตรวจสอบรูปแบบจริง ขนาดไฟล์ และความยาวเสียงก่อนสร้างงาน" },
      { title: "สถานะงานและผลลัพธ์", description: "ติดตามงานแบบอะซิงโครนัส ฟังตัวอย่างเวอร์ชัน และดาวน์โหลดผลลัพธ์ที่เหมาะกับแนวทางของคุณ" },
    ],
    usesTitle: "เครื่องมือรีมิกซ์เพลง AI ทำอะไรได้บ้าง?",
    usesDescription: "การเปลี่ยนสไตล์ช่วยให้คุณเปรียบเทียบทิศทางใหม่ก่อนทำโปรดักชันเต็มรูปแบบ ผลลัพธ์คือเพลงรีมิกซ์ฉบับสมบูรณ์ที่ฟังและดาวน์โหลดได้",
    uses: [
      { title: "เดโมโปรดิวเซอร์", description: "เปรียบเทียบทำนองเดียวกันในหลายสไตล์ก่อนสร้างการเรียบเรียงใหม่ใน DAW" },
      { title: "ไอเดียเพลงสำหรับวิดีโอ", description: "ทดลองอารมณ์ใหม่สำหรับคลิป อินโทร หรือฉาก โดยตรวจสอบสิทธิ์การใช้งานก่อนเผยแพร่" },
      { title: "ทดลองแนวเพลง", description: "ทดสอบการเปลี่ยนแนวและพลังงานโดยไม่ต้องสร้างเครื่องดนตรีทุกชิ้นใหม่ด้วยตนเอง" },
      { title: "รูปแบบสร้างสรรค์", description: "ค้นพบจังหวะ ชุดเครื่องดนตรี หรือทิศทางการเรียบเรียงใหม่ให้เพลงที่ติดขัด" },
    ],
    tipsTitle: "ทำอย่างไรให้ได้เพลงรีมิกซ์ AI ที่ดีขึ้น?",
    tipsDescription: "ข้อมูลที่ชัดเจนมักให้ทิศทางที่มีประโยชน์กว่า มองแต่ละผลลัพธ์เป็นเวอร์ชันใหม่ ไม่ใช่การแก้ไขแบบแม่นยำ",
    tips: [
      { title: "ใช้ออดิโอที่ชัดเจน", description: "อัปโหลดไฟล์ที่รองรับ เปิดได้ตามปกติ และมีเมโลดีหรือจังหวะชัดเจน" },
      { title: "เลือกสไตล์ที่ชัด", description: "แนวเพลงหลักหนึ่งแนวมักชัดกว่าสามตัวเลือกที่ขัดแย้งกัน" },
      { title: "บอกการเปลี่ยนแปลงที่ได้ยิน", description: "ระบุกลอง เครื่องดนตรี อารมณ์ หรือพลังงานแทนคำชมที่คลุมเครือ" },
      { title: "เปรียบเทียบผลลัพธ์", description: "ฟังหลายเวอร์ชันแล้วปรับสไตล์หรือคำแนะนำสำหรับการลองครั้งต่อไป" },
    ],
    faqTitle: "คำถามที่พบบ่อยเกี่ยวกับ AI Music Remixer",
    faqDescription: "คำตอบเรื่องออดิโอต้นทาง การเปลี่ยนสไตล์ ไฟล์ คำแนะนำ โหมดบรรเลง และสิทธิ์",
    faqs: [
      { question: "AI Music Remixer ทำอะไร?", answer: "สร้างเพลงรีมิกซ์ฉบับสมบูรณ์จากเพลงที่อัปโหลดตามสไตล์และคำแนะนำ ไม่ใช่โปรแกรมแก้ไขหลายแทร็กแบบแมนนวล" },
      { question: "เปลี่ยนแนวเพลงของตัวเองได้ไหม?", answer: "ได้ อัปโหลดออดิโอที่คุณเป็นเจ้าของหรือได้รับอนุญาตแล้วเลือกสไตล์เป้าหมาย โน้ต เสียงร้อง และรายละเอียดอาจเปลี่ยน" },
      { question: "รองรับไฟล์และข้อจำกัดใดบ้าง?", answer: "รองรับไฟล์ MP3, WAV, M4A และ MP4 จริงที่มีขนาดต่ำกว่า 10 MB และสั้นกว่า 8 นาที" },
      { question: "ต้องเขียนคำแนะนำรีมิกซ์ไหม?", answer: "ไม่จำเป็น ช่องนี้เป็นตัวเลือก หากเขียนให้ใช้ตั้งแต่ 5 ถึง 500 ตัวอักษร" },
      { question: "สร้างรีมิกซ์บรรเลงได้ไหม?", answer: "ได้ เปิดตัวเลือกเฉพาะดนตรีบรรเลงก่อนสร้างเพื่อขอเวอร์ชันไม่มีเสียงร้อง" },
      { question: "การรีมิกซ์ให้สิทธิ์เผยแพร่หรือไม่?", answer: "ไม่ให้สิทธิ์โดยอัตโนมัติ อัปโหลดเฉพาะออดิโอที่เป็นของคุณหรือได้รับอนุญาตและตรวจสอบสิทธิ์ก่อนเผยแพร่" },
      { question: "ผู้เริ่มต้นใช้เครื่องมือรีมิกซ์นี้ได้ไหม?", answer: "ได้ เพียงอัปโหลดไฟล์ที่รองรับ เลือกหนึ่งถึงสามสไตล์ และเพิ่มคำแนะนำเมื่อจำเป็น ไม่ต้องแก้ไขสเต็มหรือมีประสบการณ์กับ DAW" },
      { question: "AI รีมิกซ์ใช้เวลานานเท่าใด?", answer: "ระยะเวลาขึ้นอยู่กับไฟล์ต้นฉบับ คิว และภาระการสร้าง หน้าเว็บจะติดตามงานแบบอะซิงโครนัสและแสดงผลเมื่อเสร็จ" },
    ],
    ctaTitle: "ให้เพลงของคุณมีทิศทางใหม่",
    ctaDescription: "อัปโหลดไอเดียดนตรี เลือกเสียงที่อยากสำรวจ และสร้างเวอร์ชันใหม่เพื่อประเมินผล",
    ctaButton: "เริ่มรีมิกซ์",
  },
  es: {
    metadataTitle: "AI Music Remixer — Cambia el estilo de una canción | Producer AI",
    metadataDescription: "Sube una pista, elige hasta tres estilos y guía una nueva versión con instrucciones opcionales en AI Music Remixer.",
    heroTitle: "AI Music Remixer para nuevas direcciones musicales",
    heroDescription: "Sube una canción, elige un estilo y crea un remix completo que conserve la identidad musical original.",
    howTitle: "¿Cómo remezclar una canción con IA?",
    howDescription: "No necesitas stems ni una línea de tiempo compleja. Empieza con audio autorizado, elige una dirección y escucha el resultado.",
    howSteps: [
      { title: "Sube tu pista", description: "Elige un MP3, WAV, M4A o MP4 de menos de 10 MB y 8 minutos. El archivo se comprueba antes de crear la tarea." },
      { title: "Elige una dirección", description: "Selecciona entre uno y tres estilos y describe, si quieres, el ritmo, los instrumentos, el ambiente o la energía." },
      { title: "Genera y revisa", description: "Sigue el progreso, escucha las versiones devueltas y descarga la dirección que mejor encaje con tu idea." },
    ],
    featuresTitle: "¿Por qué usar nuestro remixador de música con IA?",
    featuresDescription: "El remixer usa una pista como fuente para generar una nueva versión. Está pensado para explorar estilos, no para editar stems o una línea de tiempo con precisión.",
    features: [
      { title: "Trabaja con una canción", description: "Empieza con una grabación y deja que su melodía y estructura guíen el nuevo remix." },
      { title: "Control de estilo", description: "Elige hasta tres géneros. Una selección coherente comunica mejor el destino que varias direcciones contradictorias." },
      { title: "Instrucciones opcionales", description: "Describe ambiente, ritmo, instrumentos o producción en hasta 500 caracteres, o deja el campo vacío." },
      { title: "Modo instrumental", description: "Solicita una versión sin voces para fondos musicales, estudios de arreglos o ideas de producción." },
      { title: "Validación de archivos", description: "La subida comprueba el formato real, el tamaño y la duración del audio antes de crear la tarea." },
      { title: "Estado y resultados", description: "Sigue la tarea asíncrona, escucha las versiones y descarga el resultado que encaje con tu dirección." },
    ],
    usesTitle: "¿Qué puedes hacer con un remixador de música con IA?",
    usesDescription: "Un cambio de estilo ayuda a comparar nuevas direcciones antes de una producción completa. El resultado es un remix completo para escuchar y descargar.",
    uses: [
      { title: "Versiones para producción", description: "Compara la misma melodía en distintos estilos antes de reconstruir el arreglo en un DAW." },
      { title: "Música para vídeo", description: "Crea otro ambiente para un vídeo corto, una intro o una escena respetando los derechos de uso." },
      { title: "Experimentos de género", description: "Prueba cambios de género o energía sin reconstruir manualmente cada instrumento." },
      { title: "Variaciones creativas", description: "Descubre un nuevo tempo, paleta instrumental o dirección de arreglo para una composición bloqueada." },
    ],
    tipsTitle: "¿Cómo conseguir un remix mejor con IA?",
    tipsDescription: "Las entradas claras suelen producir direcciones más útiles. Trata cada resultado como una versión nueva, no como una edición exacta.",
    tips: [
      { title: "Usa audio legible", description: "Sube un archivo compatible real, sin daños y con una idea musical clara." },
      { title: "Elige un estilo enfocado", description: "Un género fuerte suele orientar mejor que tres opciones que se contradicen." },
      { title: "Describe cambios audibles", description: "Menciona batería, instrumentos, ambiente o energía en lugar de palabras de calidad vagas." },
      { title: "Compara resultados", description: "Escucha las versiones y ajusta el estilo o las instrucciones en un nuevo intento." },
    ],
    faqTitle: "Preguntas frecuentes sobre AI Music Remixer",
    faqDescription: "Respuestas sobre audio de origen, cambios de estilo, archivos, instrucciones, salida instrumental y derechos.",
    faqs: [
      { question: "¿Qué hace un remixer de música con IA?", answer: "Toma la melodía y la estructura de una canción subida y genera un remix completo según los estilos e instrucciones elegidos." },
      { question: "¿Puedo cambiar el género de mi propia canción?", answer: "Sí. Sube audio que poseas o puedas usar y elige el estilo objetivo. Las notas, voces y detalles del arreglo pueden cambiar." },
      { question: "¿Qué formatos y límites se admiten?", answer: "Se admiten archivos MP3, WAV, M4A y MP4 reales que ocupen menos de 10 MB y duren menos de 8 minutos." },
      { question: "¿Tengo que escribir instrucciones?", answer: "No. El campo es opcional. Si escribes una descripción, debe tener entre cinco y 500 caracteres." },
      { question: "¿Puedo crear un remix instrumental?", answer: "Sí. Activa Solo instrumental antes de generar para solicitar una versión sin voces." },
      { question: "¿Remezclar una pista me da derechos de publicación?", answer: "No. Sube solo audio propio o autorizado y revisa los derechos correspondientes antes de publicar o distribuir el resultado." },
      { question: "¿Los principiantes pueden usar este remixer?", answer: "Sí. Solo necesitas subir un archivo compatible, elegir entre uno y tres estilos y añadir instrucciones opcionales. No hace falta editar stems ni usar un DAW." },
      { question: "¿Cuánto tarda un remix con IA?", answer: "El tiempo depende del audio, la cola y la carga de generación. La página sigue la tarea asíncrona y muestra las versiones cuando termina el procesamiento." },
    ],
    ctaTitle: "Dale una nueva dirección a tu pista",
    ctaDescription: "Sube una idea musical, elige el sonido que quieres explorar y genera una versión para evaluarla.",
    ctaButton: "Empezar mi remix",
  },
};

const sectionLabels: Record<string, MusicRemixerSeoCopy["labels"]> = {
  en: { workflows: "Remix tips", how: "How it works", features: "Why choose it", uses: "Popular uses", faq: "FAQ", workflowRole: "AI remix workflow" },
  "pt-BR": { workflows: "Fluxos de remix", how: "Como funciona", features: "Recursos", uses: "Usos populares", faq: "Perguntas", workflowRole: "Fluxo de remix com IA" },
  nl: { workflows: "Remixworkflows", how: "Zo werkt het", features: "Functies", uses: "Populaire toepassingen", faq: "Veelgestelde vragen", workflowRole: "AI-remixworkflow" },
  ko: { workflows: "리믹스 워크플로", how: "사용 방법", features: "기능", uses: "주요 활용법", faq: "자주 묻는 질문", workflowRole: "AI 리믹스 워크플로" },
  de: { workflows: "Remix-Workflows", how: "So funktioniert es", features: "Funktionen", uses: "Beliebte Anwendungen", faq: "FAQ", workflowRole: "KI-Remix-Workflow" },
  th: { workflows: "เวิร์กโฟลว์รีมิกซ์", how: "วิธีใช้งาน", features: "ฟีเจอร์", uses: "การใช้งานยอดนิยม", faq: "คำถามที่พบบ่อย", workflowRole: "เวิร์กโฟลว์รีมิกซ์ AI" },
  es: { workflows: "Flujos de remezcla", how: "Cómo funciona", features: "Funciones", uses: "Usos populares", faq: "Preguntas frecuentes", workflowRole: "Flujo de remezcla con IA" },
};

export function getMusicRemixerSeoCopy(locale: string): MusicRemixerSeoCopy {
  const key = copies[locale] ? locale : locale.split("-")[0];
  const content = copies[key] || en;
  const labels = sectionLabels[key] || sectionLabels.en;
  return { ...content, labels };
}
