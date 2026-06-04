# Tiket Generator - MerkurXTip Football Dashboard

Premium dashboard i tiket generator koji koristi podatke u realnom vremenu sa MerkurXTip API-ja za fudbalsku ponudu.

## 🚀 Karakteristike

- **Učitavanje u realnom vremenu**: Povlačenje fudbalskih mečeva direktno sa MerkurXTip API-ja (klijentska integracija bez CORS restrikcija).
- **Dashboard sa statistikom**:
  - Ukupan broj aktivnih mečeva.
  - Ukupan broj aktivnih liga.
- **Filtriranje i pretraga**:
  - Pretraga u realnom vremenu po nazivu timova ili lige.
  - Sidebar panel sa listom liga i brojem mečeva po ligi za brzo filtriranje.
  - Reset dugme za brzo čišćenje svih filtera.
- **Premium UI/UX**:
  - Moderan dark mode dizajn sa glassmorphism stilom (polu-transparentni paneli sa zamućenom pozadinom).
  - Ambient glow efekti (Merkur Orange i Electric Blue).
  - Suptilne hover animacije i učitavajući skeletoni.
  - Interaktivno selektovanje kvota (Home, Draw, Away) sa vizuelnim feedback-om.
  - Potpuno responzivan layout (prilagođen za mobilne telefone, tablete i desktop računare).

## 📂 Struktura Projekta

- **`index.html`** - Struktura layout-a sa panelima, statistikom, sidebarom i SVG ikonama.
- **`style.css`** - CSS stilski fajl sa definisanim HSL varijablama boja, animacijama, glassmorphic panelima i responzivnim pravilima.
- **`app.js`** - JavaScript logika za asinhrono povlačenje podataka sa API-ja, obradu podataka (grupisanje liga, formatiranje vremena) i dinamičko renderovanje kartica mečeva.

## ⚙️ Pokretanje Projekta

Projekat je napravljen koristeći čistu HTML, CSS i JS tehnologiju. Može se pokrenuti na bilo kom lokalnom serveru:

### Pokretanje preko Node.js (Preporučeno)
Ukoliko već imate instaliran Node.js, pokrenite sledeću komandu u korenskom direktorijumu projekta:

```bash
npx http-server -p 8000
```

Nakon toga, otvorite pretraživač i idite na adresu:
[http://127.0.0.1:8000](http://127.0.0.1:8000)

### Pokretanje preko Python-a
Ukoliko koristite Python, možete pokrenuti server komandom:

```bash
python -m http.server 8000
```

Otvorite adresu [http://127.0.0.1:8000](http://127.0.0.1:8000).

## 📊 API Korišćenje

Podaci se preuzimaju sa sledećeg zvaničnog MerkurXTip API endpoint-a za mobilnu fudbalsku ponudu:
`https://www.merkurxtip.rs/restapi/offer/sr/sport/S/mob?annex=0&desktopVersion=2.44.3.18&locale=sr`
