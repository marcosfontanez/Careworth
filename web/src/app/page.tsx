import Image from "next/image";
import Link from "next/link";
import type { Metadata, Viewport } from "next";
import { ArrowRight, ArrowUpRight, Gamepad2, Mail, Music2, Play, Star } from "lucide-react";

import { releases, watchUrl } from "./music/catalog";
import styles from "./home.module.css";

const title = "PulseVerse | Games & Music";
const description = "Explore arcade adventures, word puzzles and original music videos for the whole family from PulseVerse.";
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
    action: "Explore games", icon: Gamepad2,
  },
  {
    name: "Music", href: "/music", art: "/home/music.webp", theme: styles.music,
    action: "Watch videos", icon: Play,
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
          </nav>
          <a className={styles.contact} href="mailto:support@pulseverse.app" aria-label="Contact PulseVerse">
            <Mail size={17} aria-hidden="true" /><span>Contact us</span>
          </a>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className={styles.main}>
        <div className={styles.intro}>
          <h1>Welcome to <span>PulseVerse</span></h1>
          <p>Original games and music for the whole family.</p>
        </div>
        <div className={styles.worlds}>
          {destinations.map(({ name, href, art, theme, action, icon: Icon }) => (
            <a key={href} className={`${styles.world} ${theme}`} href={href}>
              <Image src={art} alt="" width={887} height={887} unoptimized preload />
              <div className={styles.copy}>
                <h2>PulseVerse {name}</h2>
                <span className={styles.action}>
                  <Icon size={21} fill={Icon === Play ? "currentColor" : "none"} aria-hidden="true" />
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
          <h2 id="music-title"><Music2 className={styles.note} aria-hidden="true" /> Featured music</h2>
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
      </main>
      <footer className={styles.footer}>
        <span>© {new Date().getFullYear()} PulseVerse</span>
        <a href="mailto:support@pulseverse.app">support@pulseverse.app</a>
      </footer>
    </div>
  );
}
