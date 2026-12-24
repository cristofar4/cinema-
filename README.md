# Hush Cinema

A landing page for a cinema that behaves like an evening at one. The navigation is a paper ticket: it gets printed, punched and torn as you go down the page.

| Section | What it does |
| --- | --- |
| Tonight | Six leads walk on, each with their own entrance. The colours of the page follow the film. |
| Film | A corridor of twelve posters. Scroll, drag, tap or use the arrow keys. |
| Time | Four showings. The strip of film, the sky and the times on the labels change with them. |
| Seat | A 3D auditorium. Pick a seat and see the screen from there. |
| Ticket | The ticket from the navigation grows and a crowd holds it up. Pull the stub to tear it. |
| Credits | Lights down. A torch finds what everybody dropped. |

## Run it

```
npm install
npm run dev
npm run build
```

`npm run build` writes a static site to `dist/`. Any host works. On Vercel the Vite preset is enough.

## Change the programme

Everything about a film lives in `src/data.js`: title, running time, the line under it and its four colours.

- `screen` is the light, `room` is the dark
- `stock` and `ink` are the paper and the print of the ticket

Pictures go in `public/img`:

- `poster/<id>.webp`, 790 x 1040
- `cast/<id>.webp` and `face/<id>.webp` for the six leads, cut out on a transparent background

Showings and their skies are in the same file. Seats, regulars and what the page says about each seat are in `src/seats.js`.

## Built with

Vite, plain JavaScript, GSAP, Lenis for smooth scrolling with a mouse, and three.js, which only loads after the first screen. One variable typeface, Anybody, whose width axis lets every title fill its space.

It works with a keyboard and without WebGL, and it stands still for people who ask for less motion.

## Before it goes live

The film pictures come from the design references and belong to their studios and artists. They are fine for a concept. A real cinema needs its own licensed press art in `public/img`.
