<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Client--Side-100%25-brightgreen?style=for-the-badge" alt="100% Client-Side" />
  <img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="MIT License" />
</p>

<h1 align="center">📖 Lucid Reader</h1>
<h3 align="center">The Interactive, Distraction-Free PDF Reader</h3>
<p align="center"><em>Transform static PDF documents into a tactile, active learning experience.</em></p>

---

<p align="center">
  <a href="#-what-is-lucid">What is Lucid?</a> •
  <a href="#-core-features">Core Features</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-tech-stack">Tech Stack</a> •
  <a href="#-roadmap">Roadmap</a> •
  <a href="#-contributing">Contributing</a>
</p>

---

## 🧠 What is Lucid?

Lucid is a modern, web-based application designed to transform static PDF reading into an immersive, active learning experience. Targeted primarily at students handling dense academic textbooks, Lucid replaces sterile, vertical scrolling with realistic **3D page-flipping mechanics** and an intuitive **annotation layer**. 

Inspired by the native macOS design philosophy, the platform prioritizes a distraction-free environment, allowing the content to take center stage.

```
┌─────────────────────────────────────────────────┐
│                 Lucid Reader                    │
├─────────────────────────────────────────────────┤
│  ┌───────────────────────────────────────────┐  │
│  │                                           │  │
│  │           Glassmorphic Toolbar            │  │
│  │                                           │  │
│  └───────────────────────────────────────────┘  │
├─────────────────────────────────────────────────┤
│            Interactive Canvas Layer             │
├─────────────────────────────────────────────────┤
│             3D Page-Flipping Engine             │
└─────────────────────────────────────────────────┘
```

### Why Lucid?

| Problem | Lucid Solution |
|---------|----------------|
| Boring, endless vertical scrolling | **3D Page Flipping** physics that feel like a real book |
| Cluttered UI causing decision fatigue | **macOS-Inspired Minimalism** with auto-hiding toolbars |
| Privacy concerns with cloud uploads | **100% Client-Side** — PDFs and annotations stay in IndexedDB |
| Passive reading leading to poor retention | **Interactive Annotations** and a read-along karaoke mode |

---

## ✨ Core Features

### A. The Immersive Canvas & UI
- **macOS-Inspired Minimalism:** The PDF occupies the vast majority of the viewport against a soft, neutral background.
- **Glassmorphic Floating Toolbar:** Tools are housed in a translucent, pill-shaped toolbar utilizing CSS `backdrop-filter`.
- **Contextual Auto-Hiding:** If you stop interacting, all toolbars gracefully fade out, leaving zero distractions.
- **Responsive Sidebar:** Bookmarks, table of contents, and thumbnails slide out smoothly and auto-retract.

### B. The Annotation Engine
- **Overlay Approach:** Annotations do not modify the raw PDF file. An invisible HTML5 `<canvas>` sits perfectly aligned over the page to capture strokes.
- **Curated Color Palette:** 
  - **Highlighters:** 4 soft pastel colors using `multiply` blend modes.
  - **Ink/Pen:** 3 solid essentials for precise note-taking.
- **Precision Eraser:** Easily remove mistakes without damaging the underlying PDF.

### C. Read Along (Karaoke Mode)
- **Text-to-Speech:** Listen to your PDFs out loud.
- **Visual Tracking:** Karaoke-style word highlighting keeps you focused.
- **Adjustable Speed:** Control the reading pace to match your learning style.

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** ≥ 20.0.0
- **npm** or **yarn**

### Installation

```bash
# Clone the repository
git clone https://github.com/PunyaPatel/lucid-reader.git
cd lucid-reader

# Install dependencies
npm install

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to start reading!

---

## 🛠 Tech Stack

| Component | Technology | Description |
|-----------|------------|-------------|
| **Framework** | Next.js 16 | App Router for modern React architecture |
| **UI & Animations**| React 19, Framer Motion | Buttery-smooth transitions and gestures |
| **PDF Engine** | react-pdf (PDF.js) | Robust rendering of PDF documents |
| **Page Flipping** | react-pageflip | Realistic 3D page-turning physics |
| **Storage** | idb | IndexedDB wrapper for local-only persistence |
| **Styling** | CSS Modules | Scoped styling with Design Tokens |

---

## ☁️ Deployment

Lucid is optimized for deployment on Vercel out of the box.

1. Push your code to a GitHub repository.
2. Go to [Vercel](https://vercel.com) and import the repository.
3. Click **Deploy**. Vercel will automatically configure the build settings.

---

## 🗺 Roadmap

- [ ] **Note Sharing:** Generate shareable URLs for highlight layers.
- [ ] **PDF Exporting ("Burn-in"):** Bake `<canvas>` drawings directly into the native PDF format for offline downloading.
- [ ] **Animated Loading States:** Lottie animations for handling massive (50MB+) academic texts gracefully.

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repo
2. Create your feature branch (`git checkout -b feat/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feat/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License.

---

<p align="center">
  <strong>Made with ❤️ for students and avid readers.</strong>
</p>
