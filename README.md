<div align="center">

# FORM/01

### SOUND. MADE PERSONAL.

**A cinematic, interactive 3D headphone experience.**  
A digital product concept crafted to turn a simple landing page into an immersive journey through design, motion, and sound.

**Designed and developed by [DevHon](https://github.com/HonTheCoder).**

[![React](https://img.shields.io/badge/React-19%20compatible-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Type%20Safe-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-Interactive%203D-111111?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![GSAP](https://img.shields.io/badge/GSAP-Scroll%20Storytelling-0E100F?logo=greensock&logoColor=88CE02)](https://gsap.com/)
[![Vite](https://img.shields.io/badge/Vite-Fast%20Development-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

[Explore the Experience](#the-experience) · [Technology](#technology-stack) · [Run Locally](#run-locally) · [Developer](#built-by-devhon)

</div>

---

## Beyond a product page

FORM/01 is an experimental product-launch website for a fictional premium headphone concept. It brings together editorial typography, real-time 3D, film-inspired camera direction, responsive interactions, and opt-in sound design.

Rather than describing a product with static images, FORM/01 invites visitors to **experience its form**: move through cinematic chapters, study the details, inspect the model from every angle, and explore different finishes.

> **The idea:** Make product storytelling feel less like browsing a catalog and more like watching a beautifully directed commercial—one you can interact with.

## The experience

| Feature | What it adds |
| :-- | :-- |
| **Cinematic scroll storytelling** | A seven-part journey with scroll-synchronized product motion, composition changes, and headline reveals. |
| **Real-time 3D headphones** | A detailed GLB model rendered with Three.js and React Three Fiber. |
| **360° product inspection** | A dedicated viewer with manual rotation, controlled zoom, and reset controls. |
| **Live finish customization** | Interactive Graphite, Titanium, and Champagne material options. |
| **Exploded component reveal** | Headband, housings, and cushions separate and reassemble during the design story. |
| **Kinetic typography** | Editorial headlines animated to complement the product's movement. |
| **Cinematic audio** | Original ambient sound and scene cues, enabled only when the visitor turns sound on. |
| **Responsive experience** | Adapted layouts and 3D framing for desktop, tablet, and mobile. |
| **Accessibility-minded motion** | Reduced-motion handling, explicit audio controls, and fallback behavior for unsupported 3D rendering. |

### Creative direction

A restrained visual language: **graphite black**, **warm ivory**, **champagne-bronze accents**, and controlled **cool-steel highlights**. The focus stays on the product, not decorative interface clutter.

## Technology stack

| Layer | Tools and technologies |
| :-- | :-- |
| **Frontend** | React, TypeScript, Vite |
| **Styling** | Tailwind CSS, custom responsive CSS |
| **3D rendering** | Three.js, React Three Fiber, React Three Drei, GLB/glTF assets |
| **Motion & scrolling** | GSAP, ScrollTrigger, Lenis |
| **Audio** | Web Audio API; original browser-generated ambience and cues |
| **3D asset workflow** | Blender, procedural modeling, GLB export |
| **Quality checks** | TypeScript build checks, ESLint, project-specific local preflight script |
| **Version control & deployment** | Git, GitHub; Vercel-ready Vite production build |

The interface is frontend-first. The product, finishes, and audio experience do not require a backend.

## Run locally

### Requirements

- Node.js and npm (use a version supported by the project's installed Vite release)
- Git
- A modern browser with WebGL support for the interactive model

```bash
# Clone the repository
git clone https://github.com/HonTheCoder/3dheadphone.git

# Enter the project
cd 3dheadphone

# Install dependencies
npm install

# Start the local development server
npm run dev
```

Open the URL printed by Vite (usually `http://localhost:5173`).

### Build & quality checks

```bash
npm run build
npm run lint
```

If the production preflight script is present in your checkout:

```bash
node scripts/form01-audit.cjs
```

The local preflight verifies repository-level conditions; **it does not replace real-device testing, browser interaction checks, accessibility review, or performance profiling**.

## Interaction guide

- **Scroll** to move through the cinematic product journey.
- **Inspect in 360°** to switch to a dedicated interactive product viewer.
- **Drag** to rotate the headphones inside inspection mode.
- **Zoom and reset** using the inspection controls.
- **Change the finish** to preview Graphite, Titanium, or Champagne.
- **Turn sound on** to enable ambient audio and synchronized scene effects. Sound is off by default.

On touch devices, the experience prioritizes natural page scrolling; inspection mode provides deliberate 3D interaction.

## Project highlights

This project demonstrates more than a single visual effect. Its core engineering challenges include synchronizing 3D scenes with scroll progress, balancing real-time rendering quality with responsive performance, coordinating motion and audio without taking control away from the visitor, and keeping the entire presentation consistent across screen sizes.

It was developed as an exercise in **creative frontend engineering, interactive storytelling, 3D product visualization, and practical production workflows**.

## Built by DevHon

**DevHon** is the developer behind FORM/01—a portfolio project that explores the intersection of web engineering, digital product design, and cinematic interaction.

I build interactive experiences that aim to do more than look impressive: they are designed to feel intentional, remain usable across devices, and demonstrate how thoughtful engineering can elevate visual storytelling.

**Explore more work:** [GitHub · HonTheCoder](https://github.com/HonTheCoder)

---

<div align="center">

**FORM/01 — Sound. Made Personal.**  
*An original interactive product concept. Built by DevHon.*

<sub>FORM/01 is a digital design study, not a manufactured or commercially available headphone product. Product imagery, interactive finishes, and the 3D model are conceptual; no physical performance specifications are claimed.</sub>

</div>
