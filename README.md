
# ⚡ BlinkDrop

**Share Files, Images, Videos, Text, Code, Zip... In a Blink.**

BlinkDrop is a modern, lightning-fast file sharing platform that lets you upload any file, generate QR codes or short links, and share instantly across all your devices. No sign-ups, no friction, just pure simplicity.

![BlinkDrop Preview](./public/og-image.png)

## 🚀 Quick Start

Visit [BlinkDrop](https://your-domain.com) and start sharing files instantly!

## ✨ Features

### 🔥 Core Features
- **🚀 Instant Sharing** — Upload and share files in seconds with real-time progress tracking
- **📱 QR Code Generation** — Generate QR codes for quick mobile sharing
- **🔗 Short URLs** — Create memorable short links for easy sharing
- **📄 Code Snippets** — Share code with syntax highlighting (supports 10MB+ files)
- **📝 Text Sharing** — Quick text file sharing and editing
- **🎯 Drag & Drop** — Intuitive upload interface with drag-and-drop support

### 🔒 Security & Privacy
- **🔐 Secure Transfers** — All files are encrypted during transfer
- **⏰ Auto-Expiry** — Links expire automatically for enhanced security
- **🚫 No Registration** — Share files without creating accounts
- **🛡️ Privacy First** — Your data, your control

### 🎨 User Experience
- **📱 Mobile Responsive** — Perfect experience across all devices
- **🌙 Modern UI** — Clean, dark-themed interface with smooth animations
- **⚡ Edge Runtime** — Lightning-fast performance with edge computing
- **🎭 Interactive Elements** — Animated text flips and smooth transitions

## 🛠️ Tech Stack

- **Framework**: [Next.js 14](https://nextjs.org/) with App Router
- **Runtime**: Edge Runtime for optimal performance
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) with custom components
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **UI Components**: Custom components with Radix UI primitives
- **Database**: [Supabase](https://supabase.com/) for file storage and metadata
- **Storage**: Supabase Storage for secure file handling
- **Deployment**: [Vercel](https://vercel.com/) with Edge Functions

## � Project Structure

```
src/
├── app/                    # Next.js app directory
│   ├── globals.css        # Global styles with Google Fonts
│   ├── layout.tsx         # Root layout with SEO optimization
│   ├── page.tsx           # Homepage with all components
│   ├── [slug]/            # Dynamic file sharing routes
│   ├── api/               # API routes for URL shortening
│   ├── code-snippets/     # Code sharing page
│   └── txt-share/         # Text sharing page
├── components/            # Reusable UI components
│   ├── ui/               # Base UI components
│   │   ├── animated-shiny-text.tsx
│   │   ├── banner.tsx
│   │   ├── container-text-flip.tsx
│   │   ├── floating-dock.tsx
│   │   └── newsletter.tsx
│   ├── Card2.tsx         # Feature cards component
│   ├── CodeEditor.tsx    # Code snippet editor
│   ├── CreatorButton.tsx # GitHub attribution button
│   ├── Dock.tsx          # Navigation dock
│   ├── Newsletter.tsx    # Newsletter subscription
│   └── Upload.tsx        # File upload component
└── lib/                  # Utility functions
    ├── actionShortUrl.ts # URL shortening logic
    ├── client.ts         # Supabase client
    └── utils.ts          # Helper utilities
```

## 🎯 Key Features Breakdown

### File Upload & Sharing
- Support for all file types including large files
- Real-time upload progress with visual feedback
- Automatic QR code generation for mobile sharing
- Short URL creation for easy link sharing

### Code Snippets
- Syntax highlighting for multiple programming languages
- Support for files larger than 10MB
- Clean, readable code presentation
- Copy-to-clipboard functionality

### Text Sharing
- Quick text file creation and sharing
- Live editing capabilities
- Instant link generation

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn or pnpm

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Kishan-Patel-dev/ThunderShare.git
   cd ThunderShare
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   
   Fill in your environment variables:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

4. **Set up Supabase**
   - Create a new Supabase project
   - Run the SQL scripts in `supabase-database-policies.sql`
   - Configure storage policies using `supabase-storage-policies.sql`
   - Run the storage setup script: `node setup-storage.js`

5. **Run the development server**
   ```bash
   npm run dev
   # or
   yarn dev
   # or
   pnpm dev
   ```

6. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🌐 Deployment

### Deploy on Vercel (Recommended)

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Deploy to Vercel**
   - Connect your GitHub repository to [Vercel](https://vercel.com)
   - Configure environment variables in Vercel dashboard
   - Deploy with one click

### Environment Variables for Production
```env
NEXT_PUBLIC_SUPABASE_URL=your_production_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_production_supabase_anon_key
NEXT_PUBLIC_SITE_URL=https://your-domain.com
```

## 🎨 Customization

### Fonts
The project uses Google Fonts with the following setup:
- **Sora**: For headings and logos (`font-heading`)
- **Inter**: For body text and UI elements (`font-body`)
- **IBM Plex Mono**: For code and monospaced content (`font-mono`)

### Styling
- Tailwind CSS for styling with custom color palette
- Dark theme optimized for file sharing
- Responsive design with mobile-first approach
- Custom animations and micro-interactions

### Components
All components are built with:
- TypeScript for type safety
- Responsive design principles
- Accessibility best practices
- Smooth animations with Framer Motion

## 📊 Analytics

The project includes [Vercel Analytics](https://vercel.com/analytics) for tracking:
- Page views and user interactions
- File upload success rates
- Performance metrics
- User engagement data

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**Kishan Patel**
- GitHub: [@Kishan-Patel-dev](https://github.com/Kishan-Patel-dev)
- Twitter: [@Kishan_Patel-dev](https://x.com/Kishan_Patel-dev)

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) team for the amazing framework
- [Vercel](https://vercel.com/) for seamless deployment
- [Supabase](https://supabase.com/) for backend infrastructure
- [Tailwind CSS](https://tailwindcss.com/) for the utility-first CSS framework
- [Framer Motion](https://www.framer.com/motion/) for smooth animations

---

<div align="center">
  <p>Made with ❤️ by <a href="https://github.com/Kishan-Patel-dev">Kishan Patel</a></p>
  <p>⭐ Star this repo if you found it helpful!</p>
</div>

