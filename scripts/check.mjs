import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const files=['index.html','gallery.html','about.html','contact.html'];
for(const f of fs.readdirSync(path.join(root,'blog'))) if(f.endsWith('.html')) files.push('blog/'+f);
let errors=[];
for(const f of files){
  const html=fs.readFileSync(path.join(root,f),'utf8');
  if(!html.includes('<h1')) errors.push(f+': brak H1');
  if(!html.includes('rel="canonical"')) errors.push(f+': brak canonical');
  for(const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){
    const ref=match[1].split(/[?#]/)[0];
    if(!ref||/^(?:https?:|mailto:|data:)/i.test(ref))continue;
    const target=path.resolve(root,path.dirname(f),ref);
    if(!fs.existsSync(target))errors.push(f+': '+ref);
  }
}
const gallery=JSON.parse(fs.readFileSync(path.join(root,'gallery.json'),'utf8'));
for(const album of gallery.albums||[]) for(const photo of album.photos||[]) for(const key of ['src','thumbnail']){
  if(photo[key]&&!fs.existsSync(path.join(root,photo[key])))errors.push('Galeria: '+photo[key]);
}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log('OK: '+files.length+' stron, odnośniki i pliki galerii.');
