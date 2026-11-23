import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { marked } from 'marked';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const resumePath = join(rootDir, 'src/data/resume.json');
const outputPath = join(rootDir, 'public/alex-popoutsis-resume.pdf');

const resume = JSON.parse(readFileSync(resumePath, 'utf8'));

const archivoUrl = pathToFileURL(
  join(rootDir, 'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2'),
).href;
const sourceSerifUrl = pathToFileURL(
  join(rootDir, 'node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-opsz-normal.woff2'),
).href;

const escapeHtml = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const renderMarkdown = (md = '') => marked.parse(md, { async: false });

const employersHtml = (resume.Employer ?? [])
  .map((employer) => {
    const rolesHtml = (employer.Roles ?? [])
      .map(
        (role) => `
      <article class="role">
        <div class="role-head">
          <h4>${escapeHtml(role.Name)}</h4>
          <span class="role-dates">${escapeHtml(role.Dates)}</span>
        </div>
        <div class="role-body">${renderMarkdown(role.Description)}</div>
      </article>`,
      )
      .join('\n');

    return `
    <section class="employer">
      <header class="employer-head">
        <div>
          <h3>${escapeHtml(employer.Name)}</h3>
          ${employer.Note ? `<p class="employer-note">${escapeHtml(employer.Note)}</p>` : ''}
        </div>
        <div class="employer-meta">${escapeHtml(employer.Location)} · ${escapeHtml(employer.Dates)}</div>
      </header>
      ${rolesHtml}
    </section>`;
  })
  .join('\n');

const skillsHtml = (resume.Skills ?? [])
  .map(
    (skill) => `
    <div class="skill-row">
      <dt>${escapeHtml(skill.Category)}</dt>
      <dd>${escapeHtml(skill.Skills)}</dd>
    </div>`,
  )
  .join('\n');

const educationHtml = (resume.Education ?? [])
  .map(
    (item) => `
    <article class="edu-entry">
      <div class="edu-head">
        <h3>${escapeHtml(item.Degree)}</h3>
        <span class="edu-meta">${escapeHtml(item.School)} · ${escapeHtml(item.Location)} · ${escapeHtml(item.Year)}</span>
      </div>
      <div class="edu-body">${renderMarkdown(item.Description)}</div>
    </article>`,
  )
  .join('\n');

