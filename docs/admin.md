# DVERSO STUDIO — Guida Pannello Admin Firebase (`/admin`)

Questo documento spiega come configurare Firebase per abilitare il pannello gestionale `/admin` (autenticazione, Firestore e Firebase Storage) senza alterare il comportamento statico/SEO e il sistema di animazioni GSAP/Lenis della pagina pubblica.

---

## 1. Creare il progetto Firebase

1. Vai su [Firebase Console](https://console.firebase.google.com/) e clicca su **Aggiungi progetto**.
2. Inserisci un nome (es. `dverso-studio`) e completa la creazione guidata.
3. Nella dashboard del progetto, aggiungi una **Web App** (`</>`), assegnale un nickname (es. `dverso-web`) e copia l'oggetto `firebaseConfig`.

---

## 2. Variabili d'ambiente

Copia `.env.example` in `.env.local` nella root del progetto e compila tutte le chiavi:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

- **Locale**: `.env.local` è ignorato da Git (`.gitignore` contiene `.env*`).
- **Vercel**: aggiungi le stesse 6 variabili in *Project Settings → Environment Variables*.
- **GitHub Pages**: aggiungile come Repository Variables/Secrets e passale nello step `Build static export` di `.github/workflows/deploy.yml` se vuoi che lo static export legga Firestore a build-time.

> Se le variabili mancano o Firestore è vuoto, la pagina pubblica `/` usa automaticamente i dati di fallback presenti in `lib/defaults.ts` senza errori.

---

## 3. Attivare Authentication e creare il primo utente Admin

1. Nel menu laterale di Firebase Console apri **Build → Authentication → Get started**.
2. Nella scheda **Sign-in method**, abilita il provider **Email/Password** (lascia disabilitato *Email link* se non serve).
3. Vai nella scheda **Users** e clicca su **Add user**.
4. Inserisci email e password dell'amministratore.
5. (Consigliato in produzione) Se vuoi limitare l'accesso in scrittura a specifici account anche lato regole, annota l'email o l'`UID` dell'utente admin creato.

---

## 4. Attivare Cloud Firestore e struttura delle collection

1. Apri **Build → Firestore Database → Create database**.
2. Scegli la region (es. `europe-west1` / `europe-west3`) e avvia in **Production mode**.
3. Le strutture dati lette e scritte dall'app sono:

### Collection `projects`
Ogni documento rappresenta un progetto del Portfolio:

| Campo | Tipo | Descrizione |
| --- | --- | --- |
| `name` | `string` | Titolo del progetto |
| `category` | `string` | Categoria (es. `Brand Identity · Beauty`) |
| `description` | `string` | Descrizione sintetica |
| `imageUrl` | `string` | URL pubblico dell'immagine (Firebase Storage o esterno) |
| `liveUrl` | `string` | Link esterno al progetto live (opzionale) |
| `year` | `string` | Anno (es. `2025`) |
| `order` | `number` | Ordine di visualizzazione crescente (`1, 2, 3...`) |
| `featured` | `boolean` | Se `true`, viene mostrato in homepage |
| `alt` | `string` | Testo alternativo `alt` per accessibilità e SEO |

### Collection `services`
Ogni documento rappresenta una voce della sezione Services:

| Campo | Tipo | Descrizione |
| --- | --- | --- |
| `title` | `string` | Nome del servizio |
| `description` | `string` | Breve descrizione |
| `order` | `number` | Ordine crescente (`1, 2, 3...`) |

### Document `content/main`
Documento singolo nella collection `content` con ID `main`. Contiene i testi principali e le immagini Hero/CTA:

- `heroKicker`, `heroTitle`, `heroMetaLeft`, `heroMetaRight`, `heroIndex`, `heroImageUrl`
- `aboutEyebrow`, `aboutTitle`, `aboutText`, `aboutCtaLabel`
- `socialTitle`, `socialText`
- `portfolioTitle`, `portfolioText`
- `servicesTitle`, `servicesText`
- `testimonialsTitle`
- `ctaEyebrow`, `ctaTitle`, `ctaText`, `ctaButtonLabel`, `ctaImageUrl`
- `contactTitle`, `contactText`, `contactEmail`, `instagramUrl`
- `footerTagline`, `footerLocation`

> Suggerimento: al primo accesso a `/admin`, se `projects` o `services` sono vuoti, puoi usare il pulsante **Importa dati iniziali** per popolare Firestore in un click con i contenuti esistenti.

---

## 5. Attivare Firebase Storage

1. Apri **Build → Storage → Get started**.
2. Scegli la stessa region di Firestore.
3. Da `/admin`, il caricamento delle immagini salva i file nei percorsi `projects/<timestamp>-<filename>` e `content/<key>-<timestamp>-<filename>`, scrivendo poi l'URL pubblico restituito da `getDownloadURL()` dentro Firestore.

---

## 6. Regole di Sicurezza Consigliate

### Firestore Rules (`firestore.rules`)

La lettura pubblica è consentita solo sulle collection esposte sul sito (`projects`, `services`, `content`), mentre creazione, modifica ed eliminazione sono consentite solo a utenti autenticati (o alla specifica email admin):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null && request.auth.token.email_verified == true;
      // Oppure vincola direttamente alla tua email admin:
      // return request.auth != null && request.auth.token.email == "admin@dversostudio.com";
    }

    match /projects/{projectId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /services/{serviceId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /content/{docId} {
      allow read: if docId == "main";
      allow write: if isAdmin();
    }

    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

> Nota: se crei l'utente manualmente dalla console Firebase senza verifica email, usa `request.auth != null` oppure `request.auth.token.email == "la-tua-email@dominio.com"` finché non verifichi l'indirizzo.

### Firebase Storage Rules (`storage.rules`)

Consente lettura pubblica delle immagini del portfolio/contenuti e scrittura solo ad admin autenticati, limitando tipo MIME (`image/*`) e dimensione massima (`10 MB`):

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    function isAdmin() {
      return request.auth != null;
      // Oppure: return request.auth != null && request.auth.token.email == "admin@dversostudio.com";
    }

    match /projects/{allPaths=**} {
      allow read: if true;
      allow write: if isAdmin()
                   && request.resource.size < 10 * 1024 * 1024
                   && request.resource.contentType.matches('image/.*');
    }

    match /content/{allPaths=**} {
      allow read: if true;
      allow write: if isAdmin()
                   && request.resource.size < 10 * 1024 * 1024
                   && request.resource.contentType.matches('image/.*');
    }

    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

---

## 7. Note architetturali e performance

- La pagina pubblica `/` usa `lib/content.ts` via **Firestore REST API** lato Server Component: **il Firebase Client SDK (`firebase/*`) non entra nel bundle JavaScript della pagina pubblica**.
- Su deploy Vercel (`next build` standard), `fetch` usa `next: { revalidate: 60 }` (ISR a 60 secondi); su `GITHUB_PAGES=true` (`output: "export"`), i dati vengono inclusi staticamente in fase di build con fallback automatico ai dati statici.
- Nessun componente GSAP (`Experience`, `Preloader`, `Cursor`, `SiteHeader`, `Testimonials`) è montato dentro `/admin`.
