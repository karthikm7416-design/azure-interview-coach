# Azure Interview Coach: Live (real-time adaptive version)

Priya Raman interviews you aloud (Indian English voice, captions, animated face). This version has **no fixed number of questions**. She keeps asking until your time is over, and **each next question is chosen from your last answer**.

## How the interview behaves
- **Digs into what you say.** If you mention Terraform, AKS, Key Vault, canary releases and so on, she asks about that ("You mentioned Key Vault. Tell me about a time...").
- **Probes gaps.** Short or vague answers get "give me a real example"; missing key ideas get a targeted question.
- **Steps back** when you say you do not know, and moves to a simpler or related topic.
- **Goes deeper** when you answer well: scenarios, comparisons, harder troubleshooting. Difficulty rises and falls with your answers.
- **Times the interview.** Warm-up, topic rotation across pipelines, IaC, containers, security, admin and operations, a behavioural question at the halfway point, a quick-fire round near the end, then "Do you have any questions for me?" and a closing.
- **Answers you.** Ask for a repeat, hint, clarification, time left, or ask a concept question or about the role.
- **Hands-free voice** (tick the box on the setup page): Priya listens after each question and sends your answer when you pause for about 3.5 seconds. Chrome or Edge.
- Job mode (search box and job description), progress tracking, scoring, PDF with your answer and the ideal answer per question: all as before.

The built-in engine has 47 topics and about 250 question variants, plus 24 classic questions and 22 quick-fire ones, and it never repeats a question in one interview.

## Optional AI mode
With an Anthropic API key on the server, Priya writes each follow-up live from your answer, and the assessment is scored by the AI instead of keywords. Without a key everything still works with the built-in engine.
Set `ANTHROPIC_API_KEY` (see `.env.example`). Protect yourself from cost: set a monthly spend limit in the Anthropic console. The server also caps calls (`DAILY_LIMIT`, `IP_PER_MIN`). The live Anthropic call was tested only against a local mock server, not the real API.

## Run it
```
node server.js          # http://localhost:8000  (Node 18+, no npm install needed)
npm run check           # verifies files and syntax
npm test                # tests the server (mock AI upstream)
```
Microphone and voice need a browser (Chrome or Edge). Open `http://localhost:8000`, not the file directly.

## Deploy free
**Render (you already use it).** Create a new **Web Service** (not Static Site) from your GitHub repo, runtime Node, build command empty, start command `node server.js`. Or use `render.yaml` as a Blueprint. Add `ANTHROPIC_API_KEY` only if you want AI mode. Free services sleep when idle, so the first load is slow.

**Static only (GitHub Pages / Azure Static Web Apps).** Publish the `public` folder. The built-in engine works; AI mode is off because there is no server. `.github/workflows/deploy-github-pages.yml` uploads `public`. The Azure files in `deploy-options/` were adapted from the earlier version and are untested: they deploy the `dist` folder, which `npm run build` creates from `public` (run the build step first).

## Layout
`server.js` (static server + optional AI proxy) · `public/` (the site: `js/director.js` is the interviewer's decision logic, `js/concepts.js` the topic bank, `js/questions.js` classic questions, `js/app.js` the interview room, scoring and PDF) · `scripts/` · `render.yaml` · `deploy-options/`

## Not verified
Real speech output and microphone (tested with simulated input), the PDF download (needs a CDN not reachable in my test environment), and the deploy files.
