# Binong Arcade · Jason Binong

[Architecture and decisions](#architecture-and-decisions)

[![Project checks](https://github.com/jasonbinong/jasonbinong.github.io/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/jasonbinong/jasonbinong.github.io/actions/workflows/quality.yml)

[![Open the portfolio](assets/binong-arcade-linkedin.png)](https://jasonbinong.dev/)

I’m an Information Systems student at UMBC building tools for better decisions across business, sports and student life. On the [live portfolio](https://jasonbinong.dev/), use the arrow keys to switch projects and select **Start** to try one.

## TransferIQ · Football analytics

Can a model beat the simple strategy of carrying last year's player value forward? I compared Ridge, Random Forest and XGBoost across four historical windows. Ridge reduced average absolute error by €0.51m against that baseline. The separate €20m scouting study examines actual fees.

[Play the €50m challenge](https://jasonbinong.dev/transferiq/challenge.html) · [Read the report](transferiq/TransferIQ-report.pdf) · [Inspect the models and SQL](transferiq/)

## Beyond Apply · Job search

Search employer postings, compare similar openings and track applications. For You uses Nomic embeddings to identify related skills in your profile and job postings. Find similar roles uses TF-IDF and cosine similarity to compare job titles and skills across listings.

[Explore jobs](https://jasonbinong.dev/beyond-apply/) · [Case study](https://jasonbinong.dev/beyond-apply-case-study.html) · [Source](https://github.com/jasonbinong/beyond-apply)

## 15 Weeks at UMBC · Game development

Pick one of six student paths and balance seven competing priorities. I adapted my Java and Processing simulation for the browser with saved progress and multiple endings.

[Play a semester](https://jasonbinong.dev/15-Weeks-At-UMBC/) · [Case study](https://jasonbinong.dev/umbc-game-case-study.html) · [Source](https://github.com/jasonbinong/15-Weeks-At-UMBC)

## Local preview

Run `python -m http.server 8000` from the repository root and open http://localhost:8000. Project launch buttons point to live deployments. For local TransferIQ testing, open http://localhost:8000/transferiq/ and run the following checks with Node.js.

```sh
cd transferiq
node test-study.cjs
node test-lab.cjs
node test-challenge.cjs
```

[Résumé](assets/Jason-Binong-Resume.pdf) · [LinkedIn](https://www.linkedin.com/in/jason-binong-59195a391/)


## Architecture and decisions

```mermaid
flowchart LR
 A[Project selector] --> B[Live app]
 A --> C[Case study]
 A --> D[Source repository]
```

The arcade uses ordinary links for destinations and keyboard controls for switching projects. Static hosting keeps navigation independent of analytics. Only fixed event labels are counted when browser privacy settings allow it.
