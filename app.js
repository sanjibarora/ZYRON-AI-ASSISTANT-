const $ = id => document.getElementById(id);
const input=$('promptInput'), messages=$('messages'), welcome=$('welcome');
const STORE='zyron_ai_v2';
let chats=JSON.parse(localStorage.getItem(STORE)||'[]'), current=[];
let saved=JSON.parse(localStorage.getItem('zyron_library_v1')||'[]');
let busy=false;
function persist(){localStorage.setItem(STORE,JSON.stringify(chats));}
function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2300);}
function scrollDown(){$('chatArea').scrollTop=$('chatArea').scrollHeight;}
function addMessage(text,who,saveable=false){
  welcome.style.display='none';messages.classList.add('visible');
  const row=document.createElement('div');row.className='message '+who;
  const avatar=document.createElement('div');avatar.className='msg-avatar';avatar.textContent=who==='user'?'S':'Z';
  const wrap=document.createElement('div');wrap.className='msg-wrap';
  const content=document.createElement('div');content.className='msg-content';content.textContent=text;
  wrap.append(content);
  if(saveable){const save=document.createElement('button');save.className='response-save';save.textContent='☆ Save to Library';save.addEventListener('click',()=>{saved.unshift({text,created:new Date().toISOString()});localStorage.setItem('zyron_library_v1',JSON.stringify(saved));save.textContent='✓ Saved';toast('Saved to Library');});wrap.append(save);}
  row.append(avatar,wrap);messages.append(row);scrollDown();
}
function renderHistory(){
  const el=$('history');el.innerHTML='';
  chats.slice().reverse().forEach(chat=>{const b=document.createElement('button');b.className='history-item';b.innerHTML='<span>◦</span>';b.append(document.createTextNode(' '+chat.title));b.addEventListener('click',()=>loadChat(chat.id));el.append(b);});
}
function saveCurrent(){
  if(!current.length)return;
  const id=Date.now().toString(), first=current.find(x=>x.role==='user');
  chats.push({id,title:(first?.content||'New conversation').slice(0,34),messages:current});
  persist();renderHistory();
}
function loadChat(id){
  const chat=chats.find(x=>x.id===id);if(!chat)return;
  current=chat.messages.slice();messages.innerHTML='';messages.classList.add('visible');welcome.style.display='none';
  current.forEach(m=>addMessage(m.content,m.role==='user'?'user':'assistant',m.role==='assistant'));
}
async function send(){
  const text=input.value.trim();if(!text||busy)return;
  input.value='';input.style.height='auto';current.push({role:'user',content:text});addMessage(text,'user');busy=true;$('sendBtn').disabled=true;
  const pending=document.createElement('div');pending.className='message assistant';pending.innerHTML='<div class="msg-avatar">Z</div><div class="msg-content">ZYRON is thinking…</div>';messages.append(pending);scrollDown();
  try{
    const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:current})});
    const data=await response.json();if(!response.ok)throw new Error(data.error||'AI request failed');
    const answer=data.reply||'I could not generate a response.';
    current.push({role:'assistant',content:answer});pending.remove();addMessage(answer,'assistant',true);saveCurrent();
  }catch(err){
    pending.remove();const msg=err.message.includes('Failed to fetch')?'AI server not reachable. Start the backend server and try again.':err.message;
    addMessage(msg,'assistant');toast('Could not connect to ZYRON AI');
  }finally{busy=false;$('sendBtn').disabled=false;input.focus();}
}
function newChat(){if(current.length)saveCurrent();current=[];messages.innerHTML='';messages.classList.remove('visible');welcome.style.display='block';input.value='';input.focus();}
$('sendBtn').addEventListener('click',send);
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}});
input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,120)+'px';});
document.querySelectorAll('.suggestion').forEach(b=>b.addEventListener('click',()=>{input.value=b.dataset.prompt;input.focus();input.dispatchEvent(new Event('input'));}));
$('newChat').addEventListener('click',newChat);
$('menuBtn').addEventListener('click',()=>$('sidebar').classList.add('open'));
$('closeSidebar').addEventListener('click',()=>$('sidebar').classList.remove('open'));
$('themeBtn').addEventListener('click',()=>setTheme(document.body.classList.contains('light')?'dark':'light'));
$('attachBtn').addEventListener('click',()=>toast('File uploads are not enabled in this version.'));
$('exploreBtn').addEventListener('click',()=>toast('Explore is coming in a later update.'));
function renderLibrary(){
 const el=$('libraryItems');el.innerHTML='';
 if(!saved.length){el.innerHTML='<div class="library-empty">Nothing saved yet. Use “Save to Library” on an AI response.</div>';return;}
 saved.forEach((item,i)=>{const card=document.createElement('article');card.className='library-card';const body=document.createElement('p');body.textContent=item.text;const del=document.createElement('button');del.textContent='Remove';del.addEventListener('click',()=>{saved.splice(i,1);localStorage.setItem('zyron_library_v1',JSON.stringify(saved));renderLibrary();});card.append(body,del);el.append(card);});
}
$('libraryBtn').addEventListener('click',()=>{renderLibrary();$('libraryModal').classList.add('open');});
$('libraryClose').addEventListener('click',()=>$('libraryModal').classList.remove('open'));
$('libraryModal').addEventListener('click',e=>{if(e.target===$('libraryModal'))$('libraryModal').classList.remove('open');});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();newChat();}if(e.key==='Escape'){$('libraryModal').classList.remove('open');$('profileModal').classList.remove('open');$('sidebar').classList.remove('open');closeProfileMenu();}});

