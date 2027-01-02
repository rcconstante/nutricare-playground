'use client';

import { useRef, useState } from 'react';
import {
  ArrowUpRight,
  Download,
  HeartHandshake,
  Stethoscope,
  X,
  CircleHelp,
  Smartphone,
  Database,
} from 'lucide-react';
import release from './release.json';
import styles from './landing.module.css';

const roles = [
  {
    name: 'Donor',
    image: 'home',
    icon: HeartHandshake,
    description: 'Donor home with announcements and drop-off hours',
  },
  {
    name: 'SMC staff',
    image: 'overview',
    icon: Stethoscope,
    description: 'Staff overview with care priorities and open requests',
  },
];

export default function Landing() {
  const [active, setActive] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const role = roles[active];
  return (
    <main className={styles.landing}>
      <div className={styles.bar}>
        <div className={styles.brand}>
          <img src="/mark.svg" width="40" height="40" alt="" />
          NutriCare
        </div>
        <a className={styles.database} href="/database">
          <Database size={17} /> Database diagram
        </a>
        <button
          className={styles.help}
          onClick={() => dialog.current?.showModal()}
          aria-haspopup="dialog"
        >
          <CircleHelp size={18} /> How to install
        </button>
      </div>
      <div className={styles.hero}>
        <div className={styles.info}>
          <div className={styles.tag}>
            <Smartphone size={16} /> Android test build
          </div>
          <h1>
            Care and giving,
            <br />
            <span>in one place.</span>
          </h1>
          <p>
            SMC Sisters and staff track children’s health and share what the
            Home needs. Registered donors can pledge supplies, record donations
            and message staff.
          </p>
          <div className={styles.actions}>
            <a
              className={styles.download}
              href={'/downloads/' + release.filename}
              download={release.filename}
            >
              <Download size={20} /> Download APK
            </a>
            <a className={styles.explore} href="/playground">
              View playground <ArrowUpRight size={19} />
            </a>
          </div>
          <div className={styles.details}>
            Version {release.version} · {release.size} · Android 7.0+ (ARM)
          </div>
          <p className={styles.warning}>
            For testing only. Use fictional records and sample receipts.
          </p>
          <nav aria-label="Policies" className={styles.policies}>
            <a className={styles.terms} href="/terms">
              Terms and Conditions <ArrowUpRight size={15} />
            </a>
            <a className={styles.terms} href="/privacy">
              Privacy Policy <ArrowUpRight size={15} />
            </a>
          </nav>
        </div>
        <div className={styles.preview}>
          <div className={styles.device}>
            <img
              src={'/screens/' + role.image + '.webp'}
              alt={role.description}
              width="780"
              height="1644"
              fetchPriority="high"
            />
          </div>
          <div
            className={styles.roles}
            role="group"
            aria-label="Preview a role"
          >
            {roles.map(({ name, icon: Icon }, i) => (
              <button
                type="button"
                key={name}
                aria-pressed={active === i}
                onClick={() => setActive(i)}
              >
                <Icon size={17} />
                {name}
              </button>
            ))}
          </div>
        </div>
      </div>
      <dialog
        className={styles.guide}
        ref={dialog}
        aria-labelledby="guide-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>
            <X size={21} />
          </button>
          <h2 id="guide-title">Install NutriCare</h2>
          <ol>
            <li>
              On your Android phone, tap <strong>Download APK</strong> and open
              the file from Downloads.
            </li>
            <li>
              If Android asks, allow your browser to install this app. Tap{' '}
              <strong>Install</strong>, then turn that permission off again.
            </li>
            <li>
              Open NutriCare and sign in with your test account. New donors can
              register with an email address they can verify.
            </li>
          </ol>
          <p>
            The test build connects to Supabase. Keep real children’s records
            and payment details out of the demo.
          </p>
          <a href="/playground">
            On iPhone or desktop? Explore the screens <ArrowUpRight size={16} />
          </a>
          <details>
            <summary>APK checksum (SHA-256)</summary>
            <code>{release.sha256}</code>
          </details>
        </div>
      </dialog>
    </main>
  );
}
