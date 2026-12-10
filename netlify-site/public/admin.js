/* Balkan Legends admin panel - isti kod radi na webu i u igri.
   BLAdmin.mount(root, { rpc(action,data)->Promise, me:{name,title,founder,perms[]}, mode:'web'|'game', onClose }) */
(function(){
'use strict';
function h(tag,attrs){
  var el=document.createElement(tag),i,k,c;attrs=attrs||{};
  for(k in attrs){var v=attrs[k];if(v==null||v===false)continue;
    if(k==='class')el.className=String(v).split(/\s+/).filter(Boolean).map(function(x){return 'b-'+x}).join(' ');else if(k.slice(0,2)==='on')el.addEventListener(k.slice(2),v);
    else if(k==='value')el.value=v;else if(k==='checked')el.checked=!!v;else el.setAttribute(k,v===true?'':v)}
  for(i=2;i<arguments.length;i++){c=arguments[i];if(c==null||c===false)continue;
    (Array.isArray(c)?c:[c]).forEach(function(n){if(n==null||n===false)return;el.appendChild(typeof n==='object'?n:document.createTextNode(String(n)))})}
  return el}
function fmtDate(t){if(!t)return '';var d=new Date(t*1000);return d.toLocaleDateString('de-DE')+' '+d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})}
function ytId(u){u=String(u||'').trim();if(/^[\w-]{11}$/.test(u))return u;
  var m=u.match(/youtu\.be\/([\w-]{11})/)||u.match(/[?&]v=([\w-]{11})/)||u.match(/\/(?:shorts|embed|live)\/([\w-]{11})/);return m?m[1]:null}
var ST={pending:'Na čekanju',approved:'Odobreno',rejected:'Odbijeno',completed:'Isporučeno'};
var PERM_LABEL={orders:'Kupovine / zahtjevi',shop:'Shop',news:'Novosti',videos:'Videi',jobs:'Poslovi i Battle Pass',settings:'Postavke sajta',staff:'Upravljanje staffom i adminima'};
var TABS=[['overview','Pregled',null],['orders','Kupovine','orders'],['news','Novosti','news'],['videos','YouTube videi','videos'],['jobs','Poslovi','jobs'],['bp','Battle Pass','jobs'],['shop','Shop','shop'],['staff','Staff i admini','staff'],['settings','Postavke','settings'],['log','Dnevnik','staff']];

