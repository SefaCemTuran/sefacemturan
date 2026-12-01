<!--
  Profile README, laid out like a short paper: abstract → numbered sections → figures → citation.
  Figures are hand-written SVGs in ./assets. Fig. 3 is regenerated weekly by
  .github/workflows/activity-raster.yml (scripts/activity_raster.py).
-->
<p align="center">
  <img src="./assets/research-header.svg" width="100%" alt="Sefa Cem Turan — Medicine × Computation. Medical AI, Computational Neuroscience, Biomedical Data Science and Open Science. Gülhane Faculty of Medicine, University of Health Sciences, Ankara." />
</p>

<p align="center">
  <a href="https://github.com/DenverCoder1/readme-typing-svg">
    <img src="https://readme-typing-svg.demolab.com/?font=Fira+Code&amp;weight=500&amp;size=17&amp;duration=3200&amp;pause=1300&amp;color=159A9C&amp;center=true&amp;vCenter=true&amp;width=600&amp;height=42&amp;lines=%3E%20decoding%20the%20visual%20cortex%20with%20fMRI%20%2B%20CLIP;%3E%20medicine%20%C3%97%20machine%20learning%20%C3%97%20neuroscience;%3E%20rigorous%20evaluation%2C%20reproducible%20by%20default;%3E%20status%3A%20T%C3%9CB%C4%B0TAK%202209-A%20proposal%20under%20review" alt="Decoding the visual cortex with fMRI and CLIP · Medicine × machine learning × neuroscience · Rigorous evaluation, reproducible by default · TÜBİTAK 2209-A proposal under review" />
  </a>
</p>

<p align="center">
  <a href="https://www.kaggle.com/rektwild"><img src="https://img.shields.io/badge/Kaggle-rektwild-147D75?style=for-the-badge&amp;logo=kaggle&amp;logoColor=5EEAD4&amp;labelColor=0B1426" alt="Kaggle: rektwild" /></a>
  <a href="https://github.com/SefaCemTuran?tab=repositories"><img src="https://img.shields.io/badge/GitHub-research%20code-147D75?style=for-the-badge&amp;logo=github&amp;logoColor=5EEAD4&amp;labelColor=0B1426" alt="GitHub: research code" /></a>
  <a href="https://komitehane.com"><img src="https://img.shields.io/badge/Project-Komitehane-147D75?style=for-the-badge&amp;labelColor=0B1426" alt="Project: Komitehane" /></a>
</p>

<br />

<p align="center"><sub><b>A B S T R A C T</b></sub></p>

> I am a medical student at the **University of Health Sciences — Gülhane Faculty of Medicine** (Ankara, Türkiye), working where neuroscience meets machine learning. My current project asks how well different functional regions of the visual cortex support visual-stimulus retrieval from fMRI, using CLIP embeddings as a shared representation. Across projects I care about rigorous model evaluation, transparent methodology and reproducible workflows. This profile collects research-oriented code and data; proprietary software projects are kept separate.
>
> **Keywords —** computational neuroscience · medical AI · fMRI · neural decoding · brain–computer interfaces · open science

## 1 · Research landscape

<p align="center">
  <img src="./assets/research-landscape.svg" width="100%" alt="Fig. 1: Venn diagram of neuroscience, machine learning and medicine inside an open-science frame. Overlaps: neural decoding, medical AI, functional neuroimaging, and brain–computer interfaces at the centre." />
</p>
<p align="center"><sub><b>Fig. 1</b> — Where the work sits. Neuroscience, machine learning and medicine meet in neural decoding, medical AI, functional neuroimaging and, at the centre, brain–computer interfaces. Open, reproducible science frames all of it.</sub></p>

## 2 · Selected work

### 2.1 · Visual cortex and fMRI-based visual stimulus retrieval

