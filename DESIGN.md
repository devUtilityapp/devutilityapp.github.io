# DESIGN.md

Base: Framer DESIGN.md from VoltAgent/awesome-design-md (https://getdesign.md/framer/design-md), adapted for a Korean portfolio.

## Tokens
- canvas #090909, surface-1 #141414, surface-2 #1c1c1c, hairline #262626, hairline-soft #1a1a1a
- ink #ffffff, ink-muted #999999, accent-blue #0099ff (links, focus, selection only)
- gradient spotlight: violet #6a4cf5, magenta #d44df0, orange #ff7a3d, coral #ff5577 (cards only, max 2 per page)
- radius: card 20px, spotlight card 30px, pill 100px
- type: Inter + Pretendard Variable, display weight 600, tracking about -0.055em, line-height 0.98
- buttons: white pill primary, charcoal pill secondary

## Rules
- Dark only. Hierarchy by ink and ink-muted, surface lift for depth.
- Gradients are cards, never section backgrounds (hero glow is a GPT-generated asset, blended).
- Motion: 3D ring of real work screens in the hero (Three.js), pinned horizontal coverflow for work, word-by-word scroll reveal, tilt cards for demos.

## Assets
- glow-violet.jpg, glow-sunset.jpg, env-studio.jpg: generated with ChatGPT
- work-*.jpg: real shop screens. demo-*.jpg: demo screens with sample data
