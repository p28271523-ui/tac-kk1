/* TAC Chatbot - Desktop mascot + auto-open chat */
(function () {
  'use strict';
  var L='ja', hl=document.documentElement.lang||'ja';
  var hlLow=hl.toLowerCase();
  if(hlLow.indexOf('hant')>-1||/-(tw|hk|mo)\b/.test(hlLow))L='hant';
  else if(hlLow.indexOf('zh')===0)L='zh';
  else if(hlLow.indexOf('en')===0)L='en';
  var T={
    ja:{title:'TAC チャットサポート',ph:'メッセージを入力してください…',
      bubble:'こんにちは！ご用件をお聞かせください 💬',
      greet:'こんにちは！Tech Alliance Consultancy（TAC TOKYO）のAIアシスタントです。人材紹介・人材派遣・求人情報について、お気軽にご質問ください。',
      typing:'入力中…',err:'エラーが発生しました。',close:'閉じる'},
    en:{title:'TAC Chat Support',ph:'Type your message…',
      bubble:'Hello! How can I help you today? 💬',
      greet:'Hello! I\'m the AI assistant for Tech Alliance Consultancy (TAC TOKYO). Feel free to ask me about recruitment, staffing, job openings, or our services.',
      typing:'Typing…',err:'Something went wrong.',close:'Close'},
    zh:{title:'TAC 在线咨询',ph:'请输入您的问题…',
      bubble:'您好！请问有什么可以帮您？💬',
      greet:'您好！我是 Tech Alliance Consultancy（TAC TOKYO）的AI助手。欢迎咨询人才介绍、人才派遣、招聘信息等相关问题。',
      typing:'正在输入…',err:'抱歉，出现了一些问题。',close:'关闭'},
    hant:{title:'TAC 線上諮詢',ph:'請輸入您的問題…',
      bubble:'您好！請問有什麼可以幫您？💬',
      greet:'您好！我是 Tech Alliance Consultancy（TAC TOKYO）的AI助手。歡迎諮詢人才介紹、人才派遣、招聘資訊等相關問題。',
      typing:'正在輸入…',err:'抱歉，出現了一些問題。',close:'關閉'}
  };
  var s=document.createElement('style');
  s.textContent=
'.tac-fab{position:fixed;right:16px;bottom:16px;z-index:9999;width:36px;height:36px;'+
'border-radius:50%;background:#0a6ed1;color:#fff;border:none;cursor:pointer;'+
'box-shadow:0 4px 16px rgba(10,110,209,.35);display:flex;align-items:center;'+
'justify-content:center;transition:transform .15s;font-size:16px}'+
'.tac-fab:hover{transform:scale(1.06)}'+
'.tac-mascot{position:fixed;right:12px;bottom:42px;z-index:9997;display:flex;'+
'flex-direction:column;align-items:center;cursor:pointer;'+
'filter:drop-shadow(0 4px 16px rgba(10,110,209,.25));transition:bottom .35s ease}'+
'.tac-mascot:hover{transform:scale(1.04)}'+
'.tac-mascot.up{bottom:428px}'+
'.tac-mascot img{width:50px;height:50px;border-radius:50%;object-fit:cover;display:block;'+
'border:3px solid #fff;box-shadow:0 2px 12px rgba(0,0,0,.1)}'+
'.tac-mbub{background:#fff;border-radius:16px;padding:10px 16px;font-size:13px;'+
'color:#1e293b;box-shadow:0 3px 18px rgba(0,0,0,.13);margin-bottom:8px;'+
'white-space:nowrap;font-weight:600;position:relative;animation:tacIn .4s ease;'+
'font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans","Yu Gothic","PingFang SC","Microsoft YaHei",sans-serif}'+
'.tac-mbub::after{content:"";position:absolute;bottom:-6px;left:50%;'+
'transform:translateX(-50%);width:0;height:0;border-left:7px solid transparent;'+
'border-right:7px solid transparent;border-top:7px solid #fff}'+
'.tac-mbub.out{animation:tacOut .4s ease forwards}'+
'@keyframes tacIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}'+
'@keyframes tacOut{from{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(-8px)}}'+
'.tac-panel{position:fixed;right:22px;bottom:60px;z-index:9998;width:260px;'+
'max-width:calc(100vw-24px);height:365px;max-height:calc(100vh-120px);'+
'background:#fff;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.14);'+
'display:none;flex-direction:column;overflow:hidden;'+
'font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans","Yu Gothic","PingFang SC","Microsoft YaHei",sans-serif}'+
'.tac-panel.open{display:flex}'+
'.tac-head{background:#0a6ed1;color:#fff;padding:12px 16px;display:flex;'+
'justify-content:space-between;align-items:center;font-weight:700;font-size:15px}'+
'.tac-close{background:none;border:none;color:#fff;cursor:pointer;font-size:20px;padding:0;line-height:1}'+
'.tac-body{flex:1;overflow-y:auto;padding:14px;background:#f4f6f9;display:flex;flex-direction:column;gap:10px}'+
'.tac-msg{max-width:82%;padding:10px 14px;border-radius:12px;font-size:13px;line-height:1.55;word-break:break-word}'+
'.tac-msg.bot{background:#fff;border:1px solid #e5e7eb;align-self:flex-start;border-bottom-left-radius:3px;color:#1e293b}'+
'.tac-msg.user{background:#0a6ed1;color:#fff;align-self:flex-end;border-bottom-right-radius:3px}'+
'.tac-msg.typing{background:#fff;border:1px dashed #d1d5db;color:#94a3b8;font-style:italic}'+
'.tac-msg.err{background:#fef2f2;border:1px solid #fecaca;color:#b91c1c}'+
'.tac-foot{padding:10px 12px;border-top:1px solid #e5e7eb;display:flex;gap:8px;align-items:flex-end}'+
'.tac-foot input{flex:1;border:1px solid #d1d5db;border-radius:8px;padding:10px 12px;font-size:13px;outline:none;font-family:inherit}'+
'.tac-foot input:focus{border-color:#0a6ed1}'+
'.tac-foot button{background:#0a6ed1;color:#fff;border:none;border-radius:8px;padding:10px 16px;cursor:pointer;font-weight:600;font-size:13px}'+
'.tac-foot button:disabled{opacity:.55}'+
'@media(max-width:480px){.tac-panel{right:6px;bottom:54px;width:calc(100vw-12px)}.tac-mascot{right:8px}.tac-mascot.up{bottom:420px}}';
  document.head.appendChild(s);
  var mascot=document.createElement('div');mascot.className='tac-mascot';
  mascot.innerHTML='<div class="tac-mbub">'+T[L].bubble+'</div><img src="/assets/mascot.png?v=2" alt="TAC">';
  document.body.appendChild(mascot);
  var bubble=mascot.querySelector('.tac-mbub');
  mascot.addEventListener('click',function(){toggle();});
  var fab=document.createElement('button');fab.className='tac-fab';
  fab.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>';
  document.body.appendChild(fab);
  var panel=document.createElement('div');panel.className='tac-panel';
  panel.innerHTML='<div class="tac-head"><span>'+T[L].title+'</span><button class="tac-close">&times;</button></div>'+
    '<div class="tac-body"></div>'+
    '<div class="tac-foot"><input placeholder="'+T[L].ph+'" autocomplete="off"><button class="tac-send">→</button></div>';
  document.body.appendChild(panel);
  var body=panel.querySelector('.tac-body'),input=panel.querySelector('input'),sendBtn=panel.querySelector('.tac-send'),closeBtn=panel.querySelector('.tac-close');
  var open=false,sending=false,hist=[];
  function toggle(){
    open=!open;panel.classList.toggle('open',open);mascot.classList.toggle('up',open);
    if(open){if(!body.children.length)addBot(T[L].greet);if(bubble.parentNode){bubble.classList.add('out');setTimeout(function(){if(bubble.parentNode)bubble.remove();},400);}setTimeout(function(){input.focus();},200);}
  }
  function addUser(t){var d=document.createElement('div');d.className='tac-msg user';d.textContent=t;body.appendChild(d);body.scrollTop=body.scrollHeight;}
  /* Messages render as plain text, so any Markdown the model emits would show
     up as literal ** and * characters. The system prompt forbids Markdown, but
     compliance varies between models and languages, so normalise it here too —
     deterministic, and cheap insurance against an ugly reply. */
  function stripMd(t){
    return String(t||'')
      .replace(/```[a-z]*\n?/gi,'')            // fenced code markers
      .replace(/\*\*([^*]+)\*\*/g,'$1')        // bold
      .replace(/(^|[^*])\*([^*\n]+)\*/g,'$1$2')// italic
      .replace(/^\s{0,3}#{1,6}\s*/gm,'')       // headings
      .replace(/^\s{0,4}[-*+]\s+/gm,'・')      // bullet items
      .replace(/^\s{0,4}(\d+)\.\s+/gm,'$1. '); // tidy ordered-list spacing
  }
  function addBot(t){var d=document.createElement('div');d.className='tac-msg bot';d.textContent=stripMd(t);body.appendChild(d);body.scrollTop=body.scrollHeight;}
  function addTyping(){var d=document.createElement('div');d.className='tac-msg typing';d.textContent=T[L].typing;body.appendChild(d);body.scrollTop=body.scrollHeight;return d;}
  function addErr(m){var d=document.createElement('div');d.className='tac-msg err';d.textContent=m||T[L].err;body.appendChild(d);body.scrollTop=body.scrollHeight;}
  async function send(){
    var t=input.value.trim();if(!t||sending)return;sending=true;input.value='';sendBtn.disabled=true;
    addUser(t);hist.push({role:'user',content:t});if(hist.length>20)hist=hist.slice(-20);
    var ty=addTyping();
    try{var r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:t,lang:L,history:hist})});if(!r.ok)throw new Error('status '+r.status);var d=await r.json();if(ty.parentNode)ty.remove();if(d.reply){addBot(d.reply);hist.push({role:'assistant',content:d.reply});}else addErr();}
    catch(e){if(ty.parentNode)ty.remove();addErr(e.message);}
    sending=false;sendBtn.disabled=false;input.focus();
  }
  fab.addEventListener('click',toggle);closeBtn.addEventListener('click',toggle);sendBtn.addEventListener('click',send);
  input.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();send();}if(e.key==='Escape'&&open)toggle();});
  setTimeout(function(){if(!open)toggle();},2000);
})();
