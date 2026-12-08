# Atharvshish Barwat — Personal Portfolio

<div align="center">

# ATHARVSHISH BARWAT
### Full Stack Developer & AI/ML Student
**Dream. Build. Create The Future.**

🌐 **Live Website:** [www.atharvshish.in](https://www.atharvshish.in) &bull; 💻 **GitHub:** [@atharvshish13](https://github.com/atharvshish13) &bull; 💼 **LinkedIn:** [Atharvshish Barwat](https://linkedin.com/in/atharvshishbarwat13022007) &bull; 📸 **Instagram:** [@atharvshish_7615_](https://www.instagram.com/atharvshish_7615_)

</div>

---

## 🌟 Overview
A cinematic, responsive personal portfolio built with **Next.js 16**, **React 19**, **TypeScript**, and **Tailwind CSS**. The one-screen home experience uses Atharvshish's existing profile and project data in an interactive laptop-style case-study viewer.

## 🚀 Key Sections & Features
- **Cinematic Home**: Full-screen portrait and identity-card hero with an animated entrance and responsive navigation.
- **Interactive Project Cases**: Scroll, touch, keyboard, and button controls move between project and certificate cases. The Shri Multy website is shown live in the laptop display.
- **Profile Panel**: About, skills, experience, projects, services, certificates, and contact details in an accessible tabbed overlay.
- **Laptop Dive Motion**: The hero reveals with a blur-and-zoom entrance and subtle desktop pointer parallax. A locally preloaded transition clip moves the responsive scene into the laptop case view, with the matching still image as a fallback; reduced-motion preferences are respected.
- **Contact & Resume**: Direct email, GitHub, LinkedIn, and resume links.
- **Certificates**: Searchable certificate gallery at `/certificates`, with the provided certificate documents.

---

## 🛠️ Local Development

```bash
# Clone the repository
git clone https://github.com/atharvshish13/Personal_profile.git

# Navigate to project folder
cd Personal_profile

# Install dependencies
npm install --legacy-peer-deps

# Run local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the live website.

## 🌐 GitHub Pages Deployment

Every push to `main` builds and deploys the static site through the workflow in `.github/workflows/deploy.yml`.

1. In the repository's **Settings → Pages**, set the source to **GitHub Actions**.
2. Set `www.atharvshish.in` as the custom domain in the same settings page.
3. At your domain provider, point the `www` CNAME record to `atharvshish13.github.io`.

GitHub Pages only hosts static files and does not run API routes. The portfolio's contact details link directly to email.

## 📦 Production Build

```bash
npm run build
```

The build produces a static site in `out/`, ready for GitHub Pages.

---

## 📄 License
© 2026 Atharvshish Barwat. All Rights Reserved.