function mount(root,ctx){
  var me=ctx.me||{perms:[]},rpc=ctx.rpc,tab='overview',pendingN=0,timer=null;
  var has=function(p){return !p||me.founder||(me.perms||[]).indexOf(p)>-1};
  root.innerHTML='';root.classList.add('bla');
  var nav=h('nav'),main=h('main');
  var top=h('div',{class:'top'},
    h('div',{class:'brand'},'Balkan Legends',h('small',null,'ROLEPLAY · ADMIN PANEL')),
    h('div',{class:'me'},h('b',null,me.name||'—'),h('span',null,me.title||'')),
    h('button',{class:'x',type:'button','aria-label':'Zatvori',onclick:function(){stop();ctx.onClose&&ctx.onClose()}},'×'));
  root.append(top,nav,main);
  function stop(){if(timer){clearInterval(timer);timer=null}}
  function toast(msg,err){var t=h('div',{class:'toast'+(err?' err':'')},msg);root.appendChild(t);setTimeout(function(){t.remove()},3200)}
  function call(a,d){return rpc(a,d||{}).catch(function(e){toast(e.message||'Greška',true);throw e})}
  function arm(btn,fn,label){ // dvostruki klik za brisanje
    var armed=false,t;btn.addEventListener('click',function(){
      if(!armed){armed=true;btn.classList.add('b-arm');btn.textContent='Sigurno?';t=setTimeout(function(){armed=false;btn.classList.remove('b-arm');btn.textContent=label},3000)}
      else{clearTimeout(t);fn()}});return btn}
  function delBtn(fn,label){label=label||'Obriši';return arm(h('button',{class:'btn bad sm',type:'button'},label),fn,label)}
  function field(label,el){return h('div',null,h('label',null,label),el)}
  function setTab(t){tab=t;stop();draw()}
  function drawNav(){nav.innerHTML='';TABS.forEach(function(t){if(!has(t[2]))return;
    var b=h('button',{type:'button',class:t[0]===tab?'on':'',onclick:function(){setTab(t[0])}},t[1]);
    if(t[0]==='orders'&&pendingN)b.appendChild(h('span',{class:'badge'},pendingN));nav.appendChild(b)})}
  function draw(){drawNav();main.innerHTML='';main.scrollTop=0;
    ({overview:vOverview,orders:vOrders,news:vNews,videos:vVideos,jobs:vJobs,bp:vBp,shop:vShop,staff:vStaff,settings:vSettings,log:vLog})[tab]()}

  /* ---- pregled ---- */
  function vOverview(){
    main.append(h('h2',null,'Dobrodošao, '+(me.name||'')),h('p',{class:'sub'},'Tvoja uloga: '+(me.title||'Staff')+'. Ovdje vidiš samo ono za što imaš pravo.'));
    var box=h('div');main.appendChild(box);
    call('overview').then(function(d){
      pendingN=d.pending||0;drawNav();
      var tiles=[['Online igrača',d.online,0]];
      if(d.pending!=null)tiles.push(['Zahtjeva na čekanju',d.pending,d.pending>0],['Ukupno zahtjeva',d.ordersTotal,0]);
      if(d.items!=null)tiles.push(['Artikala u shopu',d.items,0]);
      if(d.news!=null)tiles.push(['Novosti',d.news,0]);if(d.videos!=null)tiles.push(['Videa',d.videos,0]);if(d.staff!=null)tiles.push(['Staff članova',d.staff,0]);
      box.appendChild(h('div',{class:'tiles'},tiles.map(function(t){return h('div',{class:'tile'+(t[2]?' hot':'')},h('b',null,t[1]),h('span',null,t[0]))})));
      if(d.recent&&d.recent.length){box.appendChild(h('h2',{style:'font-size:17px;margin-top:6px'},'Novi zahtjevi'));
        d.recent.forEach(function(o){box.appendChild(h('div',{class:'card row'},h('b',null,'#'+o.id),h('span',{class:'grow'},o.product+' · '+o.price+' · '+(o.char_name||'?')),h('span',{class:'muted'},fmtDate(o.t))))});
        box.appendChild(h('button',{class:'btn main',type:'button',onclick:function(){setTab('orders')}},'Otvori kupovine'))}
    }).catch(function(){})}

  /* ---- kupovine ---- */
  var oFilter='';
  function vOrders(){
    main.append(h('h2',null,'Kupovine i zahtjevi'),h('p',{class:'sub'},'Provjeri uplatu, pa odobri / odbij / označi kao isporučeno. Igrač vidi status u svom profilu na sajtu.'));
    var chips=h('div',{class:'chips'}),list=h('div');
    [['','Sve'],['pending','Na čekanju'],['approved','Odobreno'],['completed','Isporučeno'],['rejected','Odbijeno']].forEach(function(f){
      chips.appendChild(h('button',{type:'button',class:oFilter===f[0]?'on':'',onclick:function(){oFilter=f[0];draw()}},f[1]))});
    main.append(chips,list);
    function load(){call('orders.list',{status:oFilter}).then(function(d){
      list.innerHTML='';if(!d.orders.length){list.appendChild(h('div',{class:'empty'},'Nema zahtjeva.'));return}
      var np=0;d.orders.forEach(function(o){if(o.status==='pending')np++;
        var note=h('input',{type:'text',placeholder:'Napomena (opciono)',value:o.note||'',maxlength:250});
        function set(s){call('orders.set',{id:o.id,status:s,note:note.value}).then(function(){toast('Zahtjev #'+o.id+': '+ST[s]);load()})}
        list.appendChild(h('div',{class:'card'},
          h('div',{class:'row'},h('b',null,'#'+o.id),h('span',{class:'grow'},h('b',null,o.product),' · ',o.price),h('span',{class:'pill '+o.status},ST[o.status])),
          h('div',{class:'muted',style:'margin:4px 0 8px'},'Lik: '+(o.char_name||'?')+(o.discord?' · Discord: '+o.discord:'')+' · '+(o.email||'')+' · '+fmtDate(o.t)+(o.handled_by?' · obradio: '+o.handled_by:'')),
          h('div',{class:'row'},h('div',{class:'grow'},note),
            h('button',{class:'btn ok sm',type:'button',onclick:function(){set('approved')}},'Odobri'),
            h('button',{class:'btn ok sm',type:'button',onclick:function(){set('completed')}},'Isporučeno'),
            h('button',{class:'btn bad sm',type:'button',onclick:function(){set('rejected')}},'Odbij'),
            o.status!=='pending'?h('button',{class:'btn sm',type:'button',onclick:function(){set('pending')}},'Vrati'):null)))});
      if(!oFilter){pendingN=np;drawNav()}
    }).catch(function(){})}
    load();timer=setInterval(load,15000)}

  /* ---- novosti ---- */
  function vNews(){
    main.append(h('h2',null,'Novosti'),h('p',{class:'sub'},'Objave koje se prikazuju na početnoj stranici weba.'));
    var form=h('div',{class:'card'}),list=h('div'),editId=null;
    var t=h('input',{type:'text',maxlength:120}),b=h('textarea',{maxlength:4000}),im=h('input',{type:'url',placeholder:'https://… (opciono)'}),pin=h('input',{type:'checkbox'});
    var save=h('button',{class:'btn main',type:'button'},'Objavi'),cancel=h('button',{class:'btn',type:'button',style:'display:none'},'Odustani');
    function reset(){editId=null;t.value=b.value=im.value='';pin.checked=false;save.textContent='Objavi';cancel.style.display='none'}
    cancel.onclick=reset;
    save.onclick=function(){call('news.save',{id:editId,title:t.value,body:b.value,image:im.value,pinned:pin.checked}).then(function(){toast('Sačuvano.');reset();load()})};
    form.append(field('Naslov',t),field('Tekst',b),field('Slika (https link, opciono)',im),h('label',{class:'chk'},pin,'Zakači na vrh'),h('div',{class:'row',style:'margin-top:12px'},save,cancel));
    main.append(form,list);
    function load(){call('news.list').then(function(d){list.innerHTML='';if(!d.news.length)list.appendChild(h('div',{class:'empty'},'Još nema novosti.'));
      d.news.forEach(function(n){list.appendChild(h('div',{class:'card'},
        h('div',{class:'row'},h('b',{class:'grow'},n.title),n.pinned?h('span',{class:'pill gold'},'Zakačeno'):null,h('span',{class:'muted'},fmtDate(n.t))),
        h('p',{class:'muted',style:'white-space:pre-wrap;margin:6px 0 10px'},n.body.length>220?n.body.slice(0,220)+'…':n.body),
        h('div',{class:'row'},h('button',{class:'btn sm',type:'button',onclick:function(){editId=n.id;t.value=n.title;b.value=n.body;im.value=n.image||'';pin.checked=!!n.pinned;save.textContent='Sačuvaj izmjene';cancel.style.display='';main.scrollTop=0}},'Uredi'),
          delBtn(function(){call('news.delete',{id:n.id}).then(load)}))))})}).catch(function(){})}
    load()}

  /* ---- videi ---- */
  function vVideos(){
    main.append(h('h2',null,'YouTube videi'),h('p',{class:'sub'},'Zalijepi link s YouTube-a (video, shorts ili youtu.be) i video se odmah pojavi na webu.'));
    var url=h('input',{type:'url',placeholder:'https://www.youtube.com/watch?v=…'}),title=h('input',{type:'text',placeholder:'Naslov (ako ostaviš prazno, uzima se s YouTube-a)',maxlength:150}),
      desc=h('input',{type:'text',placeholder:'Kratki opis (opciono)',maxlength:300}),feat=h('input',{type:'checkbox'}),prev=h('div');
    url.addEventListener('input',function(){var id=ytId(url.value);prev.innerHTML='';
      if(id)prev.appendChild(h('img',{class:'thumb',src:'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg',alt:'Pregled videa'}));
      else if(url.value.trim())prev.appendChild(h('div',{class:'muted',style:'margin-top:6px'},'Link još nije prepoznat.'))});
    var add=h('button',{class:'btn main',type:'button'},'Dodaj video');
    add.onclick=function(){add.disabled=true;call('videos.add',{url:url.value,title:title.value,desc:desc.value,featured:feat.checked})
      .then(function(r){toast('Dodano: '+r.title);url.value=title.value=desc.value='';feat.checked=false;prev.innerHTML='';load()}).catch(function(){}).then(function(){add.disabled=false})};
    var list=h('div');
    main.append(h('div',{class:'card'},field('YouTube link',url),prev,field('Naslov',title),field('Opis',desc),h('label',{class:'chk'},feat,'Istakni na vrhu (veliki video)'),h('div',{style:'margin-top:12px'},add)),list);
    function load(){call('videos.list').then(function(d){list.innerHTML='';if(!d.videos.length)list.appendChild(h('div',{class:'empty'},'Još nema videa.'));
      d.videos.forEach(function(v){var tt=h('input',{type:'text',value:v.title,maxlength:150}),dd=h('input',{type:'text',value:v.descr||'',maxlength:300}),ff=h('input',{type:'checkbox',checked:!!v.featured});
        list.appendChild(h('div',{class:'card vid'},h('img',{src:'https://i.ytimg.com/vi/'+v.yt_id+'/mqdefault.jpg',alt:''}),
          h('div',null,tt,h('div',{style:'height:6px'}),dd,h('div',{class:'row',style:'margin-top:8px'},
            h('label',{class:'chk',style:'margin:0'},ff,'Istaknut'),
            h('button',{class:'btn ok sm',type:'button',onclick:function(){call('videos.save',{id:v.id,title:tt.value,desc:dd.value,featured:ff.checked}).then(function(){toast('Sačuvano.');load()})}},'Sačuvaj'),
            delBtn(function(){call('videos.delete',{id:v.id}).then(load)})))))})}).catch(function(){})}
    load()}

  /* ---- poslovi ---- */
  var ICON_LABEL={fish:'Riba',pick:'Kramp',egg:'Jaje',truck:'Kamion',apple:'Jabuka',target:'Meta',job:'Aktovka'};
  function vJobs(){
    main.append(h('h2',null,'Poslovi'),h('p',{class:'sub'},'Poslovi koji se prikazuju na sajtu. "Uskoro" prikazuje posao kao najavu bez opisa i plate.'));
    var formBox=h('div'),list=h('div');main.append(formBox,list);var icons=['fish','pick','egg','truck','apple','target','job'];
    function form(j){var id=j&&j.id;j=j||{icon:'job',soon:false,pay:0,sort:100};
      var l=h('input',{type:'text',value:j.label||'',maxlength:60}),loc=h('input',{type:'text',value:j.location||'',maxlength:80,placeholder:'npr. Del Perro Pier'}),
        ds=h('textarea',{maxlength:400},j.desc||''),pay=h('input',{type:'number',min:0,value:j.pay||0}),so=h('input',{type:'number',value:j.sort}),
        ic=h('select',null,icons.map(function(i){return h('option',{value:i,selected:j.icon===i},ICON_LABEL[i])})),soon=h('input',{type:'checkbox',checked:!!j.soon});
      formBox.innerHTML='';formBox.appendChild(h('div',{class:'card'},h('b',null,id?'Uredi posao':'Dodaj posao'),
        h('div',{class:'grid2'},field('Naziv',l),field('Lokacija',loc)),field('Opis',ds),
        h('div',{class:'grid2'},field('Plata u $ (0 = ne prikazuj)',pay),field('Ikona',ic)),
        h('div',{class:'row'},h('label',{class:'chk'},soon,'Uskoro (još nije dostupan)'),h('div',{style:'width:110px'},field('Redoslijed',so))),
        h('div',{class:'row',style:'margin-top:12px'},h('button',{class:'btn main',type:'button',onclick:function(){
          call('jobs.save',{id:id,label:l.value,location:loc.value,desc:ds.value,pay:pay.value,icon:ic.value,soon:soon.checked,sort:so.value}).then(function(){toast('Sačuvano.');load()})}},id?'Sačuvaj izmjene':'Dodaj posao'),
          id?h('button',{class:'btn',type:'button',onclick:function(){form(null)}},'Odustani'):null)))}
    function load(){call('jobs.list').then(function(d){form(null);list.innerHTML='';if(!d.jobs.length)list.appendChild(h('div',{class:'empty'},'Nema poslova.'));
      d.jobs.forEach(function(j){list.appendChild(h('div',{class:'card'},h('div',{class:'row'},
        h('div',{class:'grow'},h('b',null,j.label),' ',j.soon?h('span',{class:'pill'},'uskoro'):h('span',{class:'pill gold'},j.pay?j.pay.toLocaleString('de-DE')+' $':'dostupno'),
          h('div',{class:'muted'},[j.location,j.desc].filter(Boolean).join(' · '))),
        h('button',{class:'btn sm',type:'button',onclick:function(){form(j);main.scrollTop=0}},'Uredi'),
        delBtn(function(){call('jobs.delete',{id:j.id}).then(load)}))))})}).catch(function(){})}
    load()}

  /* ---- battle pass ---- */
  function vBp(){
    main.append(h('h2',null,'Battle Pass'),h('p',{class:'sub'},'Sezona koja se prikazuje na sajtu. Nagrade: upiši iznose zarezom, ponavljaju se po nivoima (npr. 5000, 7000). Svaki 5. nivo je RARE, 10. EPIC, 25. LEGENDARY.'));
    var box=h('div',{class:'card'});main.appendChild(box);
    call('bp.get').then(function(d){var b=d.bp;
      var en=h('input',{type:'checkbox',checked:!!b.enabled}),se=h('input',{type:'text',value:b.season,maxlength:40}),end=h('input',{type:'text',value:b.seasonEnd||'',placeholder:'2027-03-01 00:00',maxlength:16}),
        hp=h('input',{type:'number',step:'0.5',min:'0.5',value:b.hoursPerLevel}),ml=h('input',{type:'number',min:1,max:500,value:b.maxLevel}),rw=h('input',{type:'text',value:b.rewards,maxlength:300}),
        acc=h('select',null,h('option',{value:'money',selected:b.account!=='bank'},'Gotovina'),h('option',{value:'bank',selected:b.account==='bank'},'Banka')),ac=h('input',{type:'checkbox',checked:!!b.autoClaim});
      box.append(h('label',{class:'chk'},en,'Prikaži Battle Pass na sajtu'),h('div',{class:'grid2'},field('Naziv sezone',se),field('Kraj sezone (GGGG-MM-DD SS:MM)',end)),
        h('div',{class:'grid2'},field('Sati igre za 1 nivo',hp),field('Broj nivoa',ml)),field('Nagrade po nivou u $',rw),
        h('div',{class:'grid2'},field('Nagrada ide u',acc),h('label',{class:'chk',style:'margin-top:26px'},ac,'Nagrada stiže automatski')),
        h('div',{style:'margin-top:14px'},h('button',{class:'btn main',type:'button',onclick:function(){
          call('bp.save',{bp:{enabled:en.checked,season:se.value,seasonEnd:end.value,hoursPerLevel:hp.value,maxLevel:ml.value,rewards:rw.value,account:acc.value,autoClaim:ac.checked}}).then(function(){toast('Battle Pass sačuvan.')})}},'Sačuvaj')))
    }).catch(function(){})}

  /* ---- shop ---- */
  function vShop(){
    main.append(h('h2',null,'Shop'),h('p',{class:'sub'},'Kategorije i artikli koje igrači vide na webu. Cijena je slobodan tekst (npr. "10 € / mj").'));
    var wrap=h('div');
    var ct=h('input',{type:'text',placeholder:'Nova kategorija (npr. Oružje)',maxlength:60}),ctag=h('input',{type:'text',placeholder:'Oznaka (npr. Jednokratno)',maxlength:40});
    main.append(h('div',{class:'card'},h('div',{class:'grid2'},ct,ctag),h('div',{style:'margin-top:10px'},h('button',{class:'btn main',type:'button',onclick:function(){call('shop.catSave',{title:ct.value,tag:ctag.value}).then(function(){ct.value=ctag.value='';load()})}},'Dodaj kategoriju'))),wrap);
    function itemForm(cat,it){
      var n=h('input',{type:'text',placeholder:'Naziv',value:it?it.name:'',maxlength:100}),p=h('input',{type:'text',placeholder:'Cijena',value:it?it.price:'',maxlength:40}),
        ds=h('input',{type:'text',placeholder:'Opis',value:it?it.desc:'',maxlength:300}),ac=h('input',{type:'checkbox',checked:it?it.active:true}),so=h('input',{type:'number',value:it?it.sort:100});
      return h('div',{class:'card',style:'background:var(--panel2)'},h('div',{class:'grid2'},field('Naziv',n),field('Cijena',p)),field('Opis',ds),
        h('div',{class:'row'},h('label',{class:'chk'},ac,'Aktivan (vidljiv)'),h('div',{style:'width:110px'},field('Redoslijed',so)),
          h('button',{class:'btn main sm',type:'button',style:'margin-top:18px',onclick:function(){call('shop.itemSave',{id:it&&it.id,cat_id:cat.id,name:n.value,price:p.value,desc:ds.value,active:ac.checked,sort:so.value}).then(function(){toast('Sačuvano.');load()})}},it?'Sačuvaj':'Dodaj artikal')))}
    function load(){call('shop.list').then(function(d){wrap.innerHTML='';
      d.shop.forEach(function(c){var open=h('div');var cn=h('input',{type:'text',value:c.title,maxlength:60}),cg=h('input',{type:'text',value:c.tag||'',maxlength:40}),cs=h('input',{type:'number',value:c.sort});
        var box=h('div',{class:'card shopcat'},h('div',{class:'row'},h('div',{class:'grow'},cn),h('div',{class:'grow'},cg),h('div',{style:'width:90px'},cs),
          h('button',{class:'btn ok sm',type:'button',onclick:function(){call('shop.catSave',{id:c.id,title:cn.value,tag:cg.value,sort:cs.value}).then(function(){toast('Sačuvano.');load()})}},'Sačuvaj'),
          delBtn(function(){call('shop.catDelete',{id:c.id}).then(load)},'Obriši kat.')));
        c.items.forEach(function(it){var line=h('div',{class:'item'+(it.active?'':' off')},h('div',{class:'grow'},h('b',null,it.name),' · ',it.price,h('div',{class:'muted'},it.desc)),
          h('button',{class:'btn sm',type:'button',onclick:function(){var f=itemForm(c,it);line.replaceWith(f)}},'Uredi'),delBtn(function(){call('shop.itemDelete',{id:it.id}).then(load)}));box.appendChild(line)});
        box.appendChild(h('div',{style:'margin-top:10px'},h('button',{class:'btn sm',type:'button',onclick:function(ev){var f=itemForm(c,null);ev.target.replaceWith(f)}},'+ Dodaj artikal')));
        wrap.appendChild(box)});if(!d.shop.length)wrap.appendChild(h('div',{class:'empty'},'Shop je prazan. Dodaj prvu kategoriju.'))}).catch(function(){})}
    load()}

  /* ---- staff ---- */
  function vStaff(){
    main.append(h('h2',null,'Staff'),h('p',{class:'sub'},'Ovdje dodaješ admine i staff. Upiši njihov Gmail i kvačicama odredi šta smiju. Kad se prijave tim Gmailom na sajtu, dobiju dugme Admin panel. Bez emaila član se samo prikazuje na stranici Staff.'));
    var wrap=h('div'),formBox=h('div');main.append(formBox,wrap);
    var data=null;
    function form(m){
      var id=m&&m.id;m=m||{perms:[],public:true,rank_type:'staff',sort:100};
      var nm=h('input',{type:'text',value:m.name||'',maxlength:60}),ti=h('input',{type:'text',value:m.title||'',placeholder:'npr. MODERATOR',maxlength:40}),
        lic=h('input',{type:'email',value:m.email||'',placeholder:'ime@gmail.com',maxlength:120,autocomplete:'off'}),rk=h('select',null,[['staff','Staff'],['head','Vođa staffa'],['founder','Osnivač (prikaz)']].map(function(o){return h('option',{value:o[0],selected:m.rank_type===o[0]},o[1])})),
        pub=h('input',{type:'checkbox',checked:m.public}),so=h('input',{type:'number',value:m.sort});
      var boxes={};var pw=h('div');(data.permList||[]).forEach(function(p){
        if(p==='staff'&&!me.founder)return;var c=h('input',{type:'checkbox',checked:(m.perms||[]).indexOf(p)>-1});boxes[p]=c;pw.appendChild(h('label',{class:'chk'},c,PERM_LABEL[p]||p))});
      var save=h('button',{class:'btn main',type:'button',onclick:function(){var perms=Object.keys(boxes).filter(function(k){return boxes[k].checked});
        call('staff.save',{id:id,name:nm.value,title:ti.value,email:lic.value,rank:rk.value,perms:perms,public:pub.checked,sort:so.value}).then(function(){toast('Sačuvano.');load()})}},id?'Sačuvaj izmjene':'Dodaj u staff');
      formBox.innerHTML='';formBox.appendChild(h('div',{class:'card'},h('b',null,id?'Uredi člana':'Dodaj člana'),
        h('div',{class:'grid2'},field('Ime (prikazuje se na webu)',nm),field('Titula',ti)),field('Gmail (za pristup admin panelu, opciono)',lic),
        h('div',{class:'grid2'},field('Pozicija na webu',rk),field('Redoslijed',so)),
        h('label',{class:'chk'},pub,'Prikaži na javnoj stranici Staff'),h('label',null,'Prava u panelu'),pw,
        h('div',{class:'row',style:'margin-top:12px'},save,id?h('button',{class:'btn',type:'button',onclick:function(){form(null)}},'Odustani'):null)))}
    function load(){call('staff.list').then(function(d){data=d;form(null);wrap.innerHTML='';
      if(d.founders&&d.founders.length)wrap.appendChild(h('div',{class:'card muted'},'Osnivači (puna prava, uvijek): '+d.founders.join(', ')));
      d.staff.forEach(function(m){wrap.appendChild(h('div',{class:'card'},h('div',{class:'row'},
        h('div',{class:'grow'},h('b',null,m.name),' ',h('span',{class:'pill gold'},m.title),m.public?null:h('span',{class:'pill'},'skriven'),
          h('div',{class:'muted'},m.email?m.email:'bez emaila (samo prikaz na webu)')),
        h('div',{class:'row'},(m.perms||[]).map(function(p){return h('span',{class:'pill perm'},PERM_LABEL[p]||p)})),
        h('button',{class:'btn sm',type:'button',onclick:function(){form(m);main.scrollTop=0}},'Uredi'),
        delBtn(function(){call('staff.delete',{id:m.id}).then(load)},'Ukloni'))))})}).catch(function(){})}
    load()}

  /* ---- postavke ---- */
  function vSettings(){
    main.append(h('h2',null,'Postavke sajta'),h('p',{class:'sub'},'Linkovi i tekstovi na početnoj stranici. Prazno obavijest = nema trake na vrhu.'));
    var box=h('div',{class:'card'});main.appendChild(box);
    call('settings.get').then(function(d){var s=d.settings,f={};
      [['announcement','Obavijest na vrhu sajta (npr. „Sutra restart servera u 20:00”)'],['tagline','Podnaslov na početnoj'],['join','Join link (cfx.re/join/…)'],['discord','Discord link (https://…)'],['tiktok','TikTok link (https://…)'],['youtube','YouTube kanal (https://…)']].forEach(function(k){
        f[k[0]]=h('input',{type:'text',value:s[k[0]]||''});box.appendChild(field(k[1],f[k[0]]))});
      box.appendChild(h('div',{style:'margin-top:14px'},h('button',{class:'btn main',type:'button',onclick:function(){var o={};Object.keys(f).forEach(function(k){o[k]=f[k].value});
        call('settings.save',{settings:o}).then(function(){toast('Postavke sačuvane.')})}},'Sačuvaj')))}).catch(function(){})}

  /* ---- dnevnik ---- */
  function vLog(){
    main.append(h('h2',null,'Dnevnik akcija'),h('p',{class:'sub'},'Ko je šta mijenjao u panelu.'));var box=h('div',{class:'card'});main.appendChild(box);
    call('log.list').then(function(d){if(!d.log.length){box.appendChild(h('div',{class:'empty'},'Još nema zapisa.'));return}
      box.appendChild(h('table',null,h('tr',null,h('th',null,'Vrijeme'),h('th',null,'Ko'),h('th',null,'Akcija'),h('th',null,'Detalj')),
        d.log.map(function(r){return h('tr',null,h('td',{class:'muted'},fmtDate(r.t)),h('td',null,r.actor_name),h('td',null,r.action),h('td',{class:'muted'},r.detail))})))}).catch(function(){})}

  draw();
  return {destroy:stop};
}
window.BLAdmin={mount:mount};
})();
