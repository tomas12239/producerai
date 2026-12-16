import type { StudioToolSeoPageData } from "./studio-tool-seo-section";
import type { ExtenderWorkspaceCopy } from "./music-extender-workspace";
import type { HumWorkspaceCopy } from "./hum-to-song-workspace";
import type { AudioCutterCopy } from "./audio-cutter-workspace";
import type { KeyBpmCopy } from "./key-bpm-finder-workspace";
import type { SlowedReverbCopy } from "./slowed-reverb-workspace";
import { STUDIO_LOCALE_OVERRIDES } from "./seo-locales";

export type ProducerStudioToolSlug =
  | "ai-music-extender"
  | "ai-stem-splitter"
  | "hum-to-song"
  | "audio-cutter"
  | "key-bpm-finder"
  | "slowed-and-reverb-generator";

export const EN_STUDIO_SEO: Record<ProducerStudioToolSlug, StudioToolSeoPageData> = {
  "ai-music-extender": {
    slug: "ai-music-extender",
    workspaceId: "ai-music-extender-workspace",
    ogImage: "/imgs/tools-og/ai-music-extender.png",
    imageAlt: "Producer AI Music Extender timeline interface showing seamless song continuation from timestamp",
    metadataTitle: "AI Music Extender — Extend Any Song Seamlessly Online | Producer AI",
    metadataDescription: "Use Producer AI Music Extender to extend song clips online with matched tempo, harmony, and vocal tone. Add a bridge, chorus, or outro from any timestamp.",
    heroTitle: "AI Music Extender",
    heroDescription: "Upload a short riff, vocal demo, or AI track and pick the exact second to continue from. Generate natural bridges, second verses, and full endings without tempo jumps.",
    overviewEyebrow: "Seamless Song Continuation",
    overviewTitle: "What the AI Music Extender Builds Onto Your Track",
    overviewBody: [
      "Finishing a promising thirty-second hook often stalls when the chorus energy drops or an ending arrives too abruptly. Producer AI Music Extender analyzes the rhythmic grid, chord progression, and mix density of your uploaded clip before composing fresh musical bars that lock onto your chosen continuation timestamp.",
      "Whether you want to extend song online from a rough acoustic bounce, stretch a short instrumental loop for a long YouTube commentary, or add a dramatic final chorus to an AI draft created on our homepage, the engine keeps phrasing coherent so listeners hear one continuous arrangement instead of a stitched splice."
    ],
    overviewHighlights: [
      "Precision timestamp slider from second 1 to clip end",
      "Matches original BPM, harmonic scale, and mix texture",
      "Supports continuation lyrics or pure instrumental extension",
      "One-click Studio handoff to Vocal Remover, Remixer, or Cutter"
    ],
    howEyebrow: "Three-Step Arrangement",
    howTitle: "How to Extend a Song Seamlessly With AI Online",
    howDescription: "Go from a short musical sketch to a complete radio-length arrangement in three studio steps.",
    steps: [
      {
        title: "Drop a Track or Send From Studio",
        description: "Upload any MP3, WAV, M4A, or MP4 file up to 10 MB, or click Extend directly on a song inside My Creations so the audio loads automatically."
      },
      {
        title: "Dial the Exact Continue Timestamp",
        description: "Slide the continuation marker to the bar where the new section should enter—right after a verse cadence, right before a fade, or inside an open drum break."
      },
      {
        title: "Guide the Next Section & Export",
        description: "Write continuation lyrics or turn on Instrumental mode, pick style and mood cues, then audition and download the extended master."
      }
    ],
    featuresEyebrow: "Continuation Controls",
    featuresTitle: "Core Capabilities of Our Online AI Song Extender",
    featuresDescription: "Purpose-built controls keep every extended chorus, bridge, and outro musically anchored to your source audio.",
    features: [
      {
        title: "Exact Continue-At Marker",
        description: "Instead of blindly appending after silence, place the seam on an energetic downbeat so transition fills land right in pocket."
      },
      {
        title: "Vocal Continuity & Gender Control",
        description: "Direct whether the extended passage keeps an intimate vocal delivery, introduces soaring harmonies, or switches cleanly into an instrumental solo."
      },
      {
        title: "Style & Mood Steering",
        description: "Keep the existing genre locked or nudge the second half toward cinematic swells, upbeat synth layers, or stripped acoustic closure."
      },
      {
        title: "Long-Form Lyrics Prompting",
        description: "Paste up to 5,000 characters of structured [Verse 2], [Bridge], and [Outro] lines so your song tells a complete story."
      },
      {
        title: "Studio-Grade R2 Archival",
        description: "Every completed extension is saved inside My Creations so you can compare versions and chain directly into stem separation or remixing."
      },
      {
        title: "Automatic Credit Safeguard",
        description: "If upstream synthesis encounters an audio rejection or error, spent credits return to your balance automatically."
      }
    ],
    workflowsEyebrow: "Connected Production Pipeline",
    workflowsTitle: "Extend Short Demos Into Full Songs Across Producer AI",
    workflowsDescription: "Chain the AI Music Extender with our other studio tools without downloading and re-uploading files between tabs.",
    workflows: [
      {
        title: "Homepage Draft to Full Single",
        description: "Generate a sharp initial groove on the homepage, hit Extend right on the result card, and build out a complete bridge plus final chorus."
      },
      {
        title: "Hummed Melody to Extended Track",
        description: "Capture an eight-bar melody in Hum to Song, then pass the produced sketch here to stretch it into a three-minute release."
      },
      {
        title: "Trim Before You Extend",
        description: "Use Audio Cutter first to slice off a messy tail or long silence, ensuring the extender reads a clean harmonic cadence at the seam."
      },
      {
        title: "Extend Then Split Stems",
        description: "Once your extended arrangement lands, click Split Stems to pull isolated drums, bass, and lead vocals for DAW mixing."
      },
      {
        title: "Instrumental Loop to Video Bed",
        description: "Toggle Instrumental ON to lengthen a twenty-second background loop into a steady, distraction-free bed for tutorials or vlogs."
      },
      {
        title: "Key & BPM Check Before Finishing",
        description: "Send your extended track into Key and BPM Finder to log Camelot notation before dropping it into DJ playlists or sample packs."
      }
    ],
    specsEyebrow: "Audio Specifications",
    specsTitle: "AI Music Extender Formats & Continuation Parameters",
    specsDescription: "Verify supported upload constraints and continuation parameters before rendering your extended track.",
    specs: [
      { label: "Accepted Audio Formats", value: "MP3, WAV, M4A, MP4", benefit: "Covers DAW bounces, phone voice memos, and Studio exports" },
      { label: "Maximum Upload Size", value: "10 MB per source clip", benefit: "Fast cloud upload while retaining clean stereo detail" },
      { label: "Continuation Model", value: "V5 Neural Continuation", benefit: "Strong rhythmic lock and smoother harmonic phrasing across seams" },
      { label: "Timestamp Granularity", value: "1-second slider precision", benefit: "Pinpoint the downbeat right before a chorus or fade-out" },
      { label: "Lyrics / Prompt Window", value: "Up to 5,000 characters", benefit: "Room for full second verses, bridges, and spoken outros" },
      { label: "Studio Chaining", value: "Direct 1-Click Handoff", benefit: "Push outputs to Vocal Remover, Remixer, Cover, or Audio Cutter" }
    ],
    scenariosEyebrow: "Real Creator Scenarios",
    scenariosTitle: "Where Creators Use an AI Music Extender Every Day",
    scenariosDescription: "From video editors stretching background beds to songwriters escaping loop fatigue, targeted continuation saves hours.",
    scenarios: [
      {
        title: "Add a Bridge or Outro to AI Music",
        description: "Turn abrupt endings into natural fade-outs, guitar solos, or dramatic key-change finales that feel ready for streaming playlists."
      },
      {
        title: "Extend Instrumental Loops for Video Editing",
        description: "Video producers often love a 45-second intro cue that runs short on a three-minute timeline; extending preserves motif continuity without obvious copy-paste loops."
      },
      {
        title: "Develop Eight-Bar Beat Sketches",
        description: "Beatmakers upload a tight drum-and-chord bounce and test fresh arrangement shifts—dropping percussion out for a verse or lifting energy into a drop."
      },
      {
        title: "Rescue Vintage Voice-Memo Ideas",
        description: "Singers feed short guitar-and-voice drafts into the extender to hear multiple melodic directions for a missing second verse."
      }
    ],
    tipsEyebrow: "Studio Best Practices",
    tipsTitle: "Pro Tips for the Best AI Music Extender Transitions",
    tipsDescription: "Small adjustments to your source clip and seam timestamp dramatically elevate continuation realism.",
    tips: [
      {
        title: "Place Continue-At Two Seconds Before Silence",
        description: "Avoid setting the marker inside a quiet fade-out. Stopping right while drums and chords still carry energy gives the model clear rhythmic momentum."
      },
      {
        title: "Use Structural Bracket Tags in Lyrics",
        description: "Label sections with [Verse 2], [Pre-Chorus], [Bridge], or [Outro] so the vocal phrasing rises and resolves on natural bar boundaries."
      },
      {
        title: "Match Your Style Chips to the Source Vibe",
        description: "Selecting one or two closely aligned genre tags prevents abrupt timbre shifts unless you intentionally want a genre-switch breakdown."
      },
      {
        title: "Clean Rough Endings in Audio Cutter First",
        description: "If your clip ends with room noise or an accidental chord hit, trim those last two seconds in Audio Cutter before running the extension."
      }
    ],
    faqEyebrow: "Common Questions",
    faqTitle: "AI Music Extender Frequently Asked Questions",
    faqDescription: "Answers covering continuation timing, instrumental mode, vocal matching, and studio rights.",
    faqs: [
      {
        question: "How does the AI Music Extender match the tempo and key of my clip?",
        answer: "The V5 audio continuation engine inspects the rhythmic pulse, harmonic progression, and instrumentation leading up to your selected continue-at second, then composes new audio that locks onto that tempo and tonal center."
      },
      {
        question: "Can I extend an instrumental beat without adding vocals?",
        answer: "Yes. Toggle Instrumental ON before clicking Extend, choose your genre and mood cues, and the model will continue purely with instruments."
      },
      {
        question: "Where should I set the Continue At timestamp?",
        answer: "Setting the marker 2 to 5 seconds before the clip ends—while the beat and chords are still active—typically produces the cleanest musical handoff."
      },
      {
        question: "Can I extend songs I already generated on Producer AI?",
        answer: "Yes. Every song generated on our homepage or listed in My Creations has a one-click Extend button that preloads the audio right into this workspace."
      },
      {
        question: "What happens if the uploaded song matches a copyrighted commercial catalog?",
        answer: "Protected commercial recordings may be declined by upstream copyright filters; when a request fails or is rejected, any deducted credits are automatically refunded."
      },
      {
        question: "Can I chain an extended song into stem splitting or vocal removal?",
        answer: "Absolutely. Immediately below every finished extended track you will see Continue in Studio buttons for Vocal Remover, Split Stems, Remix, Trim, and Key & BPM analysis."
      }
    ],
    ctaTitle: "Ready to Finish Your Half-Written Track?",
    ctaDescription: "Drop your clip above, mark the exact continuation second, and build a complete arrangement in minutes.",
    ctaButton: "Launch AI Music Extender"
  },

  "ai-stem-splitter": {
    slug: "ai-stem-splitter",
    workspaceId: "ai-stem-splitter-workspace",
    ogImage: "/imgs/tools-og/ai-stem-splitter.png",
    imageAlt: "Producer AI Stem Splitter multi-track console showing vocals, drums, bass, and instrument lanes",
    metadataTitle: "AI Stem Splitter — Split Any Song Into Vocals, Drums & Bass | Producer AI",
    metadataDescription: "Separate any song into clean vocal, drum, bass, and instrumental stems online with Producer AI Stem Splitter. Built for DJ mashups, remixing, and practice.",
    heroTitle: "AI Stem Splitter",
    heroDescription: "Break mixed stereo songs apart into isolated vocals, drums, bass, guitar, piano, and backing instruments online—ready for DAW remixing, DJ sets, and live rehearsal.",
    overviewEyebrow: "Multi-Track Audio Isolation",
    overviewTitle: "What Producer AI Stem Splitter Extracts From a Stereo Mix",
    overviewBody: [
      "A finished stereo MP3 fuses drums, basslines, harmonies, and lead singers into two flat channels. Producer AI Stem Splitter applies neural source separation directly in the cloud so you can split song into stems without installing heavy desktop plugins or draining laptop CPU.",
      "Choose Multi-Stem Split to break dense arrangements into discrete rhythmic and melodic parts, or switch to 2-Track Vocal Isolation whenever you just need a crisp acapella and backing instrumental. Every extracted lane can be auditioned on the spot and routed straight into our Remixer, Voice Changer, or Add Vocals tools."
    ],
    overviewHighlights: [
      "Multi-stem separation for vocals, drums, bass, and instruments",
      "Instant 2-stem vocal/instrumental switch inside the same deck",
      "Individual play, scrub, and direct download for every stem",
      "Smart Studio handoffs: send vocals to Add Instrumental or beats to Add Vocals"
    ],
    howEyebrow: "Stem Extraction Steps",
    howTitle: "How to Split an MP3 Into Vocals, Drums, Bass & Instruments Online",
    howDescription: "Extract remix-ready multitrack stems from any mixed song in three clean steps.",
    steps: [
      {
        title: "Upload Your Mix or Send From Creations",
        description: "Pick an MP3, WAV, M4A, or MP4 track up to 10 MB (under 6 minutes), or send any Producer AI generation directly via the Split Stems studio pill."
      },
      {
        title: "Select Multi-Stem Split Mode",
        description: "Multi-Stem mode is active by default to separate distinct musical layers; toggle to Vocal Separation anytime for fast 2-track karaoke stems."
      },
      {
        title: "Preview Each Lane & Continue in Studio",
        description: "Audition every isolated track in the bottom deck, download clean files, or hand a single stem straight into Add Vocals, Add Instrumental, or Audio Cutter."
      }
    ],
    featuresEyebrow: "Separation Engine",
    featuresTitle: "Why Producers & DJs Rely on Our Online 4-Stem Separator",
    featuresDescription: "Engineered for clean transient preservation, balanced vocal presence, and instant handoff into your creative chain.",
    features: [
      {
        title: "Multi-Instrument Layer Isolation",
        description: "Unmix drums, low-end bass, vocals, and harmonic instruments so you can mute, sample, or re-balance individual parts."
      },
      {
        title: "Punchy Drum & Bass Retention",
        description: "Kicks, snares, and sub-bass fundamentals stay focused instead of washing out with phasey cymbal artifacts."
      },
      {
        title: "Zero Local GPU Required",
        description: "All heavy neural inference runs on remote cloud servers, letting you split tracks from a Chromebook, tablet, or phone."
      },
      {
        title: "Smart Stem-Aware Studio Handoffs",
        description: "Isolated Vocal lanes offer 1-click Add Instrumental and Change Voice buttons, while Instrumental lanes offer Add Vocals and Extend."
      },
      {
        title: "Unified Creations Archive",
        description: "Finished stem separation runs automatically appear inside My Creations so you never misplace an extracted acapella or drum break."
      },
      {
        title: "Built-In Deck Scrubbing & Volume",
        description: "Audition bleed levels closely using the sticky bottom transport bar before downloading or importing into Ableton, FL Studio, or Logic."
      }
    ],
    workflowsEyebrow: "Stem-to-Remix Pipeline",
    workflowsTitle: "Extract Drum, Bass & Vocal Stems for Connected Studio Workflows",
    workflowsDescription: "Splitting a track is step one—our one-click studio bridge turns isolated stems into completely new productions.",
    workflows: [
      {
        title: "Extract Acapella → Build New Backing Track",
        description: "Isolate the lead vocal stem here, click Add Instrumental right on the Vocal card, and dress that vocal in an entirely new genre."
      },
      {
        title: "Pull Instrumental → Record Fresh Vocals",
        description: "Keep the clean backing mix, send it to Add Vocals to Music, and pair it with original verses written in our AI Lyrics Generator."
      },
      {
        title: "Isolate Drums & Loops → Trim Samples",
        description: "Route a crisp drum stem directly into Audio Cutter to crop an exact 4-bar break with smooth fades for your sampler."
      },
      {
        title: "Check Harmonic Key Before Mashups",
        description: "Send separated stems into Key and BPM Finder to verify Camelot compatibility before blending two songs in a live DJ set."
      },
      {
        title: "Swap Singer Timbre on Isolated Vocals",
        description: "Route the extracted vocal line to AI Voice Changer to audition alternate vocal textures without muddying the backing drums."
      },
      {
        title: "Create Atmospheric Vocal Edits",
        description: "Drop an isolated vocal or stripped piano stem into Slowed and Reverb Generator for lush cinematic TikTok and Reels intros."
      }
    ],
    specsEyebrow: "Technical Breakdown",
    specsTitle: "AI Stem Splitter Modes vs. Traditional Vocal Removal",
    specsDescription: "Understand the difference between multi-stem unmixing and standard 2-stem vocal separation.",
    specs: [
      { label: "Multi-Stem Mode", value: "Vocals, Drums, Bass & Instruments", benefit: "Full granular control for remixers, sample makers, and band practice" },
      { label: "2-Stem Mode", value: "Vocals + Combined Instrumental", benefit: "Fastest path for karaoke backing tracks and acapella extraction" },
      { label: "Supported Inputs", value: "MP3, WAV, M4A, MP4", benefit: "No pre-conversion needed from desktop DAWs or mobile downloads" },
      { label: "Track Length Limit", value: "Up to 6 minutes (10 MB)", benefit: "Handles full-length pop singles, rap beats, and club edits" },
      { label: "Playback & Export", value: "Per-Stem Player + Direct MP3", benefit: "Inspect each stem independently before downloading" },
      { label: "Cloud Persistence", value: "Archived in My Creations", benefit: "Return anytime to re-download or hand off stems to another tool" }
    ],
    scenariosEyebrow: "Hands-On Use Cases",
    scenariosTitle: "Real DJ, Producer & Musician Stem Separation Scenarios",
    scenariosDescription: "See how performers, teachers, and beatmakers put multi-stem isolation to work daily.",
    scenarios: [
      {
        title: "DJ Stem Separation for Live Mashups",
        description: "Pull clean vocals from a chart track and pair them over an underground house drum groove without clashing basslines."
      },
      {
        title: "Practice Drums, Bass, or Guitar Minus One",
        description: "Students mute their own instrument or study tricky bass fills in isolation to nail timing and articulation faster."
      },
      {
        title: "Sample Flipping & Beat Production",
        description: "Extract chord progressions, keys, or percussion grooves cleanly so you can chop and re-pitch them cleanly in a DAW."
      },
      {
        title: "Post-Production Dialogue & Music Cleanup",
        description: "Video editors isolate overpowering backing music from vocal performances to re-balance levels cleanly on final cuts."
      }
    ],
    tipsEyebrow: "Clean Separation Advice",
    tipsTitle: "Best Practices for Cleaner AI Stem Splitter Results",
    tipsDescription: "Get noticeably crisper acapellas and punchier drum stems by following four practical habits.",
    tips: [
      {
        title: "Start With High-Bitrate Source Audio",
        description: "Uncompressed WAV or 320 kbps MP3 files preserve stereo imaging cues that neural splitters rely on to separate vocals from synths."
      },
      {
        title: "Trim Dead Intro/Outro Noise First",
        description: "Keep your clip focused on the musical portion using Audio Cutter if the file runs close to the 6-minute or 10 MB limit."
      },
      {
        title: "Pick 2-Stem Mode When You Only Need Karaoke",
        description: "If you do not need separate drums and bass, 2-stem vocal separation keeps the instrumental glue tighter with fewer sub-band seams."
      },
      {
        title: "Re-Mix Gently With Light Reverb",
        description: "Adding subtle room reverb in your DAW or Slowed & Reverb Generator hides microscopic high-frequency separation edges effortlessly."
      }
    ],
    faqEyebrow: "Stem Splitter FAQ",
    faqTitle: "AI Stem Splitter Frequently Asked Questions",
    faqDescription: "Everything you need to know about separated stems, audio formats, and remix workflows.",
    faqs: [
      {
        question: "What stems does the AI Stem Splitter separate?",
        answer: "In Multi-Stem mode, the engine separates vocals and distinct instrumental layers such as drums, bass, and harmonic accompaniment. You can also toggle to 2-stem mode for fast Vocals + Instrumental splits."
      },
      {
        question: "How is AI Stem Splitter different from AI Vocal Remover?",
        answer: "AI Vocal Remover defaults to fast 2-track separation (Vocals vs. Backing Track), whereas AI Stem Splitter defaults directly to multi-stem separation for producers and DJs who want drums, bass, and instruments isolated separately."
      },
      {
        question: "Do I need to download stems to use them in other Producer AI tools?",
        answer: "No. Every separated track displays one-click Continue in Studio buttons—like Add Instrumental on Vocal stems or Add Vocals on Instrumental stems."
      },
      {
        question: "What file formats and sizes are accepted?",
        answer: "Upload MP3, WAV, M4A, or MP4 files up to 10 MB and 6 minutes long."
      },
      {
        question: "Where can I find my separated stems later?",
        answer: "Completed separations are saved directly into your My Creations library so you can play, download, or chain them anytime."
      },
      {
        question: "Will splitting stems work on songs generated by Producer AI?",
        answer: "Yes! Click Split Stems on any generated song card on the homepage or inside My Creations to preload it automatically."
      }
    ],
    ctaTitle: "Ready to Unmix Your Song Into Clean Stems?",
    ctaDescription: "Upload your track above to isolate vocals, drums, bass, and instruments in under a minute.",
    ctaButton: "Split Audio Stems Now"
  },

  "hum-to-song": {
    slug: "hum-to-song",
    workspaceId: "hum-to-song-workspace",
    ogImage: "/imgs/tools-og/hum-to-song.png",
    imageAlt: "Producer AI Hum to Song microphone recorder transforming a hummed tune into full studio production",
    metadataTitle: "Hum to Song AI — Turn Your Hummed Melody Into a Full Song | Producer AI",
    metadataDescription: "Hum, whistle, or upload a phone voice memo and transform it into a full studio song online with Producer AI Hum to Song. Keep your exact melody in any genre.",
    heroTitle: "Hum to Song AI",
    heroDescription: "Record a quick hummed melody right through your browser mic or upload a phone voice note. Producer AI builds drums, chords, bass, and vocals locked to your original tune.",
    overviewEyebrow: "Melody-First Song Creation",
    overviewTitle: "How Hum to Song Turns Raw Voice Memos Into Full Arrangements",
    overviewBody: [
      "Great hooks rarely strike while you are seated in front of a MIDI keyboard—they appear in the shower, on a walk, or late at night as a hummed riff. Hum to Song AI captures that raw melodic contour straight from your microphone or uploaded voice memo and converts it into a complete studio arrangement.",
      "Using our built-in browser WAV recorder and melody-conditioned neural synthesis, you control how tightly the produced track hugs your original tune via the Melody Adherence slider. Go from a ten-second hummed chorus to indie rock, lush R&B, acoustic folk, or synthwave without playing a single instrument."
    ],
    overviewHighlights: [
      "Built-in browser microphone recorder with clean 16-bit WAV capture",
      "Upload phone voice memos (MP3, WAV, M4A, MP4) just as easily",
      "Adjustable Melody Adherence slider (30%–90%) for strict or loose takes",
      "Choose full vocal arrangement or Instrumental-only production"
    ],
    howEyebrow: "Hum-to-Master Workflow",
    howTitle: "How to Turn a Hummed Tune Into a Full Song With AI Online",
    howDescription: "Capture your melody before it slips away and hear it arranged by a full band in three fast steps.",
    steps: [
      {
        title: "Hum Into Your Mic or Upload a Voice Memo",
        description: "Press the amber mic button to record 5 to 60 seconds of humming, singing, or whistling—automatically encoded to studio-clean WAV right inside your browser."
      },
      {
        title: "Choose Genre, Lyrics Direction & Adherence",
        description: "Pick up to three style chips, toggle vocals or instrumental, and dial how faithfully the AI sticks to your hummed rhythm and notes."
      },
      {
        title: "Produce, Audition & Chain Into Studio",
        description: "Generate full stereo versions of your idea, download the finished tracks, or click Extend to grow a 20-second hum into a complete three-minute single."
      }
    ],
    featuresEyebrow: "Songwriter Toolkit",
    featuresTitle: "Built-In Features of Our Hum to Music AI Generator",
    featuresDescription: "Designed specifically for non-instrumentalists, vocalists, and songwriters working from spontaneous ideas.",
    features: [
      {
        title: "Zero-Friction Browser WAV Recording",
        description: "Record directly on desktop or mobile Safari/Chrome; our Web Audio encoder outputs clean PCM WAV so every upload succeeds reliably."
      },
      {
        title: "Melody Adherence Control",
        description: "Push adherence toward 80%–90% to mirror every rhythmic turn of your hum, or dial back to 45%–60% for bolder harmonic re-imagination."
      },
      {
        title: "Ten Ready-to-Mix Genre Presets",
        description: "Dress the same hummed melody as Acoustic Folk, Indie Rock, Pop, R&B, Lo-Fi Chill, Hip Hop, or Cinematic Piano."
      },
      {
        title: "Optional Lyrics & Arrangement Notes",
        description: "Paste real chorus lyrics in the prompt field so the AI sings actual words over the exact melody you hummed."
      },
      {
        title: "Instrumental Demo Mode",
        description: "Switch Instrumental ON to convert your vocal hum into a piano, guitar, or synth lead melody backed by full rhythm."
      },
      {
        title: "Seamless Handoff to Extend & Stems",
        description: "Loved the groove from your 15-second hum? Hit Extend to compose verse two, or Split Stems to extract the backing track for real vocal recording."
      }
    ],
    workflowsEyebrow: "From Sketch to Release",
    workflowsTitle: "Turn a Hummed Melody Into a Studio Track With Connected Tools",
    workflowsDescription: "Every Hum to Song creation links straight into Producer AI's complete post-production studio.",
    workflows: [
      {
        title: "Hum Hook → Extend Into Full Song",
        description: "Hum an eight-bar chorus here, generate the produced hook, then send it to AI Music Extender to build intro, verse, and bridge sections."
      },
      {
        title: "Write Lyrics First → Hum the Melody",
        description: "Draft rhyming lines in AI Lyrics Generator, paste them into the Hum to Song prompt box, and hum the rhythm you want the singer to follow."
      },
      {
        title: "Hum Instrumental → Record Your Own Voice",
        description: "Generate an instrumental arrangement from your hum, then use Vocal Remover or download the backing to record your real microphone take."
      },
      {
        title: "Trim Phone Voice Memos First",
        description: "Got a three-minute phone memo with talking at the start? Crop the exact 15-second melody in Audio Cutter and send it straight here."
      },
      {
        title: "Audition Different Genres Instantly",
        description: "Send your finished Hum to Song master to AI Music Remixer or AI Cover Generator to test acoustic vs. electronic interpretations."
      },
      {
        title: "Inspect Key & Tempo for Bandmates",
        description: "Click Key & BPM on the finished output to share exact BPM and scale charts with session musicians or collaborators."
      }
    ],
    specsEyebrow: "Capture & Synthesis Specs",
    specsTitle: "Hum to Song Recording & Audio Compatibility Details",
    specsDescription: "Technical specifications for live browser microphone capture and voice-memo uploads.",
    specs: [
      { label: "Live Mic Capture", value: "Browser MediaRecorder → 16-bit WAV", benefit: "Cross-browser reliability across Chrome, Safari, Edge, and mobile" },
      { label: "Recommended Hum Length", value: "8 to 45 seconds (max 60s mic)", benefit: "Enough phrasing for clear tempo, bar structure, and harmonic motion" },
      { label: "Voice Memo Formats", value: "MP3, WAV, M4A, MP4 (≤ 10 MB)", benefit: "Direct support for iPhone Voice Memos and Android recorders" },
      { label: "Melody Adherence Range", value: "30% to 90% audio weight", benefit: "Balance strict pitch tracking against creative arrangement polish" },
      { label: "Output Modes", value: "Full Vocal Song or Instrumental", benefit: "Great for both finished demos and instrumental backing beds" },
      { label: "Library Storage", value: "Saved in My Creations", benefit: "Replay, download, or hand off your melody tracks anytime" }
    ],
    scenariosEyebrow: "Who Uses Hum to Song",
    scenariosTitle: "Melody-to-Song Scenarios for Songwriters & Creators",
    scenariosDescription: "Discover how creators without formal music theory turn everyday melodies into real tracks.",
    scenarios: [
      {
        title: "Songwriters Without Instruments or DAWs",
        description: "Hear chords, bass, and drums underneath a chorus idea immediately—no guitar, piano skills, or studio software required."
      },
      {
        title: "Convert Phone Voice Notes Into Produced Demos",
        description: "Clear out a backlog of forgotten iPhone Voice Memos by turning the best hummed snippets into shareable band demos."
      },
      {
        title: "Creators Making Original Theme Intros",
        description: "Hum a catchy five-second jingle for a podcast or YouTube channel and turn it into a bright, royalty-safe signature sting."
      },
      {
        title: "Producers Exploring Unexpected Harmonies",
        description: "Whistle or beatbox a rhythmic riff and dial Melody Adherence to 55% to discover fresh chord voicings you would not normally play."
      }
    ],
    tipsEyebrow: "Better Melody Capture",
    tipsTitle: "Tips for Getting Studio-Quality Songs From Your Hum",
    tipsDescription: "Four simple recording habits help the AI lock onto your intended pitch and groove.",
    tips: [
      {
        title: "Record in a Quiet Room Close to Your Mic",
        description: "Reducing fan hum and background TV noise ensures the pitch tracker reads only your melody line cleanly."
      },
      {
        title: "Keep a Steady Internal Tempo",
        description: "Quietly tapping your foot (off-mic) while humming 2 to 4 musical phrases gives the drummer engine an unmistakable groove."
      },
      {
        title: "Use Clear Syllable Sounds Like 'Da' or 'La'",
        description: "Articulating rhythmic accents gently with 'da-da-la' tracks cleaner than soft closed-mouth humming when you want tight syncopation."
      },
      {
        title: "Experiment With Adherence at 65% First",
        description: "65% is the sweet spot where your melody stays instantly recognizable while harmonies and drum fills sound naturally produced."
      }
    ],
    faqEyebrow: "Hum to Song FAQ",
    faqTitle: "Hum to Song AI Frequently Asked Questions",
    faqDescription: "Answers on microphone capture, singing skill requirements, voice memos, and melody accuracy.",
    faqs: [
      {
        question: "Do I need to be a good singer to use Hum to Song?",
        answer: "Not at all. The AI focuses on your melodic contour and rhythmic phrasing, then re-synthesizes polished studio instruments and vocals—so rough humming or whistling works great."
      },
      {
        question: "Can I upload an iPhone Voice Memo (.m4a) instead of recording live?",
        answer: "Yes. Switch to the Upload Audio tab and drop any M4A, MP3, WAV, or MP4 voice recording up to 10 MB."
      },
      {
        question: "How long should my hummed recording be?",
        answer: "Between 10 and 30 seconds is ideal—long enough to capture a full melody phrase or chorus hook with clear tempo."
      },
      {
        question: "What does the Melody Adherence slider control?",
        answer: "Higher values (75%–90%) instruct the model to follow your hummed notes and timing strictly; lower values (40%–60%) give it more freedom to embellish chords and rhythms."
      },
      {
        question: "Can I turn my hum into an instrumental track without vocals?",
        answer: "Yes. Click Instrumental Mode to ON and the AI will translate your hummed tune into lead instruments like guitar, piano, or synth over a full backing band."
      },
      {
        question: "Can I extend the resulting song afterward?",
        answer: "Yes—click Extend directly under your generated Hum to Song track to open it preloaded in AI Music Extender."
      }
    ],
    ctaTitle: "Got a Melody Stuck in Your Head Right Now?",
    ctaDescription: "Tap the mic button above, hum ten seconds, and hear it come alive as a full studio production.",
    ctaButton: "Record Your Hum Now"
  },

  "audio-cutter": {
    slug: "audio-cutter",
    workspaceId: "audio-cutter-workspace",
    ogImage: "/imgs/tools-og/audio-cutter.png",
    imageAlt: "Producer AI Audio Cutter dark waveform editor showing highlighted trim selection and fade handles",
    metadataTitle: "Audio Cutter Online — Free MP3 & WAV Trimmer With Fades | Producer AI",
    metadataDescription: "Trim MP3, WAV, M4A, and OGG audio right in your browser with Producer AI Audio Cutter. Visual waveform, smooth fade-in/out, instant lossless WAV export, zero upload.",
    heroTitle: "Online Audio Cutter",
    heroDescription: "Cut songs, trim awkward intros or silences, and apply smooth fade-in and fade-out curves right inside your browser—100% private, zero upload wait, instant WAV export.",
    overviewEyebrow: "Instant Local Waveform Editor",
    overviewTitle: "What Makes Producer AI Audio Cutter Faster & More Private",
    overviewBody: [
      "Most online MP3 trimmers force you to upload huge audio files to a remote server, sit through a queue, and download a re-compressed lossy clip. Producer AI Audio Cutter decodes your track locally using your browser's native Web Audio API, drawing a crisp waveform in milliseconds so your file never leaves your device.",
      "Set exact start and end timestamps to a tenth of a second, sculpt clean fade-in and fade-out ramps to prevent abrupt clicks, preview the trimmed region immediately, and export a studio-ready 16-bit PCM WAV file—or click straight into Remix, Extend, or Slowed & Reverb."
    ],
    overviewHighlights: [
      "100% browser-local Web Audio processing—zero server upload wait",
      "96-bar visual waveform highlighting your active cut window",
      "Smooth linear fade-in and fade-out sliders (0.0s to 5.0s)",
      "Lossless 16-bit PCM WAV download + 1-click Studio handoffs"
    ],
    howEyebrow: "Three-Step Audio Trimming",
    howTitle: "How to Trim and Fade MP3 or WAV Audio in Your Browser",
    howDescription: "Cut clean clips for social reels, podcasts, ringtones, or AI music prep in seconds.",
    steps: [
      {
        title: "Drop Any Audio File or Send From Studio",
        description: "Load an MP3, WAV, M4A, OGG, or FLAC file from your computer, or click Trim on any track generated anywhere inside Producer AI."
      },
      {
        title: "Set Start, End & Smooth Fades",
        description: "Adjust the Start Time and End Time sliders while watching the highlighted amber waveform, then add gentle Fade In or Fade Out ramps."
      },
      {
        title: "Preview Selection & Export WAV",
        description: "Tap Preview Selection to verify the cut boundaries, then click Trim & Export WAV for an instant browser download—or pass the cut clip to another Studio tool."
      }
    ],
    featuresEyebrow: "Precision Trimming Controls",
    featuresTitle: "Core Capabilities of Our Browser WAV & MP3 Audio Trimmer",
    featuresDescription: "Everything you need for surgical audio cuts without opening bloated desktop software.",
    features: [
      {
        title: "Private On-Device Decoding",
        description: "Unreleased demos, confidential podcast audio, and client masters stay strictly inside browser RAM—nothing uploads unless you choose an AI cloud tool afterward."
      },
      {
        title: "0.1-Second Trim Granularity",
        description: "Dial in tight downbeat edits, crisp social hooks, or clean vocal phrases without hunting through menus."
      },
      {
        title: "Click-Free Fade In & Fade Out",
        description: "Apply smooth volume ramps up to 5 seconds on both ends so trimmed excerpts never pop or cut off harshly."
      },
      {
        title: "True Uncompressed 16-Bit WAV Export",
        description: "Avoid stacked MP3 generation loss by exporting crisp PCM WAV ready for CapCut, Premiere Pro, Ableton, or phone ringtones."
      },
      {
        title: "Instant Selection Auditioning",
        description: "Hear only your selected window with live fades applied before saving a single file to disk."
      },
      {
        title: "Pre-AI Cleanup Bridge",
        description: "Slice long tracks into focused 30-to-90-second clips before sending them straight into AI Music Extender, Stem Splitter, or Remixer."
      }
    ],
    workflowsEyebrow: "Connected Studio Utility",
    workflowsTitle: "Crop Audio Loops & Clips Before AI Remixing or Extending",
    workflowsDescription: "Use Audio Cutter as the rapid prep bench at the start or finish of every Producer AI session.",
    workflows: [
      {
        title: "Trim Dead Tails Before Extending",
        description: "Cut off trailing silence or fade-outs so AI Music Extender catches strong musical energy right at the continuation seam."
      },
      {
        title: "Extract a 30-Second Hook for Reels & TikTok",
        description: "Load your newly generated Producer AI song, highlight the catchiest chorus, add a 1.5s fade-out, and export a ready-to-post clip."
      },
      {
        title: "Crop Isolated Stems Into Sampler Loops",
        description: "Click Trim right on a separated drum or bass track from AI Stem Splitter to isolate a clean 4-bar sample."
      },
      {
        title: "Trim Before Applying Slowed & Reverb",
        description: "Cut out the exact emotional verse you want, then hand it straight to Slowed and Reverb Generator for atmospheric edits."
      },
      {
        title: "Clean Up Voice Memos Before Hum to Song",
        description: "Slice off throat clearing or spoken chatter at the start of a phone recording so Hum to Song reads pure melody."
      },
      {
        title: "Verify Tempo on a Cut Loop",
        description: "Send a trimmed instrumental chorus to Key and BPM Finder for razor-sharp tempo detection without slow intros skewing the average."
      }
    ],
    specsEyebrow: "Technical Details",
    specsTitle: "Online Audio Cutter Supported Formats & Processing Specs",
    specsDescription: "Local browser performance without sign-up gates, watermarks, or daily clip limits.",
    specs: [
      { label: "Supported Inputs", value: "MP3, WAV, M4A, OGG, FLAC", benefit: "Decodes any format supported by modern Chromium, Safari, or Firefox" },
      { label: "Export Format", value: "16-bit PCM Stereo WAV", benefit: "Zero additional lossy re-encoding artifacts" },
      { label: "Processing Engine", value: "100% Client-Side Web Audio API", benefit: "Instant rendering with complete file privacy" },
      { label: "Fade Curves", value: "0.0s – 5.0s Fade In & Fade Out", benefit: "Smooth, click-free social clips and seamless endings" },
      { label: "Account / Credits", value: "Free Unlimited Browser Use", benefit: "Cut as many clips as you want without spending credits" },
      { label: "Studio Integration", value: "Direct Handoff Bar", benefit: "Forward trimmed clips into AI tools with one click" }
    ],
    scenariosEyebrow: "Everyday Trimming Tasks",
    scenariosTitle: "Fast Audio Cutting Scenarios for Creators, Editors & Musicians",
    scenariosDescription: "Save time on routine audio trims that do not justify booting a full DAW.",
    scenarios: [
      {
        title: "Trim Song Intros & Outros for TikTok or Reels",
        description: "Short-form viewers scroll in two seconds—slice straight to the drop or hook with clean fades for higher watch retention."
      },
      {
        title: "Cut Podcast Clips & Audiogram Highlights",
        description: "Pull crisp 45-second guest quotes locally without waiting for gigabyte cloud uploads."
      },
      {
        title: "Create Clean Ringtones & Notification Chimes",
        description: "Isolate your favorite 20-second melody phrase from an original AI song and export a crisp WAV clip."
      },
      {
        title: "Prepare Focused Reference Clips for AI Generation",
        description: "Trim a noisy 5-minute jam session down to the golden 40-second groove before running AI Cover Generator or Remixer."
      }
    ],
    tipsEyebrow: "Cleaner Edits",
    tipsTitle: "Four Tips for Seamless, Click-Free Audio Cuts",
    tipsDescription: "Make every quick browser edit sound like it came off a mastering console.",
    tips: [
      {
        title: "Always Add At Least 0.1s–0.3s Fade-Out",
        description: "Cutting mid-waveform without a tiny fade can create an audible digital pop; a 0.2s fade eliminates clicks completely."
      },
      {
        title: "Cut Right Before a Drum Transient",
        description: "Watch for tall vertical spikes in the waveform—those are kicks and snares. Setting Start right ahead of a spike creates punchy openings."
      },
      {
        title: "Preview Twice With Headphones",
        description: "Use Preview Selection to double-check breath sounds or reverb tails at the cut points before exporting."
      },
      {
        title: "Keep Originals Intact",
        description: "Browser trimming is non-destructive; download multiple variations (hook cut, intro cut, outro cut) in a single session."
      }
    ],
    faqEyebrow: "Audio Cutter FAQ",
    faqTitle: "Online Audio Cutter Frequently Asked Questions",
    faqDescription: "Quick answers on browser privacy, WAV quality, file size, and free usage.",
    faqs: [
      {
        question: "Is Producer AI Audio Cutter free and unlimited?",
        answer: "Yes. Because trimming runs entirely inside your browser via Web Audio API, it costs zero credits and requires no sign-in."
      },
      {
        question: "Does my audio get uploaded to a server when I trim it?",
        answer: "No. Decoding, waveform drawing, fading, and WAV encoding all execute locally inside your browser tab."
      },
      {
        question: "Why does Audio Cutter export WAV instead of low-bitrate MP3?",
        answer: "Uncompressed 16-bit PCM WAV preserves full audio fidelity without adding another layer of lossy MP3 compression, making it ideal for video editors, DAWs, and follow-up AI tools."
      },
      {
        question: "Can I add fade-in and fade-out effects while cutting?",
        answer: "Yes. Independent Fade In and Fade Out sliders let you apply up to 5 seconds of smooth gain ramping on either edge."
      },
      {
        question: "Can I trim songs I just generated on Producer AI?",
        answer: "Yes! Click Trim on any song card on the homepage, in My Creations, or inside our stem splitter to load the track directly into Audio Cutter."
      },
      {
        question: "Does Audio Cutter work on mobile phones?",
        answer: "Yes—modern iOS Safari and Android Chrome decode MP3, M4A, and WAV files directly on-device."
      }
    ],
    ctaTitle: "Need a Clean Cut in Under Ten Seconds?",
    ctaDescription: "Drop your audio file into the waveform deck above—zero uploads, zero fees, studio WAV out.",
    ctaButton: "Open Audio Cutter"
  },

  "key-bpm-finder": {
    slug: "key-bpm-finder",
    workspaceId: "key-bpm-finder-workspace",
    ogImage: "/imgs/tools-og/key-bpm-finder.png",
    imageAlt: "Producer AI Key and BPM Finder readout showing detected tempo, musical scale, and Camelot wheel code",
    metadataTitle: "Key and BPM Finder Online — Song Tempo & Camelot Detector | Producer AI",
    metadataDescription: "Detect exact BPM, half/double-time tempo, musical key, and Camelot wheel code of any MP3 or WAV locally in your browser with Producer AI Key and BPM Finder.",
    heroTitle: "Key and BPM Finder",
    heroDescription: "Drop one or multiple songs to instantly measure BPM, musical key, Camelot DJ wheel code, and track energy—computed privately in your browser with a built-in Tap Tempo pad.",
    overviewEyebrow: "Instant Music Theory Analyzer",
    overviewTitle: "How Our Online Key and BPM Finder Reads Your Tracks",
    overviewBody: [
      "Knowing a song's exact tempo and tonal center is essential before matching two DJ decks, tuning vocal harmonies, or dragging a sample into a DAW grid. Producer AI Key and BPM Finder runs onset-flux autocorrelation for BPM plus 12-pitch-class chroma correlation (Krumhansl-Schmuckler tonal profiling) right inside your browser.",
      "Every analyzed track outputs its primary BPM alongside Half-Time and Double-Time equivalents, Major or Minor musical key, Camelot wheel code (such as 8A or 11B) for harmonic mixing, and an RMS Energy gauge—plus a live Tap Beat pad whenever you want to verify rubato or live acoustic grooves by ear."
    ],
    overviewHighlights: [
      "Real DSP onset-envelope BPM + Half/Double-Time readout",
      "12-pitch Goertzel chroma musical key + Major/Minor scale detection",
      "Instant Camelot Wheel code (1A–12B) for harmonic DJ transitions",
      "Batch analyze up to 8 audio files locally with zero upload delay"
    ],
    howEyebrow: "Instant Analysis Steps",
    howTitle: "How to Find the Exact BPM and Musical Key of Any MP3 or WAV",
    howDescription: "Get reliable tempo, scale, and Camelot metadata for any song or beat in seconds.",
    steps: [
      {
        title: "Drop Single or Multiple Audio Files",
        description: "Select up to 8 MP3, WAV, M4A, OGG, or FLAC tracks at once—or click Key & BPM on any generated Producer AI song to inspect it automatically."
      },
      {
        title: "Review BPM, Key, Camelot & Energy Cards",
        description: "Read the primary tempo, Half/Double-Time references, musical key with confidence score, and Camelot harmonic wheel tag side by side."
      },
      {
        title: "Verify With Tap Tempo or Launch Studio",
        description: "Double-check swing or live tempos with the built-in Tap Beat pad, then send any analyzed track directly to Remixer, Stem Splitter, or Audio Cutter."
      }
    ],
    featuresEyebrow: "Audio Intelligence Suite",
    featuresTitle: "What Producer AI Song BPM Detector & Key Analyzer Delivers",
    featuresDescription: "Fast, transparent musical metadata built for DJs, beatmakers, vocalists, and remix engineers.",
    features: [
      {
        title: "Harmonic Camelot Wheel Tagging",
        description: "Instantly see 1A–12B codes so DJs can blend adjacent keys (+1, -1, or relative Major/Minor) without dissonant clashes."
      },
      {
        title: "Half-Time & Double-Time Readouts",
        description: "Trap, DnB, and hip-hop grooves often sit cleanly at 70/140 or 85/170 BPM; displaying both prevents grid mistakes in your DAW."
      },
      {
        title: "Multi-Track Batch Queue",
        description: "Drop an entire folder of beats or AI song drafts and compare BPM and key badges across every file in one clean list."
      },
      {
        title: "Interactive Tap-Tempo Pad",
        description: "Click along with live acoustic tracks, podcasts, or unquantized drums to measure human tempo on the fly."
      },
      {
        title: "100% Browser-Local Privacy",
        description: "Your unreleased beats and vocal takes are analyzed strictly on-device via Web Audio API—zero uploads, zero credits spent."
      },
      {
        title: "Direct Producer AI Studio Handoff",
        description: "Spot a track's key and BPM, then click Remix, Split Stems, Trim, or Slowed+Reverb right inside the history card."
      }
    ],
    workflowsEyebrow: "Harmonic Production Chains",
    workflowsTitle: "Match Song Tempo & Key Across Your Producer AI Workflow",
    workflowsDescription: "Turn raw musical metadata into cleaner mashups, tuned vocals, and cohesive albums.",
    workflows: [
      {
        title: "Check Beat Key → Write Vocals & Add Vocals",
        description: "Confirm an instrumental's exact key and BPM before arranging vocal melodies or running Add Vocals to Music."
      },
      {
        title: "Prep DJ Mashups With Stem Splitter",
        description: "Verify two tracks share adjacent Camelot codes (e.g., 8A and 9A), then send both to AI Stem Splitter to fuse vocals from Track A over drums from Track B."
      },
      {
        title: "Calculate Exact Slowed & Reverb Speed",
        description: "Know your original BPM first so slowing a 130 BPM track by 0.85x lands cleanly near a groovy 110 BPM pocket."
      },
      {
        title: "Audit AI Song Batches for EP Cohesion",
        description: "Drop five tracks from My Creations here to order your tracklist by energy arc and compatible keys."
      },
      {
        title: "Trim Long Intros for Tighter Analysis",
        description: "If a track starts with 40 seconds of ambient rain, crop the main chorus in Audio Cutter first for pinpoint key/BPM confidence."
      },
      {
        title: "Set DAW Project Grid in Seconds",
        description: "Grab the exact BPM and key readout before dragging downloaded Producer AI stems into FL Studio, Ableton Live, or Logic Pro."
      }
    ],
    specsEyebrow: "DSP Engine Specs",
    specsTitle: "Key and BPM Finder Algorithm & Compatibility Overview",
    specsDescription: "Transparent signal-processing details explaining how local browser detection works.",
    specs: [
      { label: "BPM Detection Method", value: "Onset-Flux Autocorrelation (62–185 BPM)", benefit: "Strong rhythmic lock on pop, EDM, hip-hop, rock, and acoustic drums" },
      { label: "Key Detection Method", value: "Goertzel 12-Chroma + Krumhansl Profiles", benefit: "Identifies all 24 Major & Minor scales across octaves C3–B5" },
      { label: "DJ Notation", value: "Full Camelot Wheel (1A–12B)", benefit: "Matches Rekordbox, Serato, Traktor, and VirtualDJ standards" },
      { label: "Batch Capacity", value: "Up to 8 files per drop", benefit: "Compare a full crate of beats or drafts rapidly" },
      { label: "File Privacy", value: "100% On-Device Web Audio", benefit: "Zero server uploads, zero credits, unlimited free checks" },
      { label: "Manual Backup", value: "Live Tap-Tempo Counter", benefit: "Verify free-tempo ballads or double-time grooves manually" }
    ],
    scenariosEyebrow: "Who Benefits Most",
    scenariosTitle: "Key & BPM Detection Scenarios for DJs, Singers & Beatmakers",
    scenariosDescription: "Save guesswork across every stage of music selection, vocal tuning, and mixing.",
    scenarios: [
      {
        title: "Find Song Tempo and Key for DJ Harmonic Mixing",
        description: "Build smooth, key-matched setlists using Camelot wheel codes so transitions stay melodic instead of clashing."
      },
      {
        title: "Set Auto-Tune & Vocal Pitch Correction Scales",
        description: "Vocalists recording over a Producer AI instrumental confirm the exact Major or Minor scale in three seconds before tracking."
      },
      {
        title: "Detect Beat BPM for DAW Session Setup",
        description: "Lock delay throws, sidechain pumps, and MIDI drums to the exact grid tempo right when you import a fresh beat."
      },
      {
        title: "Curate Workout, Running & Study Playlists",
        description: "Group tracks into 120–130 BPM cardio zones or 75–90 BPM deep-focus lo-fi blocks using both BPM and Energy metrics."
      }
    ],
    tipsEyebrow: "Maximizing Accuracy",
    tipsTitle: "How to Get the Most Accurate Key & BPM Readouts",
    tipsDescription: "Four quick insights from mixing engineers on interpreting automated tempo and scale results.",
    tips: [
      {
        title: "Check Relative Major/Minor Pairs on Ambiguous Tracks",
        description: "Relative keys like A Minor (8A) and C Major (8B) share the exact same seven notes; if a moody song reads Major, check its relative Minor."
      },
      {
        title: "Use Half/Double-Time Values for Trap & Drum-and-Bass",
        description: "A 140 BPM trap beat and a 70 BPM half-time pulse are mathematically identical—pick whichever matches your DAW metronome feel."
      },
      {
        title: "Analyze Full Mixes Instead of Drum-Only Stems",
        description: "Key detection needs harmonic instruments or vocals; feed the full mix or harmonic stem rather than solo percussion."
      },
      {
        title: "Tap Along on Live Rubato Recordings",
        description: "Unquantized acoustic or orchestral performances naturally drift in tempo—use the Tap Beat pad to capture the chorus average."
      }
    ],
    faqEyebrow: "Key & BPM FAQ",
    faqTitle: "Key and BPM Finder Frequently Asked Questions",
    faqDescription: "Answers about Camelot codes, local browser analysis, batch files, and free usage.",
    faqs: [
      {
        question: "How accurate is this online Key and BPM Finder?",
        answer: "The analyzer decodes the central 60 seconds of your track at full sample rate, applying onset-flux autocorrelation for BPM and multi-octave Goertzel chroma profiling for Major/Minor key detection—delivering dependable results for studio mixes and beats."
      },
      {
        question: "What is the Camelot Wheel code shown next to the musical key?",
        answer: "The Camelot system maps all 24 keys onto a 12-hour clock (1A–12A for Minor, 1B–12B for Major). Tracks with the same code, ±1 step, or the same number switching A/B mix harmonically."
      },
      {
        question: "Is Key and BPM Finder free without uploading my music?",
        answer: "Yes. Everything runs locally in your browser with zero uploads, zero account requirement, and zero credit cost."
      },
      {
        question: "Can I analyze several songs at the same time?",
        answer: "Yes—select up to 8 audio files in one drop to inspect all their BPM, Key, Camelot, and Energy badges together."
      },
      {
        question: "Why does a 140 BPM hip-hop track sometimes display 70 BPM?",
        answer: "Beat detection can lock onto either the snare backbeat (half-time) or hi-hat pulse (double-time). That is why we always show Half BPM and Double BPM right underneath the main number."
      },
      {
        question: "Can I inspect tracks created with Producer AI's music generator?",
        answer: "Yes. Click Key & BPM under any finished song on the homepage or in My Creations to analyze it immediately."
      }
    ],
    ctaTitle: "Ready to Unlock Your Track's Tempo & Key?",
    ctaDescription: "Drop any MP3 or WAV above for instant BPM, musical scale, and Camelot wheel tags.",
    ctaButton: "Analyze Audio Now"
  },

  "slowed-and-reverb-generator": {
    slug: "slowed-and-reverb-generator",
    workspaceId: "slowed-and-reverb-workspace",
    ogImage: "/imgs/tools-og/slowed-and-reverb-generator.png",
    imageAlt: "Producer AI Slowed and Reverb Generator studio controls with speed, hall decay, and warmth filter",
    metadataTitle: "Slowed and Reverb Generator Online — Free Speed & Hall Editor | Producer AI",
    metadataDescription: "Create dreamy slowed and reverb or nightcore edits right in your browser with Producer AI Slowed and Reverb Generator. Custom speed, hall decay, warmth EQ, WAV download.",
    heroTitle: "Slowed and Reverb Generator",
    heroDescription: "Slow down any song, bathe it in lush stereo hall reverb, and shape analog tape warmth right inside your browser—with instant 1-click presets and studio WAV export.",
    overviewEyebrow: "Atmospheric Audio Reshaping",
    overviewTitle: "What Producer AI Slowed and Reverb Generator Does to Your Audio",
    overviewBody: [
      "The slowed-and-reverb sound transforms familiar songs into wide, hypnotic late-night soundscapes by lowering playback rate (naturally deepening vocal pitch and tempo together) and folding the track into a dense stereo hall reflection. Producer AI Slowed and Reverb Generator performs offline Web Audio convolution right in your browser so you never wait on server queues.",
      "Start with one of four curated presets—Classic Slowed + Reverb, Dreamy Cathedral, Lo-Fi Warm Tape, or Nightcore Sped Up—then fine-tune Speed (0.65x to 1.35x), Reverb Mix, Hall Decay Tail, and Low-Pass Analog Warmth before exporting an uncompressed 16-bit stereo WAV."
    ],
    overviewHighlights: [
      "Four instant presets: Slowed + Reverb, Cathedral, Lo-Fi Tape & Nightcore",
      "Real stereo algorithmic impulse-response Convolution Reverb",
      "Analog low-pass warmth filter (4 kHz – 18 kHz) to tame harsh highs",
      "100% browser-local rendering with uncompressed 16-bit WAV export"
    ],
    howEyebrow: "Three-Step Vibe Shift",
    howTitle: "How to Make a Slowed and Reverb Version of a Song Online Free",
    howDescription: "Turn any track or vocal stem into a lush slowed+reverb edit in under twenty seconds.",
    steps: [
      {
        title: "Load a Track or Send From Producer AI",
        description: "Drop an MP3, WAV, M4A, or OGG file from your device, or hit Slowed+Reverb right on any song or vocal stem across Producer AI."
      },
      {
        title: "Pick a Preset & Dial Speed, Reverb & Warmth",
        description: "Click Classic Slowed + Reverb (0.85x, 42% hall) or craft your own balance of playback rate, wet reverb amount, decay seconds, and high-end roll-off."
      },
      {
        title: "Render Offline & Download Studio WAV",
        description: "Click Render Slowed & Reverb to process the stereo tail cleanly in-browser, audition the player, and save a crisp WAV file."
      }
    ],
    featuresEyebrow: "Acoustic Shaping Suite",
    featuresTitle: "Precision Controls in Our Online Slowed Reverb Maker",
    featuresDescription: "Go far beyond basic speed sliders with genuine convolution reverb and tone-shaping tools.",
    features: [
      {
        title: "Natural Tape-Style Pitch + Speed Coupling",
        description: "Adjusting playback rate from 0.65x to 1.35x shifts pitch and tempo together organically, giving vocals that signature deep, mellow timbre."
      },
      {
        title: "Stereo Hall Convolution Engine",
        description: "Synthesizes a damped stereo exponential-decay impulse response for spacious reflections without metallic ringing."
      },
      {
        title: "Custom Reverb Decay Tail (1s–6s)",
        description: "Keep decay tight around 2 seconds for groovy lo-fi beats, or stretch it to 5+ seconds for floating ambient intros."
      },
      {
        title: "Warmth Low-Pass Tone Filter",
        description: "Gently rolling off brittle frequencies above 8–11 kHz produces that nostalgic cassette-and-vinyl haze."
      },
      {
        title: "Nightcore & Sped-Up Mode Included",
        description: "Push Speed above 1.15x with light room ambience to generate energetic Nightcore and TikTok sped-up edits in the exact same deck."
      },
      {
        title: "Private Local Rendering",
        description: "OfflineAudioContext renders your track directly on your device—zero uploads, zero credits consumed, unlimited iterations."
      }
    ],
    workflowsEyebrow: "Aesthetic Remix Chains",
    workflowsTitle: "Create Atmospheric Edits Across Producer AI's Connected Studio",
    workflowsDescription: "Pair Slowed and Reverb Generator with stem isolation and trimming for viral-ready audio edits.",
    workflows: [
      {
        title: "AI Song → Slowed + Reverb Deluxe Edition",
        description: "Release an atmospheric 'Slowed + Reverb' bonus version of every original track you generate on Producer AI in one click."
      },
      {
        title: "Isolate Vocals First → Ethereal Acapella Wash",
        description: "Extract a clean lead vocal in AI Vocal Remover, send it here, and bathe only the voice in a 5-second cathedral tail."
      },
      {
        title: "Trim the Best 30s Hook Before Rendering",
        description: "Use Audio Cutter first to grab the emotional chorus so rendering finishes in two seconds and drops straight into CapCut or Reels."
      },
      {
        title: "Check New Tempo With Key & BPM Finder",
        description: "Pass your rendered slowed edit into Key and BPM Finder to log its deeper musical key and relaxed tempo."
      },
      {
        title: "Pair Slowed Instrumentals With New Lyrics",
        description: "Slow down a bright pop beat into a moody R&B groove, then send it to Add Vocals to Music for late-night songwriting."
      },
      {
        title: "Create Dual Sped-Up + Slowed Packs",
        description: "Render both a 0.85x Slowed + Reverb mix and a 1.22x Nightcore cut from the same source track for TikTok sound testing."
      }
    ],
    specsEyebrow: "Audio Engine Specs",
    specsTitle: "Slowed and Reverb Generator Parameters & Export Quality",
    specsDescription: "Understand every parameter in the signal path from playback resampling to WAV export.",
    specs: [
      { label: "Speed / Pitch Range", value: "0.65x (Slowed) to 1.35x (Nightcore)", benefit: "Covers deep screw edits, classic 0.85x slowed, and crisp sped-up cuts" },
      { label: "Reverb Wet/Dry Mix", value: "0% to 85% stereo blend", benefit: "Subtle studio room glow up to massive ambient wash" },
      { label: "Hall Decay Time", value: "1.0s to 6.0s damped tail", benefit: "Smooth decay with zero premature tail clipping at track end" },
      { label: "Analog Warmth EQ", value: "4.0 kHz – 18.0 kHz low-pass", benefit: "Softens crisp hi-hats into warm lo-fi character" },
      { label: "Output Format", value: "16-bit Stereo PCM WAV", benefit: "Clean master file ready for video editors and social platforms" },
      { label: "Privacy & Cost", value: "100% Browser Local · Free", benefit: "No credits spent, no upload wait, unlimited experiments" }
    ],
    scenariosEyebrow: "Popular Edit Styles",
    scenariosTitle: "Where Creators Use Slowed and Reverb Audio Edits",
    scenariosDescription: "From aesthetic short-form video edits to study mixes, slowed+reverb unlocks immediate emotional weight.",
    scenarios: [
      {
        title: "Make Slowed and Reverb Edits for TikTok & YouTube",
        description: "Pair moody 0.85x edits with night-drive visuals, anime loops, or cinematic montage reels for high replay rates."
      },
      {
        title: "Release Alternate Mixes for Streaming Fans",
        description: "Independent artists routinely ship Slowed + Reverb and Sped-Up editions alongside original singles to boost catalog discovery."
      },
      {
        title: "Build Deep-Focus Lo-Fi & Study Soundtracks",
        description: "Apply the Lo-Fi Warm Tape preset (0.88x speed, 6.2 kHz warmth filter) to mellow upbeat instrumentals into calm background music."
      },
      {
        title: "Design Dreamy Podcast & Intro Transitions",
        description: "Turn a short three-second musical logo into a lush, decaying ambient bumper with a 4.5-second hall tail."
      }
    ],
    tipsEyebrow: "Mixing Secrets",
    tipsTitle: "Four Tips for Cleaner, Less Muddy Slowed & Reverb Edits",
    tipsDescription: "Keep low-end clarity and emotional punch instead of drowning your mix in mud.",
    tips: [
      {
        title: "Keep Speed Between 0.82x and 0.90x for Vocals",
        description: "Slowing past 0.75x can push baritone voices too deep and murky; 0.85x preserves vocal intelligibility while deepening mood."
      },
      {
        title: "Dial Reverb Wet Down on Bass-Heavy Tracks",
        description: "Heavy 808 hip-hop beats sound cleanest around 25%–38% wet mix; acoustic piano and vocals can handle 50%–65%."
      },
      {
        title: "Use the Warmth Filter Around 8–10 kHz",
        description: "Trimming harsh cymbal sizzle makes big hall reverb tails sit gently behind the vocal instead of hissing."
      },
      {
        title: "Trim Long Songs First for Faster Mobile Renders",
        description: "Processing a 45-second chorus clip renders almost instantaneously on phones and uses far less device memory."
      }
    ],
    faqEyebrow: "Slowed & Reverb FAQ",
    faqTitle: "Slowed and Reverb Generator Frequently Asked Questions",
    faqDescription: "Answers on presets, Nightcore speedups, browser privacy, and WAV output.",
    faqs: [
      {
        question: "How does Slowed and Reverb change both speed and pitch?",
        answer: "Lowering playback rate (for example to 0.85x) naturally slows tempo and deepens pitch simultaneously—just like slowing analog tape—giving the classic nostalgic slowed+reverb character."
      },
      {
        question: "Can I also make Nightcore or sped-up edits with this tool?",
        answer: "Yes! Click the Nightcore Sped Up preset or move the Speed slider between 1.15x and 1.35x with subtle reverb for crisp sped-up versions."
      },
      {
        question: "Is my audio uploaded anywhere during processing?",
        answer: "No. All resampling, stereo convolution reverb, low-pass warmth filtering, and WAV encoding run locally in your browser."
      },
      {
        question: "Does the reverb tail cut off abruptly at the end of the track?",
        answer: "No. Our OfflineAudioContext automatically appends extra tail buffer time scaled to your Decay setting so the final chord fades smoothly into silence."
      },
      {
        question: "Is Slowed and Reverb Generator free to use?",
        answer: "Yes—it runs locally on your device with zero credit cost and unlimited downloads."
      },
      {
        question: "Can I slow down songs I generated on Producer AI?",
        answer: "Yes. Click Slowed+Reverb right beneath any generated song card on the homepage or inside My Creations to preload it directly."
      }
    ],
    ctaTitle: "Ready to Give Your Track That Late-Night Halo?",
    ctaDescription: "Drop any song above, choose a preset, and export your custom Slowed + Reverb WAV in seconds.",
    ctaButton: "Start Slowed & Reverb Editor"
  },
};

