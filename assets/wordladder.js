var x={night:"#2c0f30",deep:"#140619",dusk:"#4a1a3f",plum:"#6b2d4c",plumLow:"#4b1c3c",plumEdge:"#2d0f27",line:"#6b3553",glow:"#ffae1a",glowTop:"#ffc34d",glowLow:"#f58f1d",glowEdge:"#a84f10",glowInk:"#4a1a10",cream:"#ffe6d6",dim:"#c79bb0",label:"#ffe6d0",wood:"#8a4149",woodLow:"#33142a",woodLight:"#ffb59a",shadow:"#0a020e",stick:"#efc08a",stickLow:"#b97d4d",hidden:"#1f081c"},J=[{name:"red",hex:"#e5304c",mark:"circle"},{name:"blue",hex:"#3566f5",mark:"triangle"},{name:"yellow",hex:"#ffc929",mark:"square"},{name:"green",hex:"#6cc72f",mark:"diamond"},{name:"pink",hex:"#ff8cc0",mark:"star"},{name:"orange",hex:"#f5701a",mark:"cross"},{name:"purple",hex:"#9447f2",mark:"ring"},{name:"teal",hex:"#12b5a2",mark:"bar"},{name:"brown",hex:"#93583a",mark:"moon"},{name:"cream",hex:"#fbe9d6",mark:"drop"}];var Re={reach:230,perUnit:150,back:250,winCard:850};function I(s,e){let t=s[e];if(t===void 0)throw new RangeError(`No item ${e} in a list of ${s.length}`);return t}function X(s){return typeof s=="object"&&s!==null&&!Array.isArray(s)}function Pe(s){try{return JSON.parse(localStorage.getItem(s)??"null")}catch{return null}}function Be(s,e){try{localStorage.setItem(s,e)}catch{}}function $(s,e){let t=document.getElementById(s);if(!(t instanceof e))throw new Error(`Missing element #${s}`);return t}function j(){return matchMedia("(prefers-reduced-motion: reduce)").matches}var ys={undo:"M-3 -8L-10 -1L-3 6M-10 -1H4a6.5 6.5 0 010 13H-1",hint:"M-4 7H4M-2.5 11H2.5M-4 3c0-3.5-4-4.5-4-9a8 8 0 0116 0c0 4.500-4 5.500-4 9",menu:"M-8 -6H8M-8 0H8M-8 6H8",plus:"M0 -9V9M-9 0H9",restart:"M8 0a8 8 0 11-2.500 -5.800L9 -3M9 -9V-3H3",home:"M-9 0L0 -8L9 0M-6 -2V8H6V-2",back:"M4 -8L-4 0L4 8",check:"M-9 1L-3 7L9 -6",rotate:"M-8 0a8 8 0 0113 -6.200L8 -3M8 -9V-3H2M8 1a8 8 0 01-8 7",clear:"M-7 -7L7 7M7 -7L-7 7",wait:"M0 -9a9 9 0 100 18a9 9 0 000 -18M0 -5V0L4 2",next:"M-4 -8L4 0L-4 8"};function Oe(s){return`<svg class="icon" viewBox="-14 -14 28 28" aria-hidden="true"><path d="${ys[s]}"/></svg>`}var oe=null,re=null,Ne=!1;function ye(s){Ne=s}function R(s){"vibrate"in navigator&&navigator.vibrate(s)}function Ve(){if(Ne)return null;try{return oe??=new AudioContext,oe.state!=="running"&&oe.resume(),oe}catch{return null}}function w({from:s,to:e=s,length:t,loud:a=.1,wait:r=0,wave:o="sine"}){let n=Ve();if(!n)return;let u=n.currentTime+r,d=n.createOscillator(),h=n.createGain();d.type=o,d.frequency.setValueAtTime(s,u),d.frequency.exponentialRampToValueAtTime(e,u+t),h.gain.setValueAtTime(1e-4,u),h.gain.exponentialRampToValueAtTime(a,u+.006),h.gain.exponentialRampToValueAtTime(1e-4,u+t),d.connect(h).connect(n.destination),d.start(u),d.stop(u+t)}function We(s,e,t,a,r=0){let o=Ve();if(!o)return;if(!re){re=o.createBuffer(1,o.sampleRate,o.sampleRate);let H=re.getChannelData(0);for(let v=0;v<H.length;v++)H[v]=Math.random()*2-1}let n=o.currentTime+r,u=o.createBufferSource(),d=o.createBiquadFilter(),h=o.createGain();u.buffer=re,u.loop=!0,d.type="bandpass",d.Q.value=5,d.frequency.setValueAtTime(e,n),d.frequency.exponentialRampToValueAtTime(t,n+s),h.gain.setValueAtTime(1e-4,n),h.gain.linearRampToValueAtTime(a,n+.05),h.gain.setValueAtTime(a,n+s-.05),h.gain.linearRampToValueAtTime(1e-4,n+s),u.connect(d).connect(h).connect(o.destination),u.start(n),u.stop(n+s)}var ne=[523,587,659,784,880,1047,1175,1319,1568,1760],T={tick:()=>{w({from:420,to:300,length:.06,loud:.07,wave:"triangle"})},pick:()=>{w({from:1318,length:.16,loud:.05}),w({from:2790,length:.09,loud:.025})},drop:()=>{w({from:988,length:.12,loud:.045})},no:()=>{w({from:190,to:140,length:.12,loud:.12,wave:"triangle"})},pour:(s,e)=>{We(s,480+e*260,760+e*420,.32,.18)},cork:s=>{w({from:640,to:170,length:.09,loud:.2});let e=ne[Math.min(s,ne.length-1)]??523;[1,1.25,1.5].forEach((t,a)=>{w({from:e*t,length:.42,loud:.06,wait:.08+a*.06})})},place:()=>{w({from:320,to:130,length:.09,loud:.2}),w({from:900,to:500,length:.04,loud:.05,wave:"triangle"})},slide:(s=.16)=>{We(Math.max(s,.12),380,620,.16)},note:s=>{let e=ne[Math.min(s,ne.length-1)]??523;w({from:e,length:.22,loud:.07}),w({from:e*2,length:.12,loud:.02})},lose:()=>{w({from:392,to:330,length:.25,loud:.08}),w({from:262,to:196,length:.4,loud:.09,wait:.2})},mix:()=>{w({from:440,to:660,length:.32,loud:.07}),w({from:880,to:660,length:.32,loud:.05}),w({from:1320,length:.3,loud:.03,wait:.22})},unlock:()=>{w({from:1900,length:.05,loud:.06,wait:.12,wave:"triangle"}),w({from:760,to:210,length:.1,loud:.16,wait:.2}),w({from:1175,length:.35,loud:.05,wait:.26})},win:()=>{[523,659,784,1047,1319].forEach((s,e)=>{w({from:s,length:.7,loud:.075,wait:.1+e*.09}),w({from:s*2,length:.3,loud:.018,wait:.1+e*.09})})}};var ws=130;function Y(){return'<input class="tick" type="checkbox" switch tabindex="-1" aria-hidden="true" autocomplete="off" />'}function ks(s){return s.detail===0&&!(s.target instanceof HTMLInputElement)}function vs(){let s=null,e=new MutationObserver(()=>{!s||s.isConnected||(s.classList.add("kept"),document.body.append(s))}),t=()=>{e.disconnect(),s?.classList.contains("kept")&&s.remove(),s=null};document.addEventListener("pointerdown",a=>{a.isPrimary&&(t(),!(!(a.target instanceof HTMLInputElement)||!a.target.matches(".tick"))&&(R(8),s=a.target,e.observe(document.body,{childList:!0,subtree:!0})))},!0),document.addEventListener("touchmove",a=>{a.cancelable&&a.target instanceof Element&&a.target.matches("#stage .tick")&&!a.target.closest(".long")&&a.preventDefault()},{passive:!1})}vs();function Fe(s,e,t){let a=r=>{let o=r.target instanceof Element?r.target.closest(e):null;o&&s.contains(o)&&!o.matches(":disabled")&&t(o)};s.addEventListener("pointerdown",r=>{r.button===0&&a(r)}),s.addEventListener("click",r=>{ks(r)&&a(r)})}function ie(s){let e=null;document.addEventListener("pointerdown",t=>{let a=t.target instanceof Element?t.target.closest(s):null;if(!a||a.matches(":disabled"))return;e?.();let r=performance.now();a.classList.add("pressed"),e=()=>{e=null,setTimeout(()=>{a.classList.remove("pressed")},Math.max(0,ws-(performance.now()-r)))}});for(let t of["pointerup","pointercancel"])document.addEventListener(t,()=>e?.())}function E({id:s,label:e,icon:t,look:a="plain"}){let r=t?` aria-label="${e}"`:"";return`<button id="${s}" type="button" class="btn ${a}${t?" square":""}"${r}>${t?Oe(t):e}${Y()}</button>`}function we(s,e){return`<button id="${s}" type="button" class="row" role="switch" aria-checked="false"><span>${e}</span><i class="switch"></i>${Y()}</button>`}function ke(s,e){s.setAttribute("aria-checked",String(e))}function le(){return'<svg class="flame" viewBox="-16 -34 32 48" aria-hidden="true"><path fill="#ff7a22" d="M1-30C11-18 16-9 14 0 12 8 6 11 0 11S-13 7-13-2C-13-9-8-13-6-19-4-16-2-15-1-16 1-20 0-25 1-30z"/><path class="core" fill="#ffd257" d="M1-13C7-6 9-2 8 3 7 8 3 9 0 9S-7 7-7 2C-7-4-2-6 1-13z"/><path fill="#fff3cf" d="M1-3c3 3 3 5 3 7s-2 4-4 4-4-1-4-4 3-3 5-7z"/></svg>'}function Ge(s){return`<div id="${s}" class="match" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><i class="stick"></i><span class="fire">${le()}</span></div>`}function De(s,e){let t=s.style.getPropertyValue("--part");s.style.setProperty("--part",e.toFixed(3)),s.setAttribute("aria-valuenow",String(Math.round(e*100))),!(t===""||Number(t)>=e)&&(s.classList.remove("flare"),s.getBoundingClientRect(),s.classList.add("flare"))}var ve=["#ffd257","#ff9a3c","#ff7a22","#fff3cf"],de=class{canvas;pen;bits=[];last=0;running=!1;constructor(e){this.canvas=e,this.pen=e.getContext("2d")}burst(e){if(j())return;let{look:t="ember",speed:a=220,life:r=.8,size:o=8,gravity:n=220}=e,{aim:u=-Math.PI/2,spread:d=Math.PI*2}=e;for(let h=0;h<e.count;h++){let H=u+(Math.random()-.5)*d,v=a*(.35+Math.random()*.65);this.bits.push({x:e.x,y:e.y,vx:Math.cos(H)*v,vy:Math.sin(H)*v,turn:Math.random()*6,spin:(Math.random()-.5)*16,age:0,life:r*(.6+Math.random()*.4),size:o*(.55+Math.random()*.45),gravity:n,color:e.colors[h%e.colors.length]??"#ffffff",look:t})}this.running||(this.running=!0,this.last=performance.now(),requestAnimationFrame(this.step))}celebrate(){let e=Math.min(1150,innerHeight*1.35),t={y:innerHeight+10,look:"match",speed:e,life:2.2,size:30,gravity:900,colors:["#fff"]};this.burst({...t,x:0,count:14,aim:-1.15,spread:.6}),this.burst({...t,x:innerWidth,count:14,aim:-1.99,spread:.6}),this.burst({x:innerWidth/2,y:innerHeight*.42,count:34,colors:ve,speed:420,life:1.3,size:9})}step=e=>{let{pen:t,canvas:a}=this;if(!t)return;let r=Math.min((e-this.last)/1e3,.05);this.last=e;let o=Math.min(devicePixelRatio,2),n=Math.round(innerWidth*o),u=Math.round(innerHeight*o);(a.width!==n||a.height!==u)&&(a.width=n,a.height=u),t.setTransform(1,0,0,1,0,0),t.clearRect(0,0,n,u),this.bits=this.bits.filter(d=>(d.age+=r)<d.life);for(let d of this.bits){let h=Math.exp(-r*(d.gravity>400?.8:2.4));d.vx*=h,d.vy=d.vy*h+d.gravity*r,d.x+=d.vx*r,d.y+=d.vy*r,d.turn+=d.spin*r,this.draw(t,d,o)}this.running=this.bits.length>0,this.running&&requestAnimationFrame(this.step)};draw(e,t,a){let r=1-t.age/t.life;if(e.globalAlpha=Math.min(1,r*2.2),e.setTransform(a,0,0,a,t.x*a,t.y*a),t.look==="match"){let n=t.size/26;e.rotate(t.turn),e.scale(n,n),e.fillStyle="#efc08a",e.beginPath(),e.roundRect(-13,-1.8,22,3.6,1.5),e.fill(),e.fillStyle="#f0453f",e.beginPath(),e.ellipse(9,0,4,3.4,0,0,7),e.fill();return}let o=t.size/2*(.4+.6*Math.min(1,r*1.6));if(e.fillStyle=t.color,t.look==="ember"){let n=e.globalAlpha;e.globalAlpha=n*.28,e.beginPath(),e.arc(0,0,o*1.9,0,7),e.fill(),e.globalAlpha=n}e.beginPath(),e.arc(0,0,o,0,7),e.fill()}};var Ke=["Solved!","Lovely!","Well done!","Bright!","Perfect!"],xe=window.parent!==window,$e=s=>typeof s=="number"&&Number.isInteger(s)&&s>=1;function xs(s,e){let t=X(s)?s:{},a=Math.min($e(t.level)?t.level:1,e),r=Math.min(Math.max($e(t.max)?t.max:1,a),e),o=Array.isArray(t.won)?t.won.filter($e):[],n=Array.isArray(t.met)?t.met.filter(h=>typeof h=="string"):[],u=X(t.opts)?Object.fromEntries(Object.entries(t.opts).map(([h,H])=>[h,H===!0])):{},d=t.quiet===!0;return{...t,level:a,max:r,won:o,state:t.state??null,snd:!d,seen:t.seen===!0,quiet:d,met:n,opts:u}}function $s(s){let e=s.tools.map(t=>E({id:`t-${t.id}`,label:t.label,icon:t.icon,look:t.main?"main":"plain"}));return`
  <main>
    <header>
      ${E({id:"home",label:"All games",icon:"home",look:"bare"})}
      ${Ge("match")}
      <h1 id="lvl"></h1>
      <div id="sub"></div>
    </header>
    <div id="stage"></div>
    <p id="msg" role="status"></p>
    <footer>${e.join("")}${E({id:"more",label:"Options",icon:"menu"})}</footer>
  </main>
  <canvas id="sparks" aria-hidden="true"></canvas>
  <div id="options" class="veil" role="dialog" aria-label="Options" hidden><div class="card" tabindex="-1">
    <h2>${s.title}</h2>
    <div class="levels">
      ${E({id:"prev",label:"Previous level",icon:"back"})}
      <button id="pick" type="button" aria-label="Choose a level"></button>
      ${E({id:"fwd",label:"Next level",icon:"next"})}
    </div>
    ${we("snd","Sound")}
    ${(s.options??[]).map(t=>we(`o-${t.id}`,t.label)).join("")}
    <div class="pair">
      ${E({id:"restart",label:"Restart"})}
      ${E({id:"help",label:"Rules"})}
    </div>
    <div class="pair one">${E({id:"close",label:"Play",look:"main"})}</div>
  </div></div>
  <div id="levels" class="veil" role="dialog" aria-label="Levels" hidden><div class="card" tabindex="-1">
    <h2>Levels</h2>
    <div id="grid"></div>
    ${E({id:"back",label:"Back",look:"main"})}
    ${E({id:"skip",label:"Skip this level"})}
  </div></div>
  <div id="learn" class="veil" role="dialog" aria-label="Rules" hidden><div class="card" tabindex="-1">
    <div id="lesson-art"></div>
    <section class="lesson"><h2 id="rule"></h2><p id="about"></p></section>
    ${E({id:"got",label:"Got it",look:"main"})}
  </div></div>
  <div id="win" class="veil" role="dialog" aria-label="Level finished" hidden><div class="card" tabindex="-1">
    <h2 id="cheer"></h2>
    <p id="moves"></p>
    ${E({id:"next",label:"Next level",look:"main"})}
  </div></div>
  <div id="lose" class="veil" role="dialog" aria-label="Try again" hidden><div class="card" tabindex="-1">
    <section class="lesson"><h2 id="lost"></h2><p id="reason"></p></section>
    ${E({id:"again",label:"Try again",look:"main"})}
  </div></div>`}var O=s=>$(s,HTMLButtonElement),ce=class s{stage;sparks;rules;data;done=!1;card=0;lessons=[];constructor(e){this.rules=e,document.documentElement.classList.toggle("inside",xe),document.body.innerHTML=$s(e),this.stage=$("stage",HTMLElement),this.sparks=new de($("sparks",HTMLCanvasElement)),this.data=xs(Pe(`arcade-${e.id}`),e.levels),ye(this.data.quiet),this.connect()}static async open(e){let t=null,a=e(()=>{if(!t)throw new Error("The frame is not ready yet");return t});return t=new s(a),await Promise.race([Promise.all([document.fonts.load("900 20px Nunito"),document.fonts.load("800 20px Nunito")]),new Promise(r=>setTimeout(r,2500))]),t.begin(),t}get level(){return this.data.level}get over(){return this.done}option(e){return this.data.opts[e]===!0}save(e){this.done||(this.data.state=e,this.store())}say(e){$("msg",HTMLElement).textContent=e}sub(e){$("sub",HTMLElement).textContent=e}tool(e){return O(`t-${e}`)}progress(e){De($("match",HTMLElement),.04+.96*Math.min(1,Math.max(0,e)))}praise(e,t){if(j())return;let a=e.getBoundingClientRect(),r=document.createElement("span");r.className="word",r.textContent=t,r.style.left=`${Math.min(Math.max(a.x+a.width/2,70),innerWidth-70)}px`,r.style.top=`${Math.max(a.y-34,8)}px`,r.addEventListener("animationend",()=>{r.remove()}),document.body.append(r)}win(e=""){if(this.done)return;let{data:t,rules:a}=this;this.done=!0,t.won.includes(t.level)||t.won.push(t.level),t.max=Math.min(a.levels,Math.max(t.max,t.level+1)),t.state=null,this.store(),this.progress(1);let r=t.level>=a.levels;$("cheer",HTMLElement).textContent=I(Ke,t.level%Ke.length),$("moves",HTMLElement).textContent=r?"That was the last level.":e,O("next").firstChild?.replaceWith(r?"Choose a level":"Next level"),T.win(),R(40),this.sparks.celebrate(),this.reveal("win",Re.winCard)}lose(e,t){this.done||(this.done=!0,this.data.state=null,this.store(),$("lost",HTMLElement).textContent=e,$("reason",HTMLElement).textContent=t,T.lose(),this.reveal("lose",600))}reveal(e,t){this.card=window.setTimeout(()=>{this.show(e,!0)},j()?0:t)}show(e,t=!1){for(let a of document.querySelectorAll(".veil"))a.hidden=a.id!==e;e!==null&&t&&document.querySelector(`#${e} .card`)?.focus({preventScroll:!0})}store(){Be(`arcade-${this.rules.id}`,JSON.stringify(this.data)),xe&&window.parent.postMessage({arcade:"progress",id:this.rules.id,save:this.data},"*")}go(e,t=null){window.clearTimeout(this.card),this.done=!1,this.show(null),this.data.level=e,this.data.state=t,$("lvl",HTMLElement).textContent=O("pick").textContent=`Level ${e}`,this.say(""),this.sub(""),this.progress(0),this.rules.start(e,t),this.store(),this.words(),this.teach(this.rules.lessons.filter(a=>a.from<=e&&!this.data.met.includes(a.id)))}begin(){let{data:e,rules:t}=this;e.seen&&!e.met.length&&(e.met=t.lessons.filter(a=>a.from<=e.max).map(a=>a.id));for(let a of t.options??[])a.change(this.option(a.id));try{this.go(e.level,e.state)}catch(a){console.warn("saved game dropped",a),this.go(e.level)}new ResizeObserver(()=>{this.stage.clientWidth>50&&this.stage.clientHeight>50&&t.resize()}).observe(this.stage),Object.assign(window,{matchbox:{levels:t.levels,level:()=>e.level,over:()=>this.done,solve:()=>t.solve(),go:(a,r=null)=>{e.max=Math.max(e.max,a),e.met=t.lessons.map(o=>o.id),this.go(a,r)}}}),document.documentElement.classList.add("ready")}teach(e){this.lessons=e;let[t]=e;if(!t){this.show(null);return}$("lesson-art",HTMLElement).innerHTML=t.art??"",$("rule",HTMLElement).textContent=t.title,$("about",HTMLElement).textContent=t.text,this.show("learn",!0)}words(){let{data:e,rules:t}=this;O("prev").disabled=e.level<2,O("fwd").disabled=e.level>=e.max,O("skip").hidden=e.max>=t.levels,ke(O("snd"),!e.quiet);for(let a of t.options??[])ke(O(`o-${a.id}`),this.option(a.id))}grid(){let{data:e,rules:t}=this;$("grid",HTMLElement).innerHTML=Array.from({length:t.levels},(a,r)=>{let o=r+1,n=e.won.includes(o)?" won":"",u=o===e.level?' aria-current="true"':"";return`<button type="button" class="btn${n}" data-n="${o}"${o>e.max?" disabled":""}${u}>${o}</button>`}).join(""),this.show("levels",!0),document.querySelector("#grid [aria-current]")?.scrollIntoView({block:"center"})}connect(){let{data:e,rules:t}=this,a=(o,n)=>{O(o).addEventListener("click",()=>{T.tick(),R(6),n()})},r=()=>{this.show(null)};ie(".btn"),a("home",()=>{this.store(),xe?window.parent.postMessage({arcade:"home"},"*"):location.href="../index.html"});for(let o of t.tools)a(`t-${o.id}`,()=>{this.done||o.act()});a("more",()=>{this.words(),this.show("options",!0)}),a("close",r),a("prev",()=>{this.go(e.level-1),this.show("options")}),a("fwd",()=>{this.go(e.level+1),this.show("options")}),a("restart",()=>{this.go(e.level)}),a("help",()=>{this.teach(t.lessons.filter(o=>o.from<=e.level))}),a("pick",()=>{this.grid()}),a("back",r),a("skip",()=>{e.max=Math.min(t.levels,e.max+1),this.go(e.max)}),$("grid",HTMLElement).addEventListener("click",o=>{let n=o.target instanceof Element?o.target.closest("[data-n]")?.dataset.n:void 0;n!==void 0&&this.go(Number(n))}),a("got",()=>{let[o,...n]=this.lessons;o&&!e.met.includes(o.id)&&e.met.push(o.id),e.seen=!0,this.store(),this.teach(n)}),a("next",()=>{e.level>=t.levels?this.grid():this.go(e.level+1)}),a("again",()=>{this.go(e.level)}),a("snd",()=>{e.quiet=!e.quiet,e.snd=!e.quiet,ye(e.quiet),this.store(),this.words()});for(let o of t.options??[])a(`o-${o.id}`,()=>{e.opts[o.id]=!this.option(o.id),this.store(),this.words(),o.change(this.option(o.id))});for(let o of["options","levels"])$(o,HTMLElement).addEventListener("click",n=>{n.target instanceof Element&&n.target.id===o&&r()});addEventListener("keydown",o=>{o.key==="Escape"&&document.querySelector("#options:not([hidden]), #levels:not([hidden])")&&r()})}};function pe({label:s,look:e="",data:t={},art:a="",style:r=""}){let o=Object.entries(t).map(([n,u])=>` data-${n}="${u}"`);return`<button type="button" class="piece ${e}" aria-label="${s}" style="${r}"${o.join("")}>${a}${Y()}</button>`}var Qe="cubic-bezier(0.3, 1.7, 0.5, 1)";function ue(s,e,t,a={}){j()||(s instanceof SVGElement&&!(s instanceof SVGSVGElement)&&(s.style.transformBox="fill-box",s.style.transformOrigin="50% 50%"),s.animate(e,{duration:t,...a}))}function K(s,e=1.18){ue(s,[{scale:1},{scale:e,offset:.3,easing:Qe},{scale:1}],420)}function Ue(s,e=6){let t=[0,-e,e*.8,-e*.5,e*.25,0];ue(s,t.map(a=>({translate:`${a}px 0`})),300)}function me(s){ue(s,[{scale:"1.1 0.86"},{scale:"0.95 1.07",offset:.4},{scale:"1 1"}],340)}function _e(s,e=36){let t=[...s],a=Math.min(45,320/Math.max(t.length,1));t.forEach((r,o)=>{ue(r,[{translate:`0 ${-e}px`,scale:.8,opacity:0},{opacity:1,offset:.4},{translate:"0 0",scale:1,opacity:1}],380,{delay:o*a,fill:"backwards",easing:Qe})})}var P={pick:s=>{K(s,1.08),T.pick(),R(8)},drop:()=>{T.drop()},place:s=>{me(s),T.place(),R(12)},refuse:s=>{Ue(s),T.no(),R(20)},finish:(s,e,t,a)=>{if(K(s,1.16),T.cork(e),R(30),j())return;let r=s.getBoundingClientRect();t.burst({x:r.x+r.width/2,y:r.y+r.height/2,count:16,colors:a,speed:260})}};var Je=J[0].hex;function Xe(){let s=e=>`<path d="${e}" fill="none" stroke="${x.stickLow}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${e}" fill="none" stroke="${x.stick}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;return`<svg viewBox="0 0 40 64" aria-hidden="true">
    ${s("M19 46L13 61M21 46L28 61")}
    ${s("M19 30L7 37L5 30M21 30L33 24L35 14")}
    <rect x="15.5" y="20" width="9" height="29" rx="4" fill="${x.stick}"/><rect x="21" y="20" width="3.5" height="29" rx="1.7" fill="${x.stickLow}"/>
    <ellipse cx="20" cy="17" rx="11.5" ry="12.5" fill="${Je}"/><ellipse cx="15.5" cy="12" rx="3.6" ry="2.6" fill="#fff" opacity="0.45" transform="rotate(-35 15.5 12)"/>
    <circle cx="16" cy="18" r="2" fill="${x.glowInk}"/><circle cx="25" cy="18" r="2" fill="${x.glowInk}"/><path d="M17 23q3.500 3 7 0" fill="none" stroke="${x.glowInk}" stroke-width="2" stroke-linecap="round"/>
  </svg><span class="wl-fire">${le()}</span>`}function Me(){return`<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 2C5 3 3 12 4 18c1 5 5 8 10 8s9-3 10-8c1-6-1-15-10-16z" fill="${x.stickLow}"/><path d="M6 9q8-4 16 0M4.5 15q9.500-4 19 0M5.500 21q8.500-3.500 17 0" fill="none" stroke="${x.stick}" stroke-width="3" stroke-linecap="round"/><ellipse cx="14" cy="21" rx="3.500" ry="3" fill="${x.woodLow}"/></svg>`}var ze=(s,e,t,a=!1)=>`<rect x="${s}" y="${e}" width="38" height="40" rx="9" fill="${a?x.glowLow:x.stickLow}"/><rect x="${s}" y="${e}" width="38" height="35" rx="9" fill="${a?x.glowTop:x.label}"/><text x="${s+19}" y="${e+27}" text-anchor="middle" font-size="27" font-weight="900" fill="${x.glowInk}">${t}</text>`;function Ye(){let s=e=>`<rect x="44" y="${e}" width="172" height="8" rx="4" fill="${x.wood}"/>`;return`<svg viewBox="0 0 260 124" aria-hidden="true"><path d="M52 2L40 122M208 2L220 122" stroke="${x.wood}" stroke-width="10" stroke-linecap="round"/>
    ${s(52)}${s(108)}
    ${["B","A","T"].map((e,t)=>ze(68+t*42,68,e)).join("")}
    ${["C","A","T"].map((e,t)=>ze(68+t*42,12,e,t===0)).join("")}
  </svg>`}function Ze(){return`<svg viewBox="0 0 260 90" aria-hidden="true"><g transform="translate(20 14) scale(2.200)">${Me().replace(/<\/?svg[^>]*>/g,"")}</g>
    ${["W","I","G"].map((s,e)=>ze(106+e*42,24,s)).join("")}
    <path d="M100 68L232 20" stroke="${Je}" stroke-width="8" stroke-linecap="round"/></svg>`}var zs=`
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
small giant`,Z=zs.trim().split(`
`).map(s=>{let[e="",t="",...a]=s.split(" ");return{first:e,target:t,nests:a}});var es=`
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
yards years yeast yells yield young yours youth zebra zoned zones`,ss=`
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
yolks youse yowls yucca yucky yummy zacks zaire zeros zests zilch zincs zippy zonal zooms`;var as=s=>s.trim().split(/\s+/),os=new Set(as(es)),he=new Set([...os,...as(ss)]),Le=(s,e,t)=>s.slice(0,e)+t+s.slice(e+1),je=new Map;for(let s of he)for(let e=0;e<s.length;e++){let t=Le(s,e,"_"),a=je.get(t);a?a.push(s):je.set(t,[s])}var rs=s=>he.has(s),ns=s=>Array.from(s,(e,t)=>je.get(Le(s,t,"_"))??[]).flat().filter(e=>e!==s);function Te(s){let e=Z[s-1];if(!e)throw new RangeError(`No level ${s}`);return e}function ts(s,e){let t=new Map([[s.target,0]]),a=[s.target];for(let r of a){let o=(t.get(r)??0)+1;for(let n of ns(r))e.has(n)&&!s.nests.includes(n)&&!t.has(n)&&(t.set(n,o),a.push(n))}return t}function Ee(s){let e=[ts(s,os),ts(s,he)],t=a=>e[1].get(a)??Number.POSITIVE_INFINITY;return{best:t(s.first),away:t,nextWord(a){for(let r of e){let o=null,n=Number.POSITIVE_INFINITY;for(let u of ns(a)){let d=r.get(u);d!==void 0&&d<n&&(o=u,n=d)}if(o!==null)return o}return null}}}function is(s,e,t,a){let r=e.at(-1)??s.first,o=Le(r,t,a);if(o===r)return{kind:"same"};if(s.nests.includes(o))return{kind:"nest",word:o};if(!he.has(o))return{kind:"unknown",word:o};let n=e.indexOf(o);return n>=0?{kind:"back",word:o,rungs:e.slice(0,n+1)}:{kind:"up",word:o,rungs:[...e,o],won:o===s.target}}var He=(s,e)=>Array.from(s).filter((t,a)=>t===e[a]).length,qe=(s,e)=>Array.from(e).findIndex((t,a)=>t!==s[a]);var ds=40,Ms=(s,e)=>s.length===e.length&&Array.from(s).filter((t,a)=>t!==e[a]).length===1;function ls(s,e){return Array.isArray(s)&&s.length>0&&s.every((t,a)=>{if(typeof t!="string")return!1;if(a===0)return t===e.first;let r=s[a-1];return rs(t)&&!e.nests.includes(t)&&typeof r=="string"&&Ms(r,t)})}function cs(s,e){if(!X(s))return null;let{rungs:t,past:a}=s;return!ls(t,e)||t.at(-1)===e.target||!Array.isArray(a)||!a.every(r=>ls(r,e))?null:{rungs:t,past:a}}var js={1:"Tap the R, then tap C on the keys.",2:"Each step has to make a real word.",3:"A green bar means the letter fits the sign.",6:"These words have four letters.",15:"These words have five letters."},y=s=>s.toUpperCase(),ps=s=>s===1?"1 step":`${s} steps`,Ls=1+Z.findIndex(s=>s.nests.length>0);function us(s,e,t){let a=t.target.length,r=s>e*1.55,o=r?Math.min(s*.55,470):Math.min(s-2,540),n=r?Math.min(56,Math.floor((e-6)/3)):Math.round(Math.max(34,Math.min(54,e*.11))),u=n*3+4,d=r?s-o-6:s,h=r?e:e-u-2,H=Math.max(22,Math.min(36,d*.085)),v=Math.floor(Math.min(66,(d-2*(H+14))/a,h*.33)),M=Math.round(Math.max(30,Math.min(v*1.12,h*.3,62))),B=Math.round(Math.max(28,M*.84)),Q=t.nests.length?h<170?22:30:0,V=8,ee=h<200?2:Math.min(14,Math.round(h*.022)),ge=Math.round(Math.max(28,Math.min(M*.74,h*.11))),U=h<200?1:Math.min(14,Math.round(h*.025)),F=U+B+Q+(h<200?4:14);return{width:s,height:e,side:r,keysW:o,keysH:u,rowH:n,zoneW:d,zoneH:h,climbW:H,pitch:v,tall:M,signH:B,signTop:U,nestH:Q,bar:V,gap:ee,pastH:ge,under:F,n:a,cx:d/2,ground:h-(h<200?0:8)}}var Se=(s,e)=>s.n*s.pitch/2+s.climbW+4+10*Math.min(1,Math.max(0,e/s.zoneH));function Ts(s){let e=Te(1),t=Ee(e),a=[e.first],r=[],o=us(360,500,e),n=-1,u=null,d=[],h=null,H=!1,v=()=>I(a,a.length-1),M=i=>s().stage.querySelector(i),B=()=>[...s().stage.querySelectorAll(".wl-tile")],Q=()=>({rungs:a,past:r.slice(-ds)}),V=()=>{B().forEach((i,l)=>{i.classList.toggle("picked",l===n),i.setAttribute("aria-pressed",String(l===n))});for(let i of s().stage.querySelectorAll(".wl-key"))i.classList.toggle("hinted",u?.key===i.dataset.c);for(let i of s().stage.querySelectorAll(".wl-past"))i.classList.toggle("hinted",u?.rung===Number(i.dataset.rung))},ee=(i,l)=>Array.from(i,(c,p)=>({letter:y(c),look:`${l!==void 0&&l[p]!==c?"fresh":""} ${c===e.target[p]?"fits":""}`})),ge=(i,l)=>{let c=M(".wl-climber");if(!c)return;let p=Math.min(o.tall*1.12,o.climbW*1.65),b={x:o.cx+o.n*o.pitch/2+1,y:i+o.tall-p};Object.assign(c.style,{left:`${b.x}px`,top:`${b.y}px`,width:`${o.climbW}px`,height:`${p}px`});let m=h;if(h=b,!l||!m||j())return;let f=m.x-b.x,z=m.y-b.y;c.animate([{translate:`${f}px ${z}px`,scale:"1.15 0.8"},{translate:`${f/2}px ${Math.min(z,0)-22}px`,scale:"0.9 1.12",offset:.45},{translate:"0 0",scale:"1.15 0.82",offset:.82},{translate:"0 0",scale:"1 1"}],{duration:420,easing:"ease-out"})},U=()=>{s().sub(`${ps(a.length-1)}, shortest ${t.best}`)},F=(i=!1)=>{let l=M(".wl-rungs");if(!l)return;let{cx:c,n:p,pitch:b,tall:m,pastH:f,bar:z,gap:S,under:te,ground:D}=o,q=a.length-1,W=f+z+S,A=Math.max(te,D-m-z-q*W),ae=c-p*b/2,G=[],_=(g,k,C)=>{let N=Se(o,k)*2;return`<div class="wl-rung ${C}" data-move="${g}" style="left:${c-N/2}px;width:${N}px;top:${k}px;height:${z}px"></div>`},L="";for(let g=1;A-g*W+f>=te-4;g++)G[q+g]=A-g*W,L+=_(q+g,A-g*W+f,"bare");for(let g=q-1;g>=0;g--){let k=A+m+z+S+(q-1-g)*W;if(k+f+z>D+3)break;G[g]=k;let C=I(a,g),N=ee(C,a[g-1]).map(Ie=>`<span class="wl-cell ${Ie.look}" style="width:${b}px"><b>${Ie.letter}</b></span>`).join("");L+=_(g,k+f,"")+pe({look:"wl-past",label:`Climb back down to ${C}`,data:{rung:g,move:g},art:N,style:`left:${ae}px;width:${p*b}px;top:${k}px;height:${f}px;font-size:${Math.min(f*.66,b*.62)}px`})}if(G[q]=A,L+=_(q,A+m,"now"),L+=`<div class="wl-now" data-move="${q}" style="left:${ae}px;top:${A}px;height:${m}px;width:${p*b}px;font-size:${Math.min(m*.66,b*.74)}px">${ee(v(),a[q-1]).map((g,k)=>pe({look:`wl-tile wl-cell ${g.look}`,label:`Letter ${k+1}, ${g.letter}${g.look.includes("fits")?", fits the sign":""}`,data:{i:k},art:`<b>${g.letter}</b>`,style:`width:${b}px`})).join("")}</div>`,l.innerHTML=L,i&&!j())for(let g of l.querySelectorAll("[data-move]")){let k=Number(g.dataset.move),C=d[k],N=G[k];N!==void 0&&(C===void 0?g.animate([{translate:"0 -26px",opacity:0},{translate:"0 0",opacity:1}],{duration:260,easing:"cubic-bezier(0.3, 1.6, 0.5, 1)"}):C!==N&&g.animate([{translate:`0 ${C-N}px`},{translate:"0 0"}],{duration:260,easing:"cubic-bezier(0.3, 1.35, 0.5, 1)"}))}d=G,ge(A,i),M(".wl-sign")?.querySelectorAll(".wl-goal").forEach((g,k)=>g.classList.toggle("lit",v()[k]===e.target[k])),V(),s().tool("undo").disabled=!r.length,U(),s().progress((t.best-t.away(v()))/t.best)},Ae=()=>{let{stage:i}=s();o=us(i.clientWidth,i.clientHeight,e);let{zoneW:l,zoneH:c,cx:p,n:b,signH:m,signTop:f,keysW:z,keysH:S,rowH:te}=o,D=Math.min(o.pitch,Math.round(m*1.05),48),q=b*D+22,W=L=>{let g=C=>p+L*(Se(o,C)+2),k=`M${g(f+m/2)} ${f+m/2}L${g(c)} ${c-3}`;return`<path d="${k}" class="wl-rail-edge"/><path d="${k}" class="wl-rail"/><path d="${k}" class="wl-rail-light"/>`},A=z/10<28?["abcdefghi","jklmnopqr","stuvwxyz"]:["qwertyuiop","asdfghjkl","zxcvbnm"],ae=z/I(A,0).length,G=A.map(L=>`<div class="wl-keyrow">${Array.from(L).map(g=>pe({look:"wl-key",label:y(g),data:{c:g},art:`<b>${y(g)}</b>`,style:`width:${ae}px;height:${te}px`})).join("")}</div>`).join(""),_=e.nests.map(L=>`<span class="wl-nest" role="img" aria-label="${L} is blocked by a wasp nest">${Me()}${y(L)}</span>`).join("");i.innerHTML=`<div class="wl" style="--fit:${J[3].hex};--no:${J[0].hex}">
      <svg class="wl-scene" viewBox="0 0 ${o.width} ${o.height}" aria-hidden="true">
        <ellipse cx="${p}" cy="${c-2}" rx="${Se(o,c)+18}" ry="${Math.min(9,c*.03)}" class="wl-floor"/>
        ${W(-1)}${W(1)}
      </svg>
      <div class="wl-sign" role="img" aria-label="Goal word: ${e.target}" style="left:${p-q/2}px;top:${f}px;width:${q}px;height:${m}px;font-size:${Math.min(m*.62,D*.74)}px">${Array.from(e.target).map(L=>`<span class="wl-goal" style="width:${D}px">${y(L)}</span>`).join("")}</div>
      <div class="wl-nests" style="width:${l}px;top:${f+m+2}px;height:${o.nestH}px">${_}</div>
      <div class="wl-rungs"></div>
      <div class="wl-climber">${Xe()}</div>
      <div class="wl-keys" style="width:${z}px;height:${S}px;left:${o.side?l+4:(o.width-z)/2}px;top:${o.side?(o.height-S)/2:o.height-S}px">${G}</div>
    </div>`,d=[],h=null,F()},se=i=>{if(s().over||n===i)return;n=i,u=null,V();let l=I(B(),i);P.pick(l),s().say(`Choose a letter to replace the ${y(v()[i]??"")}.`)},ms=(i,l)=>{let c=M(".wl-now");if(!c||j())return;let p=document.createElement("div");p.className="wl-now wl-ghost",p.style.cssText=c.style.cssText,p.setAttribute("aria-hidden","true"),p.innerHTML=Array.from(i).map((m,f)=>`<span class="wl-cell ${f===l?"wrong":""}" style="width:${o.pitch}px"><b>${y(m)}</b></span>`).join(""),c.parentElement?.parentElement?.append(p);let b=o.tall*1.5;p.animate([{translate:"0 0"},{translate:"-8px 0",offset:.1},{translate:"8px 0",offset:.2},{translate:"-6px 0",offset:.3},{translate:"4px 0",offset:.4,rotate:"0deg",opacity:1},{translate:`20px ${b}px`,rotate:"14deg",opacity:0}],{duration:600,easing:"cubic-bezier(0.5, 0, 0.8, 0.6)",fill:"forwards"}).addEventListener("finish",()=>{p.remove()})},be=i=>{r.push(a),a=i,n=-1,u=null,s().save(Q())},fe=i=>{if(s().over)return;let l=M(".wl-now");if(!l)return;if(n<0){s().say("Tap a letter in the word first."),P.refuse(l);return}let c=n,p=is(e,a,c,i);switch(p.kind){case"same":s().say(`That letter is already ${y(i)}.`),P.refuse(I(B(),c));return;case"nest":case"unknown":s().say(p.kind==="nest"?`${y(p.word)} has a wasp nest.`:`${y(p.word)} is not in the word list.`),P.refuse(l),ms(p.word,c);return;case"back":be(p.rungs),F(!0),P.drop(),s().say(`Back down to ${y(p.word)}.`);return;case"up":{let b=He(v(),e.target);be(p.rungs),s().say(""),F(!0);let m=I(B(),c),f=He(p.word,e.target),z=M(".wl-now");if(z&&P.place(z),T.note(p.rungs.length-2),j()||m.animate([{transform:"perspective(300px) rotateX(-180deg)",filter:"brightness(0.6)"},{transform:"perspective(300px) rotateX(-90deg)",offset:.45},{transform:"perspective(300px) rotateX(18deg)",offset:.8},{transform:"perspective(300px) rotateX(0)",filter:"brightness(1)"}],{duration:420,delay:70,fill:"backwards",easing:"ease-out"}),f>b){let S=m.getBoundingClientRect();s().sparks.burst({x:S.x+S.width/2,y:S.y+S.height/2,count:14,colors:ve,speed:220})}p.won?gs():f>b&&f===e.target.length-1&&s().praise(m,"So close");return}}},hs=i=>{if(s().over)return;be(a.slice(0,i+1)),F(!0);let l=M(".wl-now");l&&me(l),P.drop(),s().say(`Back down to ${y(v())}.`)},gs=()=>{let i=M(".wl-climber"),l=M(".wl-sign"),c=a.length-1,p=c>t.best?`The shortest ladder takes ${t.best}.`:"No ladder is shorter.";if(s().win(`${y(e.first)} to ${y(e.target)} in ${ps(c)}. ${p}`),!l)return;l.classList.add("won"),K(l,1.12);for(let f of l.children)f.classList.add("lit");if(!i||!h||j())return;let b=o.signTop+o.signH-h.y-i.offsetHeight,m=Math.min(l.offsetLeft+l.offsetWidth+2,o.zoneW-i.offsetWidth)-h.x;i.animate([{translate:"0 0"},{translate:`${m*.5}px ${b-34}px`,offset:.55,scale:"0.9 1.15"},{translate:`${m}px ${b}px`,offset:.85,scale:"1.15 0.85"},{translate:`${m}px ${b}px`,scale:"1 1"}],{duration:560,delay:160,easing:"ease-out",fill:"forwards"})},Ce=()=>{let i=r.pop();i&&(a=i,n=-1,u=null,s().save(Q()),s().say(""),F(!0),P.drop())},bs=()=>{let i=v(),l=t.nextWord(i);if(l===null)return;let c=qe(i,l),p=a.indexOf(l);if(p>=0){n=-1,u={rung:p},V(),T.pick(),s().say(`Go back down to ${y(l)}.`);return}if(u?.word===i&&n===c){let b=l[c]??"";u.key=b,V(),T.pick();let m=M(`.wl-key[data-c="${b}"]`);m&&K(m,1.25),s().say(`Change ${y(i[c]??"")} to ${y(b)} to make ${y(l)}.`);return}n=c,u={word:i},V(),P.pick(I(B(),c)),s().say(`Change the ${y(i[c]??"")}. Hint again for more.`)},fs=i=>{let{c:l,i:c,rung:p}=i.dataset;l!==void 0?fe(l):c!==void 0?se(Number(c)):p!==void 0&&hs(Number(p))};return{id:"wordladder",title:"Word ladder",levels:Z.length,lessons:[{id:"basics",title:"Climb to the sign",text:"Tap a letter, then a key. Each rung changes one letter and has to be a real word.",art:Ye(),from:1},{id:"nest",title:"Wasp nests",text:"Some words have a wasp nest. You cannot climb on them.",art:Ze(),from:Ls}],tools:[{id:"undo",label:"Undo",icon:"undo",act:Ce},{id:"hint",label:"Hint",icon:"hint",main:!0,act:bs}],start:(i,l)=>{e=Te(i),t=Ee(e);let c=cs(l,e);a=c?.rungs??[e.first],r=c?.past??[],n=-1,u=null;let{stage:p}=s();if(U(),Ae(),H||(H=!0,Fe(p,".wl-key, .wl-tile, .wl-past",fs),ie(".wl-key, .wl-tile"),addEventListener("keydown",m=>{if(s().over||m.ctrlKey||m.metaKey||m.altKey||document.querySelector(".veil:not([hidden])"))return;let f=e.target.length;/^[a-z]$/i.test(m.key)?fe(m.key.toLowerCase()):m.key==="ArrowRight"?se((n+1)%f):m.key==="ArrowLeft"?se(n<=0?f-1:n-1):m.key==="Backspace"&&Ce()})),a.length<2){let[m,f]=e.nests;s().say(f!==void 0?`${y(m??"")} and ${y(f)} have wasp nests.`:m!==void 0?`${y(m)} has a wasp nest.`:js[i]??"")}M(".wl-now")&&_e(B())},resize:()=>{let{stage:i}=s();(i.clientWidth!==o.width||i.clientHeight!==o.height)&&Ae()},solve:()=>{for(;!s().over;){let i=v(),l=t.nextWord(i);if(l===null)return;let c=qe(i,l);n!==c&&se(c),fe(l[c]??"")}}}}ce.open(Ts);
