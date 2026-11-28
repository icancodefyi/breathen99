import Image from 'next/image';
import Button from '@/components/ui/Button';
import Reveal from '@/components/ui/Reveal';
import { Tm } from '@/components/ui/Tm';
import AboutStatement from './AboutStatement';
import styles from './About.module.css';

/**
 * Tick dial: a ~260° arc of ticks that fades in at the start and out at the end,
 * with a red stretch across the top right, and "200 Shots" in the middle.
 */
function ShotDial() {
  const TICKS = 64;
  const START = 175; // degrees, clockwise from east
  const SWEEP = 259;
  return (
    <div className={styles.dial} aria-hidden="true">
      <svg viewBox="0 0 100 100">
        {Array.from({ length: TICKS }, (_, i) => {
          const deg = START + (i / (TICKS - 1)) * SWEEP;
          const a = (deg * Math.PI) / 180;
          const r1 = i % 4 === 0 ? 40 : 42;
          const fadeIn = i < 8 ? 0.18 + (i / 8) * 0.82 : 1;
          const fadeOut = i > TICKS - 10 ? 1 - ((i - (TICKS - 10)) / 9) * 0.82 : 1;
          return (
            <line
              key={i}
              x1={50 + r1 * Math.cos(a)}
              y1={50 + r1 * Math.sin(a)}
              x2={50 + 48 * Math.cos(a)}
              y2={50 + 48 * Math.sin(a)}
              opacity={Math.min(fadeIn, fadeOut)}
              className={deg >= 285 && deg <= 372 ? styles.tickLit : styles.tick}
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
            <Image src="/assets/brand/shots/can-front-cutout.png" alt="" fill sizes="(max-width: 900px) 100vw, 40vw" />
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
            <div className={`${styles.card} ${styles.shots}`}>
              <h3 className={styles.shotsHead}>
                <span className={styles.shotsPre}>Upto</span>
                <span className={styles.shotsNum}>200</span>
                <span className={styles.shotsCap}>Shots per Can</span>
              </h3>
              <ShotDial />
              <div className={`${styles.art} ${styles.shotsCan}`}>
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

          <Reveal delay={200} className={styles.wide}>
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