export function getProducerStudioSeo(slug: ProducerStudioToolSlug, locale: string): StudioToolSeoPageData {
  const base = EN_STUDIO_SEO[slug];
  const override = STUDIO_LOCALE_OVERRIDES[locale]?.[slug];
  if (!override) return base;
  return { ...base, ...override };
}

export const DEFAULT_EXTENDER_COPY: ExtenderWorkspaceCopy = {
  uploadTitle: "Upload Audio Clip to Extend",
  uploadHint: "Drop a song clip or send a track from My Creations",
  chooseFile: "Choose Audio File",
  replaceFile: "Replace File",
  continueAtLabel: "Continue From Timestamp",
  titleLabel: "Extended Song Title",
  titlePlaceholder: "Midnight Skyline (Extended)",
  promptLabel: "Continuation Lyrics or Musical Direction",
  promptPlaceholder: "[Bridge]\nBuild with soaring synths and driving drums into a final chorus...",
  styleLabel: "Target Genres (up to 3)",
  moodLabel: "Mood",
  instrumentalLabel: "Instrumental Only",
  vocalGenderLabel: "Vocal Voice",
  generateBtn: "Extend Music (10 Credits)",
  generatingBtn: "Extending Track",
  resultTitle: "Extended Versions",
  downloadBtn: "Download Extended Track",
  extendAnother: "Reset",
};

