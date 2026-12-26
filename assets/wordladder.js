var $={night:"#2c0f30",deep:"#140619",dusk:"#4a1a3f",plum:"#6b2d4c",plumLow:"#4b1c3c",plumEdge:"#2d0f27",line:"#6b3553",glow:"#ffae1a",glowTop:"#ffc34d",glowLow:"#f58f1d",glowEdge:"#a84f10",glowInk:"#4a1a10",cream:"#ffe6d6",dim:"#c79bb0",label:"#ffe6d0",wood:"#8a4149",woodLow:"#33142a",woodLight:"#ffb59a",shadow:"#0a020e",stick:"#efc08a",stickLow:"#b97d4d",hidden:"#1f081c"},_=[{name:"red",hex:"#e5304c",mark:"circle"},{name:"blue",hex:"#3566f5",mark:"triangle"},{name:"yellow",hex:"#ffc929",mark:"square"},{name:"green",hex:"#6cc72f",mark:"diamond"},{name:"pink",hex:"#ff8cc0",mark:"star"},{name:"orange",hex:"#f5701a",mark:"cross"},{name:"purple",hex:"#9447f2",mark:"ring"},{name:"teal",hex:"#12b5a2",mark:"bar"},{name:"brown",hex:"#93583a",mark:"moon"},{name:"cream",hex:"#fbe9d6",mark:"drop"}];var Be={reach:230,perUnit:150,back:250,winCard:850};function q(s,e){let t=s[e];if(t===void 0)throw new RangeError(`No item ${e} in a list of ${s.length}`);return t}function J(s){return typeof s=="object"&&s!==null&&!Array.isArray(s)}function Oe(s){try{return JSON.parse(localStorage.getItem(s)??"null")}catch{return null}}function We(s,e){try{localStorage.setItem(s,e)}catch{}}function M(s,e){let t=document.getElementById(s);if(!(t instanceof e))throw new Error(`Missing element #${s}`);return t}function T(){return matchMedia("(prefers-reduced-motion: reduce)").matches}var Ms={undo:"M-3 -8L-10 -1L-3 6M-10 -1H4a6.5 6.5 0 010 13H-1",hint:"M-4 7H4M-2.5 11H2.5M-4 3c0-3.5-4-4.5-4-9a8 8 0 0116 0c0 4.500-4 5.500-4 9",menu:"M-8 -6H8M-8 0H8M-8 6H8",plus:"M0 -9V9M-9 0H9",restart:"M8 0a8 8 0 11-2.500 -5.800L9 -3M9 -9V-3H3",home:"M-9 0L0 -8L9 0M-6 -2V8H6V-2",back:"M4 -8L-4 0L4 8",check:"M-9 1L-3 7L9 -6",rotate:"M-8 0a8 8 0 0113 -6.200L8 -3M8 -9V-3H2M8 1a8 8 0 01-8 7",clear:"M-7 -7L7 7M7 -7L-7 7",wait:"M0 -9a9 9 0 100 18a9 9 0 000 -18M0 -5V0L4 2",next:"M-4 -8L4 0L-4 8"};function Ne(s){return`<svg class="icon" viewBox="-14 -14 28 28" aria-hidden="true"><path d="${Ms[s]}"/></svg>`}var w=null;function Z(){return'<input class="tick" type="checkbox" switch tabindex="-1" aria-hidden="true" autocomplete="off" />'}function O(s){"vibrate"in navigator&&navigator.vibrate(s),w&&(w.wanted=!0)}function Fe(){w&&(w.landing=[w.at[0],w.at[1]])}function zs(s,e,t){let a=performance.now();s.moves++;let[r,o,n]=s.at,d=Math.hypot(e-r,t-o)/Math.max(1,a-n);if(s.at=[e,t,a],s.landing){let[v,z]=s.landing;Math.hypot(e-v,t-z)>44?s.landing=null:d<.3&&(s.landing=null,s.wanted=!0)}s.wanted&&a-s.since>230&&a-s.last>45&&(s.wanted=!1,s.last=a,s.on=!s.on);let l=1500+60*Math.min(s.moves,300),{style:p}=s.input;p.translate="";let L=s.input.getBoundingClientRect();p.translate=`${e-(L.x+L.width/2)+(s.on?-l:l)}px`,p.pointerEvents="none"}var Ge=new MutationObserver(()=>{!w||w.input.isConnected||(w.input.classList.add("kept"),document.body.append(w.input))});function Ve(){if(Ge.disconnect(),!w)return;let{input:s}=w;w=null,s.style.translate=s.style.pointerEvents="",s.classList.contains("kept")&&s.remove()}function Ls(){let s=r=>{if(!r.isPrimary)return;Ve();let o=r.target;!(o instanceof HTMLInputElement)||!o.matches(".tick")||(O(8),w={input:o,since:performance.now(),on:o.checked,moves:0,wanted:!0,last:0,landing:null,at:[r.clientX,r.clientY,performance.now()]},Ge.observe(document.body,{childList:!0,subtree:!0}))},e=()=>{w&&w.moves>0&&(w.input.checked=!w.input.checked)},t=r=>{let o=r.targetTouches[0];w?.input===r.target&&o&&zs(w,o.clientX,o.clientY)},a=r=>{r.target===w?.input&&window.setTimeout(Ve,0)};document.addEventListener("pointerdown",s,!0),document.addEventListener("pointerup",e,!0),document.addEventListener("touchmove",t,{capture:!0,passive:!0}),document.addEventListener("touchend",a,!0),document.addEventListener("touchcancel",a,!0)}Ls();function H({id:s,label:e,icon:t,look:a="plain"}){let r=t?` aria-label="${e}"`:"";return`<button id="${s}" type="button" class="btn ${a}${t?" square":""}"${r}>${t?Ne(t):e}${Z()}</button>`}function ke(s,e){return`<button id="${s}" type="button" class="row" role="switch" aria-checked="false"><span>${e}</span><i class="switch"></i>${Z()}</button>`}function ve(s,e){s.setAttribute("aria-checked",String(e))}var re=null,ne=null,Ke=!1;function xe(s){Ke=s}function Ye(){if(Ke)return null;try{return re??=new AudioContext,re.state!=="running"&&re.resume(),re}catch{return null}}function k({from:s,to:e=s,length:t,loud:a=.1,wait:r=0,wave:o="sine"}){let n=Ye();if(!n)return;let d=n.currentTime+r,l=n.createOscillator(),p=n.createGain();l.type=o,l.frequency.setValueAtTime(s,d),l.frequency.exponentialRampToValueAtTime(e,d+t),p.gain.setValueAtTime(1e-4,d),p.gain.exponentialRampToValueAtTime(a,d+.006),p.gain.exponentialRampToValueAtTime(1e-4,d+t),l.connect(p).connect(n.destination),l.start(d),l.stop(d+t)}function De(s,e,t,a,r=0){let o=Ye();if(!o)return;if(!ne){ne=o.createBuffer(1,o.sampleRate,o.sampleRate);let L=ne.getChannelData(0);for(let v=0;v<L.length;v++)L[v]=Math.random()*2-1}let n=o.currentTime+r,d=o.createBufferSource(),l=o.createBiquadFilter(),p=o.createGain();d.buffer=ne,d.loop=!0,l.type="bandpass",l.Q.value=5,l.frequency.setValueAtTime(e,n),l.frequency.exponentialRampToValueAtTime(t,n+s),p.gain.setValueAtTime(1e-4,n),p.gain.linearRampToValueAtTime(a,n+.05),p.gain.setValueAtTime(a,n+s-.05),p.gain.linearRampToValueAtTime(1e-4,n+s),d.connect(l).connect(p).connect(o.destination),d.start(n),d.stop(n+s)}var ie=[523,587,659,784,880,1047,1175,1319,1568,1760],S={tick:()=>{k({from:420,to:300,length:.06,loud:.07,wave:"triangle"})},pick:()=>{k({from:1318,length:.16,loud:.05}),k({from:2790,length:.09,loud:.025})},drop:()=>{k({from:988,length:.12,loud:.045})},no:()=>{k({from:190,to:140,length:.12,loud:.12,wave:"triangle"})},pour:(s,e)=>{De(s,480+e*260,760+e*420,.32,.18)},cork:s=>{k({from:640,to:170,length:.09,loud:.2});let e=ie[Math.min(s,ie.length-1)]??523;[1,1.25,1.5].forEach((t,a)=>{k({from:e*t,length:.42,loud:.06,wait:.08+a*.06})})},place:()=>{k({from:320,to:130,length:.09,loud:.2}),k({from:900,to:500,length:.04,loud:.05,wave:"triangle"})},slide:(s=.16)=>{De(Math.max(s,.12),380,620,.16)},note:s=>{let e=ie[Math.min(s,ie.length-1)]??523;k({from:e,length:.22,loud:.07}),k({from:e*2,length:.12,loud:.02})},lose:()=>{k({from:392,to:330,length:.25,loud:.08}),k({from:262,to:196,length:.4,loud:.09,wait:.2})},mix:()=>{k({from:440,to:660,length:.32,loud:.07}),k({from:880,to:660,length:.32,loud:.05}),k({from:1320,length:.3,loud:.03,wait:.22})},unlock:()=>{k({from:1900,length:.05,loud:.06,wait:.12,wave:"triangle"}),k({from:760,to:210,length:.1,loud:.16,wait:.2}),k({from:1175,length:.35,loud:.05,wait:.26})},win:()=>{[523,659,784,1047,1319].forEach((s,e)=>{k({from:s,length:.7,loud:.075,wait:.1+e*.09}),k({from:s*2,length:.3,loud:.018,wait:.1+e*.09})})}};var $e=s=>typeof s=="number"&&Number.isInteger(s)&&s>=1;function Ue(s,e){let t=J(s)?s:{},a=Math.min($e(t.level)?t.level:1,e),r=Math.min(Math.max($e(t.max)?t.max:1,a),e),o=Array.isArray(t.won)?t.won.filter($e):[];o.includes(r)&&r<e&&(a===r&&(t.state??null)===null&&a++,r++);let n=Array.isArray(t.met)?t.met.filter(p=>typeof p=="string"):[],d=J(t.opts)?Object.fromEntries(Object.entries(t.opts).map(([p,L])=>[p,L===!0])):{},l=t.quiet===!0;return{...t,level:a,max:r,won:o,state:t.state??null,snd:!l,seen:t.seen===!0,quiet:l,met:n,opts:d}}function le(){return'<svg class="flame" viewBox="-16 -34 32 48" aria-hidden="true"><path fill="#ff7a22" d="M1-30C11-18 16-9 14 0 12 8 6 11 0 11S-13 7-13-2C-13-9-8-13-6-19-4-16-2-15-1-16 1-20 0-25 1-30z"/><path class="core" fill="#ffd257" d="M1-13C7-6 9-2 8 3 7 8 3 9 0 9S-7 7-7 2C-7-4-2-6 1-13z"/><path fill="#fff3cf" d="M1-3c3 3 3 5 3 7s-2 4-4 4-4-1-4-4 3-3 5-7z"/></svg>'}function Xe(s){return`<div id="${s}" class="match" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><i class="stick"></i><span class="fire">${le()}</span></div>`}function Qe(s,e){let t=s.style.getPropertyValue("--part");s.style.setProperty("--part",e.toFixed(3)),s.setAttribute("aria-valuenow",String(Math.round(e*100))),!(t===""||Number(t)>=e)&&(s.classList.remove("flare"),s.getBoundingClientRect(),s.classList.add("flare"))}var Me=["#ffd257","#ff9a3c","#ff7a22","#fff3cf"],de=class{canvas;pen;bits=[];last=0;running=!1;constructor(e){this.canvas=e,this.pen=e.getContext("2d")}burst(e){if(T())return;let{look:t="ember",speed:a=220,life:r=.8,size:o=8,gravity:n=220}=e,{aim:d=-Math.PI/2,spread:l=Math.PI*2}=e;for(let p=0;p<e.count;p++){let L=d+(Math.random()-.5)*l,v=a*(.35+Math.random()*.65);this.bits.push({x:e.x,y:e.y,vx:Math.cos(L)*v,vy:Math.sin(L)*v,turn:Math.random()*6,spin:(Math.random()-.5)*16,age:0,life:r*(.6+Math.random()*.4),size:o*(.55+Math.random()*.45),gravity:n,color:e.colors[p%e.colors.length]??"#ffffff",look:t})}this.running||(this.running=!0,this.last=performance.now(),requestAnimationFrame(this.step))}celebrate(){let e=Math.min(1150,innerHeight*1.35),t={y:innerHeight+10,look:"match",speed:e,life:2.2,size:30,gravity:900,colors:["#fff"]};this.burst({...t,x:0,count:14,aim:-1.15,spread:.6}),this.burst({...t,x:innerWidth,count:14,aim:-1.99,spread:.6}),this.burst({x:innerWidth/2,y:innerHeight*.42,count:34,colors:Me,speed:420,life:1.3,size:9})}step=e=>{let{pen:t,canvas:a}=this;if(!t)return;let r=Math.min((e-this.last)/1e3,.05);this.last=e;let o=Math.min(devicePixelRatio,2),n=Math.round(innerWidth*o),d=Math.round(innerHeight*o);(a.width!==n||a.height!==d)&&(a.width=n,a.height=d),t.setTransform(1,0,0,1,0,0),t.clearRect(0,0,n,d),this.bits=this.bits.filter(l=>(l.age+=r)<l.life);for(let l of this.bits){let p=Math.exp(-r*(l.gravity>400?.8:2.4));l.vx*=p,l.vy=l.vy*p+l.gravity*r,l.x+=l.vx*r,l.y+=l.vy*r,l.turn+=l.spin*r,this.draw(t,l,o)}this.running=this.bits.length>0,this.running&&requestAnimationFrame(this.step)};draw(e,t,a){let r=1-t.age/t.life;if(e.globalAlpha=Math.min(1,r*2.2),e.setTransform(a,0,0,a,t.x*a,t.y*a),t.look==="match"){let n=t.size/26;e.rotate(t.turn),e.scale(n,n),e.fillStyle="#efc08a",e.beginPath(),e.roundRect(-13,-1.8,22,3.6,1.5),e.fill(),e.fillStyle="#f0453f",e.beginPath(),e.ellipse(9,0,4,3.4,0,0,7),e.fill();return}let o=t.size/2*(.4+.6*Math.min(1,r*1.6));if(e.fillStyle=t.color,t.look==="ember"){let n=e.globalAlpha;e.globalAlpha=n*.28,e.beginPath(),e.arc(0,0,o*1.9,0,7),e.fill(),e.globalAlpha=n}e.beginPath(),e.arc(0,0,o,0,7),e.fill()}};function js(s){return s.detail===0&&!(s.target instanceof HTMLInputElement)}function _e(s,e,t){let a=r=>{let o=r.target instanceof Element?r.target.closest(e):null;o&&s.contains(o)&&!o.matches(":disabled")&&t(o)};s.addEventListener("pointerdown",r=>{r.button===0&&a(r)}),s.addEventListener("click",r=>{js(r)&&a(r)})}function ce(s){let e=null;document.addEventListener("pointerdown",t=>{let a=t.target instanceof Element?t.target.closest(s):null;if(!a||a.matches(":disabled"))return;e?.();let r=performance.now();a.classList.add("pressed"),e=()=>{e=null,setTimeout(()=>{a.classList.remove("pressed")},Math.max(0,130-(performance.now()-r)))}});for(let t of["pointerup","pointercancel"])document.addEventListener(t,()=>e?.())}var Je=["Solved!","Lovely!","Well done!","Bright!","Perfect!"],Ts=5,Es=200,ze=window.parent!==window;function Hs(s){let e=s.tools.map(t=>H({id:`t-${t.id}`,label:t.label,icon:t.icon,look:t.main?"main":"plain"}));return`
  <main>
    <header>
      ${H({id:"home",label:"All games",icon:"home",look:"bare"})}
      ${Xe("match")}
      <h1 id="lvl"></h1>
      <div id="sub"></div>
    </header>
    <div id="stage"></div>
    <p id="msg" role="status"></p>
    <footer>${e.join("")}${H({id:"more",label:"Options",icon:"menu"})}</footer>
  </main>
  <canvas id="sparks" aria-hidden="true"></canvas>
  <div id="options" class="veil" role="dialog" aria-label="Options" hidden><div class="card" tabindex="-1">
    <h2>${s.title}</h2>
    <div class="levels">
      ${H({id:"prev",label:"Previous level",icon:"back"})}
      <button id="pick" type="button" aria-label="Choose a level"></button>
      ${H({id:"fwd",label:"Next level",icon:"next"})}
    </div>
    ${ke("snd","Sound")}
    ${(s.options??[]).map(t=>ke(`o-${t.id}`,t.label)).join("")}
    <div class="pair">
      ${H({id:"restart",label:"Restart"})}
      ${H({id:"help",label:"Rules"})}
    </div>
    <div class="pair one">${H({id:"close",label:"Play",look:"main"})}</div>
  </div></div>
  <div id="levels" class="veil" role="dialog" aria-label="Levels" hidden><div class="card" tabindex="-1">
    <h2>Levels</h2>
    <div id="grid"></div>
    ${H({id:"back",label:"Back",look:"main"})}
    ${H({id:"skip",label:"Skip this level"})}
  </div></div>
  <div id="learn" class="veil" role="dialog" aria-label="Rules" hidden><div class="card" tabindex="-1">
    <div id="lesson-art"></div>
    <section class="lesson"><h2 id="rule"></h2><p id="about"></p></section>
    ${H({id:"got",label:"Got it",look:"main"})}
  </div></div>
  <div id="win" class="veil" role="dialog" aria-label="Level finished" hidden><div class="card" tabindex="-1">
    <h2 id="cheer"></h2>
    <p id="moves"></p>
    ${H({id:"next",label:"Next level",look:"main"})}
  </div></div>
  <div id="lose" class="veil" role="dialog" aria-label="Try again" hidden><div class="card" tabindex="-1">
    <section class="lesson"><h2 id="lost"></h2><p id="reason"></p></section>
    ${H({id:"again",label:"Try again",look:"main"})}
  </div></div>`}var W=s=>M(s,HTMLButtonElement),pe=class s{stage;sparks;rules;data;done=!1;opened=0;card=0;lessons=[];constructor(e){this.rules=e,document.documentElement.classList.toggle("inside",ze),document.body.innerHTML=Hs(e),this.stage=M("stage",HTMLElement),this.sparks=new de(M("sparks",HTMLCanvasElement)),this.data=Ue(Oe(`arcade-${e.id}`),e.levels.count),xe(this.data.quiet),this.connect()}static async open(e){let t=null,a=e(()=>{if(!t)throw new Error("The frame is not ready yet");return t});return t=new s(a),await Promise.race([Promise.all([document.fonts.load("900 20px Nunito"),document.fonts.load("800 20px Nunito")]),new Promise(r=>setTimeout(r,2500))]),await t.begin(),t}get level(){return this.data.level}get over(){return this.done}option(e){return this.data.opts[e]===!0}save(e){this.done||(this.data.state=e,this.store())}say(e){M("msg",HTMLElement).textContent=e}sub(e){M("sub",HTMLElement).textContent=e}tool(e){return W(`t-${e}`)}progress(e){Qe(M("match",HTMLElement),.04+.96*Math.min(1,Math.max(0,e)))}praise(e,t){if(T())return;let a=e.getBoundingClientRect(),r=document.createElement("span");r.className="word",r.textContent=t,r.style.left=`${Math.min(Math.max(a.x+a.width/2,70),innerWidth-70)}px`,r.style.top=`${Math.max(a.y-34,8)}px`,r.addEventListener("animationend",()=>{r.remove()}),document.body.append(r)}win(e=""){if(this.done)return;let{data:t,rules:a}=this;this.done=!0,t.won.includes(t.level)||t.won.push(t.level),t.max=Math.min(a.levels.count,Math.max(t.max,t.level+1)),t.state=null,this.store(),this.progress(1);let r=t.level>=a.levels.count;M("cheer",HTMLElement).textContent=q(Je,t.level%Je.length),M("moves",HTMLElement).textContent=r?"That was the last level.":e,W("next").firstChild?.replaceWith(r?"Choose a level":"Next level"),S.win(),O(40),this.sparks.celebrate(),this.reveal("win",Be.winCard)}lose(e,t){this.done||(this.done=!0,this.data.state=null,this.store(),M("lost",HTMLElement).textContent=e,M("reason",HTMLElement).textContent=t,S.lose(),this.reveal("lose",600))}reveal(e,t){this.card=window.setTimeout(()=>{this.show(e,!0)},T()?0:t)}show(e,t=!1){for(let a of document.querySelectorAll(".veil"))a.hidden=a.id!==e;e!==null&&t&&document.querySelector(`#${e} .card`)?.focus({preventScroll:!0})}store(){We(`arcade-${this.rules.id}`,JSON.stringify(this.data)),ze&&window.parent.postMessage({arcade:"progress",id:this.rules.id,save:this.data},"*")}async go(e,t=null){let{levels:a}=this.rules,r=++this.opened;window.clearTimeout(this.card),this.show(null),!(!a.ready(e)&&(this.done=!0,this.say("Making the level..."),await a.prepare(e),r!==this.opened))&&(this.done=!1,this.data.level=e,this.data.state=t,M("lvl",HTMLElement).textContent=W("pick").textContent=`Level ${e}`,this.say(""),this.sub(""),this.progress(0),this.rules.start(e,t),this.store(),this.words(),this.teach(this.rules.lessons.filter(o=>o.from<=e&&!this.data.met.includes(o.id))),e<a.count&&a.prepare(e+1))}async begin(){let{data:e,rules:t}=this;e.seen&&!e.met.length&&(e.met=t.lessons.filter(a=>a.from<=e.max).map(a=>a.id));for(let a of t.options??[])a.change(this.option(a.id));try{await this.go(e.level,e.state)}catch(a){console.warn("saved game dropped",a),await this.go(e.level)}new ResizeObserver(()=>{this.stage.clientWidth>50&&this.stage.clientHeight>50&&t.resize()}).observe(this.stage),Object.assign(window,{matchbox:{levels:t.levels.count,ready:a=>t.levels.ready(a),level:()=>e.level,over:()=>this.done,solve:()=>t.solve(),go:async(a,r=null)=>{e.max=Math.max(e.max,a),e.met=t.lessons.map(o=>o.id),await this.go(a,r)}}}),document.documentElement.classList.add("ready")}teach(e){this.lessons=e;let[t]=e;if(!t){this.show(null);return}M("lesson-art",HTMLElement).innerHTML=t.art??"",M("rule",HTMLElement).textContent=t.title,M("about",HTMLElement).textContent=t.text,this.show("learn",!0)}words(){let{data:e,rules:t}=this;W("prev").disabled=e.level<2,W("fwd").disabled=e.level>=e.max,W("skip").hidden=e.max>=t.levels.count,ve(W("snd"),!e.quiet);for(let a of t.options??[])ve(W(`o-${a.id}`),this.option(a.id))}grid(){let{data:e,rules:t}=this,a=Math.max(0,e.max-Es);M("grid",HTMLElement).innerHTML=Array.from({length:Math.min(t.levels.count,e.max+Ts)-a},(r,o)=>{let d=a+o+1,l=e.won.includes(d)?" won":"",p=d===e.level?' aria-current="true"':"";return`<button type="button" class="btn${l}" data-n="${d}"${d>e.max?" disabled":""}${p}>${d}</button>`}).join(""),this.show("levels",!0),document.querySelector("#grid [aria-current]")?.scrollIntoView({block:"center"})}connect(){let{data:e,rules:t}=this,a=(o,n)=>{W(o).addEventListener("click",()=>{S.tick(),O(6),n()})},r=()=>{this.show(null)};ce(".btn"),a("home",()=>{this.store(),ze?window.parent.postMessage({arcade:"home"},"*"):location.href="../index.html"});for(let o of t.tools)a(`t-${o.id}`,()=>{this.done||o.act()});a("more",()=>{this.words(),this.show("options",!0)}),a("close",r),a("prev",()=>{this.go(e.level-1),this.show("options")}),a("fwd",()=>{this.go(e.level+1),this.show("options")}),a("restart",()=>{this.go(e.level)}),a("help",()=>{this.teach(t.lessons.filter(o=>o.from<=e.level))}),a("pick",()=>{this.grid()}),a("back",r),a("skip",()=>{e.max=Math.min(t.levels.count,e.max+1),this.go(e.max)}),M("grid",HTMLElement).addEventListener("click",o=>{let n=o.target instanceof Element?o.target.closest("[data-n]")?.dataset.n:void 0;n!==void 0&&this.go(Number(n))}),a("got",()=>{let[o,...n]=this.lessons;o&&!e.met.includes(o.id)&&e.met.push(o.id),e.seen=!0,this.store(),this.teach(n)}),a("next",()=>{e.level>=t.levels.count?this.grid():this.go(e.level+1)}),a("again",()=>{this.go(e.level)}),a("snd",()=>{e.quiet=!e.quiet,e.snd=!e.quiet,xe(e.quiet),this.store(),this.words()});for(let o of t.options??[])a(`o-${o.id}`,()=>{e.opts[o.id]=!this.option(o.id),this.store(),this.words(),o.change(this.option(o.id))});for(let o of["options","levels"])M(o,HTMLElement).addEventListener("click",n=>{n.target instanceof Element&&n.target.id===o&&r()});addEventListener("keydown",o=>{o.key==="Escape"&&document.querySelector("#options:not([hidden]), #levels:not([hidden])")&&r()})}};var ue=class{list;constructor(e){this.list=e}get count(){return this.list.length}ready(){return!0}prepare(){return Promise.resolve()}get(e){return q(this.list,e-1)}};function me({label:s,look:e="",data:t={},art:a="",style:r=""}){let o=Object.entries(t).map(([n,d])=>` data-${n}="${d}"`);return`<button type="button" class="piece ${e}" aria-label="${s}" style="${r}"${o.join("")}>${a}${Z()}</button>`}var Ze="cubic-bezier(0.3, 1.7, 0.5, 1)";function he(s,e,t,a={}){T()||(s instanceof SVGElement&&!(s instanceof SVGSVGElement)&&(s.style.transformBox="fill-box",s.style.transformOrigin="50% 50%"),s.animate(e,{duration:t,...a}))}function Y(s,e=1.18){he(s,[{scale:1},{scale:e,offset:.3,easing:Ze},{scale:1}],420)}function es(s,e=6){let t=[0,-e,e*.8,-e*.5,e*.25,0];he(s,t.map(a=>({translate:`${a}px 0`})),300)}function ge(s){he(s,[{scale:"1.1 0.86"},{scale:"0.95 1.07",offset:.4},{scale:"1 1"}],340)}function ss(s,e=36){let t=[...s],a=Math.min(45,320/Math.max(t.length,1));t.forEach((r,o)=>{he(r,[{translate:`0 ${-e}px`,scale:.8,opacity:0},{opacity:1,offset:.4},{translate:"0 0",scale:1,opacity:1}],380,{delay:o*a,fill:"backwards",easing:Ze})})}var I={pick:s=>{Y(s,1.08),S.pick(),O(8)},over:()=>{Fe()},drop:()=>{S.drop()},place:s=>{ge(s),S.place(),O(12)},refuse:s=>{es(s),S.no(),O(20)},finish:(s,e,t,a)=>{if(Y(s,1.16),S.cork(e),O(30),T())return;let r=s.getBoundingClientRect();t.burst({x:r.x+r.width/2,y:r.y+r.height/2,count:16,colors:a,speed:260})}};var ts=_[0].hex;function as(){let s=e=>`<path d="${e}" fill="none" stroke="${$.stickLow}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${e}" fill="none" stroke="${$.stick}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;return`<svg viewBox="0 0 40 64" aria-hidden="true">
    ${s("M19 46L13 61M21 46L28 61")}
    ${s("M19 30L7 37L5 30M21 30L33 24L35 14")}
    <rect x="15.5" y="20" width="9" height="29" rx="4" fill="${$.stick}"/><rect x="21" y="20" width="3.5" height="29" rx="1.7" fill="${$.stickLow}"/>
    <ellipse cx="20" cy="17" rx="11.5" ry="12.5" fill="${ts}"/><ellipse cx="15.5" cy="12" rx="3.6" ry="2.6" fill="#fff" opacity="0.45" transform="rotate(-35 15.5 12)"/>
    <circle cx="16" cy="18" r="2" fill="${$.glowInk}"/><circle cx="25" cy="18" r="2" fill="${$.glowInk}"/><path d="M17 23q3.500 3 7 0" fill="none" stroke="${$.glowInk}" stroke-width="2" stroke-linecap="round"/>
  </svg><span class="wl-fire">${le()}</span>`}function je(){return`<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 2C5 3 3 12 4 18c1 5 5 8 10 8s9-3 10-8c1-6-1-15-10-16z" fill="${$.stickLow}"/><path d="M6 9q8-4 16 0M4.5 15q9.500-4 19 0M5.500 21q8.500-3.500 17 0" fill="none" stroke="${$.stick}" stroke-width="3" stroke-linecap="round"/><ellipse cx="14" cy="21" rx="3.500" ry="3" fill="${$.woodLow}"/></svg>`}var Le=(s,e,t,a=!1)=>`<rect x="${s}" y="${e}" width="38" height="40" rx="9" fill="${a?$.glowLow:$.stickLow}"/><rect x="${s}" y="${e}" width="38" height="35" rx="9" fill="${a?$.glowTop:$.label}"/><text x="${s+19}" y="${e+27}" text-anchor="middle" font-size="27" font-weight="900" fill="${$.glowInk}">${t}</text>`;function os(){let s=e=>`<rect x="44" y="${e}" width="172" height="8" rx="4" fill="${$.wood}"/>`;return`<svg viewBox="0 0 260 124" aria-hidden="true"><path d="M52 2L40 122M208 2L220 122" stroke="${$.wood}" stroke-width="10" stroke-linecap="round"/>
    ${s(52)}${s(108)}
    ${["B","A","T"].map((e,t)=>Le(68+t*42,68,e)).join("")}
    ${["C","A","T"].map((e,t)=>Le(68+t*42,12,e,t===0)).join("")}
  </svg>`}function rs(){return`<svg viewBox="0 0 260 90" aria-hidden="true"><g transform="translate(20 14) scale(2.200)">${je().replace(/<\/?svg[^>]*>/g,"")}</g>
    ${["W","I","G"].map((s,e)=>Le(106+e*42,24,s)).join("")}
    <path d="M100 68L232 20" stroke="${ts}" stroke-width="8" stroke-linecap="round"/></svg>`}var Ss=`
rat cat
pig pen
hat cap
bus van
run jog
dark dawn
farm barn
hand ring
nice rude
cave home
rock sand
jam pot
camp fire
golf hole hold
shark shore
stone sword
floor broom
dirt worm
game ball gale
water river
cold heat
king jack
soup bowl
grass plant
tall tiny
milk cake make
flour bread
spark stove stare store
crane truck crank
hope wish
coast beach
lock door
hand foot
cold warm ward worm
boat sail
bird nest best
jump rope
noon dusk
fish hook
wood nail fail wool
seed tree
swim pool
road path
ship dock sock
rain snow
grain bread breed
black white
write story shore stone
pine tree
train truck tract
beach shell
small giant`,ee=Ss.trim().split(`
`).map(s=>{let[e="",t="",...a]=s.split(" ");return{first:e,target:t,nests:a}});var ns=`
ace act add ado ads age ago aid aim air ale all amp and ant any ape apt arc are ark arm art ash ask ate awe axe aye bad bag ban bar bat bay bed bee
beg bet bid big bin bit boa bob bog boo bop bow box boy bra bud bug bun bus but buy bye cab cad cam can cap car cat chi cod con cop cot cow cry cub
cue cup cut dab dad dam day dew did die dig dim din dip doe dog dos dot dry dub due dug duo dye ear eat eel egg ego elf elk elm end era err eve eye
fad fan far fat fed fee few fig fin fir fit fix flu fly foe fog for fox fro fry fun fur gag gal gap gas gee gel gem get gig gin god goo got gum gun
gut guy gym had ham has hat hay hem hen her hes hey hid him hip his hit hoe hog hop hot how hub hue hug huh hum hut ice icy ifs ill imp ink inn ins
ion ire its ivy jab jam jar jaw jay jet job jog joy jug key kid kin kit lab lad lag lap law lax lay led lee leg let lid lie lip lit log lot low mad
man map mas mat may men met mix mob mod mom moo mop mud mug mum nag nap nay net new nil nip nod non nor not now nun nut oak odd ode off oil old one
opt ore our out ova owe owl own pad pal pan pap par pas pat paw pay pea peg pen pep per pet pew pie pig pin pit ply pod pop pot pro pub pun pup put
rag ram ran rap rat raw ray red rev rib rid rig rim rip rob rod roe rot row rub rue rug rum run rye sac sad sag sap sat saw say sea see set sew she
shy sic sin sip sir sit six ski sky sly sob son sow spa spy sub sue sum sun sup tab tag tan tap tar tax tea tee ten the thy tie tin tip toe ton too
top tot tow toy try tub tug two ugh ups urn use van vat vet via vie vow wan war was wax way web wed wee wet who why wig win wit woe won woo wow yen
yes yet you zip zoo able aces ache acid acne acre acts adds afar aged ages aide aids aims airs airy akin alas ally also alto amen amid amps anew anon
ants apes apex arch arcs area aria arid arms army arts asks atom aunt aura auto avid away axes axis axle babe baby back bags bail bait bake bald bale
ball balm band bang bank bans barb bard bare bark barn bars base bash bass bath bats bays bead beak beam bean bear beat beds beef been beer bees begs
bell belt bend bent best beta bets bias bids bike bile bill bind bins bird bite bits bled blew bloc blog blow blue blur boar boat body boil bold bolt
bomb bond bone bony book boom boon boot bore born boss both bout bowl bows boys brag bran bras brat bray bred brew brow buck buds buff bugs bulb bulk
bull bump bums bunk buns burn burr bury bush bust busy buys buzz byte cabs cage cake calf call calm came camp cane cans cant cape caps card care carp
cars cart case cash cast cats cave cell cent chap char chat chef chew chic chin chip chop chow cite city clad clam clan clap claw clay clip clot club
clue coal coat code coil coin coke cold colt coma comb come cone cons cook cool coop cope cops copy cord core cork corn cost cosy coup cove cows cozy
crab crew crib crop crow cube cubs cues cuff cult cups curb cure curl curt cute cuts dads daft dame damp dams dank dare dark darn dart dash data date
dawn days dead deaf deal dean dear debt deck deed deem deep deer defy deli dent deny desk dial dice died dies diet digs dime dine dips dire dirt disc
dish disk dive dock does dogs dole doll dome done dons doom door dope dose dots dove down drag draw drew drip drop drug drum dual duck duct dude duel
dues duet duff duke dull duly dumb dump dune dung dunk dusk dust duty dyed dyes each earl earn ears ease east easy eats echo eddy edge edgy edit eels
eggs else emit ends envy epic eras even ever evil exam exit eyed eyes face fact fade fail fair fake fall fame fang fans fare farm fast fate fats fear
feat feds feed feel fees feet fell felt fend fern feud figs file fill film find fine fins fire firm fish fist fits five flag flap flat flaw flea fled
flee flew flex flip flop flow flux foam foes foil fold folk fond font food fool foot ford fore fork form fort foul four fray free fret frog from fuel
full fund fury fuse fuss gain gala gale gall gals game gang gaps gasp gate gave gaze gear gems gene gent germ gets gift gigs gill girl gist give glad
glee glen glow glue goal goat gods goes gold golf gone gong good gore gosh gown grab gram gray grew grey grid grim grin grip grit grow gulf gums guns
guru guts guys gyms hack hail hair hale half hall halo halt hand hang hard hare harm harp hart hash hate hats haul have hawk hays haze head heal heap
hear heat heed heel heir held helm help hemp hens herb herd here hero hers hide high hike hill hind hint hips hire hits hive hoax hogs hold hole holy
home hone hood hook hoop hope hops horn hose host hour howl hubs huge hugs hulk hull hump hung hunt hurt hush huts hymn iced icon idea idle idol inch
info into ions iris iron isle itch item jack jade jail jams jars jaws jays jazz jerk jets jobs join joke joys judo jump junk jury just keel keen keep
kept keys kick kids kill kind king kink kiss kite kits kiwi knee knew knit knot know labs lace lack lacy lads lady laid lair lake lamb lame lamp land
lane laps lash last late lava lawn laws lays lazy lead leaf leak lean leap left legs lend lens lent less lest lets levy liar lice lick lied lies lieu
life lift like lily limb lime limp line link lion lips list live load loaf loan lobe lock loft logo logs lone long look loom loop loot lord lore lose
loss lost lots loud love lows luck lump lung lure lush mace made maid mail main make male mall malt mama mane mans many maps mare mark mars mart mash
mask mass mast mate math mats matt maze meal mean meat meek meet melt memo mend menu meow mere mesh mess mice mike mild mile milk mill mind mine mink
mint miss mist mitt moan mobs mock mode mold mole moms monk mood moon moor moot more moss most moth move much mugs mule mums muse musk must mute myth
nail name nana navy near neat neck need neon nest nets news newt next nice nick nigh nine node nods none nook noon norm nose note noun nova null numb
nuns nuts oaks oath obey odds odor offs oils oily okay once ones only onto opal open opus oral ouch ours outs oval oven over owed owes owls owns pace
pack pact pads page paid pain pair pale palm pals pans pant papa park part pass past path pats pave paws pays peak pear peas peat peck peek peel peep
peer pens perk pest pets pick pier pies pigs pike pile pill pine pink pins pint pipe pits pity plan play plea plot plow ploy plug plum plus pods poem
poet poke pole poll polo pond pony pool poor pope pops pore pork port pose post pots pour pray prey prod prom prop pros puck puff puke pull pulp puma
pump punk punt pups pure push puts putt quay quit quiz race rack raft rage rags raid rail rain rake ramp rams rang rank rant rare rash rate rats rave
rays read real reap rear redo reds reed reef reel rein rely rent rest ribs rice rich ride rife rift rigs rims ring rink riot ripe rips rise risk rite
road roam roar robe rock rode rods role roll roof room root rope rose rosy rows rubs ruby rude rugs ruin rule rung runs ruse rush rust sack safe saga
sage said sail sake sale salt same sand sane sang sank sash save says scan scar scum seal seam seas seat sect seed seek seem seen sees self sell send
sent sets sewn sham shed shes shin ship shoe shop shot show shun shut sick side sigh sign silk sing sink sins sire site sits size skid skim skin skip
skis skit slab slam slap slay sled slew slid slim slip slit slot slow slug slum slur smug snag snap snow soak soap soar sobs sock soda sofa soft soil
sold sole solo some song sons soon sore sort soul soup sour span spat sped spin spit spot spun spur stab stag star stay stem step stew stir stop stud
stun subs such sued suit sums sung sunk suns sure surf swam swan swap swat sway swim tabs tack taco tags tail take tale talk tall tame tang tank tape
taps tart task taxi team tear teas teen tees tell tend tens tent term test text than that thaw thee them then they thin this thou thug thus tick tide
tidy tied tier ties tile till tilt time ting tint tiny tips tire toad toes told toll tomb tome tone tong tons took tool tops tore torn toss tote tour
tout town toys trap tray tree trek trim trio trip trot true tsar tube tuck tuna tune turf turn twin type tyre ugly undo unit unto upon urge used user
uses vain vans vary vase vast veil vein vent verb very vest veto vets vice view vile vine visa void volt vote vows wade wage wait wake walk wall wand
want ward warm warn warp wars wary wash wasp watt wave wavy ways weak wear weed week weep weld well went wept were west what when whew whim whip whoa
whom wick wide wife wigs wild will wilt wind wine wing wink wins wipe wire wise wish with wits woes woke wolf womb wont wood wool word wore work worm
worn wrap writ yard yarn year yell yelp yoga your zack zeal zero zest zinc zone zoom abbey abbot abide abort about above abuse abyss aches acids acres
acted actor acute adapt added adept admit adobe adopt adore adult after again agent agile aging agony agree ahead aided aides aimed aired aisle alarm
album alert algae alias alien align alike alive alley allow alloy alone along aloud alpha altar alter amaze amber amend among ample angel anger angle
angry angst ankle annex annoy apart apple apply apron arbor areas arena argue arise armed armor aroma arose array arrow arson ashes aside asked aspen
asset atlas atoms attic audio audit aunts avail avoid await awake award aware awful awoke azure babes backs bacon badge badly bagel baggy baked baker
bands bangs banjo banks barge baron based bases basic basil basin basis batch bathe baths baton beach beads beams beans beard bears beast beats beech
beers began begin begun beige being bells belly below belts bench bends berry berth bible bigot bikes bills binds bingo birch birds birth bison bites
black blade blame bland blank blast blaze bleak bleed blend bless blind blink bliss blitz block blogs blond blood bloom blown blows blues bluff blunt
blush board boast boats bogus boils bolts bombs bonds bones bonus books boost booth boots booty booze bored borne bound bouts bowed bowel bowls boxed
boxer boxes brace braid brain brake brand brass brave bravo brawl bread break breed bribe brick bride brief bring brink brisk broad broke brood brook
broom broth brown brows brush brute bucks buddy budge buggy build built bulbs bulge bulky bulls bully bumps bumpy bunch bundy bunny burns burnt burst
buses busts butts buyer bytes cabin cable cache cadet cages cakes calls camel cameo camps canal candy canoe canon carat cards cared cares cargo carol
carry carts carve cases caste casts catch cater cause caves cease cedar cello cells cents chain chair chalk champ chant chaos charm chart chase chats
cheap cheat check cheek cheer chefs chess chest chick chief child chili chill china chips choir choke chops chord chore chose chuck chunk chute cider
cigar circa cited cites civic civil claim clamp clans clash class claws clean clear clerk click cliff climb cling clips cloak clock clone close cloth
cloud clout clown clubs clues coach coast coats cobra cocky cocoa coded codes coils coins colon color colts combs comes comet comic comma cones cooks
coral cords cores corny corps costs couch cough could count court cover crabs crack craft crane crank crash crate crave crawl craze crazy cream creed
creek creep crept crest crews cried cries crime crisp crook crops cross crowd crown crows crude cruel crush crust cubes cubic cuffs cults cured cures
curls curly curry curse curve cycle daddy daily dairy daisy dance dandy dared dares darts dated dates deals dealt death debit debts debut decay decks
deeds defer deity delay delta demon denim dense depot depth desks deter devil diary diets digit diner dirty disco discs disks ditch ditto diver dives
dizzy docks dodge dogma doing dolls dolly donor doors doses doubt dough downs dozen draft drags drain drama drank drawn draws dread dream dress dried
drier dries drift drill drink drive drone drops drove drown drugs drums drunk dryer ducks dudes dukes dummy dumps dunes dunno dusty dwarf dwell dying
eager eagle early earns earth eased eaten eater ebony edged edges edits eerie eight elbow elder elect elite elves email empty enact ended enemy enjoy
enter entry envoy epoch equal equip erase erect error essay ether ethic ethos evade event every evils evoke exact exams excel exert exile exist exits
expel extra fable faced faces facet facts faded fades fails faint fairs fairy faith faked fakes falls false famed fancy farce fares farms fatal fated
fates fault fauna favor fears feast feats feeds feels felon fence ferry fetch fever fewer fiber fibre field fiery fifth fifty fight filed files fills
filly films filth final finch finds fined finer fines fired fires firms first fishy fists fixed fixes flags flair flake flame flank flaps flare flash
flask flats flaws fleet flesh flick flies fling flint flips flirt float flock flood floor flops flora floss flour flown flows fluff fluid flung flush
flute flyer focal focus foggy folds folks folly fonts foods fools force forge forks forms forte forth forts forty forum fouls found fours foxes frail
frame frank fraud freak freed frees fresh fried fries frogs front frost frown froze fruit fudge fuels fully fumes funds fungi funny furry fused fuzzy
gains gamer games gamma gangs gases gated gates gauge gears geese genes genie genre gents genus germs ghost giant giddy gifts gimme girls given gives
gland glare glass glaze glide globe gloom glory gloss glove glued gnome goals goats godly going gonna goods goofy goons goose gorge gowns grabs grace
grade graft grain grams grand grant grape graph grasp grass grate grave gravy great greed green greet grief grill grind grips groin groom gross group
grove grown grows grunt guard guess guest guide guild guilt guise gusts habit hacks hairs hairy halls hands handy hangs happy hardy harms harry harsh
haste hasty hatch hated hates haunt haven havoc hawks hazel heads heals heaps heard hears heart heath heats heavy hedge heels hefty heirs hello helps
hence herbs herds hides highs hikes hills hilly hinge hints hired hires hitch hoard hobby holds holes holly homes honey honor hooks hoops hoped hopes
horde horns horse hosts hotel hound hours house hover human humid humor hunts hurry hurts husky hymns icing icons ideal ideas idiot idols image imply
incur index infer inlet inner input inter irons irony isles issue itchy items ivory jacks jails jeans jelly jerks jewel joins joint joked joker jokes
jolly judge juice juicy jumbo jumps junta kayak keeps kicks kills kilos kinda kinds kings kinks kitty knack kneel knees knife knock knots known knows
kudos kylie label labor laced lacks laden lager lakes lambs lamps lance lands lanes lapse large laser lasts latch later latex laugh lawns layer leach
leads leafs leafy leaks leans leaps learn lease leash least leave ledge leech legal lemon lends level lever liars libel lifts light liked likes limbo
limbs limit lined linen liner lines links lions lists liter litre lived liver lives loads loans lobby local locks lodge lofty logic looks looms loops
loose lords lorry loser loses lotus lousy loved lover loves lower lowly loyal lucid lucky lumps lunar lunch lungs lured lying lymph lyric macho madam
madly magic maids mails mains maize major maker makes males malls mamma mango mania manic manly manor maple march maria marks marry marsh masks mason
match mates matte maxim maybe mayor meals means meant meats medal media meets melon melts menus mercy merge merit merry messy metal meter metre metro
midst might miles milky mills mimic minds mined miner mines minor minus misty mixed mixer mixes model modes moist money monks month moods moody moons
moors moose moral motel moths motif motor motto mould mound mount mourn mouse mouth moved mover moves movie mucus muddy mummy mural music muted myths
nails naive naked named names nasal nasty naval necks needs needy nerve nests never newer newly nicer niche niece nifty night ninth noble nodes noise
noisy norms north noses notch noted notes nouns novel nudge nurse nutty nylon oasis obese occur ocean oddly offer often older olive omega onion onset
opens opera opium opted optic orbit order organ other otter ought ounce outer ovens overs overt owing owned owner oxide ozone paced paces packs paddy
pagan pages pains paint pairs palms panda panel panic pants papal paper parks parts party pasta paste patch paths patio patty pause paved payer peace
peach peaks pearl pears pedal peers penal pence penny perch peril perks pests peter petty phase phone phony photo piano picks picky piece piers piled
piles pills pilot pinch pines pints pious pipes pitch pivot pixie pizza place plaid plain plane plank plans plant plate plays plaza plead pleas plots
plugs plume plump plush poems poets point poked poker polar poles polio polka polls ponds pools poppy porch pores ports posed poses posts pouch pound
pours power prank press price pride prime print prior prism privy prize probe prone proof props prose proud prove proxy psalm psych pulls pulse pumps
punch pupil puppy purge purse quake queen query quest queue quick quiet quilt quite quits quota quote rabbi raced racer races racks radar radio raids
rails rains rainy raise rally ramps ranch range ranks rapid rated rates ratio raven razor reach react reads ready realm rebel recap reefs refer regal
reign reins relax relay relic renew rents repay repel reply reset resin rests reuse rhino rhyme rider rides ridge rifle right rigid rings rinse riots
risen rises risks risky rites rival river roach roads roast robes robin robot rocks rocky rodeo rogue roles rolls roman roofs rooms roots ropes roses
rotor rouge rough round route rowdy royal rugby ruins ruled ruler rules rumor rural rusty saber sacks sadly safer sails saint salad sales sally salon
salts salty sands sandy sassy satin sauce sauna saved saver saves savvy scale scalp scans scare scarf scars scary scene scent scoop scope score scout
scrap screw scrub seals seams sears seats sedan seeds seeks seems seize sells sends sense serum serve seven sever sewer shack shade shady shaft shake
shaky shall shame shape share shark sharp shave shawl shear sheds sheen sheep sheer sheet shelf shell shift shine shiny ships shire shirt shock shoes
shone shook shoot shops shore short shots shout shove shown shows shred shrub shrug shuts sided sides siege sighs sight sigma signs silly since sings
sinks sinus siren sites sixth sixty sized sizes skate skies skill skins skips skirt skull slabs slack slain slams slang slant slaps slash slate slave
sleek sleep slept slice slick slide slime sling slips slope slots slows slump slums smack small smart smash smear smell smile smith smoke smoky snack
snail snake snaps snare sneak sniff snoop snowy snuff soaps sober socks soils solar soles solid solos solve songs sonic sorry sorta sorts souls sound
south space spade spans spare spark spawn speak spear speed spell spelt spend spent spice spicy spies spike spill spine spins spite split spoil spoke
spoon sport spots spray spree spurs squad squat squid stack staff stage stain stair stake stale stalk stall stamp stand stare stark stars start state
stays steak steal steam steel steep steer stems steps stern stick stiff still sting stink stint stock stoke stole stomp stone stony stood stool stops
store storm story stout stove strap straw stray strip strut stuck studs study stuff stump stung stunt style suede sugar suing suite suits sunny super
surge swamp swans swaps swarm swear sweat sweep sweet swell swept swift swine swing swipe swirl swoop sword swore sworn swung syrup table taboo tacky
tacos tails taken taker takes tales talks tally tango tanks taped taper tapes tasks taste tasty taxed taxes taxis teach teams tears tease teens teeth
tells tempo tempt tends tenor tense tenth tents terms tests texts thank theft their theme there these theta thick thief thigh thing think third thong
thorn those three threw throw thugs thumb ticks tidal tides tiers tiger tight tiles timed timer times timid tired tires title toast today token tolls
tombs toned tones tonic tonne tools tooth topic torch torso total touch tough tours towed towel tower towns toxic toxin trace track tract trade trail
train trait tramp traps trash trays tread treat trees trend trial tribe trick tried tries trips troll troop trout truce truck truly trump trunk trust
truth tubes tulip tummy tumor tuned tunes turns tutor tweak tweed tweet twice twins twist tying typed types tyres ultra uncle uncut under undue unfit
union unite units unity until upper upset urban urged urges urine usage users usher using usual utter vague valet valid valor value valve vapor vault
veins venom vents venue verbs verge verse vests vicar video views vigil villa vines vinyl viola viper viral virus visas visit vista vital vivid vocal
vodka vogue voice volts vomit voted voter votes vowed vowel waged wager wages wagon waist waits waive wakes walks walls waltz wanna wants wards warms
warns wasps waste watch water watts waved waves wears weary weave wedge weeds weeks weigh weird wells whack whale wharf whats wheat wheel where which
whiff while whine whips white whole whoop whose widen wider widow width wield wills winds windy wines wings wiped wipes wired wires wiser witch witty
wives woken woman women woods woody words works world worms worry worse worst worth would wound woven wraps wrath wreck wrist write wrong wrote yacht
yards years yeast yells yield young yours youth zebra zoned zones`,is=`
aah aba abb aft aga aha ail ain ais ait ala alb alp ami ana ane arb asp auk avo awl baa bah bap bel ben bey bib bis biz bod brr bub bur caw cay cha
cig cob cog coo coy coz cru cud cur dah dak dap daw deb den dey dis dit dob doc don dor dow dud duh dun eau ebb ecu eek eke ell els emo ems emu eon
ere erg eta ewe fab fax fay fen fer feu fey fez fib fie fob fop gab gad gam gan gar gat git gnu goa gob hae hag hap haw hep hew hex hie hin hmm hob
hod hoo hoy hun ids ilk irk ism jag jib jig jor jot jut kat keg ken kip kor kos lac lam lar lea lei lev ley lib lis lob loo lop lox lug lux lye mac
mam mar maw meg meh mel mes mew mic mid mig mil mim mir moa moi mot mow mut nab nae nah neb nib nim nit nix nog nth nub nus oaf oar oat obi och oft
ohm oho ohs oka oof ooh ope ops ora orb orc pah pax pec pee pes phi pho pic pip pix poi pol pom pow pox pry pug pus pye qua rah raj ref rep rho ria
roc roo rut sal sax shh sim sis ska sol som sop sot sou soy sri sty sud tad tam tat tau ted tho tic til tod tog tom tor tui tum tun tut tux ump uni
ute vac vas veg vex vim wad wag wat wen wiz wok wot wry yah yak yam yap yaw yea yep yew yin yip yon yow yuk yum yup zap zed zee zig zit abba abed abet
ably abut aced achy acme aeon aero agar agog ahem ahoy ails ajar alba ales alga alms aloe alps alum ambo ammo amok anas anil ankh anna ante anti aped
apps apse aqua ares arks arty arvo ashy asps atop aver avos avow awed awes awry axed axon ayes baas baba bach bade baht balk bane bani barf bask bast
bate baud bawl beau beck beep beet berg berk berm beth bevy bibs bide bier biff bilk bios blab blah blip blob blot boas bobs bock bode bogs bola bole
boll bolo bong boor boos bops bora bosh bots boxy bozo brad bree brie brig brim brit bund bung bunt buoy burg burp buss buts byes cade cain calk cams
capo cark carl casa cask cate caws cede chad cham chez chit choc chou chub chug chum ciao cine clef clem clod clog clop coax cobs coca coco coda cods
coed cogs coif cola cole cols conn coos coot cote cots cowl crag cram craw cred cree croc crud crux cued cull curd cusp cyan cyst czar dabs dada dado
dahl dais dale dang daub daze debs deco deft dell demo dens deva dewy dibs dido dike dill dims ding dins dint dirk diva docs dodo doer doff doge dolt
dona dong dork dorm dory dost dote doth dour doze drab dram dray drys dubs duds duma duns duos dupe dyer eave ebbs egos eked ekes elks ells elms emir
emos emus eons ergo errs esky espy esse etch etna euro eves ewer ewes exec exes expo eyre fads fain fart faun faux fave fawn faze fens fess fest feta
fiat fibs fico fief fife fink firs fizz flab flak flan flax flay flit floe flog flub flue foal fobs fogs fogy fowl foxy frat fume funk furl furs fuzz
gabs gaby gaff gaga gags gait gape garb gash gawd gawk geed geek gees geld gels gens ghee gibe gild gilt gins gird giro girt glam glib glob glum glut
gnat gnaw gnus goad gobs goof goon goop gory goth gout grad gran grog grub guan guff gull gulp gunk gush gust gybe gyro haft hags hajj hake hams hank
hark hast hath haws hazy heck heft hems hews hilt hims hiss hiya hobo hock hoed hoes holm holt hong honk hons hoof hoon hoot hots hove hows hued hues
huff hula hums hunk hurl husk hwan hype hypo ibex ibis ices icky ides idly iffy ills imam imps inks inky inns iota irks isms jabs jags jamb jane java
jean jeep jeer jeez jell jess jest jibe jigs jill jilt jinn jinx jive jock joey jogs john jolt josh joss jots jowl juba jugs juju juke jute juts kain
kaka kale kali kami kana kart kegs kelp kens kent kerb kern khan kiln kilo kilt kino kith kobo kohl kook kors kris kyle lade lags lain lakh lama lank
lard lark lass lath lats laud laze leas leek leer lees leis leno lido lids lief lien lilo lilt limo linn lino lint lira lire lisp lite loam lobo lobs
loci loco lode loge loin loll loon loos lope lops lorn lout luau lube luce luge lugs lull lulu lurk lute luxe lynx lyre macs mads mage magi mags maim
mako mana mara marc maul maxi maya mayo mead mega megs meld meme mesa mete meth mews mica mick mics midi mien miff milo mils milt mime mini minx mire
miso mite moat mods mojo moll molt moly mono moos mope mops mora morn mort mosh mote mows muck mull murk mush muss mutt nabs nags nape naps nary nave
nays nerd ness nibs nips nits noel noes nong nope nosh nosy nous nubs nuke oafs oars oats obit oboe odes ogle ogre ohms oink okra oleo omen omer omit
onus onyx oops ooze opts orbs orca orcs ores otto oust ovum oxen pail pall pane pang paps pare parr pars pate pawl peal pecs peed pees pegs pelt pent
peon peps peri perm pert peso pews phat phew pica pics pied pimp ping pips pita pith plod plop pock pogo poky pols poly pomp poms pone pong pons pooh
posh posy pout pram prep prig prim prof prow psst pubs pugs puns puny pupa purl purr puss pyre quad quid quin quip racy raff raga rand raps rapt rasp
rata rath raze razz ream redd reek refs rego rend reps revs rhea rick rids riff rile rime rind roan robs roes romp rood rook rort rota rote rots rout
roux rove rube ruck rudd rued rues ruff rump rums rune runt rusk ruth ruts sacs sago sags saki sans saps sari sass sate saws scab scad scam scow scud
sear secs seep seer semi sens sept sere serf sews shad shah shaw shay shim shiv shod shoo sics sift sill silo silt sims sine sips sirs skew slat slaw
slob sloe slog slop smog snip snob snot snub snug sola sols soma sook soot sops sora sous sown sows spam spar spas spay spec spew spry spud stow stub
suds sues suet sulk sumo sump swab swag swig swot swum sync tact taka talc tamp tams tana tans tare tarn taro tarp tars tass tats taut taxa teak teal
teed teem temp tern thar thru thud tics tiff tiki tine tins toed tofu toga togs toil toke toms tony toot tori tors tort tosh tots tows trad tram trey
trig trod troy tuba tubs tuff tuft tugs tuns tush tusk tutu twas twee twig twit twos tyke typo tyro ulna umps unis urea uric urns utes vail vale vamp
vane vats veal veep veer vela veld vend vial vibe vide vied vies vino viol vise vita viva vive vole wack wadi wads waft wags waif wail wale wane ware
wart waxy weal wean webs weds weer wees weft weir welt wend wets wham whet whey whir whit whiz whys wiki wile wily wimp wino wiry wisp wist wive woks
wold woof woos wort wove wows wren wuss yaks yams yang yank yaps yawl yawn yeah yeas yens yeti yews yips yogi yoke yolk yore york yous yowl yuan yuck
yule zany zaps zeds zeta zine zing zips zits zoos aback abate abets abhor abler abode abuts abuzz ached acing acorn acrid actin adage adder adieu
adorn aegis aeons aerie affix afire afoot afoul agape agate agave aglow agora ailed alder algal alibi alkyl allay allot aloes aloft aloha aloof altos
alums amass amble ambos amigo amine amino amiss amity amour amply amuse anima anime anion anise annul anode antes antic antis anvil aorta apace aphid
aping apnea appal apter aptly arced ardor argon argot arias ariel artsy arvos ascot ashed ashen askew aspic assay aster atoll atone atria attar auger
aught augur aural auras autos avast avert avian avows awash awing axial axing axiom axles axons babel bails baits bakes balds baled bales balks bally
balms balmy balsa banal bandy banes banns barbs bards bared barer bares barks barns barre basal baser basks basso baste bated bates batik batty baulk
bawdy bawls bayed bayou beady beaks bebop becks beefs beefy beeps beets befit begat beget begot belay belch belie belle benny bents beret berks berms
beryl beset bests betas betta bevel bezel bicep biddy bides bidet bight biked biker bilbo bilge billy binge biome biped biter bitty blabs blare bleat
bleep blimp bling blips bloat blobs blocs bloke blots blued bluer bluey blurb blurs blurt boars bobby boded bodes bogan bogey boggy bogie bolas boles
bolus boned bongo bongs bonne bonny bonza bonze booby booed booms boons boors boozy borax borer bores boron bosom boson bossy botch bough bower bozos
brads brags brant brash brats brawn brays bream brent brews briar brier brigs brill brims brine briny brits brock broil bruin brunt bubba buffs bugle
bulks bunks bunts buoys burgh burka burke burly burps burqa burro burrs bursa busby bused bushy butte buxom bylaw byway cabal cabby cacao cacti cadre
caged cagey cairn caked calks calms calve calyx campo campy caned canes canny canto caped caper capes capon carbs carer caret carks carom carpi carps
carte cased casks catty caulk caved cavil cawed ceded cedes celeb ceres chafe chaff chaps chard chars chasm cheep chemo chevy chews chewy chico chide
chime chimp chino chins chirp chive chock chomp chook chows chugs chump chums churn cilia cinch cisco civet clack clams clang clank claps clary clasp
clays cleat clefs cleft clime cline clink clods clogs clots clove cluck clued clump clung clunk coals coder codex coeds coked cokes colas colds coles
colic comas combo comer comfy comps conch condo conga conic conte cooed cooee cools coops coots coped copes copra copse cored corgi corks corns costa
cotes cotta coupe coups coven coves covet covey cowed cower coyer coyly crags cramp crams crass creak credo creel creme crepe cress cribs crick crier
crimp croak crock crocs croft crone crony croon crore croup crumb crump crypt cubed cubit cuing culls cumin cupid cuppa curbs curds curie curio curvy
cushy cusps cuter cutie cynic cysts czars dacha daffy dales dally dames damns damps darns datum daubs daunt dawns dazed dazes deans dears debar debug
decaf decal decor decoy decry deems deeps degas deify deign deism delft delis dells delve demos dents derby derry detox deuce dhoti dials diced dices
dicey dicta diked dikes dills dilly dimer dimes dimly dined dines dingo dings dingy dinky diode direr dirge dirks ditty divan divas dived divot divvy
dixie dobby dodgy doers doggo doggy doily dolce doled doles domed domes donna dooms doona doped dopes dopey dorks dorky dorms dosed doted dotes dotty
douse doves dowdy dowel downy dowry doyen dozed dozes drabs drake drams drape drawl dregs drily drips droll drool droop dross druid dryad dryly ducal
ducat duchy ducky ducts duded duels duets dulls dully dumpy dunce dungs dunks dunny duped duper dupes durst dusky dusts dutch duvet dweeb dwelt dyers
eared earls easel eases eaves ebbed edema edger edict edify egged egret eider eject eking elegy elfin elope elude embed ember emcee emery emirs emits
emmet emote endow ennui enrol ensue epics epoxy erode erred erupt ester ethyl euros evens evict ewers exalt execs expat expos extol exude exult faker
fakir fangs fared farts fasts fatwa faves fawns faxed faxes fazed fazes feign feint fella fells felts femme femur fends feral fermi ferns fests fetal
feted fetid feuds fiche fiefs fiend filch filet filmy finis finks finny firth fitch fiver fives fixer fizzy fjord flack flail flaky fleas fleck flees
flied flier flits floes flogs flout flues fluke flume flunk flyby foals foams foamy fogey foils foist folic folio foots footy foray fords fores forgo
fount fowls foxed foyer frack franc frats frays freer frets friar frill frisk frith fritz frizz frock frond froth fryer fugue fulls fumed funky furls
furor furze fuses fussy futon gabby gable gaffe gaily gaits galah galas gales galls gamed gamut gaped gapes garbo garbs garth gasps gassy gator gaudy
gaunt gauss gauze gauzy gavel gawks gawky gayer gazed gazer gazes gecko geeks geeky gelds gemma genii genoa geode getup ghazi ghoul gibed gibes gilds
gills gilts ginny girly girth giver gizmo glade glads gleam glean glebe glens glint glitz gloat globs glows glues gluts glyph gnarl gnash gnats gnaws
goads goers golds golem golfs golly goner gongs gonzo goody gooey goofs gored gores gorse goths gotta gouge gourd grads grail grays graze grebe greys
grids grime grimy grins gripe grist grits groan grout growl grubs gruel gruff guano guava guile gulag gulch gulfs gulls gully gulps gumbo gummy gunny
guppy gurus gushy gusto gusty gutsy guyed gybed gybes gyros hades hafiz haiku hails hakim halal haled haler hales halon halos halts halve hamza hanks
hanky hared harem hares harks harps harpy harts hater hauls haves hayed hazed hazes heady heave heeds heist helix hells helms henna henry heres heron
hertz hewed hewer hexes hided hijab hiked hiker hilts hinds hippo hippy hived hives hoary hobos hocks hogan hoist hokey hokum holed homed homer homey
honed hones honks hooch hoods hoofs hooky hoons hoots horst hosed hoses hotly hough hovel howdy howls hubby huffs huffy huger hulks hulls humps humus
hunch hunks hunky hurls hurst husks hutch hydra hydro hyena hyped hyper hypes icier idiom idled idler idles idyll igloo imams imbue impel inane inbox
indie inept inert infix infra ingot inked inlay innit inset inure ionic iotas irate irked islet ivies jaded jades jambs japan jaunt jawed jazzy jeeps
jeers jells jenny jerky jerry jests jetty jibed jibes jiffy jilts jimmy jocks johns joist jolts joule joust jowls joyed julep jumpy junks juror kanga
kanji kappa kaput karat karma karts kazoo kebab keels keens kelly kerbs ketch keyed khaki khans kiddo kilns kilts kiosk kited kites kiwis klutz knave
knead kneed knell knelt knits knobs knoll koala kooks kooky kraft krill krone kudzu laces laded lades ladle laird lairs laity laker lakhs lamas lamed
lamer lames lanky lapel larch lards largo larks larva lasso lathe laths latte lauds laxer layup lazar leaky leapt leeks leers leery lefts lefty leggy
legit lemma lemur leone leper letup levee levin lewis liber libra licit licks liege liens lifer liken liker lilac lilts limed limes limos limps lindy
lingo lipid lisle lisps lithe liven livid llama llano loafs loamy loath lobed lobes locus lofts logan login logon logos loins lolls lolly loner longs
loons loony loopy loots loped lopes lotto lough louis louse louts lovey lowed lubed lubes lucks lucre lulls lumen lumpy lunge lupin lupus lurch lures
lurid lurks lusts lusty lutes lyres macaw maced maces macro mafia mages magma magus maims malts mamas mamba mambo mammy manes manga mange mangy manna
manse manta mares marge marts masts mated mater matts matzo mauls mauve maven mavis maxed maxes mazes mealy meaty mecca medic melds memes memos mends
meows meres merle mesas meted metes mewed mezzo miaow micro midge miens miked mikes milch miler milks milos mimed mimes mince minim minis minks mints
minty mired mires mirth mirza miser missy mists miter mites mitre mitts moans moats mocha mocks modal modem mogul moire molar molds moldy moles molly
molts mommy monde monte mooch mooed moots moped mopes moray morel mores morns morse mosey mossy motes moult mousy mowed mower mucks mucky muffs mufti
muggy mulch mules mulls mumps munch murky mused muses mushy musky musts musty muter mutes mutts myrrh nacho nadir naira nanas nanny napes nappy natal
natty navel nawab nears neath neigh nelly nerds nerdy nervy newsy newts nexus nicks nines ninja ninny nippy nitro nitty nixed nobly nodal noddy nomad
nongs nooks noose nosed novae novas noway nuder nuked nukes nulla nulls numbs nymph oaken oared oases oaths obeys obits oboes ocher ochre octal octet
odder odium odors odour offal offed ogled ogles ogres oiled okays okras olden oldie omens omits oomph oozed oozes opals opine orals orang orcas ousts
outdo outed ovals ovary ovoid oxbow pacer pacts padre paean paged pager pails paled paler pales palls palsy panes pangs pansy papas paras parch pared
pares parka parry parse pasha pasts pasty pates patsy paves pawed pawns payed payee peals pecan pecks peeks peels peeps peeve pelts pends peons peony
peppy perky perms perry pesky pesos pesto petal petit phage phial phlox phyla piety piggy piked pikes pilaf pimps pined pings pinks pinto pinup piped
piper pique pithy piton pixel plait playa pleat plebs plied plies plods plops plows ploys pluck plumb plums plunk poach poise pokes pokey pokie poled
polis polyp pooch poops popes poppa pored porky poser posit posse potty pouts prawn prays preen preps preys pried pries primo primp prise prods profs
promo proms prong prowl prows prude prune pucks pudgy puffs puffy puked pukes pulps pulpy pumas punks punts pupae pupal puree purer purrs pushy putts
putty pygmy pylon pyres quack quads quail qualm quark quart quash quasi quays quell quill quint quips quire quirk quoth rabid radii radon rafts raged
rager rages rajah raked rakes ramen rance rangy rants rared rarer rares rasps raspy ratty raved ravel raves rawer rayon razed razes razoo reals reams
reaps rearm rears rebus rebut recon recur redid redux reeds reedy reeks reels reeve refit regos rehab remit remix renal rends rerun retch retro retry
revel revue riced rices ricks rifer riffs rifts rigor riled riles rimes rinds rinks ripen riper riser rishi ritzy riven rivet roams roars robed roger
romeo romps rondo rooks roomy roost roped roper rorts rosin rouse routs rover rowan rowed rower rubes ruble ruddy ruder ruffs ruing rumba rummy rumps
runes rungs runny runts rupee ruses rusts sable sabre sacra sades safes sagas sager sages saggy sahib saith sakes salsa salve salvo samba sames saner
sangs sappy saran saris satay sated sates satyr saucy savor savoy sawed scabs scald scaly scamp scams scant scape scion scoff scold scone scoot scorn
scour scowl scram scrip scrum scuba scuff scull scums sects sedge seedy seeps seers segue seine semis senna senor sepia septa serfs serge serif servo
setup sewed shale shalt shams shank shard sheaf sheik shied shies shill shims shins shirk shiva shoal shoos showy shrew shuck shuns shunt shush shyer
shyly sibyl sicks sidle sieve sifts silks silky sills silos silts silva simba sinew singe sired sires sisal sitar sited sixes sizer skein skews skids
skied skier skiff skimp skims skite skits skulk skunk slake slats slays sleds sleet slews slier slims slimy slink slits slobs slogs sloop slops slosh
sloth slugs slung slunk slurp slurs slush slyer slyly smelt smirk smite smock smoko smote smuts snafu snags snarl sneer snide snipe snips snobs snoot
snore snort snots snout snows snubs snugs soaks soapy soars sodas sofas softy soggy soled solon sonar sonny sooks sooth sooty soppy sorer sores soups
soupy sours sowed sower spake spams spars spasm spate spats spays speck specs spews spied spiel spiky spilt spiny spire spits splat splay spoof spook
spool spoor spore spout sprat sprig spuds spurn spurt squab stabs stags staid stank staph stash stats stave stead steed stein stent stews stile stilt
stipe stirs stoat stoic stoop stork stows strep strew strop strum stubs stunk stuns suave sulks sulky sully sumac summa sunup supra surer surfs surly
sushi sutra swabs swags swain swami swank sward swash swath swats sways swede swigs swill swims swish swoon sylph syncs synod synth tabby tabor tacit
tacks taffy taiga taint takin talon tamed tamer tames tammy tangs tangy tansy tanto tapas tapir tardy tares tarot tarps tarry tarts taser tater tatty
taunt taupe tawny teaks teary techs teddy teems teeny telex telly temps tenet tenon tepee tepid terns terra terry terse tesla testy tetra thane thaws
thine thins thous throb thrum thuds thump thyme tiara tibia tided tiffs tilde tiled tills tilts tines tinge tings tinny tints tipsy titan tithe tizzy
toads toady toddy togas toils tomes tonal toner tonga tongs toots topaz toque torte torts torus toted totem totes touts toyed trams trawl treed treks
tress triad trice trier trike trill trims trios tripe trite tromp trope troth trots trove trued truer trues truss tryst tsars tubas tubby tubed tuber
tucks tufts tulle tunas tuner tunic turbo turfs tusks tutti tutus twain twang tween twerk twerp twigs twill twine twirl twits tykes typos udder ulcer
umber undid unify unman unmet unsay unset untie unwed unzip upend upped usurp usury uteri uvula vales vamps vanes vapid vases vasts veers vegan veils
venal vends verso verve vetch vexed vexes vials vibes viced vices vigor viler vireo vised vises visor vitae vixen voids voile voles vouch vying wacko
wacky waded wades wafer wafts waifs wails waked waken wales wally wands waned wanes wares warps warts warty washy waver waxed waxes weans weber weedy
weeps weepy weest weirs welds welsh welts wheal whelk whelp whens whets whims whiny whirl whirr whirs whisk whist whizz whorl wicks wight wikis wilds
wiles wilts wimps wimpy wince winch wined winks wiper wises wisps wispy wolfs wombs wonky wooed woofs woozy wordy wormy wowed wrack wreak wrens wrest
wring writs wroth wrung wryer wryly xenon xerox xylem yabby yahoo yakka yanks yarns yawns yeahs yearn yelps yeses yikes yodel yogis yoked yokel yokes
yolks youse yowls yucca yucky yummy zacks zaire zeros zests zilch zincs zippy zonal zooms`;var ds=s=>s.trim().split(/\s+/),cs=new Set(ds(ns)),be=new Set([...cs,...ds(is)]),Ee=(s,e,t)=>s.slice(0,e)+t+s.slice(e+1),Te=new Map;for(let s of be)for(let e=0;e<s.length;e++){let t=Ee(s,e,"_"),a=Te.get(t);a?a.push(s):Te.set(t,[s])}var ps=s=>be.has(s),us=s=>Array.from(s,(e,t)=>Te.get(Ee(s,t,"_"))??[]).flat().filter(e=>e!==s);function He(s){let e=ee[s-1];if(!e)throw new RangeError(`No level ${s}`);return e}function ls(s,e){let t=new Map([[s.target,0]]),a=[s.target];for(let r of a){let o=(t.get(r)??0)+1;for(let n of us(r))e.has(n)&&!s.nests.includes(n)&&!t.has(n)&&(t.set(n,o),a.push(n))}return t}function Se(s){let e=[ls(s,cs),ls(s,be)],t=a=>e[1].get(a)??Number.POSITIVE_INFINITY;return{best:t(s.first),away:t,nextWord(a){for(let r of e){let o=null,n=Number.POSITIVE_INFINITY;for(let d of us(a)){let l=r.get(d);l!==void 0&&l<n&&(o=d,n=l)}if(o!==null)return o}return null}}}function ms(s,e,t,a){let r=e.at(-1)??s.first,o=Ee(r,t,a);if(o===r)return{kind:"same"};if(s.nests.includes(o))return{kind:"nest",word:o};if(!be.has(o))return{kind:"unknown",word:o};let n=e.indexOf(o);return n>=0?{kind:"back",word:o,rungs:e.slice(0,n+1)}:{kind:"up",word:o,rungs:[...e,o],won:o===s.target}}var Ae=(s,e)=>Array.from(s).filter((t,a)=>t===e[a]).length,qe=(s,e)=>Array.from(e).findIndex((t,a)=>t!==s[a]);var gs=40,As=(s,e)=>s.length===e.length&&Array.from(s).filter((t,a)=>t!==e[a]).length===1;function hs(s,e){return Array.isArray(s)&&s.length>0&&s.every((t,a)=>{if(typeof t!="string")return!1;if(a===0)return t===e.first;let r=s[a-1];return ps(t)&&!e.nests.includes(t)&&typeof r=="string"&&As(r,t)})}function bs(s,e){if(!J(s))return null;let{rungs:t,past:a}=s;return!hs(t,e)||t.at(-1)===e.target||!Array.isArray(a)||!a.every(r=>hs(r,e))?null:{rungs:t,past:a}}var qs={1:"Tap the R, then tap C on the keys.",2:"Each step has to make a real word.",3:"A green bar means the letter fits the sign.",6:"These words have four letters.",15:"These words have five letters."},y=s=>s.toUpperCase(),fs=s=>s===1?"1 step":`${s} steps`,Ps=1+ee.findIndex(s=>s.nests.length>0);function ys(s,e,t){let a=t.target.length,r=s>e*1.55,o=r?Math.min(s*.55,470):Math.min(s-2,540),n=r?Math.min(56,Math.floor((e-6)/3)):Math.round(Math.max(34,Math.min(54,e*.11))),d=n*3+4,l=r?s-o-6:s,p=r?e:e-d-2,L=Math.max(22,Math.min(36,l*.085)),v=Math.floor(Math.min(66,(l-2*(L+14))/a,p*.33)),z=Math.round(Math.max(30,Math.min(v*1.12,p*.3,62))),B=Math.round(Math.max(28,z*.84)),U=t.nests.length?p<170?22:30:0,F=8,se=p<200?2:Math.min(14,Math.round(p*.022)),fe=Math.round(Math.max(28,Math.min(z*.74,p*.11))),X=p<200?1:Math.min(14,Math.round(p*.025)),G=X+B+U+(p<200?4:14);return{width:s,height:e,side:r,keysW:o,keysH:d,rowH:n,zoneW:l,zoneH:p,climbW:L,pitch:v,tall:z,signH:B,signTop:X,nestH:U,bar:F,gap:se,pastH:fe,under:G,n:a,cx:l/2,ground:p-(p<200?0:8)}}var Pe=(s,e)=>s.n*s.pitch/2+s.climbW+4+10*Math.min(1,Math.max(0,e/s.zoneH));function Rs(s){let e=He(1),t=Se(e),a=[e.first],r=[],o=ys(360,500,e),n=-1,d=null,l=[],p=null,L=!1,v=()=>q(a,a.length-1),z=i=>s().stage.querySelector(i),B=()=>[...s().stage.querySelectorAll(".wl-tile")],U=()=>({rungs:a,past:r.slice(-gs)}),F=()=>{B().forEach((i,c)=>{i.classList.toggle("picked",c===n),i.setAttribute("aria-pressed",String(c===n))});for(let i of s().stage.querySelectorAll(".wl-key"))i.classList.toggle("hinted",d?.key===i.dataset.c);for(let i of s().stage.querySelectorAll(".wl-past"))i.classList.toggle("hinted",d?.rung===Number(i.dataset.rung))},se=(i,c)=>Array.from(i,(u,m)=>({letter:y(u),look:`${c!==void 0&&c[m]!==u?"fresh":""} ${u===e.target[m]?"fits":""}`})),fe=(i,c)=>{let u=z(".wl-climber");if(!u)return;let m=Math.min(o.tall*1.12,o.climbW*1.65),b={x:o.cx+o.n*o.pitch/2+1,y:i+o.tall-m};Object.assign(u.style,{left:`${b.x}px`,top:`${b.y}px`,width:`${o.climbW}px`,height:`${m}px`});let h=p;if(p=b,!c||!h||T())return;let f=h.x-b.x,j=h.y-b.y;u.animate([{translate:`${f}px ${j}px`,scale:"1.15 0.8"},{translate:`${f/2}px ${Math.min(j,0)-22}px`,scale:"0.9 1.12",offset:.45},{translate:"0 0",scale:"1.15 0.82",offset:.82},{translate:"0 0",scale:"1 1"}],{duration:420,easing:"ease-out"})},X=()=>{s().sub(`${fs(a.length-1)}, shortest ${t.best}`)},G=(i=!1)=>{let c=z(".wl-rungs");if(!c)return;let{cx:u,n:m,pitch:b,tall:h,pastH:f,bar:j,gap:P,under:ae,ground:K}=o,A=a.length-1,N=f+j+P,R=Math.max(ae,K-h-j-A*N),oe=u-m*b/2,D=[],Q=(g,x,C)=>{let V=Pe(o,x)*2;return`<div class="wl-rung ${C}" data-move="${g}" style="left:${u-V/2}px;width:${V}px;top:${x}px;height:${j}px"></div>`},E="";for(let g=1;R-g*N+f>=ae-4;g++)D[A+g]=R-g*N,E+=Q(A+g,R-g*N+f,"bare");for(let g=A-1;g>=0;g--){let x=R+h+j+P+(A-1-g)*N;if(x+f+j>K+3)break;D[g]=x;let C=q(a,g),V=se(C,a[g-1]).map(Ie=>`<span class="wl-cell ${Ie.look}" style="width:${b}px"><b>${Ie.letter}</b></span>`).join("");E+=Q(g,x+f,"")+me({look:"wl-past",label:`Climb back down to ${C}`,data:{rung:g,move:g},art:V,style:`left:${oe}px;width:${m*b}px;top:${x}px;height:${f}px;font-size:${Math.min(f*.66,b*.62)}px`})}if(D[A]=R,E+=Q(A,R+h,"now"),E+=`<div class="wl-now" data-move="${A}" style="left:${oe}px;top:${R}px;height:${h}px;width:${m*b}px;font-size:${Math.min(h*.66,b*.74)}px">${se(v(),a[A-1]).map((g,x)=>me({look:`wl-tile wl-cell ${g.look}`,label:`Letter ${x+1}, ${g.letter}${g.look.includes("fits")?", fits the sign":""}`,data:{i:x},art:`<b>${g.letter}</b>`,style:`width:${b}px`})).join("")}</div>`,c.innerHTML=E,i&&!T())for(let g of c.querySelectorAll("[data-move]")){let x=Number(g.dataset.move),C=l[x],V=D[x];V!==void 0&&(C===void 0?g.animate([{translate:"0 -26px",opacity:0},{translate:"0 0",opacity:1}],{duration:260,easing:"cubic-bezier(0.3, 1.6, 0.5, 1)"}):C!==V&&g.animate([{translate:`0 ${C-V}px`},{translate:"0 0"}],{duration:260,easing:"cubic-bezier(0.3, 1.35, 0.5, 1)"}))}l=D,fe(R,i),z(".wl-sign")?.querySelectorAll(".wl-goal").forEach((g,x)=>g.classList.toggle("lit",v()[x]===e.target[x])),F(),s().tool("undo").disabled=!r.length,X(),s().progress((t.best-t.away(v()))/t.best)},Re=()=>{let{stage:i}=s();o=ys(i.clientWidth,i.clientHeight,e);let{zoneW:c,zoneH:u,cx:m,n:b,signH:h,signTop:f,keysW:j,keysH:P,rowH:ae}=o,K=Math.min(o.pitch,Math.round(h*1.05),48),A=b*K+22,N=E=>{let g=C=>m+E*(Pe(o,C)+2),x=`M${g(f+h/2)} ${f+h/2}L${g(u)} ${u-3}`;return`<path d="${x}" class="wl-rail-edge"/><path d="${x}" class="wl-rail"/><path d="${x}" class="wl-rail-light"/>`},R=j/10<28?["abcdefghi","jklmnopqr","stuvwxyz"]:["qwertyuiop","asdfghjkl","zxcvbnm"],oe=j/q(R,0).length,D=R.map(E=>`<div class="wl-keyrow">${Array.from(E).map(g=>me({look:"wl-key",label:y(g),data:{c:g},art:`<b>${y(g)}</b>`,style:`width:${oe}px;height:${ae}px`})).join("")}</div>`).join(""),Q=e.nests.map(E=>`<span class="wl-nest" role="img" aria-label="${E} is blocked by a wasp nest">${je()}${y(E)}</span>`).join("");i.innerHTML=`<div class="wl" style="--fit:${_[3].hex};--no:${_[0].hex}">
      <svg class="wl-scene" viewBox="0 0 ${o.width} ${o.height}" aria-hidden="true">
        <ellipse cx="${m}" cy="${u-2}" rx="${Pe(o,u)+18}" ry="${Math.min(9,u*.03)}" class="wl-floor"/>
        ${N(-1)}${N(1)}
      </svg>
      <div class="wl-sign" role="img" aria-label="Goal word: ${e.target}" style="left:${m-A/2}px;top:${f}px;width:${A}px;height:${h}px;font-size:${Math.min(h*.62,K*.74)}px">${Array.from(e.target).map(E=>`<span class="wl-goal" style="width:${K}px">${y(E)}</span>`).join("")}</div>
      <div class="wl-nests" style="width:${c}px;top:${f+h+2}px;height:${o.nestH}px">${Q}</div>
      <div class="wl-rungs"></div>
      <div class="wl-climber">${as()}</div>
      <div class="wl-keys" style="width:${j}px;height:${P}px;left:${o.side?c+4:(o.width-j)/2}px;top:${o.side?(o.height-P)/2:o.height-P}px">${D}</div>
    </div>`,l=[],p=null,G()},te=i=>{if(s().over||n===i)return;n=i,d=null,F();let c=q(B(),i);I.pick(c),s().say(`Choose a letter to replace the ${y(v()[i]??"")}.`)},ws=(i,c)=>{let u=z(".wl-now");if(!u||T())return;let m=document.createElement("div");m.className="wl-now wl-ghost",m.style.cssText=u.style.cssText,m.setAttribute("aria-hidden","true"),m.innerHTML=Array.from(i).map((h,f)=>`<span class="wl-cell ${f===c?"wrong":""}" style="width:${o.pitch}px"><b>${y(h)}</b></span>`).join(""),u.parentElement?.parentElement?.append(m);let b=o.tall*1.5;m.animate([{translate:"0 0"},{translate:"-8px 0",offset:.1},{translate:"8px 0",offset:.2},{translate:"-6px 0",offset:.3},{translate:"4px 0",offset:.4,rotate:"0deg",opacity:1},{translate:`20px ${b}px`,rotate:"14deg",opacity:0}],{duration:600,easing:"cubic-bezier(0.5, 0, 0.8, 0.6)",fill:"forwards"}).addEventListener("finish",()=>{m.remove()})},ye=i=>{r.push(a),a=i,n=-1,d=null,s().save(U())},we=i=>{if(s().over)return;let c=z(".wl-now");if(!c)return;if(n<0){s().say("Tap a letter in the word first."),I.refuse(c);return}let u=n,m=ms(e,a,u,i);switch(m.kind){case"same":s().say(`That letter is already ${y(i)}.`),I.refuse(q(B(),u));return;case"nest":case"unknown":s().say(m.kind==="nest"?`${y(m.word)} has a wasp nest.`:`${y(m.word)} is not in the word list.`),I.refuse(c),ws(m.word,u);return;case"back":ye(m.rungs),G(!0),I.drop(),s().say(`Back down to ${y(m.word)}.`);return;case"up":{let b=Ae(v(),e.target);ye(m.rungs),s().say(""),G(!0);let h=q(B(),u),f=Ae(m.word,e.target),j=z(".wl-now");if(j&&I.place(j),S.note(m.rungs.length-2),T()||h.animate([{transform:"perspective(300px) rotateX(-180deg)",filter:"brightness(0.6)"},{transform:"perspective(300px) rotateX(-90deg)",offset:.45},{transform:"perspective(300px) rotateX(18deg)",offset:.8},{transform:"perspective(300px) rotateX(0)",filter:"brightness(1)"}],{duration:420,delay:70,fill:"backwards",easing:"ease-out"}),f>b){let P=h.getBoundingClientRect();s().sparks.burst({x:P.x+P.width/2,y:P.y+P.height/2,count:14,colors:Me,speed:220})}m.won?vs():f>b&&f===e.target.length-1&&s().praise(h,"So close");return}}},ks=i=>{if(s().over)return;ye(a.slice(0,i+1)),G(!0);let c=z(".wl-now");c&&ge(c),I.drop(),s().say(`Back down to ${y(v())}.`)},vs=()=>{let i=z(".wl-climber"),c=z(".wl-sign"),u=a.length-1,m=u>t.best?`The shortest ladder takes ${t.best}.`:"No ladder is shorter.";if(s().win(`${y(e.first)} to ${y(e.target)} in ${fs(u)}. ${m}`),!c)return;c.classList.add("won"),Y(c,1.12);for(let f of c.children)f.classList.add("lit");if(!i||!p||T())return;let b=o.signTop+o.signH-p.y-i.offsetHeight,h=Math.min(c.offsetLeft+c.offsetWidth+2,o.zoneW-i.offsetWidth)-p.x;i.animate([{translate:"0 0"},{translate:`${h*.5}px ${b-34}px`,offset:.55,scale:"0.9 1.15"},{translate:`${h}px ${b}px`,offset:.85,scale:"1.15 0.85"},{translate:`${h}px ${b}px`,scale:"1 1"}],{duration:560,delay:160,easing:"ease-out",fill:"forwards"})},Ce=()=>{let i=r.pop();i&&(a=i,n=-1,d=null,s().save(U()),s().say(""),G(!0),I.drop())},xs=()=>{let i=v(),c=t.nextWord(i);if(c===null)return;let u=qe(i,c),m=a.indexOf(c);if(m>=0){n=-1,d={rung:m},F(),S.pick(),s().say(`Go back down to ${y(c)}.`);return}if(d?.word===i&&n===u){let b=c[u]??"";d.key=b,F(),S.pick();let h=z(`.wl-key[data-c="${b}"]`);h&&Y(h,1.25),s().say(`Change ${y(i[u]??"")} to ${y(b)} to make ${y(c)}.`);return}n=u,d={word:i},F(),I.pick(q(B(),u)),s().say(`Change the ${y(i[u]??"")}. Hint again for more.`)},$s=i=>{let{c,i:u,rung:m}=i.dataset;c!==void 0?we(c):u!==void 0?te(Number(u)):m!==void 0&&ks(Number(m))};return{id:"wordladder",title:"Word ladder",levels:new ue(ee),lessons:[{id:"basics",title:"Climb to the sign",text:"Tap a letter, then a key. Each rung changes one letter and has to be a real word.",art:os(),from:1},{id:"nest",title:"Wasp nests",text:"Some words have a wasp nest. You cannot climb on them.",art:rs(),from:Ps}],tools:[{id:"undo",label:"Undo",icon:"undo",act:Ce},{id:"hint",label:"Hint",icon:"hint",main:!0,act:xs}],start:(i,c)=>{e=He(i),t=Se(e);let u=bs(c,e);a=u?.rungs??[e.first],r=u?.past??[],n=-1,d=null;let{stage:m}=s();if(X(),Re(),L||(L=!0,_e(m,".wl-key, .wl-tile, .wl-past",$s),ce(".wl-key, .wl-tile"),addEventListener("keydown",h=>{if(s().over||h.ctrlKey||h.metaKey||h.altKey||document.querySelector(".veil:not([hidden])"))return;let f=e.target.length;/^[a-z]$/i.test(h.key)?we(h.key.toLowerCase()):h.key==="ArrowRight"?te((n+1)%f):h.key==="ArrowLeft"?te(n<=0?f-1:n-1):h.key==="Backspace"&&Ce()})),a.length<2){let[h,f]=e.nests;s().say(f!==void 0?`${y(h??"")} and ${y(f)} have wasp nests.`:h!==void 0?`${y(h)} has a wasp nest.`:qs[i]??"")}z(".wl-now")&&ss(B())},resize:()=>{let{stage:i}=s();(i.clientWidth!==o.width||i.clientHeight!==o.height)&&Re()},solve:()=>{for(;!s().over;){let i=v(),c=t.nextWord(i);if(c===null)return;let u=qe(i,c);n!==u&&te(u),we(c[u]??"")}}}}pe.open(Rs);
