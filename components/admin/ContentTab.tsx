"use client";

import { useCallback, useEffect, useState } from "react";
import { doc, getDoc, setDoc, type Firestore } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytesResumable, type FirebaseStorage } from "firebase/storage";
import { DEFAULT_SITE_CONTENT } from "@/lib/defaults";
import type { SiteContent } from "@/types/firebase";

interface ContentTabProps {
  db: Firestore;
  storage: FirebaseStorage | null;
}

export default function ContentTab({ db, storage }: ContentTabProps) {
  const [form, setForm] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadKey, setUploadKey] = useState<string | null>(null);
  const [uploadPct, setUploadPct] = useState<number>(0);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const loadContent = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await getDoc(doc(db, "content", "main"));
      if (snap.exists()) {
        const data = snap.data() as Partial<SiteContent>;
        setForm({ ...DEFAULT_SITE_CONTENT, ...data });
      } else {
        setForm(DEFAULT_SITE_CONTENT);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Errore durante il caricamento dei testi.";
      setNotice({ kind: "error", text: msg });
    } finally {
      setLoading(false);
    }
  }, [db]);

  useEffect(() => {
    void loadContent();
  }, [loadContent]);

  const setField = <K extends keyof SiteContent>(key: K, value: SiteContent[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleImageUpload = (key: "heroImageUrl" | "ctaImageUrl", file: File | undefined) => {
    if (!file) return;
    if (!storage) {
      setNotice({ kind: "error", text: "Firebase Storage non configurato." });
      return;
    }
    setNotice(null);
    setUploadKey(key);
    setUploadPct(0);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const task = uploadBytesResumable(ref(storage, `content/${key}-${Date.now()}-${safeName}`), file, {
      contentType: file.type || "image/jpeg",
    });

    task.on(
      "state_changed",
      (snap) => setUploadPct(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
      (err) => {
        setUploadKey(null);
        setNotice({ kind: "error", text: `Upload fallito: ${err.message}` });
      },
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        setField(key, url);
        setUploadKey(null);
        setNotice({ kind: "ok", text: "Immagine caricata. Salva i testi per applicare." });
      }
    );
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await setDoc(doc(db, "content", "main"), form, { merge: true });
      setNotice({ kind: "ok", text: "Testi principali salvati su Firestore (content/main)." });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Errore durante il salvataggio.";
      setNotice({ kind: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="admin-user">Caricamento testi principali...</p>;

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <h2>Testi principali (content/main)</h2>
        <span className="admin-user">Usa *parola* per il corsivo champagne e Invio per andare a capo</span>
      </div>

      {notice && <div className={`admin-status ${notice.kind === "error" ? "is-error" : "is-ok"}`}>{notice.text}</div>}

      <form className="admin-form" onSubmit={handleSave}>
        <h3 className="admin-group-title">Hero</h3>
        <div className="admin-row-2">
          <div className="admin-field">
            <label htmlFor="c-heroKicker">Hero Kicker</label>
            <input id="c-heroKicker" value={form.heroKicker} onChange={(e) => setField("heroKicker", e.target.value)} />
          </div>
          <div className="admin-field">
            <label htmlFor="c-heroTitle">Hero Title (2 righe con Invio)</label>
            <textarea id="c-heroTitle" rows={2} value={form.heroTitle} onChange={(e) => setField("heroTitle", e.target.value)} />
          </div>
        </div>
        <div className="admin-row-2">
          <div className="admin-field">
            <label htmlFor="c-heroMetaLeft">Hero Meta Left</label>
            <input id="c-heroMetaLeft" value={form.heroMetaLeft} onChange={(e) => setField("heroMetaLeft", e.target.value)} />
          </div>
          <div className="admin-field">
            <label htmlFor="c-heroIndex">Hero Index</label>
            <input id="c-heroIndex" value={form.heroIndex} onChange={(e) => setField("heroIndex", e.target.value)} />
          </div>
        </div>
        <div className="admin-upload">
          <div className="admin-row-2">
            <div className="admin-field">
              <label htmlFor="c-heroImgFile">Carica immagine Hero</label>
              <input id="c-heroImgFile" type="file" accept="image/*" onChange={(e) => handleImageUpload("heroImageUrl", e.target.files?.[0])} />
            </div>
            <div className="admin-field">
              <label htmlFor="c-heroImg">URL immagine Hero</label>
              <input id="c-heroImg" type="url" value={form.heroImageUrl} onChange={(e) => setField("heroImageUrl", e.target.value)} />
            </div>
          </div>
          {uploadKey === "heroImageUrl" && (
            <div className="admin-progress"><span style={{ width: `${uploadPct}%` }} /></div>
          )}
        </div>

        <h3 className="admin-group-title">About / Statement</h3>
        <div className="admin-row-2">
          <div className="admin-field">
            <label htmlFor="c-aboutEyebrow">Eyebrow</label>
            <input id="c-aboutEyebrow" value={form.aboutEyebrow} onChange={(e) => setField("aboutEyebrow", e.target.value)} />
          </div>
          <div className="admin-field">
            <label htmlFor="c-aboutCta">Label CTA</label>
            <input id="c-aboutCta" value={form.aboutCtaLabel} onChange={(e) => setField("aboutCtaLabel", e.target.value)} />
          </div>
        </div>
        <div className="admin-row-2">
          <div className="admin-field">
            <label htmlFor="c-aboutTitle">About Title</label>
            <textarea id="c-aboutTitle" rows={2} value={form.aboutTitle} onChange={(e) => setField("aboutTitle", e.target.value)} />
          </div>
          <div className="admin-field">
            <label htmlFor="c-aboutText">About Text</label>
            <textarea id="c-aboutText" rows={3} value={form.aboutText} onChange={(e) => setField("aboutText", e.target.value)} />
          </div>
        </div>

        <h3 className="admin-group-title">Social, Portfolio, Services &amp; Testimonials</h3>
        <div className="admin-row-2">
          <div className="admin-field">
            <label htmlFor="c-socialTitle">Social Title</label>
            <textarea id="c-socialTitle" rows={2} value={form.socialTitle} onChange={(e) => setField("socialTitle", e.target.value)} />
          </div>
          <div className="admin-field">
            <label htmlFor="c-socialText">Social Text</label>
            <textarea id="c-socialText" rows={2} value={form.socialText} onChange={(e) => setField("socialText", e.target.value)} />
          </div>
        </div>
        <div className="admin-row-2">
          <div className="admin-field">
            <label htmlFor="c-portTitle">Portfolio Title</label>
            <input id="c-portTitle" value={form.portfolioTitle} onChange={(e) => setField("portfolioTitle", e.target.value)} />
          </div>
          <div className="admin-field">
            <label htmlFor="c-portText">Portfolio Text</label>
            <input id="c-portText" value={form.portfolioText} onChange={(e) => setField("portfolioText", e.target.value)} />
          </div>
        </div>
        <div className="admin-row-2">
          <div className="admin-field">
            <label htmlFor="c-servTitle">Services Title</label>
            <input id="c-servTitle" value={form.servicesTitle} onChange={(e) => setField("servicesTitle", e.target.value)} />
          </div>
          <div className="admin-field">
            <label htmlFor="c-servText">Services Text</label>
            <input id="c-servText" value={form.servicesText} onChange={(e) => setField("servicesText", e.target.value)} />
          </div>
        </div>
        <div className="admin-field">
          <label htmlFor="c-testTitle">Testimonials Title</label>
          <input id="c-testTitle" value={form.testimonialsTitle} onChange={(e) => setField("testimonialsTitle", e.target.value)} />
        </div>

        <h3 className="admin-group-title">Final CTA</h3>
        <div className="admin-row-2">
          <div className="admin-field">
            <label htmlFor="c-ctaEyebrow">CTA Eyebrow</label>
            <input id="c-ctaEyebrow" value={form.ctaEyebrow} onChange={(e) => setField("ctaEyebrow", e.target.value)} />
          </div>
          <div className="admin-field">
            <label htmlFor="c-ctaBtn">CTA Button Label</label>
            <input id="c-ctaBtn" value={form.ctaButtonLabel} onChange={(e) => setField("ctaButtonLabel", e.target.value)} />
          </div>
        </div>
        <div className="admin-row-2">
          <div className="admin-field">
            <label htmlFor="c-ctaTitle">CTA Title</label>
            <textarea id="c-ctaTitle" rows={2} value={form.ctaTitle} onChange={(e) => setField("ctaTitle", e.target.value)} />
          </div>
          <div className="admin-field">
            <label htmlFor="c-ctaText">CTA Text</label>
            <textarea id="c-ctaText" rows={3} value={form.ctaText} onChange={(e) => setField("ctaText", e.target.value)} />
          </div>
        </div>
        <div className="admin-upload">
          <div className="admin-row-2">
            <div className="admin-field">
              <label htmlFor="c-ctaImgFile">Carica immagine CTA</label>
              <input id="c-ctaImgFile" type="file" accept="image/*" onChange={(e) => handleImageUpload("ctaImageUrl", e.target.files?.[0])} />
            </div>
            <div className="admin-field">
              <label htmlFor="c-ctaImg">URL immagine CTA</label>
              <input id="c-ctaImg" type="url" value={form.ctaImageUrl} onChange={(e) => setField("ctaImageUrl", e.target.value)} />
            </div>
          </div>
          {uploadKey === "ctaImageUrl" && (
            <div className="admin-progress"><span style={{ width: `${uploadPct}%` }} /></div>
          )}
        </div>

        <h3 className="admin-group-title">Contact &amp; Footer</h3>
        <div className="admin-row-2">
          <div className="admin-field">
            <label htmlFor="c-contactTitle">Contact Title</label>
            <textarea id="c-contactTitle" rows={2} value={form.contactTitle} onChange={(e) => setField("contactTitle", e.target.value)} />
          </div>
          <div className="admin-field">
            <label htmlFor="c-contactText">Contact Text</label>
            <textarea id="c-contactText" rows={2} value={form.contactText} onChange={(e) => setField("contactText", e.target.value)} />
          </div>
        </div>
        <div className="admin-row-2">
          <div className="admin-field">
            <label htmlFor="c-email">Studio Email</label>
            <input id="c-email" type="email" value={form.contactEmail} onChange={(e) => setField("contactEmail", e.target.value)} />
          </div>
          <div className="admin-field">
            <label htmlFor="c-ig">Instagram URL</label>
            <input id="c-ig" type="url" value={form.instagramUrl} onChange={(e) => setField("instagramUrl", e.target.value)} />
          </div>
        </div>
        <div className="admin-row-2">
          <div className="admin-field">
            <label htmlFor="c-tagline">Footer Tagline</label>
            <textarea id="c-tagline" rows={2} value={form.footerTagline} onChange={(e) => setField("footerTagline", e.target.value)} />
          </div>
          <div className="admin-field">
            <label htmlFor="c-loc">Footer Location</label>
            <input id="c-loc" value={form.footerLocation} onChange={(e) => setField("footerLocation", e.target.value)} />
          </div>
        </div>

        <button type="submit" className="admin-btn admin-btn-primary" disabled={saving || uploadKey !== null}>
          {saving ? "Salvataggio in corso..." : "Salva testi principali"}
        </button>
      </form>
    </section>
  );
}
