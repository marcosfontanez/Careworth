"use client";

import Image from "next/image";
import { useRef, useState, type MouseEvent } from "react";
import { ArrowUpRight, Download, Menu, Music2, Play, X } from "lucide-react";
import { channel, watchUrl, type Video } from "./catalog";
import styles from "./music.module.css";

// The previews have no private video IDs. Replace each with the public upload
// automatically when it appears on the channel, keeping the original artwork.
const christmas = [
  { title: "Move That Elf!", match: /^move that elf/i, image: "/music/elf.webp", time: "3:14",
    caption: "Mom finally sits down. Where did that elf go now?" },
  { title: "Santa’s Got the Hiccups!", match: /santa.*hiccups|hic,? hic,? ho/i, image: "/music/hiccups.webp", time: "2:53",
    caption: "Clap, stomp and wiggle to cure Santa’s hiccups." },
  { title: "Tiptoe, Tiptoe… POP!", match: /tiptoe.*pop|bubble wrap trap/i, image: "/music/tiptoe.webp", time: "3:03",
    caption: "Can Santa sneak past a floor full of bubble wrap?" },
];

function Brand() {
  return (
    <a className={styles.brand} href="/music">
      <Image src="/music/record.webp" alt="" unoptimized width={43} height={43} />
      <span>PulseVerse <b>Music</b></span>
    </a>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header className={styles.header} onKeyDown={(event) => {
      if (open && event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <div className={`${styles.wrap} ${styles.bar}`}>
        <Brand />
        <button className={styles.menu} aria-label="Menu" aria-controls="channel-nav" aria-expanded={open}
          ref={toggle} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        <nav id="channel-nav" data-open={open} aria-label="Main" onClick={() => setOpen(false)}>
          <a href="#videos">Music videos</a>
          <a href="#downloads">Downloads</a>
          <a href="/games">Games <ArrowUpRight size={16} /></a>
        </nav>
        <a href={`${channel}?sub_confirmation=1`} target="_blank" rel="noopener noreferrer"
          className={styles.subscribe} aria-label="Subscribe to PulseVerse Music on YouTube">
          <svg viewBox="0 0 28 20" width="22" height="16" aria-hidden="true">
            <rect x="0" y="1" width="28" height="18" rx="5" fill="white" />
            <path fill="#d33722" d="M11 5.5v9l8-4.5Z" />
          </svg>
          Subscribe
        </a>
      </div>
    </header>
  );
}

function Buy({ product }: { product: NonNullable<Video["product"]> }) {
  return (
    <a className={styles.buy} href={product.url} target="_blank" rel="noopener noreferrer">
      <Download size={18} /> Buy download{product.price && ` · ${product.price}`}
    </a>
  );
}

function Downloads({ videos }: { videos: Video[] }) {
  const available = videos.filter((item) => item.product);
  return (
    <section className={styles.downloads} id="downloads" aria-labelledby="downloads-title">
      <div className={styles.wrap}>
        <h2 id="downloads-title"><Download aria-hidden="true" /> Music downloads</h2>
        {available.length > 0 ? (
          <>
            <p>For parents and grown-ups. Choose a song to see the files and price on Payhip.</p>
            {available.map(({ id, title, product }) => product && (
              <div className={styles.offer} key={id}><h3>{title}</h3><Buy product={product} /></div>
            ))}
          </>
        ) : (
          <p>Want to take the songs on a road trip? Download links for grown-ups will appear here as singles go on sale.</p>
        )}
      </div>
    </section>
  );
}

type Song = { title: string; image: string; caption?: string; time?: string; video?: Video };

function SongCard({ song, play }: { song: Song; play: (video: Video) => void }) {
  const { video, image, caption, title, time } = song;
  const picture = (
    <>
      <div className={styles.poster}>
        <Image src={image} alt="" width={896} height={504} unoptimized />
        {video && <span className={styles.play}><Play size={20} fill="currentColor" /></span>}
        {time && <span className={styles.duration}>{time}</span>}
      </div>
      <h3>{title}</h3>
    </>
  );
  function watch(event: MouseEvent<HTMLAnchorElement>) {
    if (!video || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    play(video);
  }
  return (
    <article className={styles.card}>
      {video ? <a href={watchUrl(video)} onClick={watch}>{picture}</a> : picture}
      {!video && <span className={styles.soon}>Coming soon</span>}
      {caption && <p>{caption}</p>}
    </article>
  );
}

export function MusicChannel({ displayFont, uploads }: { displayFont: string; uploads: Video[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState<Video | null>(null);
  const upcoming = christmas.filter((item) => !uploads.some((video) => item.match.test(video.title)));
  const songs = uploads.map((video) => ({
    title: video.title, image: video.image, ...christmas.find((item) => item.match.test(video.title)), video,
  }));
  function play(video: Video) {
    setCurrent(video);
    dialog.current?.showModal();
  }
  return (
    <div className={`${styles.channel} ${displayFont}`}>
      <Header />
      <main id="main-content">
        <h1 className={styles.banner}>
          <Image src="/music/songbirds.webp" alt="PulseVerse Music — Children’s Music & Original Songs"
            width={2280} height={1283} preload unoptimized />
          <svg viewBox="0 0 1440 38" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 16Q80 40 180 16T360 16T540 16T720 16T900 16T1080 16T1260 16T1440 16V38H0Z" />
          </svg>
        </h1>
        <div id="videos" className={styles.wrap}>
          <section className={styles.library} aria-labelledby="videos-title">
            <div className={styles.head}>
              <h2 id="videos-title"><Music2 aria-hidden="true" /> Music videos</h2>
              <a href={channel} target="_blank" rel="noopener noreferrer">View channel <ArrowUpRight size={18} /></a>
            </div>
            <div className={styles.grid}>
              {songs.map((song) => <SongCard key={song.video.id} song={song} play={play} />)}
              {upcoming.map((song) => <SongCard key={song.title} song={song} play={play} />)}
            </div>
          </section>
        </div>
        <Downloads videos={uploads} />
      </main>
      <footer className={styles.wrap}>
        <Brand />
        <a href={channel} target="_blank" rel="noopener noreferrer">Visit our YouTube channel <ArrowUpRight size={16} /></a>
      </footer>
      <dialog className={styles.dialog} ref={dialog} aria-labelledby="panel-title"
        onClose={() => setCurrent(null)} onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div className={styles.dialogBar}>
          <h2 id="panel-title">{current?.title}</h2>
          <button aria-label="Close" onClick={() => dialog.current?.close()}><X size={22} /></button>
        </div>
        {current && (
          <>
            <iframe title={`${current.title} on YouTube`}
              src={`https://www.youtube-nocookie.com/embed/${current.id}?autoplay=1&playsinline=1&rel=0`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin" />
            <div className={styles.dialogBar}>
              <a href={watchUrl(current)} target="_blank" rel="noopener noreferrer">Open on YouTube <ArrowUpRight size={16} /></a>
              {current.product && <Buy product={current.product} />}
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
