const $=id=>document.getElementById(id);
let entries=[],editing='',manual=false,coverFile=null;
const slugify=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100);
function status(s){$('status').hidden=false;$('status').textContent=s;}
async function request(url,data){const r=await fetch(url,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});const j=await r.json();if(!r.ok)throw Error(j.error||'Błąd połączenia');return j;}
async function upload(file){if(!file)return '';const b64=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=no;reader.readAsDataURL(file);});return (await request('/api/image',{name:file.name,base64:b64})).path;}
function showCover(src){const img=$('cover-preview');img.hidden=!src;if(src)img.src=src;}
function load(p){
  editing=p?.slug||'';manual=!!p;coverFile=null;$('form').reset();
  for(const key of ['title','slug','topic','date','description','body','image'])$(key).value=p?.[key]||'';
  $('topic').value=p?.topic||'motocykle';$('date').value=p?.date||new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  $('alt').value=p?.imageAlt||'';$('draft').checked=p?!!p.draft:true;$('slug').readOnly=!!p;
  renderVisual(p?.body||'');
  $('heading').textContent=p?'Edycja wpisu':'Nowy wpis';$('count').textContent=$('description').value.length+' / 180';
  $('preview-pane').hidden=true;$('status').hidden=true;showCover(p?.image?'/preview/'+p.image:'');
  document.querySelectorAll('#list button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.slug===editing)));
}
async function refresh(){entries=await request('/api/posts');const list=$('list');list.replaceChildren();entries.sort((a,b)=>b.date.localeCompare(a.date)).forEach(p=>{const b=document.createElement('button');b.type='button';b.dataset.slug=p.slug;b.textContent=p.title+(p.draft?' · szkic':'');b.onclick=()=>load(p);list.append(b);});}
$('new').onclick=()=>load(null);
$('title').oninput=()=>{if(!manual&&!editing)$('slug').value=slugify($('title').value);};
$('slug').oninput=()=>manual=true;
$('description').oninput=()=>$('count').textContent=$('description').value.length+' / 180';
$('cover').onchange=()=>{coverFile=$('cover').files[0]||null;if(coverFile)showCover(URL.createObjectURL(coverFile));};
const box=$('body');
const visual=$('visual');
function renderVisual(markdown){
  visual.replaceChildren();
  function appendInline(el,value){
    for(const part of value.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/)){
      const link=part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if(link){const a=document.createElement('a');a.textContent=link[1];a.href=link[2];el.append(a);continue;}
      const node=part.startsWith('**')&&part.endsWith('**')?document.createElement('strong'):part.startsWith('*')&&part.endsWith('*')?document.createElement('em'):null;
      if(node){node.textContent=part.replace(/^\*+|\*+$/g,'');el.append(node);}else el.append(document.createTextNode(part));
    }
  }
  for(const block of markdown.split(/\n\s*\n/).filter(Boolean)){
    const img=block.match(/^!\[([^\]]*)\]\(((?:media\/posts|images|galleries)\/[\w/ .-]+)\)$/);
    if(img&&!img[2].includes('..')){const el=document.createElement('img');el.src='/preview/'+img[2];el.alt=img[1];el.dataset.path=img[2];el.style.maxHeight='250px';visual.append(el);continue;}
    if(block.split('\n').every(l=>/^[-*] /.test(l))){const ul=document.createElement('ul');for(const line of block.split('\n')){const li=document.createElement('li');appendInline(li,line.slice(2));ul.append(li);}visual.append(ul);continue;}
    const h=block.match(/^(#{2,3})\s+([^\n]+)$/);
    const el=document.createElement(h?'h'+h[1].length:'p');
    const value=h?h[2]:block.replace(/^> ?/gm,'');
    const target=block.startsWith('> ')?document.createElement('blockquote'):el;
    value.split('\n').forEach((line,i)=>{if(i)target.append(document.createElement('br'));appendInline(target,line);});
    if(target!==el){visual.append(target);continue;}
    visual.append(el);
  }
}
function serialize(node){
  if(node.nodeType===Node.TEXT_NODE)return node.textContent;
  if(node.nodeType!==Node.ELEMENT_NODE)return '';
  const tag=node.tagName.toLowerCase(),text=[...node.childNodes].map(serialize).join('');
  if(tag==='img')return '!['+(node.alt||'')+']('+(node.dataset.path||'')+')\n\n';
  if(tag==='strong'||tag==='b')return '**'+text+'**';
  if(tag==='em'||tag==='i')return '*'+text+'*';
  if(tag==='h2'||tag==='h3')return (tag==='h2'?'## ':'### ')+text+'\n\n';
  if(tag==='a'){const href=node.getAttribute('href')||'';return /^https?:\/\//i.test(href)?'['+text+']('+href+')':text;}
  if(tag==='li')return '- '+text.trim()+'\n';
  if(tag==='ul'||tag==='ol')return text+'\n';
  if(tag==='br')return '\n';
  if(['p','div','blockquote'].includes(tag))return (tag==='blockquote'?'> ':'')+text+'\n\n';
  return text;
}
function sync(){box.value=[...visual.childNodes].map(serialize).join('').replace(/\n{3,}/g,'\n\n').trim();}
visual.addEventListener('input',sync);
function insert(before,after=''){visual.focus();document.execCommand('insertText',false,before+after);sync();}
document.querySelectorAll('[data-insert]').forEach(b=>{b.addEventListener('mousedown',e=>e.preventDefault());b.onclick=()=>{
  visual.focus();
  switch(b.dataset.insert){
    case 'heading':document.execCommand('formatBlock',false,'h2');break;
    case 'bold':document.execCommand('bold');break;
    case 'italic':document.execCommand('italic');break;
    case 'list':document.execCommand('insertUnorderedList');break;
    case 'link':{const url=prompt('Adres linku (https://)');if(url&&/^https?:\/\//i.test(url))document.execCommand('createLink',false,url);break;}
  }
  sync();
};});
$('inline').onchange=async()=>{try{const file=$('inline').files[0];if(!file)return;const p=await upload(file);const img=document.createElement('img');img.src='/preview/'+p;img.dataset.path=p;img.alt=file.name;img.style.maxHeight='250px';visual.append(img,document.createElement('p'));sync();$('inline').value='';status('Zdjęcie dodano do treści.');}catch(e){status(e.message);}};
function preview(){
  const pane=$('preview-pane');pane.replaceChildren();
  const blocks=box.value.replace(/\r/g,'').split(/\n\s*\n/).filter(Boolean);
  for(const block of blocks){
    const img=block.match(/^!\[([^\]]*)\]\(((?:media\/posts|images|galleries)\/[\w/ .-]+)\)$/);
    if(img&&!img[2].includes('..')){const el=document.createElement('img');el.src='/preview/'+img[2];el.alt=img[1];pane.append(el);continue;}
    const h=block.match(/^(#{2,3})\s+([^\n]+)$/);const el=document.createElement(h?'h'+h[1].length:'p');
    el.textContent=(h?h[2]:block).replace(/\*\*/g,'');pane.append(el);
  }
  pane.hidden=false;
}
$('preview').onclick=()=>{if(!$('preview-pane').hidden){$('preview-pane').hidden=true;return;}sync();preview();};
async function save(){
  sync();if(!box.value.trim())throw Error('Uzupełnij treść artykułu.');
  if(!$('form').reportValidity())return null;
  const slug=$('slug').value;
  if(!editing&&entries.some(p=>p.slug===slug))throw Error('Taki adres już istnieje. Otwórz wpis z listy.');
  if(coverFile){$('image').value=await upload(coverFile);coverFile=null;$('cover').value='';}
  const data={slug,title:$('title').value,topic:$('topic').value,date:$('date').value,description:$('description').value,body:box.value,image:$('image').value,imageAlt:$('alt').value,draft:$('draft').checked};
  const result=await request('/api/save',data);editing=slug;$('slug').readOnly=true;$('heading').textContent='Edycja wpisu';await refresh();status(result.message);return slug;
}
$('form').onsubmit=async e=>{e.preventDefault();try{await save();}catch(err){status(err.message);}};
$('publish').onclick=async()=>{try{
  if(!$('form').reportValidity())return;
  if(!confirm('Opublikować ten wpis na GitHubie? Zmiany bloga i zdjęcia trafią do publicznego repozytorium.'))return;
  $('draft').checked=false;const slug=await save();if(!slug)return;
  $('publish').disabled=true;status('Wysyłanie na GitHub…');const result=await request('/api/publish',{slug});status(result.message+'\n'+result.url);
}catch(e){status(e.message);}finally{$('publish').disabled=false;}};
refresh().then(()=>load(null)).catch(e=>status(e.message));