export const DEFAULT_HUM_COPY: HumWorkspaceCopy = {
  recordTab: "Record Hum With Mic",
  uploadTab: "Upload Voice Memo",
  startRecording: "Tap to Hum Your Melody",
  stopRecording: "Stop Recording",
  recordingHint: "Hum, whistle, or sing 8–45 seconds clearly. Saved locally as clean WAV.",
  chooseFile: "Upload Voice Memo or Audio Clip",
  titleLabel: "Song Title",
  styleLabel: "Production Style (up to 3)",
  promptLabel: "Optional Lyrics or Arrangement Notes",
  promptPlaceholder: "Add lyrics to sing over your hummed tune, or describe instruments you want...",
  adherenceLabel: "Melody Adherence",
  instrumentalLabel: "Instrumental Only",
  generateBtn: "Turn Hum Into Full Song (10 Credits)",
  generatingBtn: "Producing Full Track",
  resultTitle: "Produced Tracks",
  downloadBtn: "Download Song",
};

export const DEFAULT_CUTTER_COPY: AudioCutterCopy = {
  uploadPrompt: "Drop an Audio File to Trim Locally",
  uploadHint: "Supports MP3, WAV, M4A, OGG, FLAC · Instant waveform editing",
  startLabel: "Start Time",
  endLabel: "End Time",
  fadeInLabel: "Fade In",
  fadeOutLabel: "Fade Out",
  previewBtn: "Preview Selection",
  stopBtn: "Stop Preview",
  exportBtn: "Trim & Export WAV",
  resetBtn: "Reset Markers",
  privacyNote: "100% Browser-Local · Zero Upload · Free",
};

