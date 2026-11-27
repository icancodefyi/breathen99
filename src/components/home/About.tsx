import Image from 'next/image';
import Button from '@/components/ui/Button';
import Reveal from '@/components/ui/Reveal';
import { Tm } from '@/components/ui/Tm';
import AboutStatement from './AboutStatement';
import styles from './About.module.css';

/** Tick dial showing the shots in a can: the ticks run around a ring, the last stretch lit in red. */
function ShotDial() {
  const TICKS = 60;
  const LIT_FROM = 40; // ticks from here on are red
  return (
    <div className={styles.dial} aria-hidden="true">
      <svg viewBox="0 0 100 100">
        {Array.from({ length: TICKS }, (_, i) => {
          const a = (i / TICKS) * 2 * Math.PI - Math.PI / 2;
          const r1 = 40;
          const r2 = i % 5 === 0 ? 46 : 44;
          return (
            <line
              key={i}
              x1={50 + r1 * Math.cos(a)}
              y1={50 + r1 * Math.sin(a)}
              x2={50 + r2 * Math.cos(a)}
              y2={50 + r2 * Math.sin(a)}
              className={i >= LIT_FROM ? styles.tickLit : styles.tick}
            />
          );
        })}
      </svg>
      <div className={styles.dialLabel}>
        <span>200</span>
        <small>Shots</small>
      </div>
    </div>
  );
}

export default function About() {
  return (
    <section id="about" className={styles.about} aria-labelledby="about-title">
      <AboutStatement />

      <div className="ds-container">
        <Reveal className={styles.intro}>
          <div className={styles.introCopy}>
            <span className={styles.scale} aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
              <span />
            </span>
            <h3 className={styles.introTitle}>
              breathEN
              <Tm /> is not a replacement for <span>nature</span>
            </h3>
            <p className={styles.introText}>It is a companion, designed to assist the body with comfortable breaths.</p>
            <Button href="/about" variant="dark" arrow>
              Read our story
            </Button>
          </div>
          <div className={styles.introArt} aria-hidden="true">
            <Image src="/assets/brand/shots/can-front.png" alt="" fill sizes="(max-width: 900px) 100vw, 40vw" />
          </div>
        </Reveal>

        <Reveal className={styles.quote}>
          <p className={styles.truth}>
            At breathEN
            <Tm />, we believe in a simple truth:{' '}
            <strong>You don&apos;t need to be superhuman. You just want to feel well enough to show up.</strong>
          </p>
          <p className={styles.tagline}>&ldquo;Breathe better, live Smarter. #breathEN&rdquo;</p>
        </Reveal>

        <div className={styles.cards}>
          <Reveal>
            <div className={`${styles.card} ${styles.sky}`}>
              <div className={styles.skyGlow} aria-hidden="true" />
              <div className={styles.stat}>
                <span className={styles.pre} aria-hidden="true" />
                <span className={styles.num}>99%</span>
                <span className={styles.cap}>Pure Oxygen</span>
              </div>
              <div className={`${styles.art} ${styles.canArt}`}>
                <Image
                  src="/assets/brand/shots/can-hero.png"
                  alt=""
                  fill
                  sizes="(max-width: 900px) 100vw, 34vw"
                  style={{ objectFit: 'contain' }}
                />
              </div>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <div className={`${styles.card} ${styles.dark}`}>
              <div className={styles.stat}>
                <span className={styles.pre}>Upto</span>
                <span className={styles.num}>200</span>
                <span className={styles.rule} aria-hidden="true" />
                <span className={styles.cap}>Shots per Can</span>
              </div>
              <ShotDial />
              <div className={`${styles.art} ${styles.canArtLying}`}>
                <Image
                  src="/assets/brand/shots/can-cta.png"
                  alt=""
                  fill
                  sizes="(max-width: 900px) 100vw, 40vw"
                  style={{ objectFit: 'contain' }}
                />
              </div>
            </div>
          </Reveal>

          <Reveal delay={200}>
            <div className={`${styles.card} ${styles.photo}`}>
              <div className={styles.stat}>
                <span className={styles.pre} aria-hidden="true" />
                <span className={styles.num}>0</span>
                <span className={styles.cap}>Side Effects</span>
              </div>
              <div className={`${styles.art} ${styles.photoArt}`}>
                <Image
                  src="/assets/brand/lifestyle/breathe-outdoors.webp"
                  alt="Man breathing deeply outdoors with his eyes closed"
                  fill
                  sizes="(max-width: 900px) 100vw, 34vw"
                  style={{ objectFit: 'cover' }}
                />
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
