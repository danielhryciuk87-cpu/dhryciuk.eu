import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = 'https://dhryciuk.eu';
export const topics = [
  ['motocykle','Motocykle','01','Royal Enfield Scram 411, trasy i codzienna jazda.'],
  ['noze','Noże i rzemiosło','02','Wzornictwo, materiały i ręczna praca.'],
  ['sery','Serowarstwo','03','Smak, dojrzewanie i świat serów.'],
  ['piwo','Piwowarstwo','04','Kultura piwa, style i domowe pasje.'],
  ['fotografia','Fotografia','05','Światło, kadry i opowieści w obrazach.'],
  ['podroze','Podróże','06','Drogi, miejsca i odkrywanie okolicy.']
];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const topic = id => topics.find(t => t[0] === id);
const validPath = s => /^(?:media\/posts\/|images\/|galleries\/)[\w/ .-]+$/i.test(s) && !s.includes('..');
function inline(s, prefix) {
  const tokens = [];
  const protect = html => { tokens.push(html); return `\u0000${tokens.length-1}\u0000`; };
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_,alt,src) => validPath(src) ? protect(`<img src="${prefix}${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`) : esc(alt));
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_,label,url) => protect(`<a href="${esc(url)}">${esc(label)}</a>`));
  s = esc(s).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_,n) => tokens[Number(n)] || '');
}
function markdown(body, prefix) {
  return String(body).replace(/\r/g,'').split(/\n\s*\n/).filter(Boolean).map(block => {
    const heading = block.match(/^(#{2,3})\s+([^\n]+)$/);
    if (heading) return `<h${heading[1].length}>${inline(heading[2],prefix)}</h${heading[1].length}>`;
    if (/^[-*] /m.test(block) && block.split('\n').every(l => /^[-*] /.test(l))) return `<ul>${block.split('\n').map(l=>`<li>${inline(l.slice(2),prefix)}</li>`).join('')}</ul>`;
    if (block.startsWith('> ')) return `<blockquote>${inline(block.replace(/^> ?/gm,''),prefix)}</blockquote>`;
    return `<p>${block.split('\n').map(l=>inline(l,prefix)).join('<br>')}</p>`;
  }).join('\n');
}
function nav(prefix, current='') {
  return `<a class="skip-link" href="#main">Przejdź do treści</a><header class="journal-header"><div class="header-inner"><a class="wordmark" href="${prefix}index.html" aria-label="Daniel Hryciuk, strona główna"><span class="monogram">DH<span>.</span></span><span class="wordmark-text">Daniel Hryciuk<small>Dziennik osobisty</small></span></a><button class="menu-toggle" aria-expanded="false" aria-controls="journal-nav">Menu <span aria-hidden="true">☰</span></button><nav id="journal-nav" class="journal-nav" aria-label="Nawigacja główna"><a href="${prefix}index.html#tematy">Tematy</a><a href="${prefix}blog/index.html"${current==='blog'?' aria-current="page"':''}>Blog</a><details class="gallery-menu"><summary>Galerie <span aria-hidden="true">⌄</span></summary><div class="dropdown"><a href="${prefix}gallery.html">Wszystkie galerie</a>${galleryLinks.map(([id,label])=>`<a href="${prefix}gallery.html#${esc(id)}">${esc(label)}</a>`).join('')}</div></details><a href="${prefix}about.html">O mnie</a><a href="${prefix}contact.html">Kontakt</a></nav></div></header>`;
}
const galleryLinks = [['przyroda','Przyroda'],['figa','Figa i Zoja'],['budowa','Budowa']];
function page({title,desc,url,prefix='',content,type='website',image,ld}) {
  const canonical = base + '/' + url;
  return `<!doctype html>\n<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(canonical)}"><meta property="og:type" content="${type}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(canonical)}">${image?`<meta property="og:image" content="${base}/${esc(image)}">`:''}<link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="${prefix}css/journal.css"><script src="${prefix}js/journal.js" defer></script><script src="${prefix}js/analytics.js" defer></script>${ld?`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>`:''}</head><body>${nav(prefix)}<main id="main">${content}</main><footer class="journal-footer"><div class="wrap footer-inner"><div><strong>Daniel Hryciuk</strong><p>Dziennik o drodze, rzemiośle i obrazie.</p></div><a href="${prefix}contact.html">Kontakt</a><span>© ${new Date().getFullYear()} Daniel Hryciuk</span></div></footer></body></html>`;
}
const dateLabel = d => new Intl.DateTimeFormat('pl-PL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
fs.mkdirSync(path.join(root,'content/posts'),{recursive:true});
const posts = fs.readdirSync(path.join(root,'content/posts')).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(path.join(root,'content/posts',f),'utf8'))).filter(p=>!p.draft).sort((a,b)=>b.date.localeCompare(a.date));
for (const p of posts) if (!/^[a-z0-9-]+$/.test(p.slug) || !topic(p.topic) || !/^\d{4}-\d{2}-\d{2}$/.test(p.date)) throw Error('Nieprawidłowe dane wpisu: '+p.slug);
const write = (file, value) => {const dest=path.join(root,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,value,'utf8');};
function card(p,prefix='') {
  const t=topic(p.topic);return `<article class="post-card"><a href="${prefix}blog/${p.slug}.html">${p.image && validPath(p.image)?`<img class="card-image" src="${prefix}${esc(p.image)}" alt="${esc(p.imageAlt || '')}" loading="lazy" decoding="async">`:`<div class="card-art art-${p.topic}" aria-hidden="true"><span>${t[2]}</span></div>`}<div class="card-copy"><p class="kicker">${esc(t[1])} · ${dateLabel(p.date)}</p><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><span class="read-link">Czytaj wpis <span aria-hidden="true">↗</span></span></div></a></article>`;
}
const topicTiles = topics.map(([id,label,n,desc])=>`<a class="topic-tile" href="blog/${id}.html"><span class="topic-number">${n}</span><div><h3>${label}</h3><p>${desc}</p></div><span class="topic-arrow" aria-hidden="true">↗</span></a>`).join('');
write('prywatnosc.html',page({title:'Prywatność | Daniel Hryciuk',desc:'Informacje o statystykach i ustawieniach prywatności w dhryciuk.eu.',url:'prywatnosc.html',content:`<div class="wrap inner-page"><p class="kicker">Informacje</p><h1>Prywatność</h1><div class="prose"><h2>Statystyki odwiedzin</h2><p>Za Twoją zgodą strona korzysta z Google Analytics 4, aby mierzyć odwiedziny i popularność treści. Po wyrażeniu zgody przeglądarka łączy się z Google. Pomiar może obejmować adres odwiedzanej podstrony, tytuł, źródło wejścia, informacje o urządzeniu i przybliżonej lokalizacji oraz identyfikatory zapisane w plikach cookie.</p><p>Możesz odmówić pomiaru lub w każdej chwili zmienić decyzję przez przycisk „Ustawienia prywatności” w stopce. Po wycofaniu zgody strona przestaje uruchamiać Analytics.</p><p>Informacje o tym, jak Google wykorzystuje dane z witryn, znajdziesz na <a href="https://policies.google.com/technologies/partner-sites?hl=pl">stronie Google</a>. W sprawach dotyczących strony skorzystaj z <a href="contact.html">formularza kontaktowego</a>.</p></div></div>`}));
write('index.html',page({title:'Daniel Hryciuk | Dziennik pasji i podróży',desc:'Autorski dziennik Daniela Hryciuka. Royal Enfield Scram 411, rzemiosło, serowarstwo, piwowarstwo, fotografia i podróże.',url:'',image:'images/scram-podlasie-nowe.webp',ld:{'@context':'https://schema.org','@type':'WebSite',name:'Daniel Hryciuk',url:base+'/'},content:`<section class="hero-section"><div class="wrap hero-grid"><div class="hero-copy"><p class="kicker"><span class="accent-line"></span> Dziennik Daniela Hryciuka</p><h1>Pasja do drogi<br>i <em>tworzenia.</em></h1><p class="hero-intro">Motocykle, rzemiosło, smak i fotografia. Osobisty dziennik o rzeczach, które warto poznawać i robić własnymi rękami.</p><div class="hero-actions"><a class="primary-button" href="blog/index.html">Czytaj blog <span aria-hidden="true">↗</span></a><a class="text-link" href="#tematy">Odkryj tematy ↓</a></div></div><figure class="hero-figure"><img src="images/scram-podlasie-nowe.webp" alt="Royal Enfield Scram 411 na zielonej łące w ciepłym świetle" fetchpriority="high" width="1248" height="832"><figcaption><span>01 / 06</span> Royal Enfield Scram 411</figcaption></figure></div></section><section class="wrap section-block" id="tematy"><div class="section-heading"><div><p class="kicker">Obszary zainteresowań</p><h2>O czym piszę</h2></div><p>Wybierz temat i odkryj wpisy.</p></div><div class="topic-grid">${topicTiles}</div></section><section class="wrap section-block latest"><div class="section-heading"><div><p class="kicker">Z dziennika</p><h2>Najnowsze wpisy</h2></div><a class="text-link" href="blog/index.html">Wszystkie wpisy ↗</a></div><div class="post-grid">${posts.slice(0,3).map(p=>card(p)).join('') || '<p>Pierwsze wpisy pojawią się wkrótce.</p>'}</div></section>`}));
write('blog/index.html',page({title:'Blog | Daniel Hryciuk',desc:'Wpisy z dziennika Daniela Hryciuka o motocyklach, rzemiośle, serach, piwie, fotografii i podróżach.',url:'blog/index.html',prefix:'../',content:`<div class="wrap inner-page"><p class="kicker">Dziennik</p><h1>Wszystkie wpisy</h1><p class="lead">Historie i praktyczne notatki według tematów.</p><div class="topic-pills">${topics.map(([id,label])=>`<a href="${id}.html">${label}</a>`).join('')}</div><div class="post-grid">${posts.map(p=>card(p,'../')).join('')}</div></div>`}));
for (const [id,label,,desc] of topics) {
  const selected=posts.filter(p=>p.topic===id);
  write(`blog/${id}.html`,page({title:`${label} | Daniel Hryciuk`,desc,url:`blog/${id}.html`,prefix:'../',content:`<div class="wrap inner-page"><a class="back-link" href="index.html">← Wszystkie wpisy</a><p class="kicker">Temat</p><h1>${label}</h1><p class="lead">${desc}</p><div class="topic-pills">${topics.map(([key,name])=>`<a ${key===id?'aria-current="page"':''} href="${key}.html">${name}</a>`).join('')}</div><div class="post-grid">${selected.map(p=>card(p,'../')).join('') || '<p>Wpisy w tym temacie pojawią się wkrótce.</p>'}</div></div>`}));
}
for (const p of posts) {
  const t=topic(p.topic);const url=`blog/${p.slug}.html`;
  const ld={'@context':'https://schema.org','@type':'BlogPosting',headline:p.title,description:p.description,datePublished:p.date,author:{'@type':'Person',name:'Daniel Hryciuk',url:base+'/about.html'},mainEntityOfPage:base+'/'+url,...(p.image&&validPath(p.image)?{image:base+'/'+p.image}:{})};
  write(url,page({title:`${p.title} | Daniel Hryciuk`,desc:p.description,url,prefix:'../',type:'article',image:p.image,ld,content:`<article class="article wrap inner-page"><nav class="breadcrumbs" aria-label="Okruszki"><a href="index.html">Blog</a> / <a href="${p.topic}.html">${t[1]}</a></nav><header><p class="kicker">${t[1]} · <time datetime="${p.date}">${dateLabel(p.date)}</time></p><h1>${esc(p.title)}</h1><p class="lead">${esc(p.description)}</p><p class="byline">Daniel Hryciuk</p></header>${p.image&&validPath(p.image)?`<img class="article-cover" src="../${esc(p.image)}" alt="${esc(p.imageAlt||'')}">`:''}<div class="prose">${markdown(p.body,'../')}</div><a class="back-link" href="${p.topic}.html">← Więcej w temacie ${t[1]}</a></article>`}));
}

const urls=['','blog/index.html',...topics.map(t=>`blog/${t[0]}.html`),...posts.map(p=>`blog/${p.slug}.html`),'gallery.html','about.html','contact.html','prywatnosc.html'];
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`  <url><loc>${base}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`Wygenerowano ${posts.length} wpisów i ${topics.length} tematów.`);
