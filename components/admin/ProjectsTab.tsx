"use client";

import { useCallback, useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytesResumable, type FirebaseStorage } from "firebase/storage";
import { DEFAULT_PROJECTS } from "@/lib/defaults";
import type { Project, ProjectInput } from "@/types/firebase";

interface ProjectsTabProps {
  db: Firestore;
  storage: FirebaseStorage | null;
}

const emptyForm = (nextOrder: number): ProjectInput => ({
  name: "",
  category: "",
  description: "",
  imageUrl: "",
  liveUrl: "",
  year: String(new Date().getFullYear()),
  order: nextOrder,
  featured: true,
  alt: "",
});

export default function ProjectsTab({ db, storage }: ProjectsTabProps) {
  const [items, setItems] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProjectInput>(() => emptyForm(1));
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const q = query(collection(db, "projects"), orderBy("order", "asc"));
      const snap = await getDocs(q);
      const list: Project[] = snap.docs.map((d, idx) => {
        const data = d.data() as Partial<ProjectInput>;
        return {
          id: d.id,
          name: typeof data.name === "string" ? data.name : "",
          category: typeof data.category === "string" ? data.category : "",
          description: typeof data.description === "string" ? data.description : "",
          imageUrl: typeof data.imageUrl === "string" ? data.imageUrl : "",
          liveUrl: typeof data.liveUrl === "string" ? data.liveUrl : "",
          year: typeof data.year === "string" ? data.year : "",
          order: typeof data.order === "number" ? data.order : idx + 1,
          featured: typeof data.featured === "boolean" ? data.featured : true,
          alt: typeof data.alt === "string" ? data.alt : "",
        };
      });
      setItems(list);
      if (!editingId) setForm(emptyForm(list.length + 1));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Errore durante il caricamento dei progetti.";
      setNotice({ kind: "error", text: msg });
    } finally {
      setLoading(false);
    }
  }, [db, editingId]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const handleUpload = (file: File | undefined) => {
    if (!file) return;
    if (!storage) {
      setNotice({ kind: "error", text: "Firebase Storage non configurato. Controlla NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET." });
      return;
    }
    setNotice(null);
    setUploadPct(0);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storageRef = ref(storage, `projects/${Date.now()}-${safeName}`);
    const task = uploadBytesResumable(storageRef, file, { contentType: file.type || "image/jpeg" });

    task.on(
      "state_changed",
      (snap) => {
        const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
        setUploadPct(pct);
      },
      (err) => {
        setUploadPct(null);
        setNotice({ kind: "error", text: `Upload fallito: ${err.message}` });
      },
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        setForm((prev) => ({ ...prev, imageUrl: url, alt: prev.alt || prev.name }));
        setUploadPct(null);
        setNotice({ kind: "ok", text: "Immagine caricata su Firebase Storage." });
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.name.trim() || !form.imageUrl.trim()) {
      setNotice({ kind: "error", text: "Nome progetto e immagine sono obbligatori." });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const payload: ProjectInput = {
        ...form,
        name: form.name.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim(),
        liveUrl: form.liveUrl.trim(),
        year: form.year.trim(),
        order: Number(form.order) || 1,
        alt: form.alt.trim() || form.name.trim(),
      };
      if (editingId) {
        await updateDoc(doc(db, "projects", editingId), { ...payload });
        setNotice({ kind: "ok", text: "Progetto aggiornato." });
      } else {
        await addDoc(collection(db, "projects"), payload);
        setNotice({ kind: "ok", text: "Progetto aggiunto." });
      }
      setEditingId(null);
      await loadProjects();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Errore durante il salvataggio.";
      setNotice({ kind: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (p: Project) => {
    setEditingId(p.id);
    setNotice(null);
    setForm({
      name: p.name,
      category: p.category,
      description: p.description,
      imageUrl: p.imageUrl,
      liveUrl: p.liveUrl,
      year: p.year,
      order: p.order,
      featured: p.featured,
      alt: p.alt,
    });
  };

  const handleDelete = async (p: Project) => {
    setSaving(true);
    setNotice(null);
    try {
      await deleteDoc(doc(db, "projects", p.id));
      if (editingId === p.id) {
        setEditingId(null);
        setForm(emptyForm(Math.max(1, items.length)));
      }
      setNotice({ kind: "ok", text: `"${p.name}" eliminato.` });
      await loadProjects();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Impossibile eliminare il progetto.";
      setNotice({ kind: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    setSaving(true);
    setNotice(null);
    try {
      const a = items[index];
      const b = items[target];
      const batch = writeBatch(db);
      batch.update(doc(db, "projects", a.id), { order: b.order });
      batch.update(doc(db, "projects", b.id), { order: a.order });
      await batch.commit();
      await loadProjects();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Errore durante il riordino.";
      setNotice({ kind: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const seedDefaults = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const batch = writeBatch(db);
      DEFAULT_PROJECTS.forEach((p) => {
        const refDoc = doc(collection(db, "projects"));
        const { id: _ignored, ...rest } = p;
        void _ignored;
        batch.set(refDoc, rest);
      });
      await batch.commit();
      setNotice({ kind: "ok", text: "Progetti iniziali importati su Firestore." });
      await loadProjects();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Errore durante l'importazione.";
      setNotice({ kind: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {notice && <div className={`admin-status ${notice.kind === "error" ? "is-error" : "is-ok"}`}>{notice.text}</div>}
      <div className="admin-grid">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Progetti ({items.length})</h2>
            {items.length === 0 && !loading && (
              <button type="button" className="admin-btn admin-btn-sm" onClick={seedDefaults} disabled={saving}>
                Importa dati iniziali
              </button>
            )}
          </div>

          {loading ? (
            <p className="admin-user">Caricamento progetti...</p>
          ) : items.length === 0 ? (
            <p className="admin-user">Nessun progetto in Firestore. Il sito pubblico sta mostrando i fallback statici.</p>
          ) : (
            <div className="admin-list">
              {items.map((p, idx) => (
                <article className="admin-item" key={p.id}>
                  <img className="admin-thumb" src={p.imageUrl} alt={p.alt || p.name} />
                  <div className="admin-item-meta">
                    <h3>{p.name}</h3>
                    <p>{p.category}</p>
                    <div className="admin-item-tags">
                      <span>#{p.order}</span>
                      {p.year && <span>{p.year}</span>}
                      <span>{p.featured ? "Featured" : "Nascosto"}</span>
                    </div>
                  </div>
                  <div className="admin-item-actions">
                    <button type="button" className="admin-btn admin-btn-sm" onClick={() => handleMove(idx, -1)} disabled={saving || idx === 0} aria-label="Sposta su">↑</button>
                    <button type="button" className="admin-btn admin-btn-sm" onClick={() => handleMove(idx, 1)} disabled={saving || idx === items.length - 1} aria-label="Sposta giù">↓</button>
                    <button type="button" className="admin-btn admin-btn-sm" onClick={() => handleEdit(p)} disabled={saving}>Modifica</button>
                    <button type="button" className="admin-btn admin-btn-sm admin-btn-danger" onClick={() => handleDelete(p)} disabled={saving}>Elimina</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>{editingId ? "Modifica progetto" : "Nuovo progetto"}</h2>
            {editingId && (
              <button
                type="button"
                className="admin-btn admin-btn-sm"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm(items.length + 1));
                }}
              >
                Annulla
              </button>
            )}
          </div>

          <form className="admin-form" onSubmit={handleSubmit}>
            <div className="admin-row-2">
              <div className="admin-field">
                <label htmlFor="p-name">Nome *</label>
                <input id="p-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="admin-field">
                <label htmlFor="p-cat">Categoria</label>
                <input id="p-cat" placeholder="Brand Identity · Beauty" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              </div>
            </div>

            <div className="admin-field">
              <label htmlFor="p-desc">Descrizione</label>
              <textarea id="p-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>

            <div className="admin-upload">
              <div className="admin-field">
                <label htmlFor="p-file">Upload immagine (Firebase Storage)</label>
                <input
                  id="p-file"
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUpload(e.target.files?.[0])}
                />
              </div>
              {uploadPct !== null && (
                <div className="admin-progress" aria-label={`Caricamento ${uploadPct}%`}>
                  <span style={{ width: `${uploadPct}%` }} />
                </div>
              )}
              <div className="admin-field">
                <label htmlFor="p-img">URL Immagine *</label>
                <input id="p-img" type="url" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." required />
              </div>
              {form.imageUrl && <img className="admin-preview" src={form.imageUrl} alt={form.alt || form.name || "Anteprima"} />}
            </div>

            <div className="admin-field">
              <label htmlFor="p-alt">Testo alternativo (Alt SEO)</label>
              <input id="p-alt" value={form.alt} onChange={(e) => setForm({ ...form, alt: e.target.value })} />
            </div>

            <div className="admin-row-2">
              <div className="admin-field">
                <label htmlFor="p-url">Live URL (opzionale)</label>
                <input id="p-url" type="url" placeholder="https://..." value={form.liveUrl} onChange={(e) => setForm({ ...form, liveUrl: e.target.value })} />
              </div>
              <div className="admin-field">
                <label htmlFor="p-year">Anno</label>
                <input id="p-year" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
              </div>
            </div>

            <div className="admin-row-2">
              <div className="admin-field">
                <label htmlFor="p-order">Ordine</label>
                <input id="p-order" type="number" min={1} value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
              </div>
              <div className="admin-field" style={{ justifyContent: "flex-end" }}>
                <label className="admin-checkbox">
                  <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
                  <span>Visibile in homepage (featured)</span>
                </label>
              </div>
            </div>

            <button type="submit" className="admin-btn admin-btn-primary" disabled={saving || uploadPct !== null}>
              {saving ? "Salvataggio..." : editingId ? "Aggiorna progetto" : "Aggiungi progetto"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
