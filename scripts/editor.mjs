import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const posts=path.join(root,'content','posts');
const media=path.join(root,'media','posts');
fs.mkdirSync(posts,{recursive:true});
fs.mkdirSync(media,{recursive:true});
const topics=['motocykle','noze','sery','piwo','fotografia','podroze'];
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
const slugOK=s=>typeof s==='string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length<=100 && !['index',...topics].includes(s);
const validDate=s=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
const port=Number(process.env.PORT||4176);
const server=http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://127.0.0.1:4176');
    if(req.method==='GET' && url.pathname==='/') {
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
      return res.end(fs.readFileSync(path.join(root,'scripts','editor.html')));
    }
    if(req.method==='GET' && url.pathname==='/api/posts') {
      return json(res,200,fs.readdirSync(posts).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(path.join(posts,f),'utf8'))));
    }
    if(req.method==='GET' && url.pathname==='/api/status') {
      const state=spawnSync('git',['status','--short','--branch'],{cwd:root,encoding:'utf8',windowsHide:true});
      return json(res,200,{git:state.status===0,summary:state.stdout||state.stderr});
    }
    if(req.method==='POST' && url.pathname==='/api/publish') {
      let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>4096)return json(res,413,{error:'Zbyt duże żądanie.'});}
      const {slug}=JSON.parse(raw);
      if(!slugOK(slug)) return json(res,400,{error:'Nieprawidłowy adres wpisu.'});
      const file=path.join(posts,slug+'.json');
      if(!fs.existsSync(file)) return json(res,404,{error:'Nie znaleziono wpisu.'});
      const post=JSON.parse(fs.readFileSync(file,'utf8'));
      if(post.draft) return json(res,400,{error:'Najpierw zapisz wpis jako opublikowany, wyłączając szkic.'});
      const run=args=>spawnSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true,timeout:120000});
      const staged=run(['diff','--cached','--name-only']);
      if(staged.status!==0||staged.stdout.trim()) return json(res,409,{error:'W repozytorium są już przygotowane zmiany Git. Dokończ je przed publikacją.'});
      const build=spawnSync(process.execPath,[path.join(root,'scripts','build.mjs')],{cwd:root,encoding:'utf8',windowsHide:true});
      if(build.status!==0) return json(res,500,{error:'Nie udało się wygenerować bloga.'});
      const assets=[post.image,...[...post.body.matchAll(/!\[[^\]]*\]\((media\/posts\/[\w/ .-]+)\)/g)].map(m=>m[1])].filter(p=>p&&p.startsWith('media/posts/')&&!p.includes('..')&&fs.existsSync(path.join(root,p)));
      const add=run(['add','--','content/posts/'+slug+'.json','blog','index.html','sitemap.xml',...assets]);
      if(add.status!==0) return json(res,500,{error:'Git add: '+add.stderr});
      const diff=run(['diff','--cached','--quiet']);
      if(diff.status!==0){
        const identity=run(['log','-1','--format=%an%n%ae']).stdout.trim().split(/\r?\n/);
        const config=identity.length===2&&identity[0]&&identity[1]?['-c','user.name='+identity[0],'-c','user.email='+identity[1]]:[];
        const commit=run([...config,'commit','-m','Publikuj wpis: '+post.title.slice(0,100)]);
        if(commit.status!==0) return json(res,500,{error:'Nie udało się zapisać commita. '+commit.stderr});
      }
      const push=run(['push','origin','main']);
      if(push.status!==0) return json(res,500,{error:'Commit zapisano lokalnie. Wysyłka nie powiodła się. Sprawdź logowanie GitHub. '+(push.stderr||'')});
      return json(res,200,{ok:true,message:'Wysłano na GitHub. GitHub Pages opublikuje zmiany po wdrożeniu.',url:'https://dhryciuk.eu/blog/'+slug+'.html'});
    }
    if(req.method==='POST' && ['/api/image','/api/save'].includes(url.pathname)) {
      let raw='';
      for await(const chunk of req){raw+=chunk;if(raw.length>24_000_000){json(res,413,{error:'Plik jest za duży.'});return;}}
      const data=JSON.parse(raw);
      if(url.pathname==='/api/image'){
        const ext=String(data.name).split('.').pop().toLowerCase();
        if(!['jpg','jpeg','png','webp','avif'].includes(ext) || typeof data.base64!=='string') return json(res,400,{error:'Wybierz zdjęcie JPG, PNG, WebP lub AVIF.'});
        const stem=String(data.name).replace(/\.[^.]+$/,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'zdjecie';
        const filename=stem+'-'+Date.now()+'.'+ext;
        fs.writeFileSync(path.join(media,filename),Buffer.from(data.base64,'base64'));
        return json(res,200,{path:'media/posts/'+filename});
      }
      const {slug,title,topic,date,description,body,image='',imageAlt='',draft=true}=data;
      if(!slugOK(slug)||!topics.includes(topic)||!validDate(date)||!String(title||'').trim()||!String(description||'').trim()||!String(body||'').trim()) return json(res,400,{error:'Uzupełnij tytuł, adres, temat, datę, opis i treść. Adres używa małych liter a–z, cyfr i myślników.'});
      if(image && (!/^(media\/posts\/|images\/)[\w/ .-]+$/i.test(image)||image.includes('..'))) return json(res,400,{error:'Nieprawidłowa ścieżka zdjęcia.'});
      const post={slug,title:String(title).trim(),topic,date,description:String(description).trim(),body:String(body),image,imageAlt,draft:Boolean(draft)};
      fs.writeFileSync(path.join(posts,slug+'.json'),JSON.stringify(post,null,2)+'\n');
      const result=spawnSync(process.execPath,[path.join(root,'scripts','build.mjs')],{cwd:root,encoding:'utf8'});
      if(result.status!==0) return json(res,500,{error:'Zapisano wpis, ale generowanie się nie powiodło. '+result.stderr});
      return json(res,200,{ok:true,message:draft?'Zapisano szkic.':'Zapisano i wygenerowano stronę bloga.'});
    }
    if(req.method==='GET' && url.pathname.startsWith('/preview/')){
      const rel=decodeURIComponent(url.pathname.slice(9));
      const target=path.resolve(root,rel||'index.html');
      if(!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()) return json(res,404,{error:'Brak pliku.'});
      const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.avif':'image/avif','.json':'application/json','.svg':'image/svg+xml'};
      res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream'});return fs.createReadStream(target).pipe(res);
    }
    json(res,404,{error:'Brak strony.'});
  } catch(e){if(!res.headersSent)json(res,500,{error:e.message});else res.end();}
});
server.listen(port,'127.0.0.1',()=>console.log('Panel bloga: http://127.0.0.1:'+port+'/  (zakończ Ctrl+C)'));
