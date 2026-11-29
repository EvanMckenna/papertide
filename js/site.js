(function(){
  var d=document,root=d.documentElement;
  var reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var els=[].slice.call(d.querySelectorAll(".reveal"));
  if(reduce||!("IntersectionObserver" in window)){els.forEach(function(el){el.classList.add("in")});}
  else{
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(en){if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target);}});
    },{rootMargin:"0px 0px -8% 0px",threshold:0.08});
    els.forEach(function(el){io.observe(el)});
  }
  // header: add a hairline shadow once scrolled
  var h=d.querySelector(".site-header");
  if(h){var f=function(){h.classList.toggle("scrolled",window.scrollY>8)};f();window.addEventListener("scroll",f,{passive:true});}
  // close mobile menu on link click / escape
  var m=d.querySelector(".menu");
  if(m){m.addEventListener("click",function(e){if(e.target.tagName==="A")m.removeAttribute("open")});
    d.addEventListener("keydown",function(e){if(e.key==="Escape"&&m.hasAttribute("open")){m.removeAttribute("open");m.querySelector("summary").focus();}});}
  // store cards: single select (radio semantics); Book link still navigates
  [].slice.call(d.querySelectorAll(".shop-grid")).forEach(function(g){
    var cards=[].slice.call(g.querySelectorAll(".shop-card"));
    function pick(c){cards.forEach(function(x){x.setAttribute("aria-checked",x===c?"true":"false")});}
    cards.forEach(function(c){
      c.addEventListener("click",function(e){if(e.target.closest("a"))return;pick(c);});
      c.addEventListener("keydown",function(e){if(e.target!==c)return;
        if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(c);}
        else if(e.key==="ArrowRight"||e.key==="ArrowDown"||e.key==="ArrowLeft"||e.key==="ArrowUp"){e.preventDefault();var i=cards.indexOf(c)+((e.key==="ArrowRight"||e.key==="ArrowDown")?1:-1);var n=cards[(i+cards.length)%cards.length];n.focus();pick(n);}});
    });
  });

  if(reduce)return;
  var mm=function(q){return window.matchMedia&&window.matchMedia(q).matches};
  var fine=mm("(hover:hover) and (pointer:fine)");
  var raf=window.requestAnimationFrame;

  // ---- word light: reading copy lights up word by word as it crosses a line ~62% down ----
  var sel=".lede,.h-offer,.c2-intro,.sh>p,.cta-band p,.mood-line";
  var groups=[];
  [].slice.call(d.querySelectorAll(sel)).forEach(function(el){
    if(el.querySelector(".btn,.link-arrow")||el.closest(".site-header,.site-footer"))return;
    var words=[];
    (function walk(n){
      [].slice.call(n.childNodes).forEach(function(c){
        if(c.nodeType===3){
          if(!/\S/.test(c.nodeValue))return;
          var frag=d.createDocumentFragment();
          c.nodeValue.split(/([ \t\n\r]+)/).forEach(function(t){
            if(!t)return;
            if(/^[ \t\n\r]+$/.test(t)){frag.appendChild(d.createTextNode(t));return;}
            var sp=d.createElement("span");sp.className="w";sp.textContent=t;frag.appendChild(sp);words.push(sp);
          });
          n.replaceChild(frag,c);
        }else if(c.nodeType===1)walk(c);
      });
    })(el);
    if(!words.length)return;
    el.classList.add("wl","wl-ready");
    // the word light is the reveal for this line: don't also fade/slide its parent
    var r=el.closest(".reveal");if(r){r.style.transition="none";r.classList.add("in");}
    groups.push({base:el.closest(".dark,.cta-band,.mood")?.48:.42,el:el,words:words,top:0,bot:0,ys:[],last:[]});
  });
  if(groups.length){
    var vh=0,maxS=0,pend=false;
    var measure=function(){
      vh=window.innerHeight;maxS=Math.max(0,root.scrollHeight-vh);var sy=window.scrollY;
      groups.forEach(function(g){
        var b=g.el.getBoundingClientRect();g.top=b.top+sy;g.bot=b.bottom+sy;
        g.ys=g.words.map(function(w){var r=w.getBoundingClientRect();return r.top+sy+r.height/2+(r.left-b.left)/Math.max(1,b.width)*vh*.07;});
        g.last=[];
      });
    };
    var paint=function(){
      pend=false;var sy=window.scrollY,band=vh*.06,line=sy+vh*.64+Math.max(0,vh*.36-(maxS-sy))*1.5;
      // near the end of the page the line slides down so closing copy still reaches full ink
      groups.forEach(function(g){
        if(g.bot<sy-50||g.top>sy+vh+50)return;
        for(var i=0;i<g.words.length;i++){
          var t=(line-g.ys[i])/band;t=t<0?0:t>1?1:t;
          var o=g.base+(1-g.base)*t;o=Math.round(o*50)/50;
          if(g.last[i]!==o){g.last[i]=o;g.words[i].style.setProperty("--o",o);}
        }
      });
    };
    var req=function(){if(!pend){pend=true;raf(paint);}};
    var remeasure=function(){measure();paint();};
    remeasure();
    window.addEventListener("scroll",req,{passive:true});
    window.addEventListener("resize",function(){raf(remeasure)});
    window.addEventListener("load",remeasure);
    if(d.fonts&&d.fonts.ready)d.fonts.ready.then(remeasure);
  }

  if(!fine)return;

  // ---- tilt cards + warm glow that follows the pointer ----
  [].slice.call(d.querySelectorAll(".shop-card,.hp,.price")).forEach(function(c){
    var rect=null,tx=0,ty=0,rx=0,ry=0,run=false,inside=false,MAX=5;
    var loop=function(){
      rx+=(tx-rx)*.14;ry+=(ty-ry)*.14;
      c.style.setProperty("--rx",rx.toFixed(2)+"deg");c.style.setProperty("--ry",ry.toFixed(2)+"deg");
      if(inside||Math.abs(rx)>.03||Math.abs(ry)>.03||Math.abs(tx-rx)>.03){raf(loop);}
      else{run=false;c.classList.remove("tilt-on");c.style.removeProperty("--rx");c.style.removeProperty("--ry");}
    };
    var start=function(){if(!run){run=true;raf(loop);}};
    c.addEventListener("mouseenter",function(){rect=null;inside=true;});
    c.addEventListener("mousemove",function(e){
      if(c.classList.contains("reveal")&&!c.classList.contains("in"))return;
      if(!rect)rect=c.getBoundingClientRect();
      var px=(e.clientX-rect.left)/rect.width,py=(e.clientY-rect.top)/rect.height;
      px=px<0?0:px>1?1:px;py=py<0?0:py>1?1:py;
      ty=-(px-.5)*2*MAX;tx=(py-.5)*2*MAX*.8;
      c.style.setProperty("--mx",(px*100).toFixed(1)+"%");c.style.setProperty("--my",(py*100).toFixed(1)+"%");
      c.classList.add("tilt-on","tilt-glow");start();
    });
    c.addEventListener("mouseleave",function(){inside=false;tx=0;ty=0;c.classList.remove("tilt-glow");start();});
    window.addEventListener("scroll",function(){rect=null},{passive:true});
  });

  // ---- glass companion: a small lens that trails the real cursor ----
  var g=d.createElement("div");g.className="glass";g.setAttribute("aria-hidden","true");
  d.body.appendChild(g);
  // Displacement was tried (feTurbulence / lens maps) and abandoned: it melted letterforms and prices.
  // The disc is frosted glass only, so type stays crisp. Chrome, Safari and Firefox now match.
  var mx=-200,my=-200,gx=-200,gy=-200,grun=false,seen=false;
  var gloop=function(){
    gx+=(mx-gx)*.2;gy+=(my-gy)*.2;
    var done=Math.abs(mx-gx)<.4&&Math.abs(my-gy)<.4;if(done){gx=mx;gy=my;}
    g.style.translate=gx.toFixed(1)+"px "+gy.toFixed(1)+"px";
    if(!done)raf(gloop);else grun=false;
  };
  d.addEventListener("mousemove",function(e){
    mx=e.clientX;my=e.clientY;
    if(!seen){seen=true;gx=mx;gy=my;}
    if(!g.classList.contains("on"))g.classList.add("on");
    if(!grun){grun=true;raf(gloop);}
  },{passive:true});
  d.addEventListener("mouseover",function(e){g.classList.toggle("small",!!(e.target.closest&&e.target.closest("a,button,summary,input,textarea,select,.shop-card,.hp,.price")));},{passive:true});
  d.documentElement.addEventListener("mouseleave",function(){g.classList.remove("on")});
  d.addEventListener("mouseout",function(e){if(!e.relatedTarget)g.classList.remove("on")});
})();
