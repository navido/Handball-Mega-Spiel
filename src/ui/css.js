// Styles as a string; createUI puts them into the page. Navy = panels, yellow = "go on here".
// The styles of the league career are beside its screens in career/.
import { careerCss } from './career/index.js';
import { shootoutCss } from './shootout.js';

export const CSS = `
.hms{--navy:#101a42;--panel:rgba(16,26,66,.88);--sun:#ffd23f;--sunDeep:#d99a00;--sky:#8fd0ff;
--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px);
--sl:max(14px,env(safe-area-inset-left,0px));--sr:max(14px,env(safe-area-inset-right,0px));
position:fixed;inset:0;z-index:10;pointer-events:none;overflow:hidden;color:#fff;
font:700 clamp(14px,4.3vmin,25px)/1.2 ui-rounded,"SF Pro Rounded","Hiragino Maru Gothic ProN",Nunito,"Arial Rounded MT Bold",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;-webkit-text-size-adjust:100%}
.hms *{box-sizing:border-box;margin:0}
.hms svg{display:block;width:1.5em;height:1.5em;flex:none}
.hms [hidden]{display:none!important}
.hms button{pointer-events:auto;touch-action:manipulation;font:inherit;color:inherit;border:0;cursor:pointer;min-width:48px;min-height:48px;
display:inline-flex;align-items:center;justify-content:center;gap:.45em;border-radius:1em;background:var(--panel);padding:.35em .8em;transition:transform .14s cubic-bezier(.2,1.8,.4,1),filter .14s}
.hms button:active{transform:translateY(3px) scale(.95);filter:brightness(1.15);transition-duration:.03s}
.hms button:focus-visible{outline:4px solid var(--sky);outline-offset:3px}
.hms .go{background:linear-gradient(#ffe57a,var(--sun) 45%,#ffc21f);color:var(--navy);font-weight:900;font-size:1.65em;border-radius:.75em;padding:.3em .95em .34em .75em;box-shadow:0 .2em 0 var(--sunDeep),0 .35em .8em rgba(0,0,0,.35)}
.hms .go:active{box-shadow:0 .06em 0 var(--sunDeep)}
.hms .round{border-radius:50%;padding:0;width:max(48px,2.9em);height:max(48px,2.9em)}
.hms .ink{text-shadow:0 0 .12em var(--navy),.05em .05em 0 var(--navy),-.05em .05em 0 var(--navy),.05em -.05em 0 var(--navy),-.05em -.05em 0 var(--navy),0 .07em 0 var(--navy),0 .13em 0 var(--navy),0 -.06em 0 var(--navy),.07em 0 0 var(--navy),-.07em 0 0 var(--navy)}
.hms-screen{position:absolute;inset:0}

/* menu: everything in the left part, the hall stays visible on the right */
.hms-menu{padding:calc(12px + var(--st)) var(--sr) calc(14px + var(--sb)) calc(var(--sl) + .6em);display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;
background:linear-gradient(90deg,rgba(16,26,66,.55),rgba(16,26,66,.18) 42%,rgba(16,26,66,0) 60%)}
.hms-title{font-weight:900;line-height:.94;letter-spacing:-.01em;transform:rotate(-3deg);transform-origin:0 50%;padding-top:.7em}
.hms-title span{display:block;font-size:min(2.1em,4.6vw)}
.hms-title span+span{font-size:min(2.95em,6.4vw);color:var(--sun)}
.hms-menu .go{font-size:2.05em;margin-left:.1em}
.hms-versus{display:flex;align-items:center;gap:.4em;font-weight:800;font-size:1.05em}
.hms-versus i{font-style:normal;opacity:.85;margin:0 .15em}
.hms-corner{position:absolute;top:calc(12px + var(--st));right:var(--sr);display:flex;gap:10px;align-items:center}
.hms-version{position:absolute;right:var(--sr);bottom:calc(10px + var(--sb));font-size:14px}
.hms-seg{display:flex;background:var(--panel);border-radius:1em;padding:4px;gap:4px}
.hms-seg button{background:transparent;border-radius:.8em;padding:.2em .7em}
.hms-seg button[aria-checked=true]{background:#fff;color:var(--navy)}
.hms-diff button{flex-direction:column;gap:.1em;min-width:5.4em;line-height:1.1}
.hms-diff .st{display:flex;color:#6f7cab}
.hms-diff .st svg{width:1.15em;height:1.15em}
.hms-diff .st .on{color:var(--sun)}
.hms-diff button[aria-checked=true] .on{color:#e39a00}
.hms-diff button[aria-checked=true] .st{color:#c9cfe6}
/* mode "legend": purple, below the three others */
.hms-diff{flex-wrap:wrap}
.hms .hms-diff button[data-v=legend]{flex:1 0 100%;flex-direction:row;gap:.5em;min-height:36px;background:linear-gradient(100deg,#5a24b8,#a03be0);color:#fff}
.hms .hms-diff button[data-v=legend][aria-checked=true]{background:linear-gradient(100deg,#8a45f0,#d45cff);box-shadow:inset 0 0 0 3px #fff}
.hms .hms-screen svg.on.leg{color:#d58bff}.hms .hms-diff [data-v=legend] svg.on.leg{color:#ffe27a}.hms-stars .on.leg{filter:drop-shadow(0 .12em 0 #6a2bb8)}

/* team editor: the controls on the left 60 %, the 3D preview on the right (FREE in view/camera.js) */
.hms .crest{width:100%;height:100%;filter:drop-shadow(0 1px 1px rgba(0,0,0,.4))}
.hms .cr{width:1.9em;height:1.9em;flex:none;display:inline-block}
.hms .hms-mine{font-size:1.25em;font-weight:900;border-radius:1em;background:var(--panel);padding:.4em .9em .4em .6em}
.hms-team{font-size:16px}
.hms-panel{position:absolute;left:0;top:0;bottom:0;width:60%;padding:calc(8px + var(--st)) 10px calc(8px + var(--sb)) var(--sl);background:rgba(16,26,66,.93);display:flex;flex-direction:column;gap:8px;pointer-events:auto}
.hms-tabs{display:flex;gap:6px;align-items:center}
.hms-tabs .hms-seg{flex:1;background:rgba(255,255,255,.1)}
.hms-tabs .hms-seg button{flex:1;min-width:0;min-height:40px;padding:0 4px;font-weight:800}
.hms .tool{min-width:44px;min-height:46px;padding:0;background:rgba(255,255,255,.16)}
.hms .tool:disabled{opacity:.35}
.hms-page{flex:1;min-height:0;overflow-y:auto;touch-action:pan-y;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;justify-content:space-evenly;gap:4px}
.hms-opt{display:flex;align-items:center;gap:6px;flex:none}
.hms-opt>span{width:60px;flex:none;font-size:14px;font-weight:800;line-height:1.05}
.hms-opt>div[role=radiogroup]{flex:1;display:flex;min-width:0}
.hms-opt button{flex:1;min-width:0;min-height:44px;padding:0;background:transparent;border-radius:12px}
.hms-opt .pics{gap:4px}
.hms-opt .pics button{background:rgba(255,255,255,.12);max-width:64px}
.hms-opt .pics svg{width:28px;height:28px}
.hms-opt .pics button[aria-checked=true]{background:#fff;color:var(--navy)}
.hms-opt .dots i{width:32px;height:32px;flex:none;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 2px rgba(255,255,255,.55);display:flex;align-items:center;justify-content:center}
.hms-opt .dots button[aria-checked=true] i{box-shadow:0 0 0 2px var(--navy),0 0 0 5px var(--sun)}
.hms-opt .dots button[aria-checked=true] i::after{content:"";width:11px;height:19px;margin-top:-5px;border:solid var(--ink);border-width:0 4px 4px 0;transform:rotate(42deg)}
.hms .pat{width:34px;height:30px;border-radius:6px;border:2px solid #fff;background:var(--shirt)}
.hms-opt button[aria-checked=true] .pat{border-color:var(--navy)}
.hms .sides{background:linear-gradient(90deg,var(--accent) 16%,var(--shirt) 16% 84%,var(--accent) 84%)}
.hms .stripes{background:repeating-linear-gradient(90deg,var(--shirt) 0 5px,var(--accent) 5px 10px)}
.hms .hoops{background:repeating-linear-gradient(0deg,var(--shirt) 0 5px,var(--accent) 5px 10px)}
.hms .sash{background:linear-gradient(45deg,var(--shirt) 36%,var(--accent) 36% 64%,var(--shirt) 64%)}
.hms .half{background:linear-gradient(90deg,var(--shirt) 50%,var(--accent) 50%)}
.hms .dots.pat{background:radial-gradient(circle,var(--accent) 34%,transparent 38%) 0 0/10px 10px var(--shirt)}
.hms .checks{background:repeating-conic-gradient(var(--accent) 0 25%,var(--shirt) 0 50%) 0 0/12px 12px}
.hms .stars.pat{display:inline-flex;align-items:center;justify-content:center;color:var(--accent);font:900 11px/9px sans-serif}
.hms .stars.pat::before{content:"★★\\A★★";white-space:pre}
.hms .zigzag{background:linear-gradient(135deg,var(--accent) 25%,transparent 25%) 0 0/10px 10px,linear-gradient(225deg,var(--accent) 25%,transparent 25%) 0 0/10px 10px var(--shirt)}
.hms input{pointer-events:auto;-webkit-user-select:text;user-select:text;touch-action:manipulation;flex:1;min-width:0;width:100%;height:44px;border:0;border-radius:12px;padding:0 12px;font:inherit;font-size:18px;font-weight:800;background:#fff;color:var(--navy);-webkit-appearance:none;appearance:none}
.hms input:focus{outline:4px solid var(--sky)}
.hms-squad{display:flex;gap:5px;flex:none}
.hms-squad button{flex:1;min-width:0;min-height:44px;padding:0;background:rgba(255,255,255,.14);font-weight:900;font-size:18px;border-radius:12px}
.hms-squad button[aria-checked=true]{background:var(--sun);color:var(--navy)}
.hms-nr{display:flex;align-items:center;flex:none}
.hms-nr button{flex:none;width:44px;background:rgba(255,255,255,.16);font-size:24px;font-weight:900}
.hms-nr b{min-width:42px;text-align:center;font-size:22px;font-weight:900;font-variant-numeric:tabular-nums}
.hms-badge{position:absolute;left:60%;right:0;top:calc(10px + var(--st));padding:0 var(--sr) 0 10px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:22px;font-weight:900;white-space:nowrap}
.hms-badge b{min-width:0;overflow:hidden;text-overflow:ellipsis;padding:4px}
.hms-badge.long{font-size:15px}
.hms-badge span{width:44px;height:44px;flex:none}
.hms-team .go{position:absolute;left:calc(80% - var(--sr)/2 + 5px);transform:translateX(-50%);bottom:calc(12px + var(--sb));font-size:22px}
.hms-team .go:active{transform:translateX(-50%) translateY(3px) scale(.95)}
.hms-out u{text-decoration:none}

/* locked choices and prizes */
.hms-opt button em{display:none;position:absolute;right:1px;top:1px;color:var(--sun)}
.hms-opt button.locked{position:relative}
.hms-opt button.locked em{display:block}
.hms .hms-opt em svg{width:15px;height:15px}
.hms-opt button.locked>:first-child{opacity:.35}
.hms-opt .pics.two{flex-wrap:wrap}
.hms-opt .pics.two button{flex:0 0 calc(12.5% - 3.5px);min-height:42px}
.hms-note{position:absolute;left:80%;transform:translateX(-50%);top:calc(64px + var(--st));background:#fff;color:var(--navy);border-radius:12px;padding:8px 12px;font-weight:900;text-align:center;width:max-content;max-width:36%}

/* World Cup: the podium is on the left of the ceremony (view/podium.js), the 3D cup on the right of the ranking (placeWorldCup in view/trophy.js).
   The texts wait for the podium, see shared/ceremony.js. The button is there early, so nobody has to wait. */
.hms-final{pointer-events:auto;background:linear-gradient(90deg,rgba(16,26,66,0) 50%,rgba(16,26,66,.5) 78%)}
.hms-final .txt{position:absolute;left:56%;right:var(--sr);top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6em;text-align:center}
.hms-final h2{font-size:min(2.6em,5.4vw);line-height:1;font-weight:900;color:var(--sun);animation:hms-prize .4s 3.2s backwards ease-out}
.hms-final .us{animation:hms-prize .4s 3.5s backwards ease-out}
.hms-final .hms-stars,.hms-final p{animation:hms-prize .4s 5.2s backwards ease-out}
.hms-final .go{animation:hms-prize .4s 1.2s backwards ease-out}
.hms-final .us{display:flex;align-items:center;gap:.4em;font-size:1.5em;max-width:100%}
.hms-final .us b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:.15em}
.hms-final p{font-size:1.25em;font-weight:800}
.hms-final .new{font-size:1em;padding:.3em .9em;border-radius:99px;background:linear-gradient(100deg,#8a45f0,#d45cff);color:#fff;animation-delay:6s}
.hms-rank{font-size:16px;pointer-events:auto;background:linear-gradient(90deg,rgba(16,26,66,.7) 60%,rgba(16,26,66,.45))}
.hms-rank .list{position:absolute;left:var(--sl);width:calc(66% - var(--sl));top:calc(8px + var(--st));bottom:calc(8px + var(--sb));display:flex;flex-direction:column;padding:6px 10px 8px;border-radius:20px;background:linear-gradient(165deg,rgba(42,60,140,.97),rgba(16,26,66,.97) 46%);box-shadow:inset 0 2px 0 rgba(255,255,255,.22),0 10px 26px rgba(5,12,40,.5)}
.hms-rank header{display:flex;align-items:baseline;justify-content:space-between;padding:0 12px 3px 8px}
.hms-rank h2{font-size:23px;font-weight:900;line-height:1.1}
.hms-rank header span{font-size:14px;color:#b9c6f5}
.hms-rank ol{list-style:none;padding:0;flex:1;min-height:0;display:flex;flex-direction:column;gap:2px}
.hms-rank li{flex:1;min-height:0;display:flex;align-items:center;gap:9px;padding:0 14px 0 6px;border-radius:9px;background:rgba(255,255,255,.08);font-weight:800;line-height:1}
.hms-rank li>b:first-child{width:26px;text-align:right;font-weight:900;font-variant-numeric:tabular-nums}
.hms-rank li:nth-child(1)>b:first-child{color:var(--sun)}
.hms-rank li .cr{width:24px;height:24px}
.hms-rank li u{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-decoration:none;line-height:1.3}
.hms-rank li .st{display:flex;color:#3d4a80}
.hms-rank li .st svg{width:15px;height:15px}
.hms-rank li .st .on{color:var(--sun)}
.hms-rank li .n{min-width:22px;text-align:right;font-size:18px;font-weight:900;font-variant-numeric:tabular-nums}
.hms-rank li.me{position:relative;z-index:1;background:linear-gradient(#ffe57a,var(--sun));color:var(--navy);box-shadow:0 2px 8px rgba(0,0,0,.4)}
.hms-rank li.me>b:first-child{color:var(--navy)}
.hms-rank li.move{animation:hms-climb .8s .35s backwards cubic-bezier(.5,0,.2,1)}
.hms-rank .cup{position:absolute;left:66%;right:0;top:calc(8px + var(--st));bottom:calc(12px + var(--sb));padding:0 var(--sr) 0 12px;display:flex;flex-direction:column;align-items:center;gap:7px;text-align:center}
.hms-rank .cup h3{font-size:21px;font-weight:900;line-height:1.1}
.hms-rank .cup .room{flex:1;width:100%;min-height:44px;background:none;box-shadow:none;display:flex;align-items:flex-end;justify-content:flex-end;padding:0}
.hms-rank .cup .room svg{width:34px;height:34px;padding:7px;border-radius:50%;background:var(--panel);color:var(--sun)}
.hms-rank .cup .room:disabled{opacity:1}
.hms-rank .cup .room:disabled svg{display:none}
.hms-rank .cup p{display:grid;grid-template-columns:1fr auto;gap:3px 8px;align-items:center;width:100%;background:var(--panel);border-radius:14px;padding:7px 12px;font-size:14px;line-height:1.15}
.hms-rank .cup p b,.hms-rank .cup p span{grid-column:1/-1}
.hms-rank .cup p b{color:var(--sun);font-size:16px;font-weight:900}
.hms-rank .bar{height:9px;border-radius:5px;background:rgba(255,255,255,.2);overflow:hidden}
.hms-rank .bar i{display:block;height:100%;border-radius:5px;background:var(--sun)}
.hms-rank small{font-size:14px;font-weight:900}
.hms-rank .go{font-size:22px}
/* training: the lessons in two rows, the result card, and the task during a lesson */
.hms-menu .hms-mine svg{width:1.6em;height:1.6em;color:var(--sun)}
.hms-menu .hms-mine.call{box-shadow:0 0 0 3px var(--sun)}
.hms-school{font-size:16px;background:rgba(16,26,66,.62);display:flex;flex-direction:column;gap:10px;padding:calc(10px + var(--st)) var(--sr) calc(12px + var(--sb)) var(--sl)}
.hms-school header{display:flex;align-items:center;justify-content:space-between}
.hms-school h2{font-size:32px;font-weight:900}
.hms-school .sum{display:flex;align-items:center;gap:5px;background:var(--panel);border-radius:14px;padding:6px 12px;font-size:18px;font-weight:900}
.hms-school .sum svg{color:var(--sun)}
.hms-school .list{flex:1;min-height:0;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 1fr;gap:12px}
.hms-school .list button{flex-direction:column;gap:6px;min-width:0;border-radius:18px;padding:6px;background:linear-gradient(165deg,rgba(42,60,140,.97),rgba(16,26,66,.97) 60%)}
.hms-school .list button>svg{width:42px;height:42px}
.hms-school .list b{font-size:18px;font-weight:900;line-height:1.05}
.hms-school .list .won>svg{color:var(--sky)}
.hms-school .list .next{box-shadow:0 0 0 4px var(--sun)}
.hms-school .st{display:flex;color:#4a5890}
.hms-school .st .on{color:var(--sun)}
.hms-school .list .go{flex-direction:row;font-size:26px;background:linear-gradient(#ffe57a,var(--sun) 45%,#ffc21f)}
.hms-road{display:flex;gap:.7em;color:var(--sun)}
.hms-road svg{width:2em;height:2em}
.hms-task{position:absolute;top:calc(5px + var(--st));left:50%;transform:translateX(-50%);height:44px;display:flex;align-items:center;gap:9px;padding:0 14px 0 10px;border-radius:14px;background:var(--panel);font-size:18px;white-space:nowrap}
.hms-task b{display:block;font-weight:900;line-height:1.1}
.hms-task small{display:block;font-size:13px;line-height:1.1;color:#c9d6ff}
.hms-task>svg{color:var(--sky)}
.pips{display:flex;gap:2px;color:#5a689e}
.pips .on{color:var(--sun);animation:hms-land .3s ease-out}
.hms-tasks{display:flex;gap:6px}
.hms-hud .hms-tasks{position:absolute;left:var(--sl);top:calc(49px + var(--st))}
.hms-hud .hms-tasks:not([hidden])~.hms-out.h{top:calc(84px + var(--st))}
.hms-tasks div{display:flex;align-items:center;gap:4px;background:var(--panel);border-radius:10px;padding:4px 8px 4px 6px;font-size:15px}
.hms .hms-tasks svg{width:20px;height:20px}
.hms-tasks .on{background:var(--sun);color:var(--navy)}
[data-screen=lesson].cup .hms-card{gap:.4em;padding-top:.6em;padding-bottom:.8em}
[data-screen=lesson].cup h2{font-size:1.6em}[data-screen=lesson].cup .go{font-size:1.35em}
.hms-card .hms-tasks div{font-size:18px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}

/* world map: map on the left, the chosen country on the right */
/* the 3D map of the view is behind it. A soft dark edge lifts the buttons */
.hms-world{font-size:16px;background:radial-gradient(ellipse at 32% 50%,rgba(6,20,60,0) 55%,rgba(6,20,60,.5));pointer-events:auto;display:flex}
.hms-map{position:relative;flex:1;min-width:0}
.hms-map [data-land]{position:absolute;width:48px;height:48px;min-height:0;margin:-24px 0 0 -24px;padding:0;background:none;border-radius:50%;transition:none}
.hms-map .crest{width:38px;height:38px;filter:drop-shadow(0 4px 2px rgba(5,20,50,.45))}
.hms-map .open::before{content:"";position:absolute;inset:1px;border-radius:50%;border:4px solid var(--sun);animation:hms-wave 2.200s infinite ease-out}
.hms-map em{display:none;position:absolute;inset:0;align-items:center;justify-content:center}
.hms-map .shut .crest{filter:grayscale(1) brightness(.6);opacity:.8}
.hms-map .shut em{display:flex}
.hms-map [data-land] i{position:absolute;left:-3px;top:-3px;min-width:19px;height:19px;border-radius:10px;background:var(--navy);box-shadow:0 0 0 2px #fff;font:900 13px/19px sans-serif;font-style:normal;text-align:center}
.hms-map [data-land=germany] i{left:auto;right:-3px} /* on a small phone the marker of Denmark is close on the left */
.hms-map [data-land].won i{background:#1f9d55}
.hms-map [data-land].open i{background:var(--sun);color:var(--navy)}
.hms-map [data-land]>span{position:absolute;left:0;right:0;bottom:-9px;display:flex;justify-content:center;color:#24356f}
.hms-map [data-land]>span svg{width:17px;height:17px;margin:0 -1px;stroke:#fff;stroke-width:1}
.hms-map [data-land]>span .on{color:var(--sun);stroke:var(--navy)}
.hms-map [data-land][aria-checked=true]{box-shadow:0 0 0 4px var(--sun),0 6px 12px 3px rgba(5,20,50,.5);background:rgba(16,26,66,.6)}
.hms-map .open .crest{animation:hms-pulse 1.1s infinite alternate ease-in-out}
.hms-back{position:absolute!important;left:var(--sl);top:calc(8px + var(--st))}
/* the way to the ranking */
.hms .hms-rankpill{position:absolute;left:calc(var(--sl) + 56px);top:calc(8px + var(--st));border-radius:24px;padding:0 14px 0 10px;font-size:17px;font-weight:900;white-space:nowrap}
.hms-rankpill svg{color:var(--sun)}
.hms-total{position:absolute;left:var(--sl);bottom:calc(10px + var(--sb));display:flex;align-items:center;gap:5px;background:var(--panel);border-radius:14px;padding:6px 12px;font-size:18px;font-weight:900}
.hms-total svg{color:var(--sun)}
.hms-total .leg{display:flex;align-items:center;gap:5px;margin-left:7px}.hms-total .leg svg{color:#d58bff}
.hms-place{width:37%;max-width:330px;flex:none;position:relative;z-index:1;background:linear-gradient(#1d2b6b,#101a42 55%);box-shadow:-8px 0 22px rgba(5,15,45,.5);padding:calc(12px + var(--st)) var(--sr) calc(12px + var(--sb)) 14px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;gap:5px;overflow-y:auto}
.hms-place h2{font-size:26px;font-weight:900;line-height:1.05}
.hms-place .who{align-self:stretch;display:flex;align-items:center;gap:10px;text-align:left;font-size:16px;line-height:1.1;background:linear-gradient(105deg,rgba(255,255,255,.22),rgba(255,255,255,0) 60%) var(--c);color:var(--ink);border-radius:14px;padding:8px 10px;box-shadow:0 4px 0 rgba(0,0,0,.28)}
.hms-place .who>div{min-width:0}
.hms-place .who .cr{width:50px;height:50px}
.hms-place.shut .who{filter:saturate(.35) brightness(.8)}
.hms-place.turn .who{animation:hms-side .22s ease-out}
.hms-place.turn .how,.hms-place.turn .gift{animation:hms-side .28s ease-out}
.hms-place .how{min-height:2.4em;display:flex;align-items:center}
.hms-place .gift,.hms-prize{display:flex;align-items:center;gap:8px;color:var(--sun);font-weight:900;background:rgba(255,210,63,.13);border-radius:999px;padding:5px 14px}
.hms-prize{font-size:1.2em}.hms-prize:empty{display:none}
.hms .gift svg,.hms-prize svg{width:28px;height:28px}
.gift .pat,.hms-prize .pat{--shirt:#fff;--accent:#1478d4;display:block}
.hms-place .hms-diff{align-self:stretch}
.hms-place .hms-diff button{flex:1;min-width:0;padding:.2em 0;font-size:14px}
.hms .go:disabled{opacity:.4;filter:grayscale(1)}
.hms-place .go{font-size:24px}

/* TV intro: the stadium stays visible, texts are at the bottom. A tap anywhere goes on */
.hms-intro{overflow:hidden}
.hms-wipe{position:absolute;inset:-2% -35%;display:flex}
.hms-wipe i{flex:1;background:var(--c)}.hms-wipe i+i{border-left:14px solid #fff}
.hms-live-tv{position:absolute;top:calc(12px + var(--st));left:var(--sl);display:flex;align-items:center;gap:7px;font-size:18px;font-weight:900;letter-spacing:.06em}
.hms-live-tv i{width:13px;height:13px;border-radius:50%;background:#ff3b4a;box-shadow:0 0 0 2px #fff;animation:hms-pulse .6s infinite alternate}
.hms-lower{position:absolute;left:var(--sl);bottom:calc(16px + var(--sb));max-width:70%;display:flex;align-items:center;gap:10px;animation:hms-slide .45s cubic-bezier(.2,1,.4,1)}
.hms-lower.place{flex-direction:column;align-items:flex-start;gap:0;background:var(--panel);border-left:9px solid var(--sun);border-radius:12px;padding:8px 20px 9px 14px}
.hms-lower.place b{font-size:30px;font-weight:900;line-height:1.1}
.hms-lower.place span{font-size:18px;color:var(--sun)}
.hms-lower .tm{display:flex;align-items:center;gap:9px;min-width:0;background:var(--c);color:var(--ink);border-radius:14px;padding:8px 14px;font-size:20px}
.hms-lower .tm b{font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hms-lower .cr{width:42px;height:42px;flex:none}
.hms-lower>i{font-style:normal;font-size:26px;text-shadow:0 1px 4px var(--navy)}
.hms .hms-skip{position:absolute;inset:0;width:100%;height:100%;border-radius:0;background:none;align-items:flex-end;justify-content:flex-end;padding:0 var(--sr) calc(16px + var(--sb)) 0}
.hms .hms-skip:active{transform:none}
.hms .hms-skip:focus-visible{outline:none}
.hms .hms-skip:focus-visible>span{outline:4px solid var(--sky);outline-offset:3px}
.hms-skip>span{display:flex;align-items:center;gap:6px;background:var(--sun);color:var(--navy);border-radius:14px;padding:9px 16px 9px 11px;font-size:20px;font-weight:900}

/* coin toss: a wide picture like on TV. The two sides of the coin are large buttons */
.hms-toss::before,.hms-toss::after{content:"";position:absolute;left:0;right:0;height:7%;background:#050914}
.hms-toss::before{top:0}.hms-toss::after{bottom:0}
.hms-toss .hms-live-tv{top:calc(9% + var(--st))}
.hms .hms-toss .hms-skip{inset:auto 0 0 auto;width:auto;height:auto;padding:12px var(--sr) calc(10vh + var(--sb)) 12px}
.hms-ask{position:absolute;left:0;right:0;bottom:calc(9vh + var(--sb));display:flex;flex-direction:column;align-items:center;gap:8px;animation:hms-rise .35s ease-out}
.hms-ask b{font-size:1.9em;font-weight:900}
.hms-ask>div{display:flex;gap:26px}
.hms .hms-coin{width:88px;height:88px;padding:0;border-radius:50%;color:#8a5200;background:radial-gradient(circle at 35% 28%,#fff3b8,#ffcf3f 45%,#e09a10);box-shadow:inset 0 0 0 5px rgba(138,82,0,.55),0 6px 0 #a86400,0 10px 22px rgba(0,0,0,.5)}
.hms .hms-coin svg{width:56px;height:56px;animation:hms-pulse .6s infinite alternate ease-in-out}
.hms .hms-coin+.hms-coin svg{animation-delay:.6s}
.hms .hms-coin.ball{color:#3d5384;background:radial-gradient(circle at 35% 28%,#fff,#dfe7f4 45%,#a9b8d4);box-shadow:inset 0 0 0 5px rgba(61,83,132,.5),0 6px 0 #6b7da6,0 10px 22px rgba(0,0,0,.5)}
.hms-toss .hms-lower{bottom:calc(10vh + var(--sb))}
.hms-toss .hms-lower .tm{transition:opacity .3s,filter .3s}
.hms-toss .hms-lower .tm.lost{opacity:.45;filter:saturate(.4)}
.hms-disc{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;flex:none;color:#8a5200;background:#ffcf3f;box-shadow:inset 0 0 0 2px rgba(138,82,0,.6)}
.hms-disc.ball{color:#3d5384;background:#dfe7f4;box-shadow:inset 0 0 0 2px rgba(61,83,132,.6)}
.hms .hms-disc svg{width:24px;height:24px}
.hms-won{position:absolute;left:calc(var(--sl) + 336px);right:calc(var(--sr) + 130px);bottom:calc(10vh + var(--sb));text-align:center}
.hms-won b{display:block;font-size:3.2em;line-height:1.05;font-weight:900;color:var(--sun);animation:hms-pop .38s cubic-bezier(.2,1.7,.4,1)}
.hms-won span{display:block;font-size:1.5em;font-weight:800;margin-top:.2em}
/* small phones: long names of clubs need the whole width, so the winner stands above the two teams, and the teams of the intro are smaller */
@media (max-width:740px){.hms-won{left:var(--sl);right:var(--sr);bottom:calc(10vh + 66px + var(--sb))}.hms-won b{position:absolute;right:0;bottom:1.2em;width:34%;font-size:2.6em}.hms-won span{white-space:nowrap} /* the word beside the coin, not on it */
.hms-lower[data-card=teams]{max-width:calc(100% - var(--sl) - var(--sr) - 112px);gap:6px}.hms-lower[data-card=teams] .tm{font-size:14px;gap:6px;padding:8px 9px}.hms-lower[data-card=teams] .cr{width:28px;height:28px}.hms-lower[data-card=teams]>i{font-size:18px}}

/* match HUD, in px so that it never grows above 44 px */
.hms-hud{position:absolute;inset:0;font-size:16px}
.hms-bar{position:absolute;top:calc(5px + var(--st));left:50%;transform:translateX(-50%);height:38px;display:flex;align-items:stretch;border-radius:12px;overflow:hidden;background:var(--panel);font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}
.hms-bar>div{display:flex;align-items:center;justify-content:center;padding:0 10px}
.hms-bar .tm{background:var(--c);color:var(--ink);letter-spacing:.03em;min-width:52px}
.hms-bar .sc{font-size:23px;min-width:40px;padding:0 6px}
.hms-bar .ck{flex-direction:column;line-height:1;min-width:66px;background:rgba(255,255,255,.1)}
.hms-bar .ck b{font-size:18px;font-weight:900}
.hms-bar .ck small{font-size:11px;font-weight:700;opacity:.85;margin-top:1px}
.hms-bar .ck b{transition:opacity .25s}
.hms-bar .ck.calm b{opacity:.6}
.hms-bar .ck.late b{color:var(--sun)}
.hms-watch{position:absolute!important;right:var(--sr);bottom:calc(16px + var(--sb));z-index:2;display:flex;align-items:center;gap:8px;animation:hms-slide .3s ease-out}
.hms-watch[hidden]{display:none}
.hms-replay::before,.hms-replay::after{content:"";position:absolute;left:0;right:0;height:7%;background:#0b1430}
.hms-replay::before{top:0}.hms-replay::after{bottom:0}
.hms-replay .hms-live-tv{top:calc(9% + var(--st))}
.hms-replay .hms-lower{bottom:calc(11vh + var(--sb))}
.hms .hms-replay .hms-skip{padding-bottom:calc(11vh + var(--sb))}
.hms-replay .hms-lower .why{font-size:22px;font-weight:900;color:var(--sun)}
.hms-pause{position:absolute!important;top:calc(2px + var(--st));right:calc(var(--sr) - 4px);background:transparent!important;padding:0!important}
.hms-pause::before{content:"";position:absolute;inset:5px 3px;border-radius:12px;background:var(--panel);z-index:-1}
.hms-pause{isolation:isolate}
.hms-turn{position:absolute;top:calc(5px + var(--st));left:var(--sl);height:38px;display:flex;align-items:center;gap:7px;padding:0 14px 0 9px;border-radius:19px;background:var(--panel);font-weight:800;white-space:nowrap}
.hms-turn.ready{background:#fff;color:var(--navy)}
.hms-turn svg{width:22px;height:22px}
.hms-turn.attack{background:var(--home);color:var(--homeInk)}
.hms-turn.save,.hms-turn.throw{background:var(--sun);color:var(--navy);font-weight:900;animation:hms-pulse .5s infinite alternate}
.hms-glow{position:absolute;inset:0;box-shadow:inset 0 0 0 6px var(--sun),inset 0 0 46px 4px rgba(255,210,63,.55);opacity:0;transition:opacity .12s}
.hms-glow.on{opacity:1}
.hms-out{position:absolute;top:calc(49px + var(--st));display:flex;flex-direction:column;gap:5px}
.hms-out.h{left:var(--sl)}.hms-out.a{right:var(--sr)}
.hms-out div{display:flex;align-items:center;gap:6px;background:var(--panel);border-radius:10px;padding:3px 9px 3px 4px;font-size:15px;font-variant-numeric:tabular-nums}
.hms-out b{background:var(--c);color:var(--ink);border-radius:7px;min-width:26px;text-align:center;padding:2px 4px;font-weight:900}
.hms-out span{color:var(--sun);font-weight:900;min-width:26px;text-align:right}

/* short messages */
.hms-msg{position:absolute;left:0;right:0;top:27%;text-align:center;font-weight:900;padding:0 var(--sr) 0 var(--sl)}
.hms-msg b{display:block;font-weight:900;line-height:1.05}
.hms-msg span{display:block;font-size:1.5em;font-weight:800;margin-top:.3em}
.hms-msg.party b{font-size:5.2em;color:var(--sun)}
.hms-msg.star{top:auto;bottom:calc(10px + var(--sb))}
.hms-msg.star b{font-size:4em;color:var(--sun)}
.hms-msg.star span{margin-top:.1em}
.hms-msg.big b{font-size:3.6em;color:#fff}
.hms-msg.call b{font-size:min(3.2em,7.4vw);color:var(--sun)}
.hms-msg.calm b{font-size:2.2em}
.hms-msg.small{top:calc(56px + var(--st))}
.hms-msg.small b{font-size:1.9em}
.hms-msg.pop b{animation:hms-pop .38s cubic-bezier(.2,1.7,.4,1)}

/* hints: the finger */
.hms-hint{position:absolute;inset:0}
.hms-hint p{position:absolute;left:50%;bottom:calc(14px + var(--sb));transform:translateX(-50%);background:#fff;color:var(--navy);border-radius:1.2em;padding:.5em 1.1em;font-weight:800;font-size:1.1em;white-space:nowrap;box-shadow:0 3px 12px rgba(0,0,0,.3)}
.hms-hint.up p{bottom:auto;top:calc(54px + env(safe-area-inset-top,0px))}
.hms-spot{position:absolute;left:0;top:0;width:0;height:0}
.hms-spot .ring{position:absolute;left:-34px;top:-34px;width:68px;height:68px;border-radius:50%;border:5px solid var(--sun);box-shadow:0 0 0 2px rgba(16,26,66,.6),inset 0 0 0 2px rgba(16,26,66,.6)}
.hms-spot .trail{position:absolute;left:0;top:-7px;height:14px;width:var(--len);transform:rotate(var(--ang));transform-origin:0 50%;border-radius:7px;background:linear-gradient(90deg,rgba(255,210,63,.15),var(--sun))}
.hms-spot .trail::after{content:"";position:absolute;right:-20px;top:-9px;border:16px solid transparent;border-left:24px solid var(--sun);border-right:0}
.hms-spot .hand{position:absolute;left:-29px;top:-2px;width:58px}
.hms-spot .hand svg{width:58px;height:65px;filter:drop-shadow(0 3px 4px rgba(0,0,0,.4))}
.hms-spot.tap .trail,.hms-spot.swipe .ring{display:none}
.hms-spot.tap .hand{animation:hms-tap 1s infinite}
.hms-spot.tap .ring{animation:hms-ring 1s infinite}
.hms-spot.swipe .hand{animation:hms-swipe 1.25s infinite cubic-bezier(.5,0,.3,1)}
.hms-spot.swipe .trail{animation:hms-trail 1.25s infinite cubic-bezier(.5,0,.3,1)}

/* pause, half-time, end */
.hms-over{display:flex;align-items:center;justify-content:center;background:rgba(16,26,66,.5);pointer-events:auto;padding:calc(8px + var(--st)) var(--sr) calc(8px + var(--sb)) var(--sl)}
/* the cup of the 3D view stands on the right (placeTrophy in view/trophy.js): the card moves to the left and nothing darkens the cup */
.hms-over.cup{justify-content:flex-start;padding-right:0;background:linear-gradient(90deg,rgba(16,26,66,.66) 50%,rgba(16,26,66,0) 82%)}
.hms-over.cup .hms-card{max-width:calc(100% - min(46vh,21vw));padding-left:1.3em;padding-right:1.3em}
.hms-over.cup .hms-row{gap:.55em;flex-wrap:wrap}
.hms-card{position:relative;background:linear-gradient(165deg,rgba(42,60,140,.97),rgba(16,26,66,.97) 46%);box-shadow:inset 0 2px 0 rgba(255,255,255,.22),0 .7em 1.8em rgba(5,12,40,.55);border-radius:1.6em;padding:1em 1.9em 1.2em;display:flex;flex-direction:column;align-items:center;gap:.7em;text-align:center;max-height:100%;min-width:min(24em,100%)}
.hms-card h2{font-size:2.1em;font-weight:900;line-height:1.05}
.hms-card p{font-size:1.15em}
.hms-row{display:flex;gap:.8em;align-items:center;justify-content:center}
.hms-row .side{background:rgba(255,255,255,.16);font-weight:800}
.hms-res{display:flex;align-items:stretch;font-weight:900;font-size:1.2em;border-radius:.6em;overflow:hidden;background:#0b1233;box-shadow:0 .2em .6em rgba(0,0,0,.4)}
.hms-res .tm{display:flex;align-items:center;gap:.5em;padding:.2em .8em;min-width:5.2em;justify-content:center;background:linear-gradient(105deg,rgba(255,255,255,.24),rgba(255,255,255,0) 55%) var(--c);color:var(--ink)}
.hms-res .tm:first-child{animation:hms-fromLeft .3s .08s backwards ease-out}.hms-res .tm:last-child{animation:hms-fromRight .3s .08s backwards ease-out}
.hms-res b{display:flex;align-items:center;justify-content:center;min-width:3.300em;padding:.12em .3em;font-size:2.1em;line-height:1;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}
.hms-res b.done{animation:hms-land .25s ease-out}
.hms-stars{display:flex;gap:.3em;color:#3d4a80;margin-bottom:-.2em}
.hms-stars svg{width:3em;height:3em}
.hms-stars svg:nth-child(2){width:3.7em;height:3.7em;margin-top:-.25em}
.hms-stars .on{color:var(--sun);filter:drop-shadow(0 .12em 0 var(--sunDeep));animation:hms-star .3s .15s backwards cubic-bezier(.3,.1,.4,1)}
.hms-stars .on:nth-child(2){animation-delay:.4s}.hms-stars .on:nth-child(3){animation-delay:.65s}
.hms-prize:not(:empty){animation:hms-land .3s .7s backwards ease-out}
.hms-pens{margin-top:-.25em;font-weight:900;color:var(--sun)}
.hms-stats{display:flex;gap:.7em}
.hms-stats div{display:flex;align-items:center;gap:.35em;background:rgba(255,255,255,.1);border-radius:999px;padding:.15em .8em}
.hms-stats b{font-size:1.25em;font-weight:900}
.hms-stats svg{color:var(--sky)}

/* two phones: the code or the camera on the left, what to do on the right */
.hms-link .hms-card{flex-direction:row;gap:1.2em;padding:1em 1.3em;max-width:44em}
.hms-link .pic{width:min(76vh,42vw);aspect-ratio:1;flex:none;border-radius:.7em;overflow:hidden;background:#000}
.hms-link .pic svg,.hms-link video{display:block;width:100%;height:100%;object-fit:cover}
.hms-link .side-by{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6em;min-width:0;flex:1}
.hms-link h2{font-size:1.7em}.hms-link p{font-size:1.05em}.hms-link .warn{color:var(--sun)}.hms-link .warn:empty{display:none}
.hms-link .go{font-size:1.3em}.hms-link button:not(.go){background:rgba(255,255,255,.16)}
.hms-link input{pointer-events:auto;width:100%;min-width:0;flex:none;height:44px;border:0;border-radius:.6em;padding:0 .7em;font:inherit;font-size:16px;color:var(--navy);background:#fff;-webkit-user-select:text;user-select:text}
.hms-hallrow{display:flex;align-items:center;gap:.6em;font-size:1.15em}.hms-hallrow b{min-width:13em}
.hms-hallrow small{display:block;font-size:.8em;opacity:.85}.hms-hallrow [data-act=hallBefore] svg{transform:scaleX(-1)}
.hms-pair{display:flex;align-items:center;gap:.4em;font-weight:800;font-size:1.05em}.hms-pair i{font-style:normal;margin:0 .15em}
.hms-pair .cr{width:2.6em;height:2.6em}
/* two rows of buttons: what to play, and the rest. Each stays in one line down to the smallest phone */
.hms-modes{display:flex;flex-direction:column;align-items:flex-start;gap:.55em}
.hms-menu .hms-row{gap:min(.8em,1.4vw)}
@media (max-width:860px){.hms-menu .go{font-size:1.75em}.hms .hms-mine{font-size:1.06em;white-space:nowrap}}
@media (max-width:720px){.hms-menu .go{font-size:1.5em}.hms .hms-mine{font-size:.98em}.hms-version{bottom:auto;top:calc(76px + var(--st))}}
${careerCss}${shootoutCss}
/* portrait phones */
.hms-rotate{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:1.4em;background:var(--navy);pointer-events:auto;text-align:center;font-size:1.5em;font-weight:900;padding:1em;z-index:5}
.hms-rotate svg{width:5em;height:5em;color:var(--sun);animation:hms-turn 2.4s infinite}
@media (orientation:portrait) and (max-width:600px){.hms-rotate{display:flex}}

.hms-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@keyframes hms-pulse{to{transform:scale(1.07)}}
@keyframes hms-slide{from{transform:translateX(-110%)}}
@keyframes hms-pop{from{transform:scale(.4)}}
@keyframes hms-star{0%{transform:scale(2.600) rotate(-40deg);opacity:0}65%{transform:scale(.86);opacity:1}}
/* short ways in. The end is always the normal style, so without animation everything is simply there */
@keyframes hms-in{from{opacity:0}}
@keyframes hms-rise{from{opacity:0;transform:translateY(16px)}}
@keyframes hms-card{from{opacity:0;transform:translateY(22px) scale(.94)}}
@keyframes hms-side{from{opacity:0;transform:translateX(14px)}}
@keyframes hms-panel{from{transform:translateX(100%)}}
@keyframes hms-fromLeft{from{transform:translateX(-60%);opacity:0}}
@keyframes hms-fromRight{from{transform:translateX(60%);opacity:0}}
@keyframes hms-prize{0%{transform:scale(1.35);opacity:0}60%{transform:scale(.95);opacity:1}}
@keyframes hms-land{0%{transform:scale(1.350);opacity:.4}60%{transform:scale(.95);opacity:1}}
@keyframes hms-climb{from{transform:translateY(calc(var(--way)*(100% + 2px)))}}
@keyframes hms-wave{0%{transform:scale(1);opacity:.9}70%,100%{transform:scale(1.550);opacity:0}}
.hms-menu,.hms-over,.hms-school{animation:hms-in .2s ease-out}
.hms-title,.hms-versus,.hms-menu .hms-row{animation:hms-rise .28s backwards ease-out}
.hms-versus{animation-delay:.03s}.hms-menu .hms-row{animation-delay:.06s}
.hms-over .hms-card{animation:hms-card .26s ease-out}
.hms-place{animation:hms-panel .26s ease-out}
.hms-panel{animation:hms-in .2s ease-out}
@keyframes hms-tap{0%,60%,100%{transform:translate(8px,16px)}22%,38%{transform:none}}
@keyframes hms-ring{0%,20%{transform:scale(.5);opacity:0}30%{opacity:1}85%,100%{transform:scale(1.15);opacity:0}}
@keyframes hms-swipe{0%,12%{transform:none}65%,85%{transform:translate(var(--dx),var(--dy));opacity:1}100%{transform:translate(var(--dx),var(--dy));opacity:0}}
@keyframes hms-trail{0%,12%{clip-path:inset(-20px 100% -20px 0)}65%,85%{clip-path:inset(-20px -30px -20px 0);opacity:1}100%{clip-path:inset(-20px -30px -20px 0);opacity:0}}
@keyframes hms-turn{0%,25%{transform:none}60%,100%{transform:rotate(-90deg)}}
/* small phones: beside the task of a lesson only the symbol has room. Screen readers still get the text */
/* beside the scoreboard of a small phone */
@media (max-width:600px){.hms-turn{font-size:13px;gap:4px;padding:0 9px 0 6px}}
@media (max-width:760px){.hms-hud.drill .hms-turn{padding:0 9px}.hms-hud.drill .hms-turn span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.hms-opt .dots i{width:27px;height:27px}.hms-opt>span{width:54px}}
.hms .hms-opt .pics .pat{flex:none}
@media (max-height:350px){.hms-opt .pics.two button{min-height:34px}.hms-opt .pics.two svg{width:24px;height:24px}.hms-place h2{font-size:22px}.hms-place .go{font-size:21px}.hms-opt button,.hms-squad button{min-height:38px}.hms input{height:38px}.hms-panel{gap:4px}.hms-menu .go{font-size:1.8em}.hms-card{gap:.45em;padding-top:.7em;padding-bottom:.9em}}
@media (prefers-reduced-motion:reduce){.hms *,.hms *::before,.hms *::after{animation:none!important;transition:none!important}
.hms-spot.swipe .hand{transform:translate(var(--dx),var(--dy))}.hms-rotate svg{transform:rotate(-90deg)}}
`;
