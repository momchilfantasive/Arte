import { defineConfig } from 'vite';
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Tiny HTML include: <!-- @include partials/header.html -->
// and a repeat over content data: <!-- @each content/file.json#list partials/item.html -->
// ({{field}} is replaced with the escaped value, {{n}} with the 01-based position, {{i}} with the 0-based one;
// the template path may use a field too: partials/project/slide-{{type}}.html).
const read = (file) => readFileSync(resolve(import.meta.dirname, file), 'utf-8');
const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const htmlInclude = () => ({
  name: 'html-include',
  transformIndexHtml: {
    order: 'pre',
    handler: function include(html) {
      return html
        .replace(/<!--\s*@each\s+([\w./-]+)#(\w+)\s+([\w./{}-]+)\s*-->/g, (_, json, key, tpl) => {
          const fill = (t, item, i) => t.replace(/\{\{(\w+)\}\}/g, (__, k) =>
            (k === 'n' ? String(i + 1).padStart(2, '0') : k === 'i' ? String(i) : esc(item[k])));
          return JSON.parse(read(json))[key].map((item, i) => fill(read(fill(tpl, item, i)), item, i)).join('');
        })
        // FAQ structured data from the same entries that render the visible FAQ ({ q, a })
        .replace(/<!--\s*@faq-schema\s+([\w./-]+)#(\w+)\s*-->/g, (_, json, key) => {
          const faq = JSON.parse(read(json))[key];
          const data = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
          return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
        })
        .replace(/<!--\s*@include\s+([\w./-]+)\s*-->/g, (_, file) => include(read(file)));
    },
  },
});

// One page per content file: <template>.html is built once, then filled for every JSON in the folder
// ({{field}} escaped, {{{field}}} as is). A stop-gap until the site moves to Astro + Sanity.
const COLLECTIONS = [
  { template: 'article.html', dir: 'content/blog/en', prefix: 'journal-' },
  { template: 'legal.html', dir: 'content/legal', prefix: '' },
  { template: 'person.html', dir: 'content/team', prefix: 'team-' },
];
const SITE_TOPICS = { curtains: ['Curtains', 'curtains.html', 'Curtains & voiles'], blinds: ['Blinds', 'solutions.html#blinds', 'Blinds & screens'],
  outdoor: ['Outdoor', 'outdoor.html', 'Outdoor solutions'], interiors: ['Interiors', 'solutions.html', 'our solutions'],
  guides: ['Guides', 'solutions.html', 'our solutions'], news: ['News', 'showrooms.html', 'our showrooms'] };
const day = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const card = (a) => read('partials/journal/card.html').replace(/\{\{(\w+)\}\}/g, (_, k) => esc({ ...a, day: day(a.date), topicName: SITE_TOPICS[a.topic][0] }[k]));
const articles = () => JSON.parse(read('content/blog/index.json')).en;
const contents = (body) => [...body.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map(([, id, t]) => `<li><a href="#${id}">${t.replace(/<[^>]+>/g, '')}</a></li>`).join('');
function fillPage(tpl, item) {
  const d = { ...item, body: item.body, contents: contents(item.body ?? '') };
  if (item.articlesBy) {
    const by = articles().filter((a) => JSON.parse(read(`content/blog/en/${a.slug}.json`)).author === item.articlesBy);
    d.related = by.slice(0, 3).map(card).join('');
  }
  if (item.topic) {
    const [topicName, topicHref, topicTitle] = SITE_TOPICS[item.topic];
    const others = articles().filter((a) => a.slug !== item.slug);
    const related = [...others.filter((a) => a.topic === item.topic), ...others.filter((a) => a.topic !== item.topic)].slice(0, 3);
    Object.assign(d, { topicName, topicHref, topicTitle, day: day(item.date), related: related.map(card).join(''),
      schema: JSON.stringify({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: item.title, datePublished: item.date,
        author: { '@type': item.author === 'Arte del Lusso' ? 'Organization' : 'Person', name: item.author }, image: item.image, description: item.summary }).replace(/</g, '\\u003c') });
  }
  return tpl.replace(/\{\{\{(\w+)\}\}\}/g, (_, k) => d[k] ?? '').replace(/\{\{(\w+)\}\}/g, (_, k) => esc(d[k]));
}
const contentPages = () => ({
  name: 'content-pages',
  transformIndexHtml: { order: 'pre', handler: (html) => html.replace('<!-- @journal-cards -->', () => articles().map(card).join('')) },
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const file = req.url.split('?')[0].slice(1);
      const c = COLLECTIONS.find((x) => file.startsWith(x.prefix) && file.endsWith('.html') && existsSync(resolve(import.meta.dirname, x.dir, file.slice(x.prefix.length, -5) + '.json')));
      if (!c) return next();
      const html = await server.transformIndexHtml('/' + c.template, read(c.template));
      res.setHeader('Content-Type', 'text/html').end(fillPage(html, JSON.parse(read(`${c.dir}/${file.slice(c.prefix.length, -5)}.json`))));
    });
  },
  writeBundle({ dir }) {
    COLLECTIONS.forEach((c) => {
      const tpl = readFileSync(resolve(dir, c.template), 'utf-8');
      readdirSync(resolve(import.meta.dirname, c.dir)).forEach((f) => {
        const item = JSON.parse(read(`${c.dir}/${f}`));
        writeFileSync(resolve(dir, `${c.prefix}${item.slug}.html`), fillPage(tpl, item));
      });
      rmSync(resolve(dir, c.template));
    });
  },
});

export default defineConfig({
  base: './',
  plugins: [htmlInclude(), contentPages()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        curtains: resolve(import.meta.dirname, 'curtains.html'),
        albinoni: resolve(import.meta.dirname, 'villa-albinoni.html'),
        outdoor: resolve(import.meta.dirname, 'outdoor.html'),
        showrooms: resolve(import.meta.dirname, 'showrooms.html'),
        showroomInteriors: resolve(import.meta.dirname, 'showroom-interiors.html'),
        showroomOutdoor: resolve(import.meta.dirname, 'showroom-outdoor.html'),
        professionals: resolve(import.meta.dirname, 'professionals.html'),
        projects: resolve(import.meta.dirname, 'projects.html'),
        contact: resolve(import.meta.dirname, 'contact.html'),
        solutions: resolve(import.meta.dirname, 'solutions.html'),
        about: resolve(import.meta.dirname, 'about.html'),
        journal: resolve(import.meta.dirname, 'journal.html'),
        article: resolve(import.meta.dirname, 'article.html'),
        legal: resolve(import.meta.dirname, 'legal.html'),
        person: resolve(import.meta.dirname, 'person.html'),
      },
    },
  },
});
