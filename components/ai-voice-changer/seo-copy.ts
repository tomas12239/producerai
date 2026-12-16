import { voiceChangerSeoLocales } from "./seo-locales";

export type AiVoiceChangerSeoItem = { title: string; description: string };
export type AiVoiceChangerFaq = { question: string; answer: string };

export type AiVoiceChangerSeoCopy = {
  metadataTitle: string;
  metadataDescription: string;
  heroTitle: string;
  heroDescription: string;
  howEyebrow: string;
  howTitle: string;
  howDescription: string;
  steps: AiVoiceChangerSeoItem[];
  featureEyebrow: string;
  featureTitle: string;
  featureDescription: string;
  features: AiVoiceChangerSeoItem[];
  whyEyebrow: string;
  whyTitle: string;
  whyDescription: string;
  reasons: AiVoiceChangerSeoItem[];
  usesEyebrow: string;
  usesTitle: string;
  usesDescription: string;
  uses: AiVoiceChangerSeoItem[];
  tipsEyebrow: string;
  tipsTitle: string;
  tipsDescription: string;
  tips: AiVoiceChangerSeoItem[];
  faqEyebrow: string;
  faqTitle: string;
  faqDescription: string;
  faqs: AiVoiceChangerFaq[];
  ctaTitle: string;
  ctaDescription: string;
  ctaButton: string;
  imageAlts: string[];
};

const en: AiVoiceChangerSeoCopy = {
  metadataTitle: "AI Singing Voice Changer for Songs | Producer AI",
  metadataDescription: "Change the singing voice in a song with AI. Upload your track, choose a vocal range and style, then preview and download the new version online.",
  heroTitle: "AI Singing Voice Changer",
  heroDescription: "Upload a song and guide a new singing voice with the range, tone, mood, and music style you want. Hear the changed vocal version before saving it.",
  howEyebrow: "How it works",
  howTitle: "How Do You Change a Singing Voice in a Song?",
  howDescription: "Use one track as the musical base, describe the new vocal character, and compare the generated performance with your chosen direction.",
  steps: [
    { title: "Upload the source track", description: "Add an MP3, WAV, M4A, or MP4 song under 10 MB and eight minutes that you own or have permission to use." },
    { title: "Set the vocal direction", description: "Choose automatic, lower, or higher range and describe the voice, emotion, genre, and key instruments." },
    { title: "Generate and compare", description: "Follow the task, listen to the changed singing voice online, and download the version that suits the song." },
  ],
  featureEyebrow: "AI features",
  featureTitle: "What Can You Control in the New Singing Voice?",
  featureDescription: "Shape the vocal performance with range and delivery notes while using the uploaded melody and song structure as the source.",
  features: [
    { title: "Source Song and Melody", description: "Keep the uploaded track at the center so the generated vocal follows its melody and song structure." },
    { title: "Everyday Voice Descriptions", description: "Request a clear, breathy, gentle, deep, bright, intimate, or powerful delivery without technical jargon." },
    { title: "Lower or Higher Vocal Range", description: "Let the system choose automatically, or point the performance toward a lower or higher singing range." },
    { title: "Genre and Arrangement Notes", description: "Select up to three compatible styles and add written guidance about mood, rhythm, or important instruments." },
    { title: "Online Voice Preview", description: "Listen to the completed song in your browser and decide whether the new vocal character fits." },
    { title: "Completed Song Version", description: "Download the full generated song with its new vocal character for any use your music rights allow." },
  ],
  whyEyebrow: "Why use it",
  whyTitle: "Why Use Our AI Singing Voice Changer?",
  whyDescription: "Generate complete versions with different vocal ranges, tones, moods, and styles while keeping your source song at the center.",
  reasons: [
    { title: "Compare Vocal Ranges", description: "Hear how the song changes with a lower, higher, softer, or more forceful performance." },
    { title: "Turn Vocal Directions Into a Song", description: "Use instructions such as “warmer and more intimate” to create a complete version the whole team can hear." },
    { title: "Match the Voice to the Arrangement", description: "Adjust the vocal feel, genre, mood, or key instruments when the current combination sounds wrong." },
    { title: "Work Without Voice-Cloning Setup", description: "Describe a general singing character and generate the complete song without collecting a separate real-person voice sample." },
  ],
  usesEyebrow: "Popular uses",
  usesTitle: "When Should You Use an AI Singing Voice Changer?",
  usesDescription: "Use the completed song for original music, creator content, collaborations, and authorized vocal projects.",
  uses: [
    { title: "Songs in Different Vocal Ranges", description: "Create complete lower, higher, softer, brighter, or more powerful versions of the same song." },
    { title: "New Vocal Styles for a Song", description: "Change the delivery while keeping the source melody, rhythm, genre, and instrument mix at the center." },
    { title: "Music for Short-Form Content", description: "Create another vocal version of an authorized song for a teaser, reel, pitch, or short edit." },
    { title: "Music for Teams and Collaborators", description: "Share the completed version with singers, producers, clients, or bandmates for authorized projects." },
  ],
  tipsEyebrow: "Prompt tips",
  tipsTitle: "How Do You Describe a Singing Voice Clearly?",
  tipsDescription: "Start with the sound of the voice itself, then add only the musical details needed to place that voice in the song.",
  tips: [
    { title: "Describe Range and Texture First", description: "Begin with words such as low, high, clear, raspy, smooth, breathy, or full before discussing the genre." },
    { title: "Do Not Request a Real Singer", description: "Describe the performance qualities you need instead of asking the tool to copy a known person's voice." },
    { title: "Add Only Key Musical Context", description: "Mention the mood and one or two important sounds when they directly affect how the vocal should be delivered." },
    { title: "Keep the Request Consistent", description: "Remove instructions that clash, such as asking for both restrained and extremely aggressive singing in the same line." },
  ],
  faqEyebrow: "FAQ",
  faqTitle: "AI Voice Changer for Songs FAQ",
  faqDescription: "Common questions about changing singing voices, supported tracks, vocal range, prompts, generation, downloads, and responsible use.",
  faqs: [
    { question: "What does an AI singing voice changer do?", answer: "It generates a new sung version of your uploaded track while following the source melody and song structure. Your range, voice, mood, and style choices shape the new performance." },
    { question: "What song files can I upload?", answer: "The uploader accepts genuine MP3, WAV, M4A, and MP4 audio files smaller than 10 MB and shorter than eight minutes." },
    { question: "Can I make the singing voice lower or higher?", answer: "Yes. Choose automatic range or guide the result toward a lower or higher performance before generation." },
    { question: "Can this tool copy a famous singer's voice?", answer: "No. Named singer models and real-person voice cloning are not part of this workflow. Use general descriptions for vocal tone and delivery." },
    { question: "How is this different from an AI cover generator?", answer: "This page focuses on the singing voice and vocal range. The cover generator is intended for a broader reinterpretation of a song's genre, arrangement, and overall style." },
    { question: "How long can my voice description be?", answer: "Selected styles and written direction must fit within the combined 500-character limit. A written description needs at least five characters." },
    { question: "What happens if voice generation fails?", answer: "The page shows the failure status, and reserved credits are returned according to the site's current credit rules." },
    { question: "Am I allowed to change any song voice?", answer: "Only upload music you own or have permission to use. A generated version does not remove copyright, performance, likeness, or distribution obligations." },
  ],
  ctaTitle: "Ready to Change the Singing Voice?",
  ctaDescription: "Upload a song you can use, set the range and vocal character, and hear the new version online.",
  ctaButton: "Change the singing voice",
  imageAlts: [
    "Song upload screen for the AI singing voice changer",
    "Lower higher and automatic vocal range controls",
    "Prompt describing the tone and delivery of a singing voice",
    "Online player for a generated song with a changed vocal",
  ],
};

