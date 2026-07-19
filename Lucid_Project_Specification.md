# Project Blueprint: Lucid
## The Interactive, Distraction-Free PDF Reader

---

### 1. Executive Summary
**Lucid** is a modern, web-based application designed to transform static PDF reading into a tactile, active learning experience. Targeted primarily at university students handling dense engineering and academic textbooks, Lucid replaces sterile, vertical scrolling with realistic 3D page-flipping mechanics and an intuitive annotation layer. Inspired by the native macOS design philosophy, the platform prioritizes a distraction-free environment, allowing the content to take center stage.

---

### 2. Core Features & User Experience

#### A. The Immersive Canvas & UI
*   **macOS-Inspired Minimalism:** The reading interface is deeply minimalistic. The PDF occupies the vast majority of the viewport against a soft, neutral background (with subtle edge drop-shadows).
*   **Glassmorphic Floating Toolbar:** Instead of heavy, static ribbons, tools are housed in a translucent, pill-shaped toolbar utilizing CSS `backdrop-filter` for a premium, native feel.
*   **Contextual Auto-Hiding:** The UI relies on an idle state timer. If the user stops moving the mouse or interacting for a few seconds, all toolbars and navigation elements gracefully fade out, leaving zero distractions.
*   **Retractable Sidebar:** Bookmarks, table of contents, and thumbnails slide out smoothly and auto-retract upon selection.

#### B. The Annotation Engine
*   **Overlay Approach:** Annotations do not modify the raw PDF file during active reading. Instead, a transparent HTML5 `<canvas>` sits perfectly aligned over the rendered PDF page to capture strokes.
*   **Curated Color Palette:** To prevent decision fatigue and maintain a clean aesthetic, the application provides a fixed set of highly optimized colors:
    *   **Highlighters:** 4 soft pastel colors (yellow, mint green, sky blue, pink) using `multiply` blend modes to keep underlying text crisp.
    *   **Ink/Pen:** 3 solid essentials (black, deep blue, red) for precise note-taking.

#### C. File Handling & Onboarding
*   **Drag-and-Drop Uploads:** Users can seamlessly drag their local `.pdf` files directly into the browser. 
*   **Animated Loading States (Post-MVP):** For handling massive academic texts (50MB+), the transition from upload to rendering will utilize lightweight Lottie animations or a skeletal UI structure to maintain perceived performance and visual elegance.

---

### 3. Technical Architecture & Tech Stack

#### Frontend: Next.js (React)
The component-driven nature of Next.js provides the perfect foundation for managing the complex states (active tools, color selections, page numbers) required by the app.
*   **Rendering Engine:** `react-pdf-flipbook-viewer` or `react-pageflip` combined with `react-pdf` to parse standard PDFs and apply 3D page-turning physics.
*   **File Drop:** `react-dropzone` for handling raw file inputs smoothly.
*   **Animations:** `framer-motion` for slide-out sidebars and floating UI fades.

#### Backend & Database: Supabase (PostgreSQL)
A serverless PostgreSQL architecture is chosen over traditional NoSQL or local-only storage to perfectly balance relational data with highly flexible unstructured data.
*   **Supabase Auth:** Secures user accounts, allowing students to access their specific books and notes across any device.
*   **Supabase Storage:** Handles the storage and delivery of the raw uploaded `.pdf` files.
*   **Postgres `JSONB` Columns:** The defining technical choice. Book metadata and user IDs map relationally, while the massive arrays of exact X/Y canvas stroke coordinates are stored efficiently in `JSONB` format.

---

### 4. Development Roadmap (MVP Strategy)

**Phase 1: Infrastructure & Authentication**
*   Initialize the Next.js repository.
*   Provision the Supabase project, configure Auth, and set up Row-Level Security (RLS) to ensure users can only query their own documents.

**Phase 2: The Upload Pipeline**
*   Build the frosted-glass drag-and-drop component.
*   Wire the upload to push files to Supabase Storage and log the returned URL alongside a `book_id` in the Postgres database.

**Phase 3: Core Rendering Engine**
*   Feed the Supabase Storage URL into the React PDF renderer.
*   Implement and fine-tune the 3D page-flipping mechanics so it feels heavy and realistic.

**Phase 4: The Annotation Layer**
*   Overlay the exact-dimension HTML5 `<canvas>`.
*   Implement the drawing logic with the strict 7-color palette.
*   Map the UI states (`activeTool`, `activeColor`) to the canvas stroke logic.

**Phase 5: State Persistence**
*   Write the logic to capture canvas strokes as coordinate arrays.
*   Save these arrays as JSON objects to the Supabase backend dynamically.
*   Ensure that when a user returns to a book, the JSON fetches and redraws the canvas instantly upon page load.

---

### 5. Future Iterations & Expansion Opportunities
Once the MVP is functional, the application is perfectly positioned for highly scalable features:
1.  **Note Sharing:** Because annotations are just JSON data on top of a base PDF, users can generate shareable URLs (e.g., `lucid.app/book123?layer=user456`) to send their highlight layers to classmates.
2.  **PDF Exporting ("Burn-in"):** Integrating a library like `pdf-lib` to eventually allow users to bake their `<canvas>` drawings directly into the native PDF file format for offline downloading.