function setTheme(theme){
  document.body.classList.toggle('light',theme==='light');
  localStorage.setItem('zyron_theme',theme);
}
function closeProfileMenu(){
  $('profileMenu').hidden=true;
  $('profileBtn').setAttribute('aria-expanded','false');
}
function openProfilePanel(action){
  closeProfileMenu();
  const title=$('profileModalTitle'),desc=$('profileModalDescription'),body=$('profileModalBody'),icon=$('profileModalIcon');
  body.innerHTML='';
  const addText=(txt,cls='profile-info')=>{const el=document.createElement('div');el.className=cls;el.textContent=txt;body.append(el);};
  if(action==='profile'){
    icon.textContent='◉';title.textContent='My profile';desc.textContent='Your local ZYRON AI workspace profile.';
    addText('Name: Sanjib');addText('Workspace: Personal workspace');addText('Account status: Local preview (no account signed in)');
  }else if(action==='settings'){
    icon.textContent='⚙';title.textContent='Settings';desc.textContent='Adjust the look and basic behavior of ZYRON AI.';
    const label=document.createElement('label');label.textContent='Appearance';
    const select=document.createElement('select');select.id='profileThemeSelect';
    select.innerHTML='<option value="dark">Dark</option><option value="light">Light</option>';
    select.value=document.body.classList.contains('light')?'light':'dark';
    select.addEventListener('change',()=>setTheme(select.value));label.append(select);body.append(label);
    addText('Your appearance preference is saved on this device.','profile-hint');
  }else if(action==='personalization'){
    icon.textContent='✧';title.textContent='Personalization';desc.textContent='Choose how your workspace feels.';
    const label=document.createElement('label');label.className='profile-check';
    const check=document.createElement('input');check.type='checkbox';check.checked=localStorage.getItem('zyron_compact')==='true';
    check.addEventListener('change',()=>{localStorage.setItem('zyron_compact',String(check.checked));document.body.classList.toggle('compact-mode',check.checked);});
    label.append(check,document.createTextNode(' Compact chat spacing'));body.append(label);
    addText('This preference is stored only in this browser.','profile-hint');
  }else if(action==='history'){
    icon.textContent='◷';title.textContent='Chat history';desc.textContent='Your recent conversations are listed in the sidebar.';
    addText(chats.length?`${chats.length} saved conversation(s) on this device.`:'No saved conversations yet.');
    const close=document.createElement('button');close.className='save-btn';close.textContent='View conversations';close.addEventListener('click',()=>{$('profileModal').classList.remove('open');$('sidebar').classList.add('open');$('history').scrollIntoView({behavior:'smooth',block:'nearest'});});body.append(close);
  }else if(action==='help'){
    icon.textContent='?';title.textContent='Help & support';desc.textContent='Quick help for the ZYRON AI preview.';
    addText('Need help? Check that the project files are in the same folder and open index.html in Spck. Real AI replies require the Node.js backend and a securely stored Groq API key.');
  }else if(action==='logout'){
    icon.textContent='↪';title.textContent='Sign out';desc.textContent='No account is connected yet.';
    addText('Google, Apple and GitHub sign-in are not configured in this preview, so there is no active account to sign out of.');
  }
  $('profileModal').classList.add('open');
}
$('profileBtn').addEventListener('click',()=>{
  const menu=$('profileMenu');menu.hidden=!menu.hidden;
  $('profileBtn').setAttribute('aria-expanded',String(!menu.hidden));
});
document.querySelectorAll('[data-profile-action]').forEach(btn=>btn.addEventListener('click',()=>openProfilePanel(btn.dataset.profileAction)));
$('profileModalClose').addEventListener('click',()=>$('profileModal').classList.remove('open'));
$('profileModal').addEventListener('click',e=>{if(e.target===$('profileModal'))$('profileModal').classList.remove('open');});
document.addEventListener('click',e=>{if(!e.target.closest('.profile-wrap'))closeProfileMenu();});
if(localStorage.getItem('zyron_theme')==='light')document.body.classList.add('light');
if(localStorage.getItem('zyron_compact')==='true')document.body.classList.add('compact-mode');
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeProfileMenu();$('profileModal').classList.remove('open');}});
renderHistory();
