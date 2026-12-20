"use client";

import Image from "next/image";
import { ArrowUpRight, Award, Briefcase, FileText, GraduationCap, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { credentials, type Credential } from "../lib/credentials";

const categoryIcons = {
  Achievement: Award,
  "Course certification": GraduationCap,
  Internship: Briefcase,
  "Virtual Job Simulation": GraduationCap,
};

export function Credentials() {
  const [selected, setSelected] = useState<Credential | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const certificate = selected?.certificate;

  useEffect(() => {
    if (selected && !dialog.current?.open) dialog.current?.showModal();
  }, [selected]);

  function openCertificate(credential: Credential, button: HTMLButtonElement) {
    trigger.current = button;
    setSelected(credential);
  }

  function restoreFocus() {
    setSelected(null);
    trigger.current?.focus({ preventScroll: true });
  }

  return <section id="credentials" className="section" tabIndex={-1} aria-labelledby="credentials-title">
    <div className="container">
      <h2 className="reveal" id="credentials-title">Achievements &amp; Credentials<span>.</span></h2>
      <div className="credentials-grid">
        {credentials.map(credential => {
          const CategoryIcon = categoryIcons[credential.category];
          return <article key={credential.id} className={`credential reveal${credential.featured ? " credential-featured" : ""}`}>
            <div>
              <p className="credential-category"><CategoryIcon size={17} aria-hidden="true"/> {credential.category}</p>
              <h3>{credential.title}</h3>
              <p className="credential-issuer">{credential.issuer}{credential.date && <> <span aria-hidden="true">·</span> {credential.date}</>}</p>
              <p className="credential-detail">{credential.description}</p>
            </div>
            <button className="button secondary" type="button" aria-haspopup="dialog"
              aria-label={`View Certificate for ${credential.title}`}
              onClick={event => openCertificate(credential, event.currentTarget)}>
              <FileText size={16} aria-hidden="true"/> View Certificate
            </button>
          </article>;
        })}
      </div>
    </div>
    <dialog ref={dialog} className="certificate-dialog" aria-labelledby="certificate-title"
      aria-describedby="certificate-details" onClose={restoreFocus}>
      <header className="certificate-header">
        <div>
          <h3 id="certificate-title">{selected?.title}</h3>
          <p id="certificate-details">{selected?.issuer}{selected && ` · ${selected.description}`}</p>
        </div>
        <button className="icon-button" type="button" aria-label="Close certificate"
          onClick={() => dialog.current?.close()}><X aria-hidden="true"/></button>
      </header>
      {selected && certificate && <div className="certificate-content">
        <a className="button secondary" href={certificate.pdf ?? certificate.src} target="_blank" rel="noopener noreferrer">
          {certificate.pdf ? "Open original PDF" : "Open full-size image"}
          <ArrowUpRight size={16} aria-hidden="true"/>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        <Image src={certificate.src} width={certificate.width} height={certificate.height}
          alt={`${selected.title} certificate`} unoptimized loading="eager"/>
      </div>}
    </dialog>
  </section>;
}