const recognitionHtml = (resume.Recognition ?? [])
  .map(
    (item) => `
    <li>
      <span class="award-name">${escapeHtml(item.Award)}</span>
      <span class="award-date">${escapeHtml(item.Date)}</span>
    </li>`,
  )
  .join('\n');

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Alex Popoutsis — Résumé</title>
    <style>
      @font-face {
        font-family: 'Archivo Variable';
        src: url('${archivoUrl}') format('woff2-variations');
        font-weight: 100 900;
        font-stretch: 62.5% 125%;
        font-style: normal;
        font-display: block;
      }
      @font-face {
        font-family: 'Source Serif 4 Variable';
        src: url('${sourceSerifUrl}') format('woff2-variations');
        font-weight: 200 900;
        font-style: normal;
        font-display: block;
      }

      :root {
        --harbor: #14344a;
        --brick: #ad3c27;
        --wheat: #e0a72e;
        --chalk: #f3efe4;
        --chalk-soft: #e8e0cf;
        --ink: #101820;
        --body: #2d3638;
        --muted: #555956;
        --rule: #cfc8b8;
        --sans: 'Archivo Variable', 'Archivo', Arial, sans-serif;
        --serif: 'Source Serif 4 Variable', 'Source Serif 4', Georgia, serif;
      }

      @page {
        size: letter;
        margin: 0.42in 0 0.42in 0;
      }

      @page :first {
        margin: 0 0 0.42in 0;
      }

      * {
        box-sizing: border-box;
      }

      html,
      body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: var(--ink);
        font-family: var(--serif);
        font-size: 8.7pt;
        line-height: 1.36;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }

      /* Full-bleed Harbor Ink header band on page 1 */
      .mast {
        background: var(--harbor);
        color: var(--chalk);
        padding: 0.3in 0.55in 0.24in;
        border-bottom: 3.5pt solid var(--wheat);
      }

      .mast-top {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        gap: 16pt;
      }

      .mast h1 {
        margin: 0;
        font-family: var(--sans);
        font-size: 21pt;
        font-weight: 800;
        font-stretch: 110%;
        letter-spacing: -0.04em;
        line-height: 0.95;
        color: var(--chalk);
      }

      .mast-title {
        margin: 3.5pt 0 0;
        font-family: var(--sans);
        font-size: 9pt;
        font-weight: 600;
        letter-spacing: 0.01em;
        color: var(--chalk-soft);
      }

      .mast-contact {
        display: flex;
        flex-wrap: wrap;
        gap: 2pt 9pt;
        margin-top: 7.5pt;
        padding-top: 6pt;
        border-top: 0.75pt solid rgba(243, 239, 228, 0.28);
        font-family: var(--sans);
        font-size: 7.8pt;
        font-weight: 500;
        color: var(--chalk-soft);
      }

      .mast-contact a {
        color: var(--chalk);
        text-decoration: none;
      }

      .mast-contact .sep {
        color: var(--wheat);
        font-weight: 700;
      }

      .content {
        padding: 0.18in 0.55in 0;
      }

      .summary {
        margin: 0 0 10pt;
        padding: 1.5pt 0 1.5pt 9pt;
        border-left: 3pt solid var(--brick);
        color: var(--ink);
        font-size: 8.75pt;
        line-height: 1.38;
      }

      .section {
        margin-top: 9.5pt;
      }
      .section h2 {
        margin: 0 0 5.5pt;
        padding-bottom: 2.5pt;
        border-bottom: 1.75pt solid var(--harbor);
        font-family: var(--sans);
        font-size: 10.8pt;
        font-weight: 800;
        font-stretch: 108%;
        letter-spacing: -0.025em;
        color: var(--harbor);
        text-transform: none;
        break-after: avoid;
        page-break-after: avoid;
      }

      .employer {
        margin-bottom: 7pt;
      }

      .employer + .employer {
        padding-top: 6pt;
        border-top: 0.75pt solid var(--rule);
      }

      .employer-head {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 10pt;
        margin-bottom: 4pt;
        break-after: avoid;
        page-break-after: avoid;
      }

      .employer-head h3 {
        margin: 0;
        font-family: var(--sans);
        font-size: 10pt;
        font-weight: 800;
        font-stretch: 105%;
        letter-spacing: -0.02em;
        color: var(--ink);
      }

      .employer-note {
        margin: 0.5pt 0 0;
        font-family: var(--serif);
        font-size: 7.9pt;
        color: var(--muted);
      }

      .employer-meta {
        flex: none;
        font-family: var(--sans);
        font-size: 7.8pt;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        color: var(--muted);
        text-align: right;
      }

      .role {
        margin: 4pt 0 6.5pt;
        padding-left: 8.5pt;
        border-left: 2pt solid var(--wheat);
        break-inside: avoid;
        page-break-inside: avoid;
      }

      .role:last-child {
        margin-bottom: 1pt;
      }

      .role-head {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 10pt;
        margin-bottom: 2pt;
      }

      .role h4 {
        margin: 0;
        font-family: var(--sans);
        font-size: 9pt;
        font-weight: 700;
        letter-spacing: -0.015em;
        color: var(--harbor);
      }

      .role-dates {
        flex: none;
        font-family: var(--sans);
        font-size: 7.6pt;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        color: var(--brick);
      }

      .role-body ul,
      .edu-body ul {
        margin: 0;
        padding-left: 12pt;
      }

      .role-body li,
      .edu-body li {
        margin: 0 0 1.8pt;
        color: var(--body);
      }

      .role-body li:last-child,
      .edu-body li:last-child {
        margin-bottom: 0;
      }

      .skills {
        margin: 0;
      }

      .skill-row {
        display: grid;
        grid-template-columns: 112pt 1fr;
        gap: 8pt;
        padding: 2.8pt 0;
        border-bottom: 0.6pt solid var(--rule);
        break-inside: avoid;
        page-break-inside: avoid;
      }

      .skill-row:last-child {
        border-bottom: 0;
      }

      .skill-row dt {
        font-family: var(--sans);
        font-size: 8pt;
        font-weight: 700;
        color: var(--harbor);
      }

      .skill-row dd {
        margin: 0;
        color: var(--body);
        font-size: 8.5pt;
      }

      .edu-entry {
        break-inside: avoid;
        page-break-inside: avoid;
      }

      .edu-head {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 10pt;
        margin-bottom: 2.5pt;
      }

      .edu-head h3 {
        margin: 0;
        font-family: var(--sans);
        font-size: 9.2pt;
        font-weight: 700;
        color: var(--ink);
      }

      .edu-meta {
        font-family: var(--sans);
        font-size: 7.8pt;
        font-variant-numeric: tabular-nums;
        color: var(--muted);
      }

      .edu-body ul {
        display: flex;
        flex-wrap: wrap;
        gap: 2pt 16pt;
      }

      .recognition {
        margin: 0;
        padding: 0;
        list-style: none;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0 18pt;
      }

      .recognition li {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 6pt;
        padding: 2.4pt 0;
        border-bottom: 0.6pt solid var(--rule);
        break-inside: avoid;
        page-break-inside: avoid;
        font-size: 7.9pt;
      }

      .award-name {
        font-family: var(--sans);
        font-weight: 600;
        color: var(--ink);
      }

      .award-date {
        flex: none;
        font-family: var(--sans);
        font-size: 7.3pt;
        font-variant-numeric: tabular-nums;
        color: var(--muted);
      }
    </style>
  </head>
  <body>
    <header class="mast">
      <div class="mast-top">
        <div>
          <h1>Alex Popoutsis</h1>
          <p class="mast-title">Lead UI Developer &amp; Full-Stack Software Engineer</p>
        </div>
      </div>
      <div class="mast-contact">
        <span>${escapeHtml(resume.Location ?? 'Greater Milwaukee, WI')}</span>
        <span class="sep" aria-hidden="true">·</span>
        <a href="mailto:contact@apop.tech">contact@apop.tech</a>
        <span class="sep" aria-hidden="true">·</span>
        <a href="https://apop.tech">apop.tech</a>
        <span class="sep" aria-hidden="true">·</span>
        <a href="https://linkedin.com/in/apopoutsis">linkedin.com/in/apopoutsis</a>
        <span class="sep" aria-hidden="true">·</span>
        <a href="https://github.com/apop880">github.com/apop880</a>
      </div>
    </header>

    <main class="content">
      ${resume.Summary ? `<p class="summary">${escapeHtml(resume.Summary)}</p>` : ''}

      <section class="section">
        <h2>Work experience</h2>
        ${employersHtml}
      </section>

      <section class="section">
        <h2>Skills</h2>
        <dl class="skills">
          ${skillsHtml}
        </dl>
      </section>

      <section class="section">
        <h2>Education</h2>
        ${educationHtml}
      </section>

      <section class="section">
        <h2>Recognition</h2>
        <ul class="recognition">
          ${recognitionHtml}
        </ul>
      </section>
    </main>
  </body>
</html>
`;

const workDir = mkdtempSync(join(tmpdir(), 'apop-resume-pdf-'));
try {
  const htmlPath = join(workDir, 'resume.html');
  writeFileSync(htmlPath, html, 'utf8');

  const chromeBin = process.env.CHROME_BIN || 'google-chrome';
  execFileSync(
    chromeBin,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--no-pdf-header-footer',
      `--print-to-pdf=${outputPath}`,
      pathToFileURL(htmlPath).href,
    ],
    { stdio: 'inherit' },
  );
  console.log(`Generated ${outputPath}`);
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
