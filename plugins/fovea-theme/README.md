# Fovea for Orca

![Fovea for Orca](images/cover.png)

Light and dark themes for [Orca](https://github.com/stablyai/orca) built from vision research
rather than from a mood. Few colors, each with one job; contrast tuned with APCA (the WCAG 3
candidate) and WCAG 2; checked against three types of color blindness. Plain, calm and fully
functional.

Named after the fovea, the center of the retina that does all fine reading.

![Fovea Light](images/light.png)

![Fovea Dark](images/dark.png)

<details>
<summary>More screenshots</summary>

![Diffs in both variants](images/diff.png)

![The evidence behind each color](images/evidence.png)

</details>

## Install

Requires Orca 1.4.246 or newer.

1. In Orca, open **Settings → Plugins → Add catalog** and enter
   `https://github.com/2nspired/orca-plugins` (skip this if you already added it).
2. Install **Fovea for Orca** from that catalog.
3. In **Settings → Appearance**, pick **Fovea Light** for light mode and **Fovea Dark** for dark
   mode, and let Orca follow the system appearance.
4. In the terminal settings, pick the **Fovea Light** and **Fovea Dark** terminal themes the same way.

## Colors

| Code | Fovea Light | Fovea Dark |
|---|---|---|
| Strings | blue `#046790` | blue `#90d6fe` |
| Numbers and constants | amber `#674c02` | amber `#fed376` |
| Control flow (`if`, `for`, `return`, `throw`, `await`), bold | plum `#9d3d71` | pink `#febad9` |
| Errors, underlined (red is used nowhere else in code) | `#b81a25` | `#ff978f` |
| Comments, italic | `#66645d` | `#b9b7ae` |
| Other keywords, bold | body text | body text |
| Variables, properties, types, function calls | body text `#3e3c35` | body text `#e8e6dd` |
| Punctuation and operators | dimmed | dimmed |
| Highlight (focus, active tab, buttons) | teal `#067272` | teal `#65d2d2` |

Markdown: headings and links in the control-flow color, code spans in amber.

## Accessibility

Fovea is built to APCA targets (the WCAG 3 candidate) and meets WCAG 2 as well. Measured APCA
contrast on the editor background:

| | Fovea Light | Fovea Dark |
|---|---|---|
| Body text | 90 | 90 |
| Numbers | 82 | 82 |
| Strings, control flow | 75 | 75 |
| Comments | 74 | 62 |
| Errors | 75 | 61 |

- Every text color also meets WCAG 2 (4.5:1) on every surface it appears on, including selections,
  diff rows and changed-word highlights.
- Focus rings and the active-tab indicator are at least 3:1.
- Checked against simulated protanopia, deuteranopia and tritanopia: every pair of colors stays at
  least ΔE2000 7 apart, and added vs removed and git colors at least 10.
- Diffs keep their `+` and `−` markers, so changes never rely on color alone.

## Evidence

| Rule | Why |
|---|---|
| Light by day, dark by night | Dark text on light reads better in lit rooms because a bright screen narrows the pupil and sharpens the image (Piepenbrock, Mayr & Buchner 2014). Dark mode caused less fatigue in a dim room (IJHCI 2024). |
| Body text near APCA Lc 90 | APCA guidance: Lc 75 minimum and Lc 90 preferred for body text, Lc 60 for other readable text. |
| Meet APCA and WCAG 2 together | The two disagree in opposite directions: APCA allows lighter greys for dark text on light, and asks for more contrast for light text on dark. Fovea meets both. |
| No pure black or white | Avoids halation, the glow around light text on black that readers with astigmatism report. |
| Near-neutral, slightly warm backgrounds | About 4500 K screen white caused the least fatigue; very warm 2800 K caused the most (IJHCI 2024). |
| Few colors, each with one job | Highlighting helps modestly, mostly for beginners (Sarkar 2015), and black-and-white code is workable (Beelders & du Plessis 2015). People reliably tell apart about 5–7 colors at a glance (cited in Healey 1996). |
| Red only for errors; amber for numbers | In dark mode, red text was the most fatiguing and yellow the least (Sensors 2024). |
| No dark, saturated blue text | The center of the fovea has no blue-sensitive cones (foveal tritanopia), so small dark blue text loses contrast where you look. |
| Lightness separates colors, not hue alone | The eye resolves fine detail through lightness; color-only differences are seen at much lower resolution (Mullen 1985). Colors that differ only in hue also merge for red-green color blindness, so Fovea's accents sit at two lightness levels. |
| Checked for color blindness | Protanopia, deuteranopia and tritanopia are simulated (Machado et al. 2009). Every pair of colors stays at least ΔE2000 7 apart; added vs removed and git colors at least 10. |
| Built in OKLCH | A perceptually uniform color space (Ottosson 2020, CSS Color 4): equal steps look equal, so lightness can be set deliberately. |

## Customize

Fovea's colors are generated, not hand-written. Edit the targets in
`docs/fovea-theme/build.mjs` (in this repo), then from the repo root:

```sh
node docs/fovea-theme/build.mjs                       # regenerates both variants and checks every target
node scripts/verify-theme.mjs plugins/fovea-theme     # Orca rules, WCAG, APCA report, color blindness
node docs/fovea-theme/marketing/render.mjs            # store images
```

## Sources

- Piepenbrock, Mayr & Buchner (2014). Positive display polarity is advantageous… *Ergonomics*. [doi:10.1080/00140139.2014.948496](https://doi.org/10.1080/00140139.2014.948496)
- Effects of screen color mode and color temperature on visual fatigue (2024). *International Journal of Human–Computer Interaction*. [doi:10.1080/10447318.2024.2305982](https://doi.org/10.1080/10447318.2024.2305982)
- The effect of ambient illumination and text color on visual fatigue under negative polarity (2024). *Sensors*. [doi:10.3390/s24113516](https://doi.org/10.3390/s24113516)
- Xie et al. (2021). Display color mode and luminance contrast on visual fatigue. *IEEE Access*. [DOAJ](https://doaj.org/article/d2ef97066b39470bb4cb2ab991b0e401)
- Sarkar (2015). The impact of syntax colouring on program comprehension. *PPIG*. [ppig.org](https://www.ppig.org/papers/2015-ppig-26th-sarkar1/)
- Beelders & du Plessis (2015). Syntax highlighting as an influencing factor when reading and comprehending source code. *Journal of Eye Movement Research*. [bop.unibe.ch](https://bop.unibe.ch/JEMR/article/view/2429)
- Healey (1996). Choosing effective colours for data visualization. *IEEE Visualization*. [ncsu.edu](https://healey.csc.ncsu.edu/publications/15843-choosing-effective-colours-for-data-visualization)
- APCA documentation (Myndex). [github.com/Myndex/SAPC-APCA](https://github.com/Myndex/SAPC-APCA/blob/master/documentation/WhyAPCA.md)
- Williams, MacLeod & Hayhoe (1981). Foveal tritanopia. *Vision Research*. Background: [PMC5330185](https://pmc.ncbi.nlm.nih.gov/articles/PMC5330185)
- Mullen (1985). The contrast sensitivity of human colour vision to red–green and blue–yellow chromatic gratings. *Journal of Physiology*.
- Machado, Oliveira & Fernandes (2009). A physiologically-based model for simulation of color vision deficiency. *IEEE TVCG*.
- Ottosson (2020). A perceptual color space for image processing (Oklab). [bottosson.github.io](https://bottosson.github.io/posts/oklab/)

## License

[MIT](LICENSE)
