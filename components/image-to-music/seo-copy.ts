import { imageToMusicSeoLocales } from "./seo-locales";

export type SeoItem = { title: string; description: string };
export type SeoReview = SeoItem;

const en = {
  metadataTitle: "Image to Music Generator – Photo to Music | Producer AI",
  metadataDescription: "Turn an image into music with AI. Upload a photo or artwork, choose a song or instrumental, and generate a soundtrack that matches the scene.",
  heroTitle: "AI Image to Music Generator",
  heroDescription: "Upload a photo, illustration, or piece of artwork and turn its mood, colors, and story into an original song or instrumental soundtrack.",
  reviewsEyebrow: "Why use it", reviewsTitle: "Why Choose Our Image to Music Generator?", reviewsDescription: "Let the visual set the first creative direction when a scene is easier to show than to explain in a long music prompt.",
  reviews: [
    { title: "Translate a Visual Mood Into Sound", description: "Use the color, light, setting, and subject of the picture to suggest the character of the music." },
    { title: "Give a Scene Its Own Soundtrack", description: "Create music around a photo, storyboard frame, painting, or character illustration." },
    { title: "Choose Vocals or Instrumental Music", description: "Generate a song with original lyrics, or keep the result instrumental when the visual needs background music." },
    { title: "Add Context the Picture Cannot Show", description: "Explain the genre, energy, story, or emotion when you want the music to follow a more exact direction." },
    { title: "Begin With Your Image", description: "Upload a picture that already communicates the place, feeling, story, or visual style you want the music to follow." },
    { title: "Listen Before You Save", description: "Track generation, play the completed music online, and download the version that belongs with the image." },
  ] as SeoReview[],
  howEyebrow: "How it works", howTitle: "How Do You Turn an Image Into Music?", howDescription: "Use one picture as the visual brief, add any musical details you need, and let the generator build a matching track.",
  steps: [
    { title: "Upload your picture", description: "Choose a JPG, PNG, or WebP image up to 10 MB with a clear subject, scene, color palette, or emotional tone." },
    { title: "Set the type of music", description: "Add an optional 500-character prompt, switch on instrumental mode, or choose the language for original lyrics." },
    { title: "Create and hear the result", description: "Generate music from the image, play the track in your browser, and download the version that fits the visual." },
  ] as SeoItem[],
  featureEyebrow: "AI features", featureTitle: "What Can You Set in the Image to Music Generator?", featureDescription: "Keep the uploaded picture as the main input while choosing whether the result is a song or instrumental and how it should sound.",
  features: [
    { title: "Visual Mood Analysis", description: "Use clues in the picture—such as lighting, colors, setting, and subject—to shape the finished music." },
    { title: "Optional Music Description", description: "Add a genre, emotion, level of energy, story detail, or intended use when the image alone is not enough." },
    { title: "Instrumental-Only Mode", description: "Request music without vocals for videos, slideshows, games, presentations, and other visual projects." },
    { title: "Language for Original Lyrics", description: "Choose a supported language when you want the visual to inspire a generated song with words." },
    { title: "Visible Generation Status", description: "See when the image is being prepared, the track is processing, and the result is ready to play." },
    { title: "Browser Preview and Download", description: "Listen to the music alongside your uploaded visual and save the track without changing tools." },
  ] as SeoItem[],
  usesEyebrow: "Popular uses", usesTitle: "Where Can Image-Generated Music Be Used?", usesDescription: "Pair visual work with a soundtrack for video, photography, games, art, and other projects built around a scene or story.",
  uses: [
    { title: "Soundtracks for YouTube Videos", description: "Upload a key frame, thumbnail, or storyboard image and create music that supports the on-screen atmosphere." },
    { title: "Music for Photo Slideshows", description: "Give travel, wedding, birthday, family, or portfolio images a matching instrumental background." },
    { title: "Game Scenes and Character Themes", description: "Use concept art to suggest music for a menu, location, character, trailer, or story moment." },
    { title: "Songs Based on Artwork", description: "Turn the feeling or narrative of a painting, poster, or illustration into a vocal or instrumental track." },
  ] as SeoItem[],
  imageAlts: ["Artwork uploaded to create an AI soundtrack", "Travel photograph paired with generated background music", "Storyboard frame used to guide scene music", "Character illustration inspiring an original theme song"],
  faqEyebrow: "FAQ", faqTitle: "Image to Music Generator FAQ", faqDescription: "Common questions about turning photos into songs, image formats, prompts, instrumental output, lyrics, downloads, and usage rights.",
  faqs: [
    { question: "How does an image to music generator work?", answer: "It reads visual details such as the scene, colors, subject, and mood, turns those clues into a music direction, and uses that direction to generate a new track." },
    { question: "Which image files are supported?", answer: "You can upload JPG, PNG, and WebP images up to 10 MB." },
    { question: "Can I turn a photo into instrumental music?", answer: "Yes. Enable the instrumental-only option before generation when you want background music without singing." },
    { question: "Can I tell the AI what the picture means?", answer: "Yes. Add up to 500 characters explaining the story, emotion, setting, genre, or musical result you have in mind." },
    { question: "Can the generated song have lyrics?", answer: "Yes. Leave instrumental mode off and choose a supported lyric language when you want an original vocal song inspired by the image." },
    { question: "Can I upload any picture from the internet?", answer: "Only upload an image you own or have permission to use. Creating music from a picture does not grant rights to the visual or remove the platform's publishing rules." },
  ] as { question: string; answer: string }[],
  ctaTitle: "Ready to Turn a Picture Into Music?", ctaDescription: "Upload a photo or artwork, choose the musical direction, and generate a soundtrack for your visual.", ctaButton: "Make music from an image",
};

export type ImageToMusicSeoCopy = typeof en;

export function getImageToMusicSeoCopy(locale: string): ImageToMusicSeoCopy {
  const normalized = locale.toLowerCase() === "pt-br" ? "pt-BR" : locale.split("-")[0].toLowerCase();
  return imageToMusicSeoLocales[normalized] ?? en;
}