function localized(locale: string): AiVoiceChangerSeoCopy {
  if (locale === "pt-BR") return {
    ...en,
    metadataTitle: "Gerador de cover IA — Mude o estilo | Producer AI", metadataDescription: "Envie uma música e crie um cover com IA em outro estilo. Oriente gênero, clima, instrumentos e sensação vocal diretamente no navegador.", heroTitle: "Gerador de cover IA para novos estilos", heroDescription: "Envie uma faixa, descreva a direção musical e crie um cover com novo gênero, clima e arranjo, mantendo a melodia principal reconhecível.",
    howEyebrow: "Como funciona", howTitle: "Crie um cover com IA em três etapas", howDescription: "Passe de uma música existente para uma nova direção sem reconstruir o arranjo manualmente.", steps: [{title:"Envie sua música",description:"Escolha um MP3, WAV, M4A ou MP4 com menos de 10 MB e oito minutos."},{title:"Descreva a nova direção",description:"Informe gênero, clima, voz, ritmo ou instrumentos e selecione até três estilos."},{title:"Gere e avalie",description:"Inicie a tarefa, ouça os resultados e baixe a versão que combina com sua ideia."}],
    featureEyebrow:"Recursos de IA", featureTitle:"Controles para experimentar novos covers", featureDescription:"Cada controle acompanha uma etapa específica, da faixa original ao áudio final.", features:[{title:"Música enviada como base",description:"Use seu áudio como referência melódica e estrutural."},{title:"Direção em linguagem natural",description:"Descreva voz, instrumentos, energia, ritmo e atmosfera."},{title:"Estilos rápidos",description:"Combine até três gêneros como ponto de partida."},{title:"Mudança guiada pela melodia",description:"Altere a produção sem perder a identidade musical central."},{title:"Progresso assíncrono",description:"A página continua responsiva durante a criação e o salvamento."},{title:"Prévia e download",description:"Ouça os resultados e salve a versão escolhida."}],
    whyEyebrow:"Por que usar", whyTitle:"Teste uma direção antes de refazer a música", whyDescription:"Um cover de estilo ajuda a responder perguntas criativas antes de uma produção completa.", reasons:[{title:"Ouça o contraste",description:"Teste a mesma melodia em jazz, eletrônico, rock, folk ou uma combinação."},{title:"Crie um briefing útil",description:"Transforme ideias vagas em notas de voz, andamento, instrumentos e clima."},{title:"Compare arranjos",description:"Gere outra direção quando o primeiro resultado não funcionar."},{title:"Mantenha o fluxo simples",description:"Envie, descreva, escolha e avalie em um só espaço."}],
    usesEyebrow:"Usos comuns", usesTitle:"Onde um gerador de cover IA ajuda", usesDescription:"Use covers como referências criativas em projetos de música e conteúdo.", uses:[{title:"Compositores e produtores",description:"Compare arranjos antes de gravar novamente."},{title:"Criadores de vídeos curtos",description:"Teste outra energia para uma edição ou conceito."},{title:"Equipes criativas",description:"Compartilhe uma referência sonora, não apenas palavras."},{title:"Estudantes de música",description:"Perceba como instrumentos, groove e clima mudam uma canção."}],
    tipsEyebrow:"Dicas de prompt", tipsTitle:"Escreva uma direção de cover melhor", tipsDescription:"Detalhes musicais concretos dão um alvo mais claro.", tips:[{title:"Defina o destino",description:"Comece pelo gênero ou mistura desejada."},{title:"Descreva a voz",description:"Use qualidades como quente, suave ou potente sem citar cantores reais."},{title:"Escolha instrumentos importantes",description:"Mencione apenas os sons que definem a direção."},{title:"Explique o que preservar",description:"Indique se melodia, groove, emoção ou andamento deve permanecer."}],
    faqEyebrow:"Perguntas", faqTitle:"Dúvidas sobre o gerador de cover IA", faqDescription:"Respostas sobre arquivos, estilos, limites, resultados e uso responsável.", faqs:[{question:"O que este gerador cria?",answer:"Ele cria uma interpretação em outro estilo usando a música enviada como referência."},{question:"Quais arquivos posso enviar?",answer:"MP3, WAV, M4A e MP4 reais com menos de 10 MB e oito minutos."},{question:"Preciso de um prompt longo?",answer:"Não. Escolha até três estilos, escreva uma direção específica ou combine os dois em até 500 caracteres."},{question:"Posso pedir a voz de um cantor?",answer:"Esta versão não oferece clonagem nem modelos de cantores. Descreva características vocais gerais."},{question:"Qual a diferença para um remixer?",answer:"O cover reinterpreta o estilo de uma música; o remixer enfatiza decisões mais amplas de produção e ritmo."},{question:"O que acontece durante a geração?",answer:"Uma tarefa assíncrona mostra o progresso e salva o resultado para ouvir e baixar."},{question:"Posso enviar qualquer música?",answer:"Envie apenas áudio próprio ou com permissão de uso."},{question:"Como melhorar o resultado?",answer:"Altere uma variável por vez: gênero, instrumentos, tags ou o elemento que deve permanecer."}],
    ctaTitle:"Dê uma nova direção musical a uma canção", ctaDescription:"Envie uma faixa autorizada, descreva o estilo e crie um rascunho de cover no navegador.", ctaButton:"Criar cover com IA", imageAlts:["Enviar uma música para um cover com IA","Descrever gênero e clima do cover","Escolher instrumentos e estilos","Avaliar um cover gerado"],
  };
  if (locale === "nl") return {
    ...en,
    metadataTitle:"AI-covergenerator — Verander de stijl | Producer AI", metadataDescription:"Upload een nummer en maak een AI-cover in een nieuwe stijl. Bepaal genre, sfeer, instrumenten en zanggevoel direct in je browser.", heroTitle:"AI-covergenerator voor nieuwe muziekstijlen", heroDescription:"Upload een track, beschrijf de muzikale richting en maak een cover met een ander genre, sfeer en arrangement terwijl de kernmelodie herkenbaar blijft.",
    howEyebrow:"Zo werkt het",howTitle:"Maak een AI-cover in drie stappen",howDescription:"Ga van een bestaand nummer naar een nieuwe richting zonder het arrangement handmatig op te bouwen.",steps:[{title:"Upload je nummer",description:"Kies een MP3, WAV, M4A of MP4 onder 10 MB en acht minuten."},{title:"Beschrijf de nieuwe richting",description:"Noem genre, sfeer, zang, ritme of instrumenten en kies maximaal drie stijlen."},{title:"Genereer en beoordeel",description:"Start de taak, beluister de resultaten en download de passende versie."}],
    featureEyebrow:"AI-functies",featureTitle:"Bediening voor stijlcover-experimenten",featureDescription:"Elke instelling ondersteunt een duidelijk onderdeel van de workflow.",features:[{title:"Eigen nummer als bron",description:"Gebruik je audio als melodische en structurele referentie."},{title:"Natuurlijke beschrijving",description:"Beschrijf zang, instrumenten, energie, ritme en sfeer."},{title:"Snelle stijlen",description:"Combineer maximaal drie genres als startpunt."},{title:"Melodiebewuste bewerking",description:"Verander de productie en houd de muzikale identiteit herkenbaar."},{title:"Asynchrone voortgang",description:"De pagina blijft bruikbaar terwijl de cover wordt gemaakt."},{title:"Luisteren en downloaden",description:"Beluister resultaten en bewaar de gekozen versie."}],
    whyEyebrow:"Waarom gebruiken",whyTitle:"Test een richting voordat je opnieuw produceert",whyDescription:"Een stijlcover beantwoordt creatieve vragen vóór een volledige productiesessie.",reasons:[{title:"Hoor het contrast",description:"Test dezelfde melodie als jazz, elektronisch, rock, folk of een mix."},{title:"Maak een bruikbare briefing",description:"Vertaal vage ideeën naar zang, tempo, instrumenten en sfeer."},{title:"Vergelijk arrangementen",description:"Genereer een andere richting als de eerste niet past."},{title:"Houd het eenvoudig",description:"Upload, beschrijf, kies en beoordeel in één werkruimte."}],
    usesEyebrow:"Veelgebruikte toepassingen",usesTitle:"Waar een AI-covergenerator past",usesDescription:"Gebruik covers als hoorbare referentie voor muziek en content.",uses:[{title:"Songwriters en producers",description:"Vergelijk arrangementen vóór nieuwe opnames."},{title:"Korte-videomakers",description:"Test andere energie voor een edit of concept."},{title:"Creatieve teams",description:"Deel een hoorbare stijlreferentie in plaats van alleen woorden."},{title:"Muziekstudenten",description:"Hoor hoe instrumenten, groove en sfeer veranderen."}],
    tipsEyebrow:"Prompttips",tipsTitle:"Schrijf een betere coverrichting",tipsDescription:"Concrete muzikale details geven een duidelijker doel.",tips:[{title:"Noem de bestemming",description:"Begin met het gewenste genre of de combinatie."},{title:"Beschrijf de zang",description:"Gebruik warm, luchtig of krachtig zonder echte artiesten te noemen."},{title:"Kies belangrijke instrumenten",description:"Noem alleen klanken die de richting bepalen."},{title:"Leg uit wat blijft",description:"Zeg of melodie, groove, emotie of tempo herkenbaar moet blijven."}],
    faqEyebrow:"FAQ",faqTitle:"Vragen over de AI-covergenerator",faqDescription:"Antwoorden over bestanden, stijlen, limieten en verantwoord gebruik.",faqs:[{question:"Wat maakt deze generator?",answer:"Een nieuwe stijlinterpretatie met het geüploade nummer als muzikale referentie."},{question:"Welke bestanden kan ik uploaden?",answer:"Echte MP3-, WAV-, M4A- en MP4-bestanden onder 10 MB en acht minuten."},{question:"Heb ik een lange prompt nodig?",answer:"Nee. Kies maximaal drie stijlen, schrijf een concrete richting of combineer beide binnen 500 tekens."},{question:"Kan ik een bekende stem kiezen?",answer:"Deze versie biedt geen stemklonen of artiestmodellen. Beschrijf algemene stemkenmerken."},{question:"Hoe verschilt dit van een remixer?",answer:"Een cover herinterpreteert één songstijl; een remixer legt meer nadruk op productie en ritme."},{question:"Wat gebeurt tijdens het genereren?",answer:"Een asynchrone taak toont de voortgang en bewaart het resultaat voor afspelen en downloaden."},{question:"Mag ik elk nummer uploaden?",answer:"Upload alleen audio die van jou is of waarvoor je toestemming hebt."},{question:"Hoe verbeter ik het resultaat?",answer:"Verander één variabele tegelijk, zoals genre, instrumenten of wat behouden moet blijven."}],
    ctaTitle:"Geef een nummer een andere muzikale richting",ctaDescription:"Upload een toegestane track, beschrijf de stijl en maak een coverconcept in je browser.",ctaButton:"Start een AI-cover",imageAlts:["Een nummer uploaden voor een AI-cover","Genre en sfeer beschrijven","Instrumenten en stijlen kiezen","Een gegenereerde cover beoordelen"],
  };
  if (locale === "ko") return {
    ...en,
    metadataTitle:"AI 커버 생성기 — 노래 스타일 변경 | Producer AI",metadataDescription:"노래를 업로드하고 새로운 스타일의 AI 커버를 만드세요. 장르, 분위기, 악기와 보컬 느낌을 브라우저에서 직접 지정할 수 있습니다.",heroTitle:"새로운 노래 스타일을 위한 AI 커버 생성기",heroDescription:"트랙을 업로드하고 원하는 음악 방향을 설명해 핵심 멜로디는 알아볼 수 있게 유지하면서 장르, 분위기와 편곡이 달라진 커버를 만드세요.",
    howEyebrow:"이용 방법",howTitle:"세 단계로 AI 노래 커버 만들기",howDescription:"편곡을 처음부터 다시 만들지 않고 기존 곡에 새로운 음악 방향을 적용합니다.",steps:[{title:"노래 업로드",description:"10MB와 8분 미만의 MP3, WAV, M4A 또는 MP4를 선택하세요."},{title:"새 방향 설명",description:"장르, 분위기, 보컬, 리듬이나 악기를 쓰고 스타일을 최대 3개 선택하세요."},{title:"생성하고 확인",description:"작업을 시작하고 결과를 들은 뒤 원하는 버전을 다운로드하세요."}],
    featureEyebrow:"AI 기능",featureTitle:"스타일 커버 실험을 위한 조절 기능",featureDescription:"원본 곡부터 완성된 오디오까지 각 단계에 맞는 기능을 제공합니다.",features:[{title:"업로드한 곡을 기준으로",description:"내 오디오를 멜로디와 구조의 기준으로 사용합니다."},{title:"자연어 방향 설명",description:"보컬, 악기, 에너지, 리듬과 분위기를 설명합니다."},{title:"빠른 장르 태그",description:"새 편곡의 출발점으로 장르를 최대 3개 조합합니다."},{title:"멜로디 중심 스타일 변경",description:"음악의 핵심 정체성을 알아볼 수 있게 유지합니다."},{title:"비동기 진행",description:"커버를 생성하고 저장하는 동안 페이지가 계속 반응합니다."},{title:"미리 듣기와 다운로드",description:"결과를 듣고 원하는 버전을 저장합니다."}],
    whyEyebrow:"사용 이유",whyTitle:"곡을 다시 만들기 전에 방향을 확인하세요",whyDescription:"스타일 커버로 전체 제작에 들어가기 전 창작 아이디어를 빠르게 확인할 수 있습니다.",reasons:[{title:"차이를 직접 듣기",description:"같은 멜로디를 재즈, 전자, 록, 포크 또는 혼합 스타일로 시험합니다."},{title:"실용적인 브리프 만들기",description:"막연한 생각을 보컬, 템포, 악기와 분위기 지시로 바꿉니다."},{title:"편곡 비교",description:"첫 결과가 맞지 않으면 다른 방향을 생성합니다."},{title:"간단한 작업 흐름",description:"한 화면에서 업로드, 설명, 선택과 검토를 진행합니다."}],
    usesEyebrow:"활용 예",usesTitle:"AI 커버 생성기를 활용하는 곳",usesDescription:"음악과 콘텐츠 작업을 위한 들을 수 있는 스타일 참고 자료로 사용하세요.",uses:[{title:"작곡가와 프로듀서",description:"새 녹음 전에 여러 편곡을 비교합니다."},{title:"숏폼 영상 제작자",description:"편집이나 콘셉트에 다른 에너지를 시험합니다."},{title:"크리에이티브 팀",description:"장르 이름 대신 실제로 들을 수 있는 방향을 공유합니다."},{title:"음악 학습자",description:"악기, 그루브와 분위기가 곡을 바꾸는 방식을 듣습니다."}],
    tipsEyebrow:"프롬프트 팁",tipsTitle:"더 좋은 커버 방향 작성하기",tipsDescription:"구체적인 음악 정보가 한 단어보다 선명한 목표를 제공합니다.",tips:[{title:"목표 스타일 쓰기",description:"원하는 장르나 혼합 장르부터 시작하세요."},{title:"보컬 느낌 설명",description:"실제 가수 이름 대신 따뜻한, 부드러운, 강한 같은 특성을 사용하세요."},{title:"중요한 악기 선택",description:"방향을 결정하는 핵심 소리만 적으세요."},{title:"유지할 요소 설명",description:"멜로디, 그루브, 감정이나 속도 중 무엇을 유지할지 쓰세요."}],
    faqEyebrow:"FAQ",faqTitle:"AI 커버 생성기 자주 묻는 질문",faqDescription:"업로드, 스타일, 제한, 결과와 책임 있는 사용에 관한 답변입니다.",faqs:[{question:"이 생성기는 무엇을 만드나요?",answer:"업로드한 노래를 음악 기준으로 사용해 새로운 스타일 해석을 만듭니다."},{question:"어떤 파일을 업로드할 수 있나요?",answer:"10MB와 8분 미만의 실제 MP3, WAV, M4A, MP4 파일을 지원합니다."},{question:"긴 프롬프트가 필요한가요?",answer:"아닙니다. 스타일을 최대 3개 선택하거나 구체적인 방향을 500자 안에서 작성하세요."},{question:"특정 가수의 목소리를 요청할 수 있나요?",answer:"현재 버전은 음성 복제와 가수 모델을 제공하지 않습니다. 일반적인 보컬 특성을 설명하세요."},{question:"리믹서와 무엇이 다른가요?",answer:"커버는 한 곡의 스타일 재해석에 집중하고 리믹서는 제작과 리듬 변경에 더 중점을 둡니다."},{question:"생성 중에는 어떻게 되나요?",answer:"비동기 작업이 진행 상태를 표시하고 결과를 재생과 다운로드용으로 저장합니다."},{question:"아무 노래나 업로드해도 되나요?",answer:"소유하거나 사용 허가를 받은 오디오만 업로드하세요."},{question:"결과를 개선하려면 어떻게 하나요?",answer:"장르, 악기, 태그 또는 유지할 요소를 한 번에 하나씩 수정하세요."}],
    ctaTitle:"한 곡에 새로운 음악 방향을 더하세요",ctaDescription:"사용 권한이 있는 트랙을 업로드하고 스타일을 설명해 브라우저에서 커버 초안을 만드세요.",ctaButton:"AI 커버 시작",imageAlts:["AI 커버용 노래 업로드","커버 장르와 분위기 설명","악기와 스타일 선택","생성된 AI 커버 검토"],
  };
  if (locale === "th") return {
    ...en,
    metadataTitle:"เครื่องมือสร้างเพลงคัฟเวอร์ AI | Producer AI",metadataDescription:"อัปโหลดเพลงแล้วสร้างคัฟเวอร์ AI ในสไตล์ใหม่ กำหนดแนวเพลง อารมณ์ เครื่องดนตรี และลักษณะเสียงร้องได้จากเบราว์เซอร์",heroTitle:"เครื่องมือสร้างเพลงคัฟเวอร์ AI สำหรับสไตล์ใหม่",heroDescription:"อัปโหลดเพลง อธิบายทิศทางดนตรี แล้วสร้างคัฟเวอร์ที่เปลี่ยนแนว อารมณ์ และการเรียบเรียง โดยยังคงทำนองหลักให้จดจำได้",
    howEyebrow:"วิธีใช้งาน",howTitle:"สร้างเพลงคัฟเวอร์ AI ในสามขั้นตอน",howDescription:"เปลี่ยนเพลงเดิมไปสู่ทิศทางใหม่โดยไม่ต้องเรียบเรียงใหม่ทั้งหมดด้วยตนเอง",steps:[{title:"อัปโหลดเพลง",description:"เลือก MP3, WAV, M4A หรือ MP4 ที่เล็กกว่า 10 MB และสั้นกว่า 8 นาที"},{title:"อธิบายทิศทางใหม่",description:"ระบุแนว อารมณ์ เสียงร้อง จังหวะ หรือเครื่องดนตรี และเลือกสไตล์ได้สูงสุด 3 แบบ"},{title:"สร้างและตรวจสอบ",description:"เริ่มงาน ฟังผลลัพธ์ แล้วดาวน์โหลดเวอร์ชันที่ตรงกับไอเดีย"}],
    featureEyebrow:"คุณสมบัติ AI",featureTitle:"การควบคุมสำหรับทดลองสไตล์คัฟเวอร์",featureDescription:"แต่ละส่วนรองรับขั้นตอนที่ชัดเจนตั้งแต่เพลงต้นฉบับจนถึงเสียงที่เสร็จแล้ว",features:[{title:"ใช้เพลงที่อัปโหลด",description:"ใช้เสียงของคุณเป็นข้อมูลอ้างอิงด้านทำนองและโครงสร้าง"},{title:"คำอธิบายภาษาธรรมชาติ",description:"อธิบายเสียงร้อง เครื่องดนตรี พลัง จังหวะ และบรรยากาศ"},{title:"แท็กแนวเพลงด่วน",description:"รวมแนวเพลงได้สูงสุด 3 แบบเป็นจุดเริ่มต้น"},{title:"ปรับสไตล์โดยคำนึงถึงทำนอง",description:"เปลี่ยนงานโปรดักชันโดยยังรักษาเอกลักษณ์ดนตรีหลัก"},{title:"ความคืบหน้าแบบอะซิงโครนัส",description:"หน้าเว็บยังตอบสนองขณะสร้างและบันทึกเพลง"},{title:"ฟังตัวอย่างและดาวน์โหลด",description:"ฟังผลลัพธ์และบันทึกเวอร์ชันที่ต้องการ"}],
    whyEyebrow:"เหตุผลที่ใช้",whyTitle:"ทดลองทิศทางก่อนสร้างเพลงใหม่",whyDescription:"เพลงคัฟเวอร์ช่วยตอบคำถามด้านความคิดสร้างสรรค์ก่อนเริ่มโปรดักชันเต็มรูปแบบ",reasons:[{title:"ฟังความแตกต่าง",description:"ทดลองทำนองเดียวกันในแบบแจ๊ส อิเล็กทรอนิกส์ ร็อก โฟล์ก หรือผสมกัน"},{title:"สร้างบรีฟที่ชัดเจน",description:"เปลี่ยนไอเดียกว้าง ๆ เป็นรายละเอียดเสียงร้อง จังหวะ เครื่องดนตรี และอารมณ์"},{title:"เปรียบเทียบการเรียบเรียง",description:"สร้างทิศทางใหม่เมื่อผลลัพธ์แรกยังไม่เหมาะ"},{title:"ขั้นตอนเรียบง่าย",description:"อัปโหลด อธิบาย เลือก และตรวจสอบในพื้นที่เดียว"}],
    usesEyebrow:"การใช้งานยอดนิยม",usesTitle:"เครื่องมือสร้างคัฟเวอร์ AI เหมาะกับใคร",usesDescription:"ใช้คัฟเวอร์เป็นข้อมูลอ้างอิงสำหรับงานเพลงและคอนเทนต์",uses:[{title:"นักแต่งเพลงและโปรดิวเซอร์",description:"เปรียบเทียบการเรียบเรียงก่อนบันทึกเสียงใหม่"},{title:"ผู้สร้างวิดีโอสั้น",description:"ทดลองพลังที่ต่างออกไปสำหรับงานตัดต่อหรือแนวคิด"},{title:"ทีมสร้างสรรค์",description:"แชร์ตัวอย่างเสียงแทนการอธิบายด้วยคำเพียงอย่างเดียว"},{title:"ผู้เรียนดนตรี",description:"ฟังว่าเครื่องดนตรี กรูฟ และอารมณ์เปลี่ยนเพลงอย่างไร"}],
    tipsEyebrow:"เคล็ดลับพรอมต์",tipsTitle:"เขียนทิศทางคัฟเวอร์ให้ดีขึ้น",tipsDescription:"รายละเอียดดนตรีที่ชัดเจนช่วยกำหนดเป้าหมายได้ดีกว่าคำกว้าง ๆ",tips:[{title:"ระบุปลายทาง",description:"เริ่มจากแนวเพลงหรือการผสมแนวที่ต้องการ"},{title:"อธิบายเสียงร้อง",description:"ใช้คำว่าอบอุ่น นุ่ม หรือทรงพลังแทนการระบุชื่อนักร้องจริง"},{title:"เลือกเครื่องดนตรีสำคัญ",description:"ระบุเฉพาะเสียงหลักที่กำหนดทิศทาง"},{title:"บอกสิ่งที่ต้องรักษา",description:"ระบุว่าทำนอง กรูฟ อารมณ์ หรือความเร็วควรยังคงอยู่"}],
    faqEyebrow:"คำถาม",faqTitle:"คำถามเกี่ยวกับเครื่องมือสร้างคัฟเวอร์ AI",faqDescription:"คำตอบเรื่องไฟล์ สไตล์ ขีดจำกัด ผลลัพธ์ และการใช้งานอย่างรับผิดชอบ",faqs:[{question:"เครื่องมือนี้สร้างอะไร?",answer:"สร้างการตีความเพลงในสไตล์ใหม่โดยใช้เพลงที่อัปโหลดเป็นข้อมูลอ้างอิง"},{question:"อัปโหลดไฟล์อะไรได้บ้าง?",answer:"รองรับ MP3, WAV, M4A และ MP4 จริงที่เล็กกว่า 10 MB และสั้นกว่า 8 นาที"},{question:"ต้องเขียนพรอมต์ยาวไหม?",answer:"ไม่จำเป็น เลือกสไตล์ได้สูงสุด 3 แบบหรือเขียนทิศทางที่ชัดเจนภายใน 500 ตัวอักษร"},{question:"ขอเสียงนักร้องคนใดคนหนึ่งได้ไหม?",answer:"เวอร์ชันนี้ไม่มีการโคลนเสียงหรือโมเดลนักร้อง โปรดอธิบายคุณลักษณะเสียงทั่วไป"},{question:"ต่างจากรีมิกเซอร์อย่างไร?",answer:"คัฟเวอร์เน้นเปลี่ยนสไตล์ของเพลงเดียว ส่วนรีมิกเซอร์เน้นการผลิตและจังหวะมากกว่า"},{question:"ระหว่างสร้างเกิดอะไรขึ้น?",answer:"งานแบบอะซิงโครนัสจะแสดงสถานะและบันทึกผลลัพธ์สำหรับฟังและดาวน์โหลด"},{question:"อัปโหลดเพลงใดก็ได้ไหม?",answer:"อัปโหลดเฉพาะเสียงที่คุณเป็นเจ้าของหรือได้รับอนุญาตให้ใช้"},{question:"ปรับปรุงผลลัพธ์อย่างไร?",answer:"เปลี่ยนทีละตัวแปร เช่น แนวเพลง เครื่องดนตรี แท็ก หรือส่วนที่ต้องการรักษา"}],
    ctaTitle:"มอบทิศทางดนตรีใหม่ให้หนึ่งเพลง",ctaDescription:"อัปโหลดเพลงที่ได้รับอนุญาต อธิบายสไตล์ แล้วสร้างร่างเพลงคัฟเวอร์ในเบราว์เซอร์",ctaButton:"เริ่มสร้างคัฟเวอร์ AI",imageAlts:["อัปโหลดเพลงสำหรับคัฟเวอร์ AI","อธิบายแนวและอารมณ์","เลือกเครื่องดนตรีและสไตล์","ตรวจสอบเพลงคัฟเวอร์ที่สร้างแล้ว"],
  };
  if (locale === "de") return {
    ...en,
    metadataTitle: "KI-Cover-Generator – Songstil ändern | Producer AI",
    metadataDescription: "Lade einen Song hoch und erstelle ein KI-Cover in einem neuen Stil. Beschreibe Stimmung, Instrumente, Gesang und Genre direkt im Browser.",
    heroTitle: "KI-Cover-Generator für neue Songstile",
    heroDescription: "Lade einen Titel hoch, beschreibe die gewünschte Richtung und erstelle ein KI-Songcover mit neuem Genre, neuer Stimmung und neuer Instrumentierung, während die Kernmelodie erkennbar bleibt.",
    howEyebrow: "So funktioniert es", howTitle: "KI-Songcover in drei Schritten erstellen", howDescription: "Verwandle einen vorhandenen Titel in eine klare neue Stilrichtung, ohne das Arrangement von Hand neu aufzubauen.",
    steps: [{ title: "Song hochladen", description: "Wähle eine MP3-, WAV-, M4A- oder MP4-Datei unter 10 MB und acht Minuten." }, { title: "Neue Richtung beschreiben", description: "Nenne Genre, Stimmung, Gesangsgefühl, Rhythmus oder Instrumente und wähle bis zu drei Stile." }, { title: "Erstellen und prüfen", description: "Starte die Aufgabe, höre die fertigen Versionen an und lade die passende Richtung herunter." }],
    featureEyebrow: "KI-Funktionen", featureTitle: "Steuerung für Stil-Cover-Experimente", featureDescription: "Jede Einstellung unterstützt einen konkreten Teil des Cover-Workflows.",
    features: [{ title: "Eigener Song als Quelle", description: "Nutze dein Audio als melodische und strukturelle Referenz." }, { title: "Natürliche Beschreibung", description: "Beschreibe Stimme, Instrumentierung, Energie, Rhythmus und Atmosphäre." }, { title: "Schnelle Genre-Tags", description: "Kombiniere bis zu drei Genres als Ausgangspunkt." }, { title: "Melodiebezogene Neugestaltung", description: "Ändere die Produktion und halte die musikalische Identität erkennbar." }, { title: "Asynchroner Fortschritt", description: "Die Seite bleibt während Erstellung und Speicherung bedienbar." }, { title: "Vorschau und Download", description: "Höre Ergebnisse an und speichere die passende Version." }],
    whyEyebrow: "Warum nutzen", whyTitle: "Eine Songrichtung vor der Neuproduktion prüfen", whyDescription: "Ein Stil-Cover beantwortet kreative Fragen vor einer vollständigen Produktionssession.",
    reasons: [{ title: "Kontrast hören", description: "Teste dieselbe Melodie als Jazz, Elektronik, Rock, Folk oder Mischung." }, { title: "Klares Briefing schreiben", description: "Übersetze vage Wünsche in Angaben zu Stimme, Tempo, Instrumenten und Stimmung." }, { title: "Arrangements vergleichen", description: "Erzeuge eine neue Richtung, wenn die erste zu dicht, weich oder unpassend ist." }, { title: "Einfacher Ablauf", description: "Upload, Beschreibung, Auswahl und Ergebnis bleiben in einem Arbeitsbereich." }],
    usesEyebrow: "Einsatzbereiche", usesTitle: "Wo ein KI-Cover-Generator hilft", usesDescription: "Nutze Stil-Cover als hörbare Referenzen für Musik- und Content-Projekte.",
    uses: [{ title: "Songwriter und Produzenten", description: "Vergleiche Arrangements vor neuen Aufnahmen." }, { title: "Kurzvideo-Creator", description: "Teste eine andere Energie für Edit, Teaser oder Konzept." }, { title: "Kreativteams", description: "Teile eine hörbare Stilreferenz statt nur Genrebegriffe." }, { title: "Musiklernende", description: "Höre, wie Instrumente, Groove und Stimmung einen Song verändern." }],
    tipsEyebrow: "Prompt-Tipps", tipsTitle: "Eine bessere Cover-Richtung schreiben", tipsDescription: "Konkrete musikalische Details geben ein klareres Ziel.",
    tips: [{ title: "Ziel nennen", description: "Beginne mit Genre oder Mischung, etwa entspannter Jazz oder Synth-Pop." }, { title: "Gesangsgefühl beschreiben", description: "Nutze warm, luftig, intim oder kraftvoll statt realer Sängernamen." }, { title: "Wichtige Instrumente wählen", description: "Nenne nur prägende Klänge wie Klavier, Saxofon oder Gitarre." }, { title: "Erhaltenswertes erklären", description: "Lege fest, ob Melodie, Groove, Spannung oder Tempo erkennbar bleiben soll." }],
    faqEyebrow: "FAQ", faqTitle: "Fragen zum KI-Cover-Generator", faqDescription: "Antworten zu Uploads, Stilrichtungen, Grenzen und Ergebnissen.",
    faqs: [{ question: "Was erstellt dieser KI-Cover-Generator?", answer: "Er erzeugt eine neue Stilinterpretation eines hochgeladenen Songs und nutzt den Ausgangstitel als musikalische Referenz." }, { question: "Welche Audiodateien kann ich hochladen?", answer: "Unterstützt werden echte MP3-, WAV-, M4A- und MP4-Dateien unter 10 MB und acht Minuten." }, { question: "Brauche ich einen langen Prompt?", answer: "Nein. Wähle bis zu drei Stile, schreibe eine kurze konkrete Richtung oder kombiniere beides innerhalb von 500 Zeichen." }, { question: "Kann ich die Stimme eines bestimmten Sängers wählen?", answer: "Diese Version bietet keine Stimmenklone oder Sängermodelle. Beschreibe stattdessen allgemeine Stimmeigenschaften." }, { question: "Wie unterscheidet sich das von einem Remixer?", answer: "Hier geht es um die Stilinterpretation eines Songs; ein Remixer betont breitere Produktions- und Rhythmusentscheidungen." }, { question: "Was passiert während der Erstellung?", answer: "Eine asynchrone Aufgabe zeigt ihren Status und speichert das fertige Ergebnis für Vorschau und Download." }, { question: "Darf ich jeden Song hochladen?", answer: "Lade nur Audio hoch, das dir gehört oder für das du eine Erlaubnis hast." }, { question: "Wie verbessere ich ein schwaches Ergebnis?", answer: "Ändere jeweils eine Variable: Genre, Tags, Instrumente oder den Teil, der erhalten bleiben soll." }],
    ctaTitle: "Gib einem Song eine neue musikalische Richtung", ctaDescription: "Lade einen erlaubten Titel hoch, beschreibe den gewünschten Stil und erstelle einen Cover-Entwurf im Browser.", ctaButton: "KI-Cover starten",
    imageAlts: ["Song für ein KI-Cover hochladen", "Genre und Stimmung für ein Cover beschreiben", "Instrumente und Stile auswählen", "Erzeugtes KI-Songcover prüfen"],
  };
  if (locale === "es") return {
    ...en,
    metadataTitle: "Generador de covers IA — Cambia el estilo | Producer AI", metadataDescription: "Sube una canción y crea un cover con IA en otro estilo. Define género, ambiente, instrumentos y sensación vocal directamente en el navegador.", heroTitle: "Generador de covers IA para nuevos estilos", heroDescription: "Sube una canción, describe la dirección que imaginas y crea un cover con otro género, ambiente y arreglo manteniendo reconocible la melodía principal.",
    howEyebrow: "Cómo funciona", howTitle: "Crea un cover con IA en tres pasos", howDescription: "Pasa de una canción existente a una nueva dirección sin reconstruir todo el arreglo.", steps: [{ title: "Sube tu canción", description: "Elige un MP3, WAV, M4A o MP4 de menos de 10 MB y ocho minutos." }, { title: "Describe la nueva dirección", description: "Indica género, ambiente, voz, ritmo o instrumentos y añade hasta tres estilos." }, { title: "Genera y revisa", description: "Inicia la tarea, escucha las versiones y descarga la que encaje con tu idea." }],
    featureEyebrow: "Funciones IA", featureTitle: "Controles para experimentar con covers", featureDescription: "Cada control acompaña una parte concreta del proceso.", features: [{ title: "Canción como entrada", description: "Usa tu audio como referencia melódica y estructural." }, { title: "Dirección en lenguaje natural", description: "Describe voz, instrumentos, energía, ritmo y ambiente." }, { title: "Etiquetas de género", description: "Combina hasta tres géneros como punto de partida." }, { title: "Cambio atento a la melodía", description: "Cambia la producción manteniendo reconocible la identidad musical." }, { title: "Progreso asíncrono", description: "La página sigue disponible mientras se crea y guarda el cover." }, { title: "Escucha y descarga", description: "Reproduce los resultados y guarda la versión adecuada." }],
    whyEyebrow: "Por qué usarlo", whyTitle: "Prueba una dirección antes de rehacer la canción", whyDescription: "Un cover de estilo responde preguntas creativas antes de una producción completa.", reasons: [{ title: "Escucha el contraste", description: "Prueba la misma melodía como jazz, electrónica, rock, folk o una mezcla." }, { title: "Escribe un brief útil", description: "Convierte ideas vagas en notas de voz, tempo, instrumentos y ambiente." }, { title: "Compara arreglos", description: "Genera otra dirección si el primer resultado no encaja." }, { title: "Mantén un flujo sencillo", description: "Sube, describe, selecciona y revisa en un solo espacio." }],
    usesEyebrow: "Usos habituales", usesTitle: "Dónde encaja un generador de covers IA", usesDescription: "Utiliza covers como referencias para proyectos de música y contenido.", uses: [{ title: "Compositores y productores", description: "Compara arreglos antes de volver a grabar." }, { title: "Creadores de vídeo corto", description: "Prueba otra energía para un edit o concepto." }, { title: "Equipos creativos", description: "Comparte una referencia sonora, no solo palabras." }, { title: "Estudiantes de música", description: "Escucha cómo cambian instrumentos, ritmo y ambiente." }],
    tipsEyebrow: "Consejos", tipsTitle: "Escribe una dirección de cover mejor", tipsDescription: "Los detalles musicales ofrecen un objetivo más claro.", tips: [{ title: "Nombra el destino", description: "Empieza por el género o mezcla que buscas." }, { title: "Describe la voz", description: "Usa cálida, aérea, íntima o potente sin nombrar cantantes reales." }, { title: "Elige instrumentos clave", description: "Menciona solo los sonidos que definen la dirección." }, { title: "Explica qué conservar", description: "Aclara si deben mantenerse melodía, ritmo, emoción o velocidad." }],
    faqEyebrow: "Preguntas", faqTitle: "Preguntas sobre el generador de covers IA", faqDescription: "Respuestas sobre archivos, estilos, límites y resultados.", faqs: [{ question: "¿Qué crea este generador de covers?", answer: "Crea una interpretación con otro estilo usando la canción subida como referencia musical." }, { question: "¿Qué archivos puedo subir?", answer: "Acepta MP3, WAV, M4A y MP4 reales de menos de 10 MB y ocho minutos." }, { question: "¿Necesito un prompt largo?", answer: "No. Elige hasta tres estilos, escribe una dirección concreta o combina ambos sin superar 500 caracteres." }, { question: "¿Puedo pedir la voz de un cantante?", answer: "Esta versión no ofrece clonación de voz ni modelos de cantantes. Describe cualidades vocales generales." }, { question: "¿En qué se diferencia de un remixer?", answer: "Este flujo reinterpreta el estilo de una canción; el remixer se centra más en decisiones de producción y ritmo." }, { question: "¿Qué ocurre durante la generación?", answer: "Una tarea asíncrona muestra su estado y guarda el resultado para escucharlo y descargarlo." }, { question: "¿Puedo subir cualquier canción?", answer: "Sube solo audio de tu propiedad o que tengas permiso para utilizar." }, { question: "¿Cómo mejoro un resultado?", answer: "Cambia una variable cada vez: género, etiquetas, instrumentos o el elemento que debe conservarse." }],
    ctaTitle: "Dale otra dirección musical a una canción", ctaDescription: "Sube una canción autorizada, describe el estilo y crea un borrador de cover en el navegador.", ctaButton: "Crear un cover IA", imageAlts: ["Subir una canción para un cover IA", "Describir género y ambiente", "Seleccionar instrumentos y estilos", "Revisar un cover generado"],
  };
  return en;
}

