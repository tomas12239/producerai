import { Metadata } from "next";
import { HomeIcon } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description:
    "Producer AI is a team of engineers, musicians, and AI researchers building the most accessible AI music generation platform for creators worldwide.",
  alternates: {
    canonical: "https://www.producerai.art/about",
    languages: {
      en: "https://www.producerai.art/about",
      "x-default": "https://www.producerai.art/about",
    },
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "About Producer AI",
    description:
      "Learn about Producer AI, the AI music generation platform built for creators, by creators.",
    url: "https://www.producerai.art/about",
    siteName: "Producer AI",
    type: "website",
  },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#0f0e0d] text-stone-100">
      <Link
        href="/"
        className="inline-flex items-center gap-2 px-8 py-8 text-sm text-stone-400 hover:text-stone-200 transition-colors"
      >
        <HomeIcon className="h-5 w-5" />
        Back to Home
      </Link>

      <article className="mx-auto max-w-3xl px-6 pb-16 prose prose-invert prose-headings:text-stone-100 prose-headings:font-bold prose-p:text-stone-300 prose-p:leading-relaxed prose-a:text-amber-400 hover:prose-a:text-amber-300 prose-strong:text-stone-100">
        <h1>About Producer AI</h1>

        <h2>Our Mission</h2>
        <p>
          We believe music creation should be accessible to everyone. Producer AI
          was built to remove the barrier between musical ideas and finished
          songs — no instruments, no studio, no technical skills required.
        </p>
        <p>
          Whether you are a video creator needing background tracks, a podcaster
          crafting an intro, or someone who has always wanted to write songs but
          never learned an instrument, Producer AI turns your words into
          professional-quality music in seconds.
        </p>

        <h2>What We Do</h2>
        <p>
          Producer AI is an AI-powered music and producer tag generator. Our
          platform lets you:
        </p>
        <ul>
          <li>
            <strong>Generate original songs</strong> from text prompts or your
            own lyrics
          </li>
          <li>
            <strong>Create custom producer tags</strong> for your beats and
            tracks
          </li>
          <li>
            <strong>Extend and cover existing songs</strong> in new styles
          </li>
          <li>
            <strong>Separate stems and remove vocals</strong> from any track
          </li>
        </ul>
        <p>
          All generated music comes with full commercial rights — royalty-free,
          copyright-safe, ready for YouTube, podcasts, ads, and streaming.
        </p>

        <h2>Why We Built It</h2>
        <p>
          The existing music production tools are expensive, complex, and require
          years of training. AI changed what is possible. We built Producer AI to
          give every creator — regardless of background — access to professional
          music generation.
        </p>

        <h2>Our Values</h2>
        <ul>
          <li>
            <strong>Accessibility first</strong>: If you can describe what you
            want in words, you can create it.
          </li>
          <li>
            <strong>Quality matters</strong>: We optimize for studio-quality
            output that sounds natural, not robotic.
          </li>
          <li>
            <strong>Creator rights</strong>: Every track you generate is yours to
            use commercially. No hidden licensing fees.
          </li>
          <li>
            <strong>Constant improvement</strong>: Music and AI evolve fast — so
            do we. We ship regularly to keep our models at the cutting edge.
          </li>
        </ul>

        <h2>Contact</h2>
        <p>
          Questions, feedback, or partnership inquiries? Reach out to us at{" "}
          <a href="mailto:support@producerai.art">support@producerai.art</a>.
        </p>
      </article>
    </div>
  );
}