![Status: Proposal submitted](https://img.shields.io/badge/status-proposal%20submitted-986B2E?style=flat-square)
![Field: Computational neuroscience](https://img.shields.io/badge/field-computational%20neuroscience-147D75?style=flat-square)
![Data: fMRI](https://img.shields.io/badge/data-fMRI-243B53?style=flat-square)
![Representation: CLIP](https://img.shields.io/badge/representation-CLIP-243B53?style=flat-square)

An undergraduate research proposal that compares visual-stimulus retrieval performance across functional regions of the visual cortex, using fMRI data, CLIP embeddings and machine learning.

<p align="center">
  <img src="./assets/fmri-retrieval-pipeline.svg" width="100%" alt="Fig. 2: Schematic pipeline. Visual stimuli, fMRI responses, functional regions of interest, a mapping model per region, a shared CLIP embedding space, and retrieval compared across regions; the same images pass through the CLIP image encoder to form the candidate set." />
</p>
<p align="center"><sub><b>Fig. 2</b> — Proposed pipeline, schematic only (no results shown). Responses from each functional region are mapped into CLIP space, and retrieval quality is compared region by region.</sub></p>

**Programme:** TÜBİTAK 2209-A Undergraduate Research Projects Support Programme · funding decision pending.

### 2.2 · [Medical student performance — synthetic dataset](https://github.com/SefaCemTuran/medical-student-performance-1k-synthetic-dataset)

![Status: Public](https://img.shields.io/badge/status-public-147D75?style=flat-square)
![Records: 1,000 synthetic](https://img.shields.io/badge/records-1%2C000%20synthetic-243B53?style=flat-square)
![Task: Regression](https://img.shields.io/badge/task-regression-243B53?style=flat-square)

A reproducible dataset-generation project for regression and educational data science.

| Dataset card | |
| :--- | :--- |
| **Records** | 1,000, fully synthetic |
| **Ships with** | Documented generation methodology · tests · linear-regression notebook |
| **Limitations** | No real student records were used; the data do not establish empirical or causal relationships |
| **Explore** | [Repository](https://github.com/SefaCemTuran/medical-student-performance-1k-synthetic-dataset) · [Kaggle dataset](https://www.kaggle.com/datasets/rektwild/medical-student-performance-1k-synthetic-dataset) · [Analysis notebook](https://www.kaggle.com/code/rektwild/medical-student-performance-prediction-linreg) |

## 3 · Methods & materials

<p align="center">
  <a href="https://skillicons.dev"><img src="https://skillicons.dev/icons?i=py,sklearn,ts,js,nextjs,postgres,docker,git&amp;perline=8" alt="Python, scikit-learn, TypeScript, JavaScript, Next.js, PostgreSQL, Docker, Git" /></a>
</p>

| Layer | Tools & practice |
| :--- | :--- |
| **Scientific computing** | Python · NumPy · pandas · Matplotlib · Jupyter |
| **Modelling** | scikit-learn · regression · statistical analysis · model evaluation |
| **Research infrastructure** | TypeScript · JavaScript · Next.js · PostgreSQL · Docker · Git |
| **Practice** | Reproducible workflows · documented methodology · tests · open data |

## 4 · Activity recordings

<p align="center">
  <img src="./assets/generated/activity-raster.svg" width="100%" alt="Fig. 3: GitHub activity over the last twelve months drawn as a neural spike raster with a weekly-rate trace on top." />
</p>
<p align="center"><sub><b>Fig. 3</b> — Twelve months of public GitHub activity, plotted the way electrophysiologists plot spikes. Rows are weekdays, each burst is one active day (more spikes, more contributions), and the trace on top is the smoothed weekly rate. Regenerated weekly by a <a href="./.github/workflows/activity-raster.yml">GitHub Action</a>.</sub></p>

## 5 · Service & leadership

- **Academic Unit Lead — GAIA, Gülhane Artificial Intelligence Community.** Contributing to student-led academic initiatives at the intersection of medicine and AI.
- **[Komitehane](https://komitehane.com) — educational technology project.** A web platform with academic assessment and grade-calculation tools for university students. Presented as a product; its source code is not part of this research portfolio.

## 6 · Correspondence

I welcome **undergraduate research internships**, **laboratory placements** and **interdisciplinary collaborations** in medical AI, computational neuroscience and biomedical data science. Reach me through [GitHub](https://github.com/SefaCemTuran) or [Kaggle](https://www.kaggle.com/rektwild).

<details>
<summary><b>Cite this profile</b> <sub>(BibTeX)</sub></summary>

```bibtex
@misc{turan2026profile,
  author       = {Turan, Sefa Cem},
  title        = {Medicine $\times$ Computation: A Research Portfolio},
  year         = {2026},
  howpublished = {\url{https://github.com/SefaCemTuran}},
  note         = {Medical AI, computational neuroscience, open science}
}
```

</details>

---

<p align="center">
  <img src="https://komarev.com/ghpvc/?username=SefaCemTuran&amp;label=readers&amp;color=147D75&amp;style=flat-square" alt="Profile readers counter" />
</p>
