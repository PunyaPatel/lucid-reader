# Lucid Reader

Lucid is a distraction-free, professional PDF reader designed for active learning. It transforms static PDF documents into a tactile experience with 3D page-flipping, intuitive annotations, and a warm, editorial design.

![Lucid Reader](public/og-pic.png)

## Features

- **📖 3D Page Flipping:** Read PDFs like real books with physical page-turn physics.
- **🎨 Interactive Annotations:** Highlight text, draw freehand, or use the precision eraser.
- **🗣️ Read Along (Karaoke Mode):** Listen to your PDFs with text-to-speech, complete with karaoke-style word highlighting and adjustable reading speed.
- **📱 Fully Responsive:** Optimized for both desktop and mobile devices with a touch-friendly UI.
- **💾 100% Client-Side:** No backend required. All books and annotations are securely stored in your browser's IndexedDB. Your PDFs never leave your device.
- **✨ Premium UI:** Built with Framer Motion and ReactBits for buttery-smooth animations and a professional, editorial aesthetic.

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **UI & Animations:** React 19, Framer Motion, ReactBits
- **PDF Engine:** react-pdf (PDF.js)
- **Page Flipping:** react-pageflip
- **Storage:** idb (IndexedDB wrapper)
- **Styling:** CSS Modules with Design Tokens

## Getting Started

### Prerequisites

- Node.js 20 or higher
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/YOUR_USERNAME/lucid-reader.git
   cd lucid-reader
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deployment on Vercel

Lucid is optimized for deployment on Vercel out of the box.

1. Push your code to a GitHub repository.
2. Go to [Vercel](https://vercel.com) and import the repository.
3. Click **Deploy**. Vercel will automatically detect the Next.js framework and configure the build settings.

## License

This project is licensed under the MIT License.