function getLegacyAiVoiceChangerSeoCopy(locale: string) {
  const normalized = locale === "pt" ? "pt-BR" : locale.split("-")[0] === "pt" ? "pt-BR" : locale.split("-")[0];
  const base = localized(normalized);
  const overrides: Record<string, Partial<AiVoiceChangerSeoCopy>> = {
    "pt-BR": {
      metadataTitle: "Modificador de voz com IA — Nova voz cantada | Producer AI",
      metadataDescription: "Envie uma música e gere uma nova versão cantada com direção vocal, gênero, clima e instrumentos definidos por você.",
      heroTitle: "Modificador de voz com IA para novas versões cantadas",
      heroDescription: "Envie uma faixa autorizada, descreva o caráter vocal desejado e crie uma nova interpretação sem clonar a voz de uma pessoa real.",
      howTitle: "Crie uma nova versão vocal em três etapas",
      featureTitle: "Controles para orientar uma nova voz cantada",
      faqTitle: "Dúvidas sobre o modificador de voz com IA",
      ctaButton: "Criar nova versão vocal",
    },
    nl: {
      metadataTitle: "AI-stemveranderaar — Nieuwe zangversie | Producer AI",
      metadataDescription: "Upload een nummer en maak een nieuwe gezongen versie met een brede stemrichting, genre, sfeer en instrumentatie.",
      heroTitle: "AI-stemveranderaar voor nieuwe zangversies",
      heroDescription: "Upload toegestane audio, beschrijf het gewenste stemkarakter en maak een nieuwe interpretatie zonder een echte stem te klonen.",
      howTitle: "Maak een nieuwe zangversie in drie stappen",
      featureTitle: "Bediening voor een nieuwe zangrichting",
      faqTitle: "Vragen over de AI-stemveranderaar",
      ctaButton: "Nieuwe zangversie maken",
    },
    ko: {
      metadataTitle: "AI 보이스 체인저 — 새로운 노래 목소리 | Producer AI",
      metadataDescription: "노래를 업로드하고 보컬 특성, 장르, 분위기와 악기를 지정해 새로운 가창 버전을 만드세요.",
      heroTitle: "새로운 가창 버전을 위한 AI 보이스 체인저",
      heroDescription: "사용 권한이 있는 오디오를 업로드하고 원하는 보컬 특성을 설명해 실제 인물의 목소리를 복제하지 않는 새 버전을 만드세요.",
      howTitle: "세 단계로 새 보컬 버전 만들기",
      featureTitle: "새로운 보컬 방향을 위한 컨트롤",
      faqTitle: "AI 보이스 체인저 FAQ",
      ctaButton: "새 보컬 버전 만들기",
    },
    de: {
      metadataTitle: "KI-Stimmenveränderer — Neue Gesangsversion | Producer AI",
      metadataDescription: "Lade einen Song hoch und erstelle eine neue Gesangsversion mit gewünschtem Stimmcharakter, Genre, Stimmung und Instrumentierung.",
      heroTitle: "KI-Stimmenveränderer für neue Gesangsversionen",
      heroDescription: "Lade erlaubtes Audio hoch, beschreibe den gewünschten Stimmcharakter und erstelle eine neue Interpretation ohne eine reale Person zu klonen.",
      howTitle: "Neue Gesangsversion in drei Schritten erstellen",
      featureTitle: "Steuerung für eine neue Gesangsrichtung",
      faqTitle: "Fragen zum KI-Stimmenveränderer",
      ctaButton: "Neue Gesangsversion erstellen",
    },
    th: {
      metadataTitle: "เครื่องมือเปลี่ยนเสียงร้อง AI — เวอร์ชันใหม่ | Producer AI",
      metadataDescription: "อัปโหลดเพลงแล้วสร้างเวอร์ชันร้องใหม่ โดยกำหนดลักษณะเสียง แนวเพลง อารมณ์ และเครื่องดนตรีได้",
      heroTitle: "เครื่องมือเปลี่ยนเสียงร้อง AI สำหรับเวอร์ชันใหม่",
      heroDescription: "อัปโหลดเสียงที่ได้รับอนุญาต อธิบายลักษณะเสียงที่ต้องการ แล้วสร้างการตีความใหม่โดยไม่โคลนเสียงบุคคลจริง",
      howTitle: "สร้างเวอร์ชันเสียงร้องใหม่ในสามขั้นตอน",
      featureTitle: "ตัวควบคุมทิศทางเสียงร้องใหม่",
      faqTitle: "คำถามเกี่ยวกับเครื่องมือเปลี่ยนเสียงร้อง AI",
      ctaButton: "สร้างเวอร์ชันเสียงร้องใหม่",
    },
    es: {
      metadataTitle: "Cambiador de voz con IA — Nueva voz cantada | Producer AI",
      metadataDescription: "Sube una canción y crea una nueva versión cantada con el carácter vocal, género, ambiente e instrumentos que describas.",
      heroTitle: "Cambiador de voz con IA para nuevas versiones cantadas",
      heroDescription: "Sube audio autorizado, describe el carácter vocal y crea una nueva interpretación sin clonar la voz de una persona real.",
      howTitle: "Crea una nueva versión vocal en tres pasos",
      featureTitle: "Controles para orientar una nueva voz cantada",
      faqTitle: "Preguntas sobre el cambiador de voz con IA",
      ctaButton: "Crear nueva versión vocal",
    },
  };
  return { ...base, ...(overrides[normalized] || {}) };
}

export function getAiVoiceChangerSeoCopy(locale: string): AiVoiceChangerSeoCopy {
  const normalized = locale.toLowerCase() === "pt-br" ? "pt-BR" : locale.split("-")[0].toLowerCase();
  return voiceChangerSeoLocales[normalized] ?? en;
}
