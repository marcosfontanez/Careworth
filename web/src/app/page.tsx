import Image from "next/image";
import Link from "next/link";
import type { Metadata, Viewport } from "next";
import { ArrowDown, ArrowRight, ArrowUpRight, AudioLines, Download, Mail, Music2, Star } from "lucide-react";

import { releases, watchUrl } from "./music/catalog";
import styles from "./home.module.css";

const title = "PulseVerse | Entertainment Studio — Games, Music & Animation";
const description = "PulseVerse is an entertainment studio creating video games, original songs and animated music videos. Explore the games, watch the videos and download music.";
const image = "/home/pulseverse.jpg";

export const viewport: Viewport = { themeColor: "#070924" };
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title, description, siteName: "PulseVerse", url: "/", type: "website",
    images: [{ url: image, width: 1200, height: 630, alt: "PulseVerse Games and Music" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

const destinations = [
  {
    name: "Games", href: "/games", art: "/home/games.webp", theme: styles.games,
    detail: "Arcade action, word games and puzzle adventures.", action: "Explore games",
  },
  {
    name: "Music", href: "/music", art: "/home/music.webp", theme: styles.music,
    detail: "Original songs and animated sing-alongs.", action: "Explore music",
  },
];

const games = [
  { title: "Kid Niki: Radical Journey", kind: "Retro arcade", slug: "kid-niki", cover: "sanctuary" },
  { title: "LexiSphere", kind: "3D word search", slug: "lexisphere", cover: "lexisphere" },
  { title: "Magnetlings", kind: "Puzzle adventure", slug: "magnetlings", cover: "magnetlings" },
];

export default function HomePage() {
  return (
    <div className={styles.home}>
      <header className={styles.header}>
        <div className={styles.bar}>
          <Link href="/" className={styles.brand}>
            <Image src="/home/mark.webp" width={63} height={41} alt="" unoptimized />
            PulseVerse
          </Link>
          <nav aria-label="Main">
            <Link href="/" aria-current="page">Home</Link>
            {destinations.map(({ name, href }) => <a key={href} href={href}>{name}</a>)}
            <a href="/music#downloads">Downloads</a>
            <a href="#studio">About</a>
          </nav>
          <a className={styles.contact} href="mailto:support@pulseverse.app" aria-label="Contact PulseVerse">
            <Mail size={17} aria-hidden="true" /><span>Contact us</span>
          </a>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className={styles.main}>
        <div className={styles.intro}>
          <Image className={styles.hero} src="/home/studio.webp" alt="" width={2022} height={778} preload unoptimized />
          <div className={styles.statement}>
            <p className={styles.eyebrow}><AudioLines size={23} aria-hidden="true" /> Entertainment studio</p>
            <h1>Pulse<span>Verse</span></h1>
            <p className={styles.lead}>We create video games, original music and animated stories. Our work ranges from retro arcade adventures to songs that get the whole family moving.</p>
            <a className={styles.aboutLink} href="#studio">About PulseVerse <ArrowDown size={17} aria-hidden="true" /></a>
          </div>
        </div>
        <div className={styles.worlds}>
          {destinations.map(({ name, href, art, theme, action, detail }) => (
            <a key={href} className={`${styles.world} ${theme}`} href={href}>
              <Image src={art} alt="" width={887} height={887} unoptimized preload />
              <div className={styles.copy}>
                <h2><span>PulseVerse </span>{name}</h2>
                <p>{detail}</p>
                <span className={styles.action}>
                  {action}
                  <ArrowRight size={20} aria-hidden="true" />
                </span>
              </div>
            </a>
          ))}
        </div>
        <section className={styles.spotlight} aria-labelledby="featured-title">
          <h2 id="featured-title"><Star aria-hidden="true" /> Featured games</h2>
          <div className={styles.collection}>
            {games.map(({ title, kind, slug, cover }) => (
              <a key={slug} href={`/games/${slug}`}>
                <div className={styles.cover}>
                  <Image className={slug === "lexisphere" ? styles.globe : undefined}
                    src={`/games/media/${cover}.webp`} alt="" width={600} height={338} unoptimized />
                </div>
                <div className={styles.info}>
                  <div><h3>{title}</h3><p>{kind}</p></div>
                  <ArrowRight size={21} aria-hidden="true" />
                </div>
              </a>
            ))}
          </div>
        </section>
        <section className={styles.spotlight} aria-labelledby="music-title">
          <div className={styles.sectionHeader}>
            <h2 id="music-title"><Music2 className={styles.note} aria-hidden="true" /> Featured music</h2>
            <a href="/music#downloads"><Download size={17} aria-hidden="true" /> Music downloads</a>
          </div>
          <div className={styles.collection}>
            {releases.slice(0, 3).map((video) => (
              <a key={video.id} href={watchUrl(video)} target="_blank" rel="noopener noreferrer">
                <div className={styles.cover}>
                  <Image src={video.image} alt="" width={896} height={504} unoptimized />
                </div>
                <div className={styles.info}>
                  <div><h3>{video.title}</h3><p>Watch on YouTube{video.time && ` · ${video.time}`}</p></div>
                  <ArrowUpRight size={21} aria-hidden="true" />
                </div>
              </a>
            ))}
          </div>
        </section>
        <section className={styles.studio} id="studio" aria-labelledby="studio-title">
          <div>
            <h2 id="studio-title">About PulseVerse</h2>
            <p>PulseVerse is an entertainment company working across game development, music and animation. We want people to have a part in the story, whether they’re solving a puzzle on their own or singing together in the living room.</p>
            <p>In <a href="/games/lexisphere">LexiSphere</a>, players turn a globe of letters to uncover words. In <a href="/music#videos">Santa’s Got the Hiccups!</a>, children clap, stomp and freeze to help Santa shake a stubborn case of hiccups.</p>
          </div>
          <div className={styles.inquiries}>
            <h3>Get in touch</h3>
            <p>For partnerships, press or questions about our games and music, contact the studio.</p>
            <a href="mailto:support@pulseverse.app">support@pulseverse.app <ArrowUpRight size={18} aria-hidden="true" /></a>
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <span>© {new Date().getFullYear()} PulseVerse</span>
        <a href="#main-content">Back to top ↑</a>
      </footer>
    </div>
  );
}