export const DEFAULT_KEY_BPM_COPY: KeyBpmCopy = {
  uploadPrompt: "Drop 1 to 8 Songs for Instant Key & BPM",
  uploadHint: "MP3, WAV, M4A, OGG, FLAC · Multi-file local DSP analysis",
  privacyNote: "100% Browser-Local · Free & Unlimited",
  bpmLabel: "Detected Tempo (BPM)",
  keyLabel: "Musical Key",
  camelotLabel: "Camelot Code",
  energyLabel: "Track Energy",
  tapTitle: "Manual Tap Tempo",
  tapHint: "Click in rhythm with any song",
};

export const DEFAULT_SLOWED_COPY: SlowedReverbCopy = {
  uploadPrompt: "Drop Any Song for Slowed & Reverb",
  uploadHint: "MP3, WAV, M4A, OGG, FLAC · Instant presets & stereo hall",
  privacyNote: "100% Browser-Local · Lossless WAV Export · Free",
  speedLabel: "Playback Speed & Pitch",
  reverbLabel: "Stereo Hall Reverb Mix",
  decayLabel: "Hall Decay Tail",
  warmthLabel: "Analog Warmth Filter",
  renderBtn: "Render Slowed & Reverb WAV",
  renderingBtn: "Rendering Stereo Reverb...",
  downloadBtn: "Download WAV",
};
