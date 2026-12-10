# Azure Interview Coach

Mock interviews for Azure DevOps engineers with about five years of experience.

- A talking interviewer (Priya) with a human face, live captions and an Indian English voice if your device has one
- Answer by voice (Chrome or Edge) or by typing
- 24 questions: pipelines, Terraform, Bicep, Docker, AKS, GitOps, security, networking, disaster recovery, scenarios and system design
- Interview focus modes, including "my weak topics"
- Scored assessment, improvement tips and a PDF report: for every question, your spoken answer and the ideal answer with an explanation and a real-world example
- Progress history, score trend and streak (saved in the visitor's own browser)
- Daily practice invite through Google Calendar or an .ics file

It is plain HTML, CSS and JavaScript. There is no backend and nothing to install to run it.

## Project layout

```
index.html                  page markup
css/styles.css              styles (light and dark theme)
js/runtime-shim.js          browser speech-to-text and file download fallbacks
js/questions.js             question bank: edit or add questions here
js/app.js                   interview logic, scoring, PDF, progress
favicon.svg
staticwebapp.config.json    headers for Azure Static Web Apps
scripts/check.js            checks file references and script syntax
scripts/build.js            copies the site into dist/
.github/workflows/          GitHub Pages deployment (active by default)
deploy-options/             Azure Static Web Apps via GitHub or Azure DevOps
```

## Run locally

Voice needs a secure page, so use a local server (localhost counts as secure).

```
npm start        # serves on http://localhost:8000
```

Open it in Chrome or Edge. Node 18 or newer is needed. Without Node: `python3 -m http.server 8000`.
Internet access is needed for the PDF library (cdnjs) and fonts (Google Fonts).

```
npm run check    # verifies references and script syntax
npm run build    # creates dist/ (this is what gets deployed)
```

## Deploy for free, publicly

### A. GitHub Pages (simplest)

1. Create a public GitHub repository and push this folder to the `main` branch.
2. Repository **Settings -> Pages -> Build and deployment -> Source: GitHub Actions**.
3. The workflow in `.github/workflows/deploy-github-pages.yml` runs on every push to `main`.
4. Your site is at `https://<username>.github.io/<repository>/` after the first run finishes (Actions tab).

### B. Azure Static Web Apps, Free plan, deployed from GitHub

1. Azure portal -> create a **Static Web App**, plan type **Free**, deployment source **Other** (you will deploy with your own workflow).
2. Open the new app -> **Manage deployment token** and copy the token.
3. In GitHub: repository **Settings -> Secrets and variables -> Actions -> New secret** named `AZURE_STATIC_WEB_APPS_API_TOKEN`.
4. Move `deploy-options/azure-static-web-apps.github.yml` into `.github/workflows/` and delete `deploy-github-pages.yml`.
5. Push to `main`. Azure gives you a public `*.azurestaticapps.net` link.

### C. Azure Static Web Apps, deployed from Azure DevOps Pipelines

1. Create the Static Web App as in B and copy the deployment token.
2. Push this folder to an Azure Repos (or GitHub) repository.
3. Copy `deploy-options/azure-pipelines.yml` to the repository root as `azure-pipelines.yml`.
4. Create a pipeline from that file, and add a secret pipeline variable named `deployment_token`.
5. Run the pipeline on `main`.

### D. No Git at all (Netlify or Cloudflare Pages)

Run `npm run build`, then drag the `dist` folder onto Netlify Drop (app.netlify.com/drop) or create a Cloudflare Pages project with "Direct upload".

## Good to know

- **Public means public.** Anyone with the link can use it. No data is sent to a server. Names, emails and progress stay in each visitor's own browser.
- **Scoring is keyword based.** The AI reviewer, follow-up questions and job-description questions exist only in the version that runs inside Claude. Here, scoring uses keyword coverage and answer length, and those options are switched off. You can compare your answers with the ideal answers in the PDF.
- **Email.** A web page cannot send email itself. Download the PDF, then attach it to the email draft that the page opens.
- **Voice.** Speech recognition works in Chrome and Edge. The Indian English voice needs an English (India) voice installed on the visitor's device; the voice list on the setup page lets them choose.
- **Untested deployment files.** The workflows and pipeline file follow the standard documented patterns for GitHub Pages and Azure Static Web Apps, but they could not be run in the environment where this project was prepared. If a run fails, the log will show which setting (token, source, branch name) needs adjusting.

## Editing questions

Open `js/questions.js`. Each question has `topic`, `q`, `keys` (keywords used for scoring), `ideal`, `why` and `example`, plus an entry in the `CAT` list that assigns it to focus modes.
