const API='https://pokeapi.co/api/v2/',$=s=>document.querySelector(s),main=$('main');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nice=s=>esc(String(s).replace(/-/g,' '));
const GAMES=[['ruby',3,'ruby-sapphire'],['sapphire',3,'ruby-sapphire'],['emerald',3,'emerald'],['firered',3,'firered-leafgreen'],['leafgreen',3,'firered-leafgreen'],['diamond',4,'diamond-pearl'],['pearl',4,'diamond-pearl'],['platinum',4,'platinum'],['heartgold',4,'heartgold-soulsilver'],['soulsilver',4,'heartgold-soulsilver'],['black',5,'black-white'],['white',5,'black-white'],['black-2',5,'black-2-white-2'],['white-2',5,'black-2-white-2'],['x',6,'x-y'],['y',6,'x-y'],['omega-ruby',6,'omega-ruby-alpha-sapphire'],['alpha-sapphire',6,'omega-ruby-alpha-sapphire'],['sun',7,'sun-moon'],['moon',7,'sun-moon'],['ultra-sun',7,'ultra-sun-ultra-moon'],['ultra-moon',7,'ultra-sun-ultra-moon'],['lets-go-pikachu',7,'lets-go-pikachu-lets-go-eevee'],['lets-go-eevee',7,'lets-go-pikachu-lets-go-eevee'],['eternal-x',6,'x-y'],['emerald-kaizo',3,'emerald'],['unbound',6,'firered-leafgreen'],['boundless-black-2',5,'black-2-white-2'],['platinum-emerald',3,'emerald']];
const BASE='This hack’s own changes are not added yet. Moves and learnsets below come from ';
const HACKS={'eternal-x':BASE+'X.','emerald-kaizo':BASE+'Emerald.','unbound':BASE+'FireRed, so they are likely to differ. It is a FireRed hack with a physical/special split and Fairy type.','boundless-black-2':BASE+'Black 2, so they are likely to differ. It is a Black 2 hack that adds Johto and later-generation Pokémon, which may be missing here.','platinum-emerald':'Emerald-engine hack with Hoenn, Kanto, Sinnoh and Johto. Learnsets use each Pokémon’s home game, as its site describes. Locations and TMs are not added. <a href="https://platinumemerald.com/guide/" target="_blank" rel="noopener">Open the creators’ guide (needs internet)</a>'};
const vgOf=p=>game!='platinum-emerald'?G()[2]:p.id<=151?'firered-leafgreen':p.id<=251?'heartgold-soulsilver':p.id<=386?'emerald':'platinum';
const HIDE=['ruby','sapphire','diamond','pearl','sun','moon','ultra-sun','ultra-moon','lets-go-pikachu','lets-go-eevee'];
let db,game=localStorage.game||'emerald';if(HIDE.includes(game))game='emerald';
const G=()=>GAMES.find(g=>g[0]==game);
const open=new Promise(r=>{const q=indexedDB.open('pokenexus',1);q.onupgradeneeded=()=>['mon','move','evo','user'].forEach(s=>q.result.createObjectStore(s));q.onsuccess=()=>r(db=q.result)});
const run=(s,m,f)=>new Promise((ok,no)=>{const t=db.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)});
const get=(s,k)=>run(s,'readonly',o=>o.get(k)),put=(s,k,v)=>run(s,'readwrite',o=>o.put(v,k)),all=s=>run(s,'readonly',o=>o.getAll());
const api=async u=>{const r=await fetch(u.startsWith('http')?u:API+u);if(!r.ok)throw Error(r.status);return r.json()};
async function pool(list,fn,label){let i=0,done=0,fail=0;await Promise.all([...Array(5)].map(async()=>{while(i<list.length){try{await fn(list[i++])}catch(e){fail++}$('#st').textContent=`${label}: ${++done}/${list.length}, ${fail} failed`}}));return fail}
async function download(refresh){
 const have=new Set(refresh?[]:await run('mon','readonly',o=>o.getAllKeys()));
 const sp=(await api('pokemon-species?limit=809')).results;
 let fail=await pool(sp,async s=>{if(have.has(s.name))return;const S=await api(s.url),forms=[];
  for(const v of S.varieties){const p=await api(v.pokemon.url);
   forms.push({name:p.name,types:p.types.map(t=>t.type.name),past:p.past_types.map(x=>[x.generation.name,x.types.map(t=>t.type.name)]),abilities:p.abilities.map(a=>a.ability.name+(a.is_hidden?' (hidden)':'')),stats:p.stats.map(x=>[x.stat.name,x.base_stat]),
   moves:p.moves.map(m=>[m.move.name,m.version_group_details.map(d=>[d.version_group.name,d.move_learn_method.name,d.level_learned_at])]),enc:await api(p.location_area_encounters)})}
  if(refresh||!await get('evo',S.evolution_chain.url))await put('evo',S.evolution_chain.url,(await api(S.evolution_chain.url)).chain);
  await put('mon',s.name,{id:S.id,name:s.name,evo:S.evolution_chain.url,eggs:S.egg_groups.map(e=>e.name),hatch:S.hatch_counter,female:S.gender_rate,forms})},'Pokémon');
 const mv=(await api('move?limit=1000')).results.slice(0,742),got=new Set(refresh?[]:(await all('move')).filter(m=>m.tm).map(m=>m.name));
 fail+=await pool(mv,async m=>{if(got.has(m.name))return;const d=await api(m.url),tm={};for(const k of d.machines)if(GAMES.some(g=>g[2]==k.version_group.name))tm[k.version_group.name]=(await api(k.machine.url)).item.name;await put('move',m.name,{tm,name:m.name,type:d.type.name,cls:d.damage_class?.name,power:d.power,acc:d.accuracy,pp:d.pp,text:d.effect_entries.find(e=>e.language.name=='en')?.short_effect,past:d.past_values.map(p=>({before:p.version_group.name,power:p.power,acc:p.accuracy,pp:p.pp,type:p.type?.name}))})},'Moves');
 const ab=await get('user','abilities')||{},need=[...new Set((await all('mon')).flatMap(p=>p.forms.flatMap(f=>f.abilities.map(a=>a.split(' ')[0]))))].filter(n=>!ab[n]);
 fail+=await pool(need,async n=>{const d=await api('ability/'+n);ab[n]=d.effect_entries.find(e=>e.language.name=='en')?.short_effect||d.flavor_text_entries.find(e=>e.language.name=='en')?.flavor_text},'Abilities');await put('user','abilities',ab);
 const miss=await getTM();
 $('#st').textContent=(fail?`${fail} items failed. Tap Download again to resume. `:'Download finished. ')+(miss.length?`TM locations could not be downloaded for generation ${miss.join(', ')}.`:'TM locations included.')}
const COL=Object.fromEntries('a8a77a ee8130 6390f0 c9a400 5faa3c 4fb3b0 c22e28 a33ea1 b8933f 8a75d6 f0487a 8a9a14 9c8a2c 735797 6f35fc 5a473c 77779a c9689c'.split(' ').map((c,i)=>['normal fire water electric grass ice fighting poison ground flying psychic bug rock ghost dragon dark steel fairy'.split(' ')[i],'#'+c]));
const badge=t=>`<span onclick="event.preventDefault();event.stopPropagation();showType('${t}')" style="cursor:pointer;background:${COL[t]||'#666'};color:#fff;border-radius:6px;padding:0 7px;margin:0 2px;font-size:.85em;white-space:nowrap">${t||'?'}</span>`;
const T='normal fire water electric grass ice fighting poison ground flying psychic bug rock ghost dragon dark steel fairy'.split(' ');
// per attacker: [double, half, none]
const C=['|rock steel|ghost','grass ice bug steel|fire water rock dragon|','fire ground rock|water grass dragon|','water flying|electric grass dragon|ground','water ground rock|fire grass poison flying bug dragon steel|','grass ground flying dragon|fire water ice steel|','normal ice rock dark steel|poison flying psychic bug fairy|ghost','grass fairy|poison ground rock ghost|steel','fire electric poison rock steel|grass bug|flying','grass fighting bug|electric rock steel|','fighting poison|psychic steel|dark','grass psychic dark|fire fighting poison flying ghost steel fairy|','fire ice flying bug|fighting ground steel|','psychic ghost|dark|normal','dragon|steel|fairy','psychic ghost|fighting dark fairy|','ice rock fairy|fire water electric steel|','fighting dragon dark|fire poison steel|'].map(r=>r.split('|').map(x=>x.split(' ')));
const typesIn=(f,g)=>f.past.filter(p=>g<=['i','ii','iii','iv','v','vi','vii'].indexOf(p[0].split('-')[1])+1).pop()?.[1]||f.types;
const mult=(a,d,g)=>d.reduce((m,t)=>{if(g<6&&t=='steel'&&(a=='ghost'||a=='dark'))return m/2;const c=C[T.indexOf(a)];return m*(c[0].includes(t)?2:c[1].includes(t)?.5:c[2].includes(t)?0:1)},1);
const weak=(types,g)=>T.filter(a=>g>5||a!='fairy').map(a=>[a,mult(a,types,g)]).filter(x=>x[1]!=1).map(x=>badge(x[0])+' ×'+x[1]).join(' ')||'none';
let region=localStorage.region||'Hoenn';
const regional=()=>['Teams','Places'].includes(tab);
const picker=()=>tab=='Moves'?`<select onchange="moveGen=localStorage.moveGen=+this.value;view()">${[3,4,5,6].map(n=>`<option value="${n}" ${n==moveGen?'selected':''}>Generation ${n}</option>`).join('')}</select>`:tab=='Pokédex'?gamePicker():regional()?`<select onchange="region=localStorage.region=this.value;view()">${Object.keys(HOME).map(r=>`<option ${r==region?'selected':''}>${r}</option>`).join('')}</select>`:`<select onchange="game=localStorage.game=this.value;view()">${Object.entries(REGIONS).map(([r,l])=>`<optgroup label="${r}">${l.split(' ').map(n=>`<option ${n==game?'selected':''} value="${n}">${nice(n)}</option>`).join('')}</optgroup>`).join('')}</select>${HACKS[game]?`<p><small>${HACKS[game]}</small></p>`:''}`;
// Emerald only. Source: tcgstacked.com Emerald gyms page. Format: name level damaging-moves
const TR={
'Gym 1 Roxanne':'geodude 12 tackle rock-throw rock-tomb,geodude 12 tackle rock-throw rock-tomb,nosepass 15 tackle rock-tomb',
'Gym 2 Brawly':'machop 16 karate-chop low-kick,meditite 16 focus-punch,makuhita 19 arm-thrust vital-throw reversal',
'Gym 3 Wattson':'voltorb 20 rollout spark self-destruct shock-wave,electrike 20 shock-wave quick-attack,magneton 22 shock-wave,manectric 24 quick-attack shock-wave',
'Gym 4 Flannery':'numel 24 overheat take-down magnitude,slugma 24 overheat smog,camerupt 26 overheat tackle,torkoal 29 overheat body-slam',
'Gym 5 Norman':'spinda 27 psybeam facade,vigoroth 27 slash facade feint-attack,linoone 29 slash facade headbutt,slaking 31 facade feint-attack',
'Gym 6 Winona':'swablu 29 aerial-ace,tropius 29 aerial-ace solar-beam,pelipper 30 water-gun aerial-ace,skarmory 31 fury-attack steel-wing aerial-ace,altaria 33 earthquake dragon-breath aerial-ace',
'Gym 7 Tate & Liza':'claydol 41 earthquake ancient-power psychic,xatu 41 psychic,lunatone 42 psychic,solrock 42 solar-beam psychic flamethrower',
'Gym 8 Juan':'luvdisc 41 water-pulse,whiscash 41 water-pulse earthquake,sealeo 43 body-slam aurora-beam water-pulse,crawdaunt 43 water-pulse crabhammer,kingdra 46 water-pulse ice-beam',
'Elite Four Sidney':'mightyena 46 double-edge crunch,shiftry 48 extrasensory,cacturne 46 feint-attack needle-arm,crawdaunt 48 surf strength facade,absol 49 aerial-ace rock-slide slash',
'Elite Four Phoebe':'dusclops 48 shadow-punch,banette 49 shadow-ball feint-attack,sableye 50 shadow-ball feint-attack,banette 49 shadow-ball psychic thunderbolt facade,dusclops 51 shadow-ball ice-beam rock-slide earthquake',
'Elite Four Glacia':'sealeo 50 body-slam ice-ball,glalie 50 crunch icy-wind ice-beam,sealeo 52 double-edge blizzard,glalie 52 shadow-ball explosion ice-beam,walrein 53 surf body-slam ice-beam',
'Elite Four Drake':'shelgon 52 rock-tomb dragon-claw double-edge,altaria 54 double-edge dragon-breath aerial-ace,kingdra 53 surf body-slam,flygon 53 flamethrower crunch dragon-breath earthquake,salamence 55 flamethrower dragon-claw rock-slide crunch',
'Champion Wallace':'wailord 57 water-spout double-edge blizzard,tentacruel 55 hydro-pump sludge-bomb ice-beam,ludicolo 56 giga-drain surf,whiscash 56 earthquake surf hyper-beam,gyarados 56 earthquake hyper-beam surf,milotic 58 surf ice-beam',
'Post-game Steven':'skarmory 77 aerial-ace steel-wing,claydol 75 ancient-power earthquake,aggron 76 thunder earthquake solar-beam dragon-claw,cradily 76 giga-drain ancient-power,armaldo 76 water-pulse ancient-power aerial-ace slash,metagross 78 earthquake psychic meteor-mash shadow-ball'};
// FireRed/LeafGreen first-time battles. Source: rotomlabs.net/firered-leafgreen/gym-leaders
const RIVAL='pidgeot 59 aerial-ace,alakazam 57 psychic future-sight,rhydon 59 take-down earthquake rock-tomb';
const TRF={
'Gym 1 Brock':'geodude 12 tackle,onix 14 tackle rock-tomb',
'Gym 2 Misty':'staryu 18 tackle water-pulse,starmie 21 swift water-pulse',
'Gym 3 Lt. Surge':'voltorb 21 tackle shock-wave,pikachu 18 quick-attack shock-wave,raichu 24 quick-attack shock-wave',
'Gym 4 Erika':'victreebel 29 acid giga-drain,tangela 24 giga-drain,vileplume 29 acid giga-drain',
'Gym 5 Koga':'koffing 37 self-destruct sludge,muk 39 sludge,koffing 37 self-destruct sludge,weezing 43 tackle sludge',
'Gym 6 Sabrina':'kadabra 38 psybeam future-sight,mr-mime 37 psybeam,venomoth 38 psybeam gust leech-life,alakazam 43 psychic future-sight',
'Gym 7 Blaine':'growlithe 42 bite take-down fire-blast,ponyta 40 stomp bounce fire-blast,rapidash 42 stomp bounce fire-blast,arcanine 47 bite take-down fire-blast',
'Gym 8 Giovanni':'rhyhorn 45 take-down rock-blast earthquake,dugtrio 42 slash earthquake,nidoqueen 44 body-slam double-kick earthquake,nidoking 45 thrash double-kick earthquake,rhyhorn 50 take-down rock-blast earthquake',
'Elite Four Lorelei':'dewgong 52 ice-beam surf,cloyster 51 dive,slowbro 52 ice-beam surf,jynx 54 ice-punch double-slap,lapras 54 ice-beam surf body-slam',
'Elite Four Bruno':'onix 51 earthquake rock-tomb iron-tail,hitmonchan 53 sky-uppercut mach-punch rock-tomb,hitmonlee 53 mega-kick brick-break facade,onix 54 double-edge earthquake iron-tail,machamp 56 cross-chop rock-tomb',
'Elite Four Agatha':'gengar 54 shadow-punch,golbat 54 poison-fang air-cutter bite,haunter 53 dream-eater,arbok 56 sludge-bomb iron-tail bite,gengar 58 shadow-ball sludge-bomb',
'Elite Four Lance':'gyarados 56 hyper-beam twister bite,dragonair 54 hyper-beam outrage,dragonair 54 hyper-beam outrage,aerodactyl 58 hyper-beam ancient-power wing-attack,dragonite 60 hyper-beam outrage wing-attack',
'Champion (you chose Bulbasaur)':RIVAL+',exeggutor 59 giga-drain egg-bomb,gyarados 61 hydro-pump bite thrash,charizard 63 fire-blast aerial-ace slash',
'Champion (you chose Charmander)':RIVAL+',arcanine 59 extreme-speed flamethrower bite,exeggutor 61 giga-drain egg-bomb,blastoise 63 hydro-pump skull-bash bite',
'Champion (you chose Squirtle)':RIVAL+',gyarados 59 hydro-pump bite thrash,arcanine 61 extreme-speed flamethrower bite,venusaur 63 solar-beam'};
// Platinum first-time battles. Source: tcgstacked.com Platinum gyms page
const TRP={
'Gym 1 Roark':'geodude 12 rock-throw,onix 12 rock-throw,cranidos 14 headbutt pursuit',
'Gym 2 Gardenia':'turtwig 20 razor-leaf grass-knot,cherrim 20 grass-knot magical-leaf,roserade 22 magical-leaf grass-knot poison-sting',
'Gym 3 Fantina':'duskull 24 shadow-sneak future-sight pursuit,haunter 24 shadow-claw sucker-punch,mismagius 26 shadow-ball psybeam magical-leaf',
'Gym 4 Maylene':'meditite 28 fake-out rock-tomb confusion drain-punch,machoke 29 strength karate-chop rock-tomb,lucario 32 drain-punch force-palm metal-claw bone-rush',
'Gym 5 Crasher Wake':'gyarados 33 brine waterfall twister bite,quagsire 34 rock-tomb water-pulse mud-shot,floatzel 37 brine ice-fang crunch aqua-jet',
'Gym 6 Byron':'magneton 37 flash-cannon thunderbolt tri-attack,steelix 38 earthquake flash-cannon ice-fang,bastiodon 41 stone-edge',
'Gym 7 Candice':'piloswine 40 earthquake stone-edge avalanche,sneasel 40 aerial-ace feint-attack ice-shard slash,abomasnow 42 wood-hammer focus-blast avalanche water-pulse,froslass 44 blizzard shadow-ball psychic',
'Gym 8 Volkner':'jolteon 46 charge-beam iron-tail quick-attack,raichu 46 charge-beam signal-beam quick-attack focus-blast,luxray 48 thunder-fang fire-fang ice-fang crunch,electivire 50 thunder-punch fire-punch giga-impact quick-attack',
'Elite Four Aaron':'yanmega 49 bug-buzz u-turn air-slash,scizor 49 x-scissor iron-head night-slash quick-attack,heracross 51 megahorn close-combat stone-edge night-slash,vespiquen 50 attack-order power-gem,drapion 53 cross-poison x-scissor aerial-ace ice-fang',
'Elite Four Bertha':'whiscash 50 earth-power zen-headbutt aqua-tail,gliscor 53 earthquake fire-fang ice-fang thunder-fang,golem 52 fire-punch thunder-punch earthquake,hippowdon 52 earthquake stone-edge crunch,rhyperior 55 avalanche megahorn earthquake rock-wrecker',
'Elite Four Flint':'houndoom 52 flamethrower sludge-bomb dark-pulse,flareon 55 overheat giga-impact quick-attack,rapidash 53 flare-blitz solar-beam bounce,infernape 55 flare-blitz thunder-punch earthquake mach-punch,magmortar 57 flamethrower thunderbolt solar-beam hyper-beam',
'Elite Four Lucian':'mr-mime 53 psychic thunderbolt,espeon 55 psychic quick-attack signal-beam shadow-ball,bronzong 54 psychic gyro-ball earthquake,alakazam 56 psychic focus-blast energy-ball,gallade 59 psycho-cut drain-punch leaf-blade stone-edge',
'Champion Cynthia':'spiritomb 58 silver-wind dark-pulse shadow-ball psychic,roserade 58 energy-ball extrasensory sludge-bomb,lucario 60 aura-sphere shadow-ball stone-edge extreme-speed,togekiss 60 air-slash aura-sphere water-pulse shock-wave,milotic 58 dragon-pulse surf mirror-coat ice-beam,garchomp 62 dragon-rush flamethrower earthquake giga-impact'};
const TRS={emerald:TR,'firered-leafgreen':TRF,platinum:TRP};
// First-time battles. Source: pokemondb.net gym leaders and Elite Four pages. "|" lines: trainer=name level,...
const parseT=s=>Object.fromEntries(s.trim().split('\n').map(l=>l.split('=')));
const T_HG=parseT(`Gym 1 Falkner=pidgey 9 tackle sand-attack,pidgeotto 13 tackle roost gust
Gym 2 Bugsy=scyther 17 quick-attack leer u-turn focus-energy,kakuna 15 poison-sting,metapod 15 tackle
Gym 3 Whitney=clefairy 17 double-slap mimic encore metronome,miltank 19 rollout attract stomp milk-drink
Gym 4 Morty=gastly 21 lick spite mean-look curse,haunter 21 hypnosis dream-eater curse nightmare,gengar 25 hypnosis shadow-ball mean-look sucker-punch,haunter 23 curse mean-look sucker-punch night-shade
Gym 5 Chuck=primeape 29 leer double-team focus-punch rock-slide,poliwrath 31 hypnosis surf focus-punch body-slam
Gym 6 Jasmine=magnemite 30 thunderbolt supersonic sonic-boom thunder-wave,magnemite 30 thunderbolt supersonic sonic-boom thunder-wave,steelix 35 screech sandstorm rock-throw iron-tail
Gym 7 Pryce=seel 30 snore hail icy-wind rest,dewgong 32 sleep-talk ice-shard aurora-beam rest,piloswine 34 hail ice-fang mud-bomb blizzard
Gym 8 Clair=gyarados 38 twister dragon-rage bite dragon-pulse,dragonair 38 thunder-wave fire-blast slam dragon-pulse,dragonair 38 thunder-wave aqua-tail slam dragon-pulse,kingdra 41 smokescreen hydro-pump hyper-beam dragon-pulse
Elite Four Will=xatu 40 u-turn me-first confuse-ray psychic,jynx 41 double-slap lovely-kiss ice-punch psychic,exeggutor 41 reflect hypnosis egg-bomb psychic,slowbro 41 curse amnesia water-pulse psychic,xatu 42 aerial-ace ominous-wind confuse-ray psychic
Elite Four Koga=ariados 40 poison-jab spider-web baton-pass giga-drain,venomoth 41 supersonic gust psychic toxic,forretress 43 protect swift explosion toxic-spikes,muk 42 minimize screech gunk-shot toxic,crobat 44 double-team quick-attack wing-attack poison-fang
Elite Four Bruno=hitmontop 42 counter quick-attack dig triple-kick,hitmonlee 42 swagger focus-energy high-jump-kick blaze-kick,hitmonchan 42 thunder-punch ice-punch fire-punch bullet-punch,onix 43 dragon-breath earthquake sandstorm rock-slide,machamp 46 rock-slide foresight revenge cross-chop
Elite Four Karen=umbreon 42 double-team confuse-ray feint-attack payback,vileplume 42 stun-spore acid moonlight petal-dance,gengar 45 lick spite focus-blast destiny-bond,murkrow 44 pluck whirlwind sucker-punch feint-attack,houndoom 47 nasty-plot dark-pulse flamethrower crunch
Champion Lance=gyarados 46 flail dragon-pulse waterfall ice-fang,dragonite 49 thunder-wave dragon-rush thunder hyper-beam,dragonite 49 thunder-wave dragon-rush blizzard hyper-beam,aerodactyl 48 aerial-ace crunch rock-slide thunder-fang,charizard 48 shadow-claw air-slash dragon-claw fire-fang,dragonite 50 fire-blast safeguard outrage hyper-beam
Kanto Gym Brock=graveler 51 defense-curl rock-slide rollout earthquake,rhyhorn 51 sandstorm scary-face earthquake horn-drill,omastar 53 ancient-power brine protect spike-cannon,onix 54 iron-tail rock-slide screech sandstorm,kabutops 52 rock-slide aqua-jet endure giga-drain
Kanto Gym Misty=golduck 49 water-pulse disable psych-up psychic,quagsire 49 water-pulse amnesia earthquake rain-dance,lapras 52 water-pulse sing ice-beam body-slam,starmie 54 water-pulse confuse-ray recover ice-beam
Kanto Gym Lt. Surge=raichu 51 thunder-wave quick-attack shock-wave double-team,electrode 47 thunder-wave double-team shock-wave light-screen,magneton 47 supersonic double-team shock-wave mirror-shot,electrode 47 screech double-team self-destruct charge-beam,electabuzz 53 quick-attack shock-wave light-screen low-kick
Kanto Gym Erika=jumpluff 51 u-turn leech-seed sunny-day giga-drain,tangela 52 ancient-power wring-out giga-drain sleep-powder,victreebel 56 sunny-day synthesis grass-knot leaf-storm,bellossom 56 sunny-day synthesis giga-drain solar-beam
Kanto Gym Janine=crobat 47 screech supersonic confuse-ray wing-attack,weezing 44 double-hit sludge-bomb toxic explosion,ariados 47 scary-face poison-jab pin-missile psychic,ariados 47 pin-missile poison-jab swagger night-shade,venomoth 50 sludge-bomb double-team signal-beam psychic
Kanto Gym Sabrina=espeon 53 shadow-ball skill-swap calm-mind psychic,mr-mime 53 mimic light-screen skill-swap psychic,alakazam 55 skill-swap psychic energy-ball reflect
Kanto Gym Blaine=magcargo 54 sunny-day smog overheat rock-slide,magmar 54 thunder-punch overheat sunny-day confuse-ray,rapidash 59 quick-attack flare-blitz bounce overheat
Kanto Gym Blue=exeggutor 55 leaf-storm psychic hypnosis trick-room,arcanine 58 roar dragon-pulse flare-blitz extreme-speed,rhydon 58 megahorn stone-edge thunder-fang earthquake,gyarados 52 ice-fang waterfall dragon-dance return,machamp 56 dynamic-punch earthquake stone-edge thunder-punch,pidgeot 60 return whirlwind air-slash mirror-move
Trainer Red=pikachu 88 volt-tackle iron-tail quick-attack thunderbolt,lapras 80 blizzard brine psychic body-slam,snorlax 82 shadow-ball crunch blizzard giga-impact,venusaur 84 sludge-bomb giga-drain sleep-powder frenzy-plant,charizard 84 flare-blitz air-slash blast-burn dragon-pulse,blastoise 84 focus-blast hydro-cannon blizzard flash-cannon`);
const T_BW=parseT(`Gym 1 Cilan (Oshawott)=lillipup 12,pansage 14
Gym 1 Chili (Snivy)=lillipup 12,pansear 14
Gym 1 Cress (Tepig)=lillipup 12,panpour 14
Gym 2 Lenora=herdier 18,watchog 20
Gym 3 Burgh=whirlipede 21,dwebble 21,leavanny 23
Gym 4 Elesa=emolga 25,emolga 25,zebstrika 27
Gym 5 Clay=krokorok 29,palpitoad 29,excadrill 31
Gym 6 Skyla=swoobat 33,unfezant 33,swanna 35
Gym 7 Brycen=vanillish 37,cryogonal 37,beartic 39
Gym 8 Drayden or Iris=fraxure 41,druddigon 41,haxorus 43
Elite Four Shauntal=cofagrigus 48,jellicent 48,golurk 48,chandelure 50
Elite Four Grimsley=scrafty 48,liepard 48,krookodile 48,bisharp 50
Elite Four Caitlin=reuniclus 48,musharna 48,sigilyph 48,gothitelle 50
Elite Four Marshal=throh 48,sawk 48,conkeldurr 48,mienshao 50
N (Black)=zekrom 52,carracosta 50,vanilluxe 50,archeops 50,zoroark 50,klinklang 50
N (White)=reshiram 52,carracosta 50,vanilluxe 50,archeops 50,zoroark 50,klinklang 50
Ghetsis=cofagrigus 52,bouffalant 52,seismitoad 52,bisharp 52,eelektross 52,hydreigon 54
Champion Alder=accelgor 75,bouffalant 75,druddigon 75,vanilluxe 75,escavalier 75,volcarona 77`);
const T_B2=parseT(`Gym 1 Cheren=patrat 11,lillipup 13
Gym 2 Roxie=koffing 16,whirlipede 18
Gym 3 Burgh=swadloon 22,dwebble 22,leavanny 24
Gym 4 Elesa=emolga 28,flaaffy 28,zebstrika 30
Gym 5 Clay=krokorok 31,sandslash 31,excadrill 33
Gym 6 Skyla=swoobat 37,skarmory 37,swanna 39
Gym 7 Drayden=druddigon 46,flygon 46,haxorus 48
Gym 8 Marlon=carracosta 49,wailord 49,jellicent 51
Elite Four Shauntal=cofagrigus 56,drifblim 56,golurk 56,chandelure 58
Elite Four Grimsley=liepard 56,scrafty 56,krookodile 56,bisharp 58
Elite Four Caitlin=musharna 56,sigilyph 56,reuniclus 56,gothitelle 58
Elite Four Marshal=throh 56,sawk 56,mienshao 56,conkeldurr 58
Champion Iris=hydreigon 57,druddigon 57,aggron 57,archeops 57,lapras 57,haxorus 59`);
const T_XY=parseT(`Gym 1 Viola=surskit 10,vivillon 12
Gym 2 Grant=amaura 25,tyrunt 25
Gym 3 Korrina=mienfoo 29,machoke 28,hawlucha 32
Gym 4 Ramos=jumpluff 30,weepinbell 31,gogoat 34
Gym 5 Clemont=emolga 35,magneton 35,heliolisk 37
Gym 6 Valerie=mr-mime 39,mawile 38,sylveon 42
Gym 7 Olympia=sigilyph 44,slowking 45,meowstic 48
Gym 8 Wulfric=abomasnow 56,avalugg 59,cryogonal 55
Elite Four Wikstrom=klefki 63,probopass 63,aegislash 65,scizor 63
Elite Four Malva=pyroar 63,talonflame 65,torkoal 63,chandelure 63
Elite Four Drasna=dragalge 63,altaria 63,noivern 65,druddigon 63
Elite Four Siebold=clawitzer 63,starmie 63,gyarados 63,barbaracle 65
Champion Diantha=hawlucha 64,aurorus 65,tyrantrum 65,goodra 66,gourgeist 65,gardevoir 68`);
const T_OR=parseT(`Gym 1 Roxanne=geodude 12,nosepass 14
Gym 2 Brawly=machop 14,makuhita 16
Gym 3 Wattson=magnemite 19,voltorb 19,magneton 21
Gym 4 Flannery=slugma 26,numel 26,torkoal 28
Gym 5 Norman=slaking 28,vigoroth 28,slaking 30
Gym 6 Winona=swellow 33,pelipper 33,skarmory 33,altaria 35
Gym 7 Liza & Tate=lunatone 45,solrock 45
Gym 8 Wallace=luvdisc 44,whiscash 44,sealeo 44,seaking 44,milotic 46
Elite Four Sidney=mightyena 50,shiftry 50,cacturne 50,sharpedo 50,absol 52
Elite Four Phoebe=dusclops 51,banette 51,sableye 51,banette 51,dusknoir 53
Elite Four Glacia=glalie 52,froslass 52,glalie 52,froslass 52,walrein 54
Elite Four Drake=altaria 53,flygon 53,kingdra 53,flygon 53,salamence 55
Champion Steven=skarmory 57,claydol 57,aggron 57,cradily 57,armaldo 57,metagross 59`);
const pre=(p,o,g)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[p+k,[v,g]]));
const REGTR={Kanto:pre('',TRF,3),Johto:pre('',T_HG,4),Hoenn:{...pre('Emerald: ',TR,3),...pre('ORAS: ',T_OR,6)},Sinnoh:pre('',TRP,4),Unova:{...pre('BW: ',T_BW,5),...pre('B2W2: ',T_B2,5)},Kalos:pre('',T_XY,6)};

const POP={
emerald:{'Forum player: Swampert':'swampert swellow manectric torkoal seviper flygon','Forum player: Sceptile':'sceptile sableye gardevoir pelipper ninetales aggron'},
'firered-leafgreen':{'Fan team builder: Charizard':'charizard lapras alakazam exeggutor rhydon jolteon'},
platinum:{'Sportskeeda: Torterra':'torterra staraptor gallade gyarados houndoom blissey','Sportskeeda: Infernape':'infernape staraptor gyarados dusknoir roserade metagross','Sportskeeda: Empoleon':'empoleon roserade rapidash staraptor heracross garchomp'},
'heartgold-soulsilver':{'Sportskeeda: Typhlosion (five)':'typhlosion ampharos crobat heracross espeon'},
'black-white':{'PokéBase player: White':'samurott lilligant darmanitan sigilyph mienshao golurk','Sportskeeda (five)':'samurott darmanitan ferrothorn krookodile conkeldurr'},
'black-2-white-2':{'Sportskeeda (five)':'samurott magnezone scrafty flygon arcanine'},
'x-y':{'PokéBase player: X':'greninja charizard jolteon lucario goodra gardevoir','PokéBase player: Y':'delphox venusaur lanturn aerodactyl sylveon aegislash'},
'omega-ruby-alpha-sapphire':{'Sportskeeda (five)':'swampert breloom gardevoir salamence aggron'}};
let curMove,moveGen=+localStorage.moveGen||3;
const GENVG={3:['ruby-sapphire','emerald','firered-leafgreen'],4:['diamond-pearl','platinum','heartgold-soulsilver'],5:['black-white','black-2-white-2'],6:['x-y','omega-ruby-alpha-sapphire']};
function asOf(m,gen){const order=[...new Set(GAMES.map(g=>g[2]))],ix=v=>order.includes(v)?order.indexOf(v):/^(red-blue|yellow|gold-silver|crystal)$/.test(v)?-1:99,last=ix(GENVG[gen]?.at(-1)??'ultra-sun-ultra-moon');
 const was=k=>m.past.filter(p=>ix(p.before)>last&&p[k]!=null).sort((a,b)=>ix(a.before)-ix(b.before))[0]?.[k]??m[k];
 const type=was('type'),cls=gen<4&&m.cls!='status'?('normal fighting flying poison ground rock bug ghost steel'.includes(type)?'physical':'special'):m.cls;
 return{type,cls,power:was('power'),acc:was('acc'),pp:was('pp')}}
const stat=a=>`${badge(a.type)} ${a.cls}, power ${a.power??'—'}, accuracy ${a.acc??'—'}, PP ${a.pp}`;
async function showMove(n){if(curMove!==n||current)remember();if(tab!='Moves'){moveGen=Math.min(6,Math.max(3,G()[1]));tab='Moves'}current=null;curMove=n;const x=await get('move',n),mons=(await all('mon')).sort((a,b)=>a.id-b.id),byGen=tab=='Moves',gen=byGen?moveGen:G()[1];
 const by={'level-up':new Map(),machine:new Map(),tutor:new Map(),egg:new Map()};
 for(const p of mons){const vgs=byGen?GENVG[gen]:[vgOf(p)];for(const[m,d]of p.forms[0].moves)if(m==n)for(const[v,how,lv]of d)if(vgs.includes(v)&&by[how])by[how].set(p.name,`<button onclick="show('${p.name}')">${nice(p.name)}${how=='level-up'?' Lv '+lv:''}</button>`)}
 const tm=(byGen?GENVG[gen]:[G()[2]]).filter(v=>x.tm?.[v]).map(v=>`${x.tm[v].toUpperCase()} (${nice(v)})`).join(', ');
 const where=HACKS[byGen?'':game]?'':await tmText(x,gen);
 main.innerHTML=picker()+`<h2>${nice(n)}</h2><p><b>Gen ${gen}:</b> ${stat(asOf(x,gen))}<br><small>${esc(x.text)} (latest description)</small></p><p><b>TM/HM:</b> ${tm||(x.tm?'None in this data.':'Tap Data, then Download or resume database.')}</p>`+(where?`<p><b>Where to get it</b> (Bulbapedia)${where}</p>`:'')+``+[['level-up','Learns by levelling up'],['machine','Can be taught by TM/HM'],['tutor','Move tutor'],['egg','Breeding']].map(([k,l])=>`<h3>${l}</h3><p>${[...by[k].values()].join(' ')||'None in this data.'}</p>`).join('')}
POP['platinum']={'Piplup':'empoleon luxray staraptor lucario garchomp roserade','Chimchar (Floatzel)':'infernape luxray staraptor floatzel garchomp lucario','Chimchar (Roserade)':'infernape luxray staraptor roserade garchomp lucario','Turtwig':'torterra luxray staraptor lucario garchomp floatzel'};
POP['emerald']={'Mudkip':'swampert gardevoir breloom aggron manectric flygon','Torchic':'blaziken gardevoir ludicolo aggron manectric flygon','Treecko':'sceptile gardevoir aggron manectric flygon walrein'};
POP['heartgold-soulsilver']={'Cyndaquil (Umbreon)':'typhlosion ampharos gyarados heracross crobat umbreon','Cyndaquil (Espeon)':'typhlosion ampharos gyarados heracross crobat espeon','Totodile (Houndoom)':'feraligatr ampharos heracross crobat espeon houndoom','Totodile (Umbreon)':'feraligatr ampharos heracross crobat espeon umbreon','Chikorita (Umbreon)':'meganium ampharos gyarados heracross crobat umbreon','Chikorita (Espeon)':'meganium ampharos gyarados heracross crobat espeon'};
POP['x-y']={'Froakie (Charizard)':'greninja charizard aegislash tyrantrum lucario sylveon','Froakie (Venusaur)':'greninja venusaur aegislash tyrantrum lucario sylveon','Fennekin (Blastoise)':'delphox blastoise aegislash tyrantrum lucario sylveon','Fennekin (Venusaur)':'delphox venusaur aegislash tyrantrum lucario sylveon','Chespin (Charizard)':'chesnaught charizard aegislash tyrantrum lucario sylveon','Chespin (Blastoise)':'chesnaught blastoise aegislash tyrantrum lucario sylveon'};
POP['firered-leafgreen']={'Charmander (Gengar)':'charizard nidoking dragonite lapras gengar snorlax','Charmander (Alakazam)':'charizard nidoking dragonite lapras alakazam snorlax','Squirtle (Gengar)':'blastoise arcanine nidoking dragonite gengar snorlax','Squirtle (Alakazam)':'blastoise arcanine nidoking dragonite alakazam snorlax','Bulbasaur (Gengar)':'venusaur arcanine lapras gengar dragonite snorlax','Bulbasaur (Alakazam)':'venusaur arcanine lapras alakazam dragonite snorlax'};
for(const[h,b]of[['omega-ruby-alpha-sapphire','emerald'],['emerald-kaizo','emerald'],['rising-ruby','emerald'],['soothing-silver','heartgold-soulsilver'],['eternal-x','x-y']])POP[h]=POP[b];
GAMES.push(['rising-ruby',6,'omega-ruby-alpha-sapphire'],['soothing-silver',4,'heartgold-soulsilver']);
HACKS['rising-ruby']=BASE+'Omega Ruby.';HACKS['soothing-silver']=BASE+'SoulSilver.';
{const P=POP['heartgold-soulsilver'];delete P['Totodile (Houndoom)'];delete P['Totodile (Umbreon)'];
P['Totodile (Umbreon + Magcargo)']='feraligatr ampharos heracross crobat umbreon magcargo';P['Totodile (Espeon + Houndoom)']='feraligatr ampharos heracross crobat espeon houndoom';}
const REGIONS={Kanto:'firered leafgreen unbound',Johto:'heartgold soulsilver soothing-silver',Hoenn:'emerald omega-ruby alpha-sapphire emerald-kaizo rising-ruby',Sinnoh:'platinum',Unova:'black white black-2 white-2 boundless-black-2',Kalos:'x y eternal-x','All four regions':'platinum-emerald'};
POP['black-white']=POP['black-2-white-2']=POP['boundless-black-2']={'Tepig (Lilligant + Krookodile)':'emboar archeops haxorus lilligant krookodile galvantula','Tepig (Lilligant + Excadrill)':'emboar archeops haxorus lilligant excadrill galvantula','Tepig (Jellicent + Krookodile)':'emboar archeops haxorus jellicent krookodile galvantula','Tepig (Jellicent + Excadrill)':'emboar archeops haxorus jellicent excadrill galvantula','Snivy (Chandelure + Krookodile)':'serperior archeops haxorus chandelure krookodile galvantula','Snivy (Chandelure + Excadrill)':'serperior archeops haxorus chandelure excadrill galvantula','Snivy (Darmanitan + Krookodile)':'serperior archeops haxorus darmanitan krookodile galvantula','Snivy (Darmanitan + Excadrill)':'serperior archeops haxorus darmanitan excadrill galvantula','Oshawott (Chandelure + Krookodile)':'samurott archeops haxorus chandelure krookodile galvantula','Oshawott (Chandelure + Excadrill)':'samurott archeops haxorus chandelure excadrill galvantula','Oshawott (Darmanitan + Krookodile)':'samurott archeops haxorus darmanitan krookodile galvantula','Oshawott (Darmanitan + Excadrill)':'samurott archeops haxorus darmanitan excadrill galvantula'};
const HOME={Kanto:'firered',Johto:'heartgold',Hoenn:'emerald',Sinnoh:'platinum',Unova:'black-2',Kalos:'x'},KEY={firered:'firered-leafgreen',heartgold:'heartgold-soulsilver',emerald:'emerald',platinum:'platinum','black-2':'black-2-white-2',x:'x-y'};
const byRegion=()=>Object.entries(HOME).map(([r,g])=>`<optgroup label="${r}">${Object.keys(POP[KEY[g]]).map(k=>`<option value="${r}|${k}">${esc(k)}</option>`).join('')}</optgroup>`).join('');
const common=v=>{const[r,k]=v.split('|');return{r,k,names:POP[KEY[HOME[r]]][k]}};
const VIEWS=[[3,'Hoenn',['emerald']],[3,'Kanto',['firered','leafgreen']],[4,'Sinnoh',['platinum']],[4,'Johto',['heartgold','soulsilver']],[5,'Unova',['black-2','white-2','black','white']],[6,'Kalos',['x','y']],[6,'Hoenn',['omega-ruby','alpha-sapphire']]];
const gamesFor=g=>VIEWS.find(v=>v[2].includes(g))?.[2]||[g];
const gamePicker=()=>`<select onchange="game=localStorage.game=this.value;view()">${VIEWS.map(([n,r,l])=>`<option value="${l[0]}" ${l.includes(game)?'selected':''}>Generation ${n} (${r})</option>`).join('')}<optgroup label="ROM hacks">${Object.keys(HACKS).map(h=>`<option value="${h}" ${h==game?'selected':''}>${nice(h)}</option>`).join('')}</optgroup></select>${HACKS[game]?`<p><small>${HACKS[game]}</small></p>`:''}`;
let curType;
async function showType(y){if(curType!==y||current||curMove)remember();if(tab!='Moves'){moveGen=Math.min(6,Math.max(3,G()[1]));tab='Moves'}current=curMove=null;curType=y;const g=moveGen,vgs=GENVG[g];
 const mons=(await all('mon')).sort((a,b)=>a.id-b.id),have=new Set(),list=[];
 for(const p of mons){for(const f of p.forms)for(const[n,d]of f.moves)if(d.some(v=>vgs.includes(v[0])))have.add(n);
  if(p.forms[0].moves.some(m=>m[1].some(v=>vgs.includes(v[0])))&&typesIn(p.forms[0],g).includes(y))list.push(p)}
 const moves=(await all('move')).filter(m=>have.has(m.name)&&asOf(m,g).type==y).sort((a,b)=>a.name.localeCompare(b.name));
 const A=T.filter(a=>g>5||a!='fairy'),row=(l,f)=>`<p><b>${l}:</b> ${A.filter(f).map(badge).join(' ')||'none'}</p>`;
 main.innerHTML=picker()+`<h2>${badge(y)} type, Generation ${g}</h2>`+(g<6&&y=='fairy'?'<p>Fairy did not exist before Generation 6.</p>':row('Its attacks are strong against',d=>mult(y,[d],g)>1)+row('Its attacks are weak against',d=>{const m=mult(y,[d],g);return m>0&&m<1})+row('Its attacks do nothing to',d=>mult(y,[d],g)==0)+row('Pokémon of this type are weak to',a=>mult(a,[y],g)>1)+row('They resist',a=>{const m=mult(a,[y],g);return m>0&&m<1})+row('They are immune to',a=>mult(a,[y],g)==0))+`<details open><summary>Pokémon (${list.length})</summary>${list.map(p=>`<button class="row" onclick="show('${p.name}')">#${p.id} ${nice(p.name)}</button>`).join('')}</details><details><summary>Moves (${moves.length})</summary>${moves.map(m=>`<button class="row" onclick="showMove('${m.name}')">${nice(m.name)}</button>`).join('')}</details>`}
function evoText(list,vg){const order=[...new Set(GAMES.map(g=>g[2]))],ix=v=>order.includes(v)?order.indexOf(v):/^(red-blue|yellow|gold-silver|crystal)$/.test(v)?-1:99;
 const ok=list.filter(d=>!d.version_group||ix(d.version_group.name)<=ix(vg)),W={min_level:v=>'at level '+v,item:v=>'using '+v,held_item:v=>'while holding '+v,min_happiness:()=>'with high friendship',min_affection:()=>'with high affection',time_of_day:v=>'during the '+v,known_move:v=>'knowing '+v,known_move_type:v=>'knowing a '+v+' move',location:v=>'at '+v,gender:v=>v=='1'?'(female only)':'(male only)',trade_species:v=>'for '+v};
 return[...new Set((ok.length?ok:list).map(d=>[({'level-up':'Level up',trade:'Trade','use-item':'Use an item',shed:'Level up with a spare party slot and Poké Ball'})[d.trigger.name]||nice(d.trigger.name),...Object.entries(d).filter(([k,x])=>!['trigger','version_group','is_default'].includes(k)&&x!==null&&x!==false&&x!=='').map(([k,x])=>{const v=nice(x.name??x);return W[k]?W[k](v):nice(k.replace(/_/g,' '))+' '+v})].join(' ')))].join(' or ')}
async function showAbility(n){const a=(await get('user','abilities')||{})[n];$('#ab').innerHTML=`<b>${nice(n)}</b>: ${a?esc(a):'Tap Data, then Download or resume database, to get descriptions.'}`}
// Gen 3 TM01-50 then HM01-08, as "Emerald|FireRed and LeafGreen". Source: Bulbapedia, List of TM and HM locations in Generation III
const TM3=`Route 115|Silph Co.
Meteor Falls|Victory Road
Beat Juan|Beat Misty
Beat Tate and Liza|Beat Sabrina
Route 114|Route 4; Celadon Dept. Store ($1000)
Fiery Path|Beat Koga
Shoal Cave|Victory Road
Beat Brawly|Silph Co.
Route 104|Mt. Moon
Fortree City; Slateport City ($3000)|Pickup ability (5%)
Scorched Slab|Safari Zone
Trick House|Rocket Hideout
Abandoned Ship; Mauville Game Corner (4000 coins)|Celadon Game Corner (4000 coins)
Lilycove Dept. Store ($5500)|Pokémon Mansion
Lilycove Dept. Store ($7500)|Celadon Dept. Store ($7500)
Lilycove Dept. Store ($3000)|Celadon Dept. Store ($3000)
Lilycove Dept. Store ($3000)|Power Plant
Abandoned Ship|Route 15
Route 123|Beat Erika
Lilycove Dept. Store ($3000)|Celadon Dept. Store ($3000)
Pacifidlog Town|Rocket Hideout
Safari Zone|Pokémon Mansion
Meteor Falls|Celadon Game Corner (3500 coins)
Gift from Wattson; Mauville Game Corner (4000 coins)|Celadon Game Corner (4000 coins)
Lilycove Dept. Store ($5500)|Power Plant
Seafloor Cavern|Beat Giovanni
Fallarbor Town; Pacifidlog Town|Route 12
Route 114|Cerulean City; Celadon Dept. Store ($2000)
Mauville Game Corner (3500 coins); Victory Road|Saffron City
Mt. Pyre|Celadon Game Corner (4500 coins)
Sootopolis City|Celadon Dept. Store ($3000); S.S. Anne
Route 113; Mauville Game Corner (1500 coins)|Safari Zone
Lilycove Dept. Store ($3000)|Celadon Dept. Store ($3000)
Beat Wattson|Beat Lt. Surge
Mauville Game Corner (4000 coins)|Celadon Game Corner (4000 coins)
Dewford Town|Rocket Warehouse
Route 111|Victory Road
Lilycove Dept. Store ($5500)|Beat Blaine
Beat Roxanne|Beat Brock
Beat Winona|Route 9
Slateport City|Silph Co.
Beat Norman|Memorial Pillar
Route 111; Slateport City|Route 25; Celadon Dept. Store ($3000)
Lilycove City|S.S. Anne
Verdanturf Town|Route 24; Celadon Dept. Store ($3000)
Slateport City|Mt. Moon
Granite Cave|Safari Zone
Mt. Pyre|Route 12
S.S. Tidal|Rocket Hideout
Beat Flannery|Victory Road
Rustboro City|S.S. Anne
Route 119|Route 16
Petalburg City|Safari Zone
Rusturf Tunnel|Fuchsia City
Granite Cave|Route 2
Mauville City|Ember Spa
Sootopolis City|Icefall Cave
Mossdeep City|Not available`.split('\n').map(l=>l.split('|'));
function tmWhere(x){return [['emerald',0,'Emerald'],['firered-leafgreen',1,'FireRed/LeafGreen']].map(([v,i,l])=>{const t=x.tm?.[v];if(!t)return'';const n=+t.slice(2),row=TM3[(t[0]=='h'?50:0)+n-1];return row?`<br>${l}, ${t.toUpperCase()}: ${row[i]}`:''}).join('')}
const norm=s=>String(s).toLowerCase().replace(/[^a-z]/g,'');
function parseTM(html){const out={},doc=new DOMParser().parseFromString(html,'text/html');
 doc.querySelectorAll('sup').forEach(s=>s.textContent=' ('+s.textContent+') ');doc.querySelectorAll('br').forEach(b=>b.replaceWith('; '));
 for(const table of doc.querySelectorAll('table')){const grid=[];
  [...table.rows].forEach((tr,r)=>{grid[r]??=[];let c=0;for(const cell of tr.cells){while(grid[r][c]!==undefined)c++;const text=cell.textContent.replace(/\s+/g,' ').trim();for(let i=0;i<cell.rowSpan;i++)for(let j=0;j<cell.colSpan;j++)(grid[r+i]??=[])[c+j]=text;c+=cell.colSpan}});
  const head=grid[0]||[],cols=head.map((t,i)=>/^Location/.test(t||'')?i:-1).filter(i=>i>=0);if(!cols.length)continue;
  for(const row of grid){if(!/(TM|HM)\d+/.test(row?.[0]||''))continue;const k=norm(row[1]);if(!out[k])out[k]=[...new Set(cols.map(i=>row[i]))].map(t=>{const labels=cols.filter(i=>row[i]==t).map(i=>grid[1]?.[i]).filter(Boolean);return[[...new Set(labels)].join(' / '),t]})}}
 return out}
async function getTM(){const all=await get('user','tmloc')||{},failed=[];
 for(const[gen,roman]of[[3,'III'],[4,'IV'],[5,'V'],[6,'VI']]){$('#st').textContent=`TM locations: Generation ${gen}`;
  try{const d=await api(`https://bulbapedia.bulbagarden.net/w/api.php?action=parse&page=List_of_TM_and_HM_locations_in_Generation_${roman}&prop=text&redirects=1&format=json&origin=*`),rows=parseTM(d.parse.text['*']);if(Object.keys(rows).length<50)throw 0;all[gen]=rows}catch{if(!all[gen])failed.push(gen)}}
 await put('user','tmloc',all);return failed}
async function tmText(x,gen){const rows=(await get('user','tmloc'))?.[gen]?.[norm(x.name)];
 if(rows)return rows.map(([l,t])=>`<br>${l?'<b>'+esc(l)+':</b> ':''}${esc(t)}`).join('');
 return gen==3?tmWhere(x):''}
// Generation each ability arrived in (pokemondb.net/ability). Unlisted = Gen 3.
const ABGEN={4:'adaptability aftermath anger-point anticipation bad-dreams download dry-skin filter flower-gift forewarn frisk gluttony heatproof honey-gather hydration ice-body iron-fist klutz leaf-guard magic-guard mold-breaker motor-drive multitype no-guard normalize poison-heal quick-feet reckless rivalry scrappy simple skill-link slow-start sniper snow-cloak snow-warning solar-power solid-rock stall steadfast storm-drain super-luck tangled-feet technician tinted-lens unaware unburden',
5:'analytic big-pecks contrary cursed-body defeatist defiant flare-boost friend-guard harvest healer heavy-metal illusion imposter infiltrator iron-barbs justified light-metal magic-bounce moody moxie multiscale mummy overcoat pickpocket poison-touch prankster rattled regenerator sand-force sand-rush sap-sipper sheer-force telepathy teravolt toxic-boost turboblaze unnerve victory-star weak-armor wonder-skin zen-mode',
6:'aerilate aroma-veil aura-break bulletproof cheek-pouch competitive dark-aura delta-stream desolate-land fairy-aura flower-veil fur-coat gale-wings gooey grass-pelt magician mega-launcher parental-bond pixilate primordial-sea protean refrigerate stance-change strong-jaw sweet-veil symbiosis tough-claws'};
const abilityGen=n=>+(Object.keys(ABGEN).find(g=>ABGEN[g].split(' ').includes(n))||3);
const abilitiesIn=(list,gen)=>list.filter(a=>abilityGen(a.split(' ')[0])<=gen&&(gen>=5||!a.includes('(hidden)')));
// Gym Leader type, town and badge (Bulbapedia, Gym Leader)
const GYM=Object.fromEntries(`Brock,rock,Pewter City,Boulder;Misty,water,Cerulean City,Cascade;Lt. Surge,electric,Vermilion City,Thunder;Erika,grass,Celadon City,Rainbow;Koga,poison,Fuchsia City,Soul;Janine,poison,Fuchsia City,Soul;Sabrina,psychic,Saffron City,Marsh;Blaine,fire,,Volcano;Giovanni,ground,Viridian City,Earth;Falkner,flying,Violet City,Zephyr;Bugsy,bug,Azalea Town,Hive;Whitney,normal,Goldenrod City,Plain;Morty,ghost,Ecruteak City,Fog;Chuck,fighting,Cianwood City,Storm;Jasmine,steel,Olivine City,Mineral;Pryce,ice,Mahogany Town,Glacier;Clair,dragon,Blackthorn City,Rising;Roxanne,rock,Rustboro City,Stone;Brawly,fighting,Dewford Town,Knuckle;Wattson,electric,Mauville City,Dynamo;Flannery,fire,Lavaridge Town,Heat;Norman,normal,Petalburg City,Balance;Winona,flying,Fortree City,Feather;Tate,psychic,Mossdeep City,Mind;Juan,water,Sootopolis City,Rain;Wallace,water,Sootopolis City,Rain;Roark,rock,Oreburgh City,Coal;Gardenia,grass,Eterna City,Forest;Fantina,ghost,Hearthome City,Relic;Maylene,fighting,Veilstone City,Cobble;Crasher Wake,water,Pastoria City,Fen;Byron,steel,Canalave City,Mine;Candice,ice,Snowpoint City,Icicle;Volkner,electric,Sunyshore City,Beacon;Cilan,grass,Striaton City,Trio;Chili,fire,Striaton City,Trio;Cress,water,Striaton City,Trio;Lenora,normal,Nacrene City,Basic;Cheren,normal,Aspertia City,Basic;Roxie,poison,Virbank City,Toxic;Burgh,bug,Castelia City,Insect;Elesa,electric,Nimbasa City,Bolt;Clay,ground,Driftveil City,Quake;Skyla,flying,Mistralton City,Jet;Brycen,ice,Icirrus City,Freeze;Drayden,dragon,Opelucid City,Legend;Marlon,water,Humilau City,Wave;Viola,bug,Santalune City,Bug;Grant,rock,Cyllage City,Cliff;Korrina,fighting,Shalour City,Rumble;Ramos,grass,Coumarine City,Plant;Clemont,electric,Lumiose City,Voltage;Valerie,fairy,Laverre City,Fairy;Olympia,psychic,Anistar City,Psychic;Wulfric,ice,Snowbelle City,Iceberg`.split(';').map(r=>{const[n,...v]=r.split(',');return[n,v]}));
const gymInfo=label=>{const n=Object.keys(GYM).find(n=>label.includes(n));if(!n||!/Gym/.test(label))return'';const[y,town,b]=GYM[n];return`<p>${badge(y)} specialist${town?', '+town:''}, ${b} Badge</p>`};
let tab='Pokédex',current;
const views={
async 'Pokédex'(){const m=(await all('mon')).sort((a,b)=>a.id-b.id),R={'All Pokémon':[1,9999],Kanto:[1,151],Johto:[152,251],Hoenn:[252,386],Sinnoh:[387,493],Unova:[494,649],Kalos:[650,721],'Alola and later':[722,9999]};
 let r=R[localStorage.dex]?localStorage.dex:'All Pokémon';main.innerHTML=`<select id="r">${Object.keys(R).map(k=>`<option ${k==r?'selected':''}>${k}</option>`).join('')}</select><input id="q" placeholder="Search name or number"><div id="l"></div>`;
 const f=()=>$('#l').innerHTML=m.filter(p=>p.id>=R[r][0]&&p.id<=R[r][1]&&(p.name+' '+p.id).includes($('#q').value.toLowerCase())).map(p=>`<button class="row" onclick="show('${p.name}')">#${p.id} ${nice(p.name)} ${p.forms[0].types.map(badge).join('')}</button>`).join('')||'Nothing found. Check the region, or download the database under Data.';
 $('#q').oninput=f;$('#r').onchange=e=>{r=localStorage.dex=e.target.value;f()};f()},
async Moves(){const have=new Set();for(const p of await all('mon'))for(const f of p.forms)for(const[n,d]of f.moves)if(d.some(x=>GENVG[moveGen].includes(x[0])))have.add(n);
 const m=(await all('move')).filter(x=>have.has(x.name)).sort((a,b)=>a.name.localeCompare(b.name));main.innerHTML=picker()+`<input id="q" placeholder="Search moves or a type"><div id="l"></div>`;
 const f=()=>{const q=$('#q').value.toLowerCase().trim();$('#l').innerHTML=m.filter(x=>x.name.includes(q.replace(/ /g,'-'))||asOf(x,moveGen).type==q).map(x=>`<button class="row" onclick="showMove('${x.name}')"><b>${nice(x.name)}</b><br><small>${stat(asOf(x,moveGen))}</small></button>`).join('')||'Nothing found.'};$('#q').oninput=f;f()},
async Teams(){const NATIVE={Kanto:[1,151],Johto:[152,251],Hoenn:[252,386],Sinnoh:[387,493],Unova:[494,649],Kalos:[650,721]};
 main.innerHTML=picker()+'<p>Loading…</p>';
 const t=await get('user','teams')||[],mons=await all('mon'),MV=Object.fromEntries((await all('move')).map(m=>[m.name,m])),[,gen,vg]=G();
 const order=[...new Set(GAMES.map(g=>g[2]))],ix=v=>order.includes(v)?order.indexOf(v):/^(red-blue|yellow|gold-silver|crystal)$/.test(v)?-1:99;
 const was=(m,k)=>m.past.filter(p=>ix(p.before)>ix(vg)&&p[k]!=null).sort((a,b)=>ix(a.before)-ix(b.before))[0]?.[k]??m[k];
 const legal=p=>(game!='platinum-emerald'||p.id<=493)&&p.forms[0].moves.some(m=>m[1].some(d=>d[0]==vgOf(p))),here=new Map(mons.filter(legal).map(p=>[p.name,p])),parents=new Set();
 const walk=c=>c.evolves_to.forEach(x=>{if(here.has(x.species.name))parents.add(c.species.name);walk(x)});
 (await all('evo')).forEach(walk);
 const legend=id=>[144,145,146,150,151,243,244,245,249,250,251].includes(id)||id>=377&&id<=386||id>=480&&id<=494||id>=638&&id<=649||id>=716&&id<=721||id==772||id==773||id>=785;
 const skip='hidden-power natural-gift fling flail reversal secret-power rock-smash cut constrict fury-cutter rollout ice-ball spit-up endeavor present magnitude frustration false-swipe hyper-beam giga-impact explosion self-destruct focus-punch dream-eater solar-beam sky-attack last-resort snore synchronoise future-sight doom-desire fake-out'.split(' ');
 const inR=x=>REGIONS[region].split(' ').includes(x.game);const cache={},K=HACKS[game]?game:vg;
 function info(p){if(cache[p.name])return cache[p.name];const f=p.forms[0],types=typesIn(f,gen),S=Object.fromEntries(f.stats),seen={};
  for(const[n,d]of f.moves){const m=MV[n],how=d.filter(x=>x[0]==vgOf(p)&&/level-up|machine|tutor|egg/.test(x[1]));if(!m||!how.length||skip.includes(n))continue;
   const type=was(m,'type'),power=was(m,'power'),acc=was(m,'acc')||100;if(!power||power<60&&!types.includes(type)||power<40||m.cls=='status'||gen<6&&type=='fairy')continue;
   const phys=gen<4?'normal fighting flying poison ground rock bug ghost steel'.includes(type):m.cls=='physical';
   const score=power*acc/100*(/^(double-edge|take-down|submission)$/.test(n)?.85:1)*(types.includes(type)?1.5:1)*(phys?S.attack:S['special-attack'])**2;
   const h=how.find(x=>x[1]=='level-up')||how[0];
   if(!seen[type]||score>seen[type].score)seen[type]={n,type,score,how:h[1]=='level-up'?'level '+h[2]:h[1]=='machine'?'TM/HM':h[1]}}
  const left=Object.values(seen).sort((a,b)=>b.score-a.score),moves=[],hit=new Set();
  const take=m=>{moves.push(m);left.splice(left.indexOf(m),1);T.filter(d=>mult(m.type,[d],gen)>1).forEach(d=>hit.add(d))};
  types.forEach(y=>{const m=left.find(v=>v.type==y);if(m)take(m)});
  const gain=m=>T.filter(d=>!hit.has(d)&&mult(m.type,[d],gen)>1).length;
  while(moves.length<4&&left.length)take([...left].sort((a,b)=>gain(b)-gain(a)||b.score-a.score)[0]);
  const boost=(S.attack>=S['special-attack']?'dragon-dance swords-dance bulk-up':'quiver-dance nasty-plot calm-mind').split(' ').find(n=>MV[n]&&f.moves.some(([m,d])=>m==n&&d.some(x=>x[0]==vgOf(p))));
  return cache[p.name]={p,types,moves,boost,cand:Object.values(seen).sort((a,b)=>b.score-a.score),S,bst:f.stats.reduce((a,s)=>a+s[1],0),hits:T.filter(d=>moves.some(m=>mult(m.type,[d],gen)>1))}}
 function plan(names,ban=[]){const used={},usedMove=new Set(),covered=new Set(),hitsOf=m=>T.filter(d=>mult(m.type,[d],gen)>1);
  return names.map(n=>{const c=find(n);if(!c)return null;const left=c.cand.filter(m=>!ban.includes(m.n)),moves=[],self=new Set(),max=Math.max(...left.map(m=>m.score),1);
   const value=m=>hitsOf(m).filter(d=>!covered.has(d)&&!self.has(d)).length*3+hitsOf(m).filter(d=>!self.has(d)).length-(c.types.includes(m.type)?0:(used[m.type]||0)*100+(m.type=='normal'?50:0))-(usedMove.has(m.n)?6:0)+m.score/max*2;
   const take=m=>{moves.push(m);left.splice(left.indexOf(m),1);hitsOf(m).forEach(d=>self.add(d))};
   c.types.forEach(y=>{const m=left.find(v=>v.type==y);if(m)take(m)});
   while(moves.length<(c.boost?3:4)&&left.length)take([...left].sort((a,b)=>value(b)-value(a))[0]);
   for(const m of moves){used[m.type]=(used[m.type]||0)+1;usedMove.add(m.n);hitsOf(m).forEach(d=>covered.add(d))}
   if(c.boost&&!ban.includes(c.boost))moves.push({n:c.boost,type:MV[c.boost].type,how:'setup',setup:true});
   for(const n of 'recover roost soft-boiled slack-off synthesis moonlight spore sleep-powder will-o-wisp thunder-wave toxic leech-seed substitute protect rest'.split(' ')){if(moves.length>3)break;if(!ban.includes(n)&&MV[n]&&c.p.forms[0].moves.some(([m,d])=>m==n&&d.some(v=>v[0]==vgOf(c.p))))moves.push({n,type:MV[n].type,how:'support',setup:true})}return{...c,moves,hits:[...self]}})}
 const names=x=>[0,1,2,3,4,5].map(j=>x.m[j]?.mon),setMoves=(x,which)=>plan(names(x),x.ban).forEach((c,j)=>{if(c&&which(j))x.m[j].moves=c.moves.map(v=>v.n).join(', ')});
 const atk=T.filter(a=>gen>5||a!='fairy');
 const pool=[...here.values()].filter(p=>!parents.has(p.name)&&!legend(p.id)&&p.id>=NATIVE[region][0]&&p.id<=NATIVE[region][1]).map(info).filter(x=>x.bst>=400&&x.bst<=600&&x.moves.length);
 const key=s=>s.trim().toLowerCase().replace(/ /g,'-'),find=s=>s&&here.has(key(s))?info(here.get(key(s))):null;
 function pick(team){const hit=new Set(team.flatMap(x=>x.hits));
  const scored=pool.filter(c=>!team.some(x=>x.p.name==c.p.name||x.types[0]==c.types[0])).map(c=>{let s=c.bst/60+c.hits.filter(h=>!hit.has(h)).length*1.5;
   for(const a of atk){const weakN=team.filter(x=>mult(a,x.types,gen)>1).length,m=mult(a,c.types,gen);if(m>1)s-=weakN*1.5;if(m<1)s+=weakN}
   return[s+Math.random()*4,c]}).sort((a,b)=>b[0]-a[0]);return scored[0]?.[1]}
 const save=()=>put('user','teams',t);
 function fill(x){const team=x.m.map(s=>find(s?.mon)).filter(Boolean);
  for(let j=0;j<6;j++){if(x.m[j]?.mon)continue;const c=pick(team);if(!c)break;team.push(c);x.m[j]={mon:c.p.name,moves:'',fresh:true}}setMoves(x,j=>x.m[j].fresh);x.m.forEach(s=>s&&delete s.fresh)}
 function card(x,i,j){const s=x.m[j]||{},c=plan(names(x))[j];
  return `<details ${s.mon?'open':''}><summary>${j+1}. ${s.mon?nice(s.mon):'Empty slot'}</summary><input list="dex" data-i="${i}" data-j="${j}" data-k="mon" placeholder="Choose a Pokémon" value="${esc(s.mon)}">`+(c?`<p><button onclick="show('${c.p.name}')">${nice(c.p.name)} ›</button> ${c.types.map(badge).join(' ')}<br><b>Strong against:</b> ${c.hits.join(', ')||'none'}<br><b>Weak to:</b> ${atk.filter(a=>mult(a,c.types,gen)>1).join(', ')||'none'}<br><b>Resists:</b> ${atk.filter(a=>mult(a,c.types,gen)<1).join(', ')||'none'}</p><p><b>Moves:</b> ${shown(s,c)}</p>`:s.mon?'<p>Not found in this game’s data.</p>':'')+`<input data-i="${i}" data-j="${j}" data-k="moves" placeholder="Your moves" value="${esc(s.moves)}"><button data-best="${i},${j}">Redo moves</button> <button data-swap="${i},${j}">Suggest a different one</button></details>`}
 function summary(x){const team=mineTeam(x);if(!team.length)return'';
  const bad=atk.map(a=>[a,team.filter(c=>mult(a,c.types,gen)>1).length,team.filter(c=>mult(a,c.types,gen)<1).length]).filter(r=>r[1]>1&&r[1]>r[2]);
  const miss=atk.filter(d=>!team.some(c=>c.hits.includes(d)));
  return `<p><b>Team weak spots:</b> ${bad.map(r=>`${r[0]} (${r[1]} weak)`).join(', ')||'no major shared weakness'}<br><b>No super-effective suggested move against:</b> ${miss.join(', ')||'nothing'}</p><div style="overflow-x:auto"><table><tr><td>Base stats<td>HP<td>Atk<td>Def<td>SpA<td>SpD<td>Spe${team.map(c=>`<tr><td>${nice(c.p.name)}${c.p.forms[0].stats.map(v=>'<td>'+v[1]).join('')}`).join('')}</table></div>`}
 function versus(i){return `<h4>Compare with a trainer</h4>${REGTR[region]?`<select data-tr="${i}"><option value="">Choose a trainer</option>${Object.entries(REGTR[region]).map(([k,v])=>`<option value="${esc(k)}">${esc(k)}${v[0].split(',')[0].split(' ').length>2?' (with moves)':''}</option>`).join('')}</select>`:'<p>Built-in trainer teams are only in for Emerald, FireRed, LeafGreen and Platinum so far.</p>'}<input data-foe="${i}" placeholder="Or type an opponent’s Pokémon, separated by commas"><div id="v${i}"></div>`}
 function compare(i,list,tg=gen){const box=$('#v'+i);if(!list.length){box.innerHTML='';return}
  const mine=t[i].m.map(s=>s?.mon).filter(Boolean);if(!mine.length){box.textContent='Add Pokémon to your team first.';return}
  const missing=[],foes=list.map(([name,lv,...mv])=>{const p=mons.find(m=>m.name==key(name));if(!p){missing.push(name);return null}
   const f=p.forms[0],types=typesIn(f,tg),S=Object.fromEntries(f.stats),real=mv.map(n=>MV[n]&&[n,was(MV[n],'type')]).filter(Boolean),moves=real.length?real.filter(([n])=>MV[n].cls!='status'):types.map(y=>['a '+y+' move',y]);
   const c={p,types,S,bst:f.stats.reduce((a,s)=>a+s[1],0),hits:T.filter(d=>moves.some(m=>mult(m[1],[d],gen)>1))};
   return{n:nice(p.name)+(lv?' Lv '+lv:''),c,mv:moves,at:moves.map(m=>m[1]),spe:S.speed,label:real.length?'Their attacks':'Move list not added, assumes its own types',ml:(real.length?real:moves).map(([n,y])=>`${nice(n)} ${badge(y)}`).join(', ')}}).filter(Boolean);
  const a=facts([],mineTeam(t[i])),b=facts([],foes.map(x=>x.c));
  box.innerHTML=(missing.length?`<p>Not found: ${missing.map(esc).join(', ')}</p>`:'')+(foes.length?`<div style="overflow-x:auto"><table><tr><td><td><b>Your team</b><td><b>Trainer</b>${Object.keys(a).map(r=>`<tr><td>${r}<td>${a[r]}<td>${b[r]}`).join('')}</table></div>`+breakdown(t[i].m,[],foes):'')}
 function facts(list,given){const team=given||plan(list).filter(Boolean),count=(a,f)=>team.filter(c=>f(mult(a,c.types,gen))).length;
  return{'Pokémon':team.map(c=>nice(c.p.name)).join(', '),'Average base stat total':team.length?Math.round(team.reduce((s,c)=>s+c.bst,0)/team.length):0,
  'Shared weak spots':atk.filter(a=>count(a,m=>m>1)>1&&count(a,m=>m>1)>count(a,m=>m<1)).join(', ')||'none',
  'Types it can hit super effectively':new Set(team.flatMap(c=>c.hits)).size,
  'No super-effective move against':atk.filter(d=>!team.some(c=>c.hits.includes(d))).join(', ')||'nothing'}}
 function breakdown(slots,list,foes){const load=(c,typed)=>{if(!c)return null;const own=(typed||'').split(',').map(v=>MV[key(v)]).filter(m=>m&&m.cls!='status').map(m=>was(m,'type'));const t=(typed||'').split(',').map(v=>MV[key(v)]).filter(m=>m&&m.cls!='status');
  const mv=t.length?t.map(m=>[m.name,was(m,'type')]):c.moves.filter(m=>!m.setup).map(m=>[m.n,m.type]),ml=mv.map(([n,y])=>`<button onclick="showMove('${n}')">${nice(n)}</button> ${badge(y)}`).join(', ')||'none';
  return{mv,ml,typed:t.length>0,n:nice(c.p.name),c,at:own.length?own:c.moves.map(m=>m.type),spe:c.S.speed}};
  const mine=plan([0,1,2,3,4,5].map(j=>slots[j]?.mon)),A=mine.map((c,j)=>load(c,slots[j]?.moves)).filter(Boolean),B=foes||plan(list).map(c=>load(c)).filter(Boolean),hit=(x,y)=>Math.max(0,...x.at.map(a=>mult(a,y.c.types,gen)));
  const best=(x,y)=>x.mv.map(([n,t])=>({n,t,m:mult(t,y.c.types,gen)})).filter(v=>v.m>1).sort((p,q)=>q.m-p.m)[0],can=(x,y)=>!!best(x,y);
  const report=(X,Y,title,other)=>{const rows=X.map(x=>({x,h:Y.filter(y=>can(x,y)).length,w:Y.filter(y=>can(y,x)).length})),top=[...rows].sort((a,b)=>b.h-a.h)[0],low=[...rows].sort((a,b)=>b.w-a.w)[0];
   const lines=f=>Y.map(f).filter(Boolean).join('<br>')||'None';
   return`<h4>${title}</h4><p><b>Biggest threat to ${other}:</b> ${top.x.n} (can hit ${top.h} of ${Y.length} super effectively)<br><b>Weakest link:</b> ${low.x.n} (${low.w} of ${Y.length} can hit it super effectively)</p>`+rows.map(({x})=>`<p><button onclick="show('${x.c.p.name}')">${x.n} ›</button> ${x.c.types.map(badge).join('')}<br>${x.label||(x.typed?'Your moves':'Suggested moves')}: ${x.ml}<br><u>Good against</u><br>${lines(y=>{const v=best(x,y);return v?`${y.n}: use ${nice(v.n)} ${badge(v.t)} (×${v.m} damage)`:''})}<br><u>Watch out for</u><br>${lines(y=>{const v=best(y,x);return v?`${y.n}: its ${nice(v.n)} ${badge(v.t)} does ×${v.m} damage`:''})}<br><small>Faster than: ${Y.filter(y=>x.spe>y.spe).map(y=>y.n).join(', ')||'none'}</small></p>`).join('')};
  const score=(X,Y)=>X.reduce((n,x)=>n+Y.filter(y=>can(x,y)).length,0),a=score(A,B),b=score(B,A);
  return`<p><b>Overall on types:</b> your team has ${a} super-effective matchups, theirs has ${b}. ${a>b?'Edge to you.':a<b?'Edge to them.':'Even.'}</p>`+report(A,B,'Your team','them')+report(B,A,'Their team','you')}
 function side(i,k){const box=$('#c'+i);if(!k){box.innerHTML='';return}
  const a=facts([],mineTeam(t[i])),b=facts(common(k).names.split(' '));
  if(!a['Pokémon']){box.textContent='Add Pokémon to your team first.';return}
  box.innerHTML=`<table><tr><td><td><b>Your team</b><td><b>${esc(common(k).k)}</b>${Object.keys(a).map(r=>`<tr><td>${r}<td>${a[r]}<td>${b[r]}`).join('')}</table><p><small>Move coverage uses the app’s suggested moves for both teams, or your typed moves in the breakdown. Types only, not levels, items or abilities.</small></p>`+breakdown(t[i].m,common(k).names.split(' '))}
 async function request(x,text){let q=' '+text.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim()+' ';
  const dist=(a,b)=>{let r=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=r[0];r[0]=i;for(let j=1;j<=b.length;j++){const o=r[j];r[j]=Math.min(r[j]+1,r[j-1]+1,p+(a[i-1]!=b[j-1]));p=o}}return r[b.length]};
  const dict=[...[...here.keys()].map(n=>['mon',n]),...Object.keys(MV).map(n=>['move',n])],w=q.trim().split(' '),found=[],skip='swap change want with more have make team like dont move moves pokemon type types give some another different fast strong tank bulky replace remove instead'.split(' ');
  for(let i=0;i<w.length;i++)for(let n=3;n;n--){const s=w.slice(i,i+n).join('-');if(i+n>w.length||s.length<3||skip.includes(s))continue;
   const hit=dict.find(d=>d[1]==s)||(s.length>4&&dict.find(d=>Math.abs(d[1].length-s.length)<2&&dist(d[1],s)<=(s.length>7?2:1)));if(hit){found.push({k:hit[0],n:hit[1]});i+=n-1;break}}
  const mons_=found.filter(f=>f.k=='mon').map(f=>f.n),mvs=found.filter(f=>f.k=='move').map(f=>f.n),ty=T.filter(y=>new RegExp(' '+y+' ').test(q)&&!mvs.some(m=>m.includes(y)));
  const neg=/ (dont|do not|doesnt|hate|dislike|remove|drop|delete|rid|no|not|without|replace|swap|change|instead|bad|sucks|boring|tired) /.test(q),out=[];
  const slots=[0,1,2,3,4,5],on=n=>slots.find(j=>x.m[j]?.mon&&key(x.m[j].mon)==n),bst=j=>find(x.m[j]?.mon)?.bst||0;x.ban??=[];x.banMon??=[];x.banType??=[];
  const ord='first second third fourth fifth sixth'.split(' ').findIndex(o=>q.includes(' '+o+' '));
  if(/ undo /.test(q)){if(!x.prev)return'Nothing to undo.';x.m=x.prev;delete x.prev;return'Undone.'}
  x.prev=JSON.parse(JSON.stringify(x.m));
  const learns=(c,m)=>c.p.forms[0].moves.some(([n,d])=>n==m&&d.some(v=>v[0]==vgOf(c.p)));
  const list=j=>(x.m[j].moves||plan(names(x),x.ban)[j]?.moves.map(v=>v.n).join(', ')||'').split(',').map(key).filter(Boolean);
  function dropMove(j,m,want){const c=find(x.m[j].mon),cur=list(j),i=cur.indexOf(m);if(i<0)return;const next=want&&learns(c,want)?want:c.cand.map(v=>v.n).find(n=>!cur.includes(n)&&!x.ban.includes(n));if(next)cur[i]=next;else cur.splice(i,1);x.m[j].moves=cur.join(', ');out.push(`${x.m[j].mon}: ${m} → ${next||'removed'}.`)}
  function pick2(test,sort){const c=[...here.values()].filter(p=>!parents.has(p.name)&&!legend(p.id)||/legendary/.test(q)&&!/pseudo/.test(q)&&legend(p.id)).map(info).filter(c=>on(c.p.name)===undefined&&!x.banMon.includes(c.p.name)&&!c.types.some(t=>x.banType.includes(t))&&test(c)).sort((a,b)=>sort(b)-sort(a));return c[Math.floor(Math.random()*Math.min(5,c.length))]?.p.name}
  function put1(j,n){const old=x.m[j]?.mon;x.m[j]={mon:n,moves:''};setMoves(x,k=>k==j);out.push(old?`Swapped ${old} for ${n}.`:`Added ${n}.`)}
  const free=()=>slots.find(j=>!x.m[j]?.mon)??[...slots].sort((a,b)=>bst(a)-bst(b))[0];
  const trait=/ (fast|faster|speed|speedy) /.test(q)?c=>c.S.speed:/ (tank|tanky|bulky|bulkier|defensive) /.test(q)?c=>c.S.hp+c.S.defense+c.S['special-defense']:/ (strong|stronger|attacker|power|powerful|hits harder) /.test(q)?c=>Math.max(c.S.attack,c.S['special-attack']):null;
  if(mvs.length){const holders=slots.filter(j=>x.m[j]?.mon&&(!mons_.length||mons_.includes(key(x.m[j].mon))));
   if(neg){const[old,want]=mvs;x.ban.push(old);for(const j of holders)dropMove(j,old,want);if(!out.length)out.push(`Nobody uses ${old}. I will not suggest it again.`)}
   else{const m=mvs[0],j=holders.find(j=>learns(find(x.m[j].mon),m));if(j===undefined)out.push(`Nobody there can learn ${m} in this game.`);else{const cur=list(j);if(!cur.includes(m)){if(cur.length>3)cur.pop();cur.push(m);x.m[j].moves=cur.join(', ')}out.push(`${x.m[j].mon} now has ${m}.`)}}}
  else if(mons_.length){const olds=mons_.filter(n=>on(n)!==undefined),news=mons_.filter(n=>on(n)===undefined);
   if(olds.length&&(neg||news.length))for(const n of olds){const j=on(n);if(neg)x.banMon.push(n);const r=news.shift()||pick2(c=>!ty.length||c.types.some(t=>ty.includes(t)),trait||(c=>c.bst));if(r)put1(j,r)}
   else if(neg)out.push(`${mons_.join(', ')} is not on this team. I will not suggest it.`),x.banMon.push(...mons_);
   for(const n of news)if(!neg)put1(ord>=0?ord:free(),n)}
  else if(ty.length&&neg){x.banType.push(...ty);for(const j of slots)if(find(x.m[j]?.mon)?.types.some(t=>ty.includes(t))){const r=pick2(()=>true,c=>c.bst);if(r)put1(j,r)}if(!out.length)out.push(`No ${ty.join('/')} types from now on.`)}
  else if(ty.length||trait||/pseudo|psuedo|legendary/.test(q)){const P='dragonite tyranitar salamence metagross garchomp hydreigon goodra'.split(' ');
   const n=pick2(c=>(!ty.length||(/ move/.test(q)?c.cand.some(v=>ty.includes(v.type)):c.types.some(t=>ty.includes(t))))&&(!/pseudo|psuedo/.test(q)||P.includes(c.p.name))&&(!/ legendary/.test(q)||/pseudo|psuedo/.test(q)||legend(c.p.id)),trait||(c=>c.bst));
   n?put1(ord>=0?ord:free(),n):out.push('Nothing in this game matches that.')}
  else if(ord>=0&&x.m[ord]?.mon){const r=pick2(()=>true,c=>c.bst);if(r)put1(ord,r)}
  else if(/ (new|another|different|redo|reroll|shuffle|change|dont like) /.test(q)&&/ (team|all|everything|these|this) /.test(q)){x.banMon.push(...x.m.map(s=>s?.mon).filter(Boolean));x.m=[];fill(x);out.push('Here is a different team.')}
  else out.push('I did not catch that. Name a Pokémon, move or type, or say faster, tankier, stronger, new team or undo.');
  return out.join(' ')||'Nothing needed changing.'}
 const typed=s=>(s?.moves||'').split(',').map(key).filter(n=>MV[n]);
 const mineTeam=x=>{const pl=plan(names(x),x.ban);return x.m.map((s,j)=>{const c=pl[j],own=typed(s).filter(n=>MV[n].cls!='status').map(n=>was(MV[n],'type'));return c&&(typed(s).length?{...c,hits:T.filter(d=>own.some(y=>mult(y,[d],gen)>1))}:c)}).filter(Boolean)};
 const shown=(s,c)=>(typed(s).length?typed(s):c.moves.map(m=>m.n)).map(n=>`<button onclick="showMove('${n}')">${nice(n)}</button> ${badge(was(MV[n],'type'))}`).join(', ');
 function draw(){main.innerHTML=picker()+`<h2>${region} teams</h2><p>Suggest a team, Fill empty slots and Suggest a different one use only Pokémon first introduced in ${region}. Build my own lets you choose any.</p><button id="s">Suggest a ${region} team</button> <button id="n">Build my own</button> <select id="pop"><option value="">Load a common team</option>${byRegion()}</select><p><small>Suggestions are estimates from types, stats and moves. They skip legendaries and do not check where or when you can catch a Pokémon or get a move. Stats and abilities are the latest versions.</small></p><datalist id="dex">${[...here.keys()].map(n=>`<option value="${n}">`).join('')}</datalist>`+(here.size?'':'<p>Download the database under Data first.</p>')+t.map((x,i)=>!inR(x)?'':`<h3>${esc(/^Team \d+$/.test(x.name)?'Team '+(t.slice(0,i).filter(y=>inR(y)&&/^Team \d+$/.test(y.name)).length+1):x.name)}</h3><input data-req="${i}" placeholder="Tell me what to change"><button data-ask="${i}">Do it</button><p id="r${i}">${esc(x.say||'')}</p><button data-fill="${i}">Fill empty slots</button> <button data-del="${i}">Delete team</button>${[0,1,2,3,4,5].map(j=>card(x,i,j)).join('')}${summary(x)}<h4>Compare with a common team</h4><select data-cmp="${i}"><option value="">Choose a team</option>${byRegion()}</select><div id="c${i}" style="overflow-x:auto"></div>${versus(i)}`).reverse().join('');
  const add=auto=>async()=>{const x={name:'Team '+(t.filter(y=>inR(y)&&/^Team \d+$/.test(y.name)).length+1),game,m:[]};if(auto)fill(x);t.push(x);await save();draw()};
  $('#pop').onchange=async e=>{if(!e.target.value)return;const{r,k,names}=common(e.target.value);region=localStorage.region=r;game=HOME[r];t.push({name:r+': '+k,game,m:names.split(' ').map(n=>({mon:n}))});await save();view()};$('#s').onclick=add(true);$('#n').onclick=add(false);
  main.querySelectorAll('[data-fill]').forEach(b=>b.onclick=async()=>{fill(t[b.dataset.fill]);await save();draw()});
  main.querySelectorAll('[data-tr]').forEach(e=>e.onchange=()=>{const r=REGTR[region][e.value];compare(e.dataset.tr,r?r[0].split(',').map(v=>v.split(' ')):[],r?.[1]);$('#v'+e.dataset.tr).insertAdjacentHTML('afterbegin',gymInfo(e.value))});
  main.querySelectorAll('[data-foe]').forEach(e=>e.onchange=()=>compare(e.dataset.foe,e.value.split(',').filter(v=>v.trim()).map(v=>[v])));
  main.querySelectorAll('[data-cmp]').forEach(e=>e.onchange=()=>side(e.dataset.cmp,e.value));
  main.querySelectorAll('[data-ask]').forEach(b=>b.onclick=async()=>{const i=b.dataset.ask;t[i].say=await request(t[i],main.querySelector(`[data-req="${i}"]`).value);await save();draw()});
  main.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Delete this team?'))return;t.splice(b.dataset.del,1);await save();draw()});
  main.querySelectorAll('[data-best]').forEach(b=>b.onclick=async()=>{const[i,j]=b.dataset.best.split(','),m=t[i].m[j],c=find(m?.mon);if(c){setMoves(t[i],n=>n==j);await save();draw()}});
  main.querySelectorAll('[data-swap]').forEach(b=>b.onclick=async()=>{const[i,j]=b.dataset.swap.split(','),m=t[i].m,old=find(m[j]?.mon),c=pick(m.filter((s,n)=>n!=j).map(s=>find(s?.mon)).concat(old).filter(Boolean));if(c){m[j]={mon:c.p.name,moves:''};setMoves(t[i],n=>n==j);await save();draw()}});
  main.querySelectorAll('[data-k]').forEach(e=>e.onchange=async()=>{const d=e.dataset,s=t[d.i].m[d.j]??={};s[d.k]=e.value;if(d.k=='mon')s.moves='';setMoves(t[d.i],n=>n==d.j);await save();draw()})}
 draw()},
async Places(){const games=REGIONS[region].split(' ').filter(g=>!HACKS[g]),A={};
 for(const p of await all('mon'))for(const f of p.forms)for(const a of f.enc)for(const v of a.version_details)if(games.includes(v.version.name))for(const e of v.encounter_details)(A[a.location_area.name]??=new Set()).add(`<li>${nice(f.name)}: ${nice(v.version.name)}, ${nice(e.method.name)}, Lv ${e.min_level}–${e.max_level}, ${e.chance}% ${e.condition_values.map(c=>nice(c.name))}</li>`);
 const names=Object.keys(A).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 main.innerHTML=picker()+'<input id="q" placeholder="Search places"><div id="l"></div>';
 const f=()=>{$('#l').innerHTML=names.filter(n=>n.includes($('#q').value.toLowerCase().replace(/ /g,'-'))).map(n=>`<details data-a="${n}"><summary>${nice(n)}</summary><ul></ul></details>`).join('')||'No location data. Download the database under Data.';
  main.querySelectorAll('[data-a]').forEach(d=>d.ontoggle=()=>d.querySelector('ul').innerHTML=[...A[d.dataset.a]].sort().join(''))};$('#q').oninput=f;f()},
async Data(){main.innerHTML=`<p>The database comes from PokéAPI, a community source. It is not independently verified. Keep this screen open while downloading.</p><button id="d">Download or resume database</button> <button id="r">Update database</button> <button id="u">Update app</button><p id="st"></p><h3>Backup</h3><button id="e">Export teams and custom games</button><p>Restore (replaces what is saved): <input type="file" id="f" accept=".json"></p>`;
 const go=r=>download(r).catch(e=>$('#st').textContent='Stopped: '+e.message+'. Check your connection and retry.');$('#d').onclick=()=>go();$('#r').onclick=()=>go(true);
 $('#u').onclick=async()=>{const c=await caches.open('pokenexus');await c.addAll(['./','index.html','app.js','manifest.json','icon.png'].map(u=>new Request(u,{cache:'reload'})));location.reload()};
 $('#e').onclick=async()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({teams:await get('user','teams')||[],custom:await get('user','custom')||[]})],{type:'application/json'}));a.download='pokenexus-backup.json';a.click()};
 $('#f').onchange=async e=>{try{const b=JSON.parse(await e.target.files[0].text());if(!Array.isArray(b.teams)||!Array.isArray(b.custom))throw 0;if(!confirm('Replace saved teams and custom games?'))return;await put('user','teams',b.teams);await put('user','custom',b.custom);$('#st').textContent='Restored.'}catch{$('#st').textContent='That is not a PokéNexus backup.'}}}};
async function show(n){if(current!==n)remember();if(tab=='Teams')localStorage.game=HOME[region];if(tab=='Moves'){const d={3:'emerald',4:'platinum',5:'black-2',6:'x'};if((GAMES.find(g=>g[0]==localStorage.game)||[])[1]!=moveGen)localStorage.game=d[moveGen]}tab='Pokédex';game=localStorage.game||'emerald';if(HIDE.includes(game))game='emerald';current=n;curMove=curType=null;const p=await get('mon',n),[v,gen]=G(),vg=vgOf(p);
 const chain=async(c,from)=>(from?`<li>${nice(from)} → ${nice(c.species.name)}: ${evoText(c.evolution_details,vg)}</li>`:'')+(await Promise.all(c.evolves_to.map(x=>chain(x,c.species.name)))).join('');
 const MT=Object.fromEntries((await all('move')).map(m=>[m.name,asOf(m,gen).type]));
 main.innerHTML=picker()+`<h2>#${p.id} ${nice(p.name)}</h2><p>Egg groups: ${p.eggs.map(nice)}. Hatch counter: ${p.hatch}. Female: ${p.female<0?'genderless':p.female*12.5+'%'}</p><h3>Evolution</h3><ul>${await chain(await get('evo',p.evo))}</ul>`+p.forms.map(f=>{const t=typesIn(f,gen),L=f.moves.flatMap(([m,d])=>d.filter(x=>x[0]==vg).map(x=>[m,x[1],x[2]])).sort((a,b)=>a[1].localeCompare(b[1])||a[2]-b[2]),E=f.enc.flatMap(a=>a.version_details.filter(d=>gamesFor(v).includes(d.version.name)).flatMap(d=>d.encounter_details.map(e=>`<li>${nice(a.location_area.name)} (${nice(d.version.name)}): ${nice(e.method.name)}, Lv ${e.min_level}–${e.max_level}, ${e.chance}% ${e.condition_values.map(c=>nice(c.name))}</li>`)));
 return `<details ${f==p.forms[0]?'open':''}><summary>${nice(f.name)} (may not exist in every game)</summary><p>Types: ${t.map(badge).join(' ')}<br>Defense: ${weak(t,gen)}<br>Abilities: ${abilitiesIn(f.abilities,gen).length?'':'this game’s ability is not recorded yet'}${abilitiesIn(f.abilities,gen).map(a=>`<button onclick="showAbility('${a.split(' ')[0]}')">${nice(a)}</button>`).join(' ')}<span id="ab" style="display:block"></span></p><p><b>Base stats</b><br><small>Newest values. A few Pokémon had different stats in older games.</small></p><div style="overflow-x:auto"><table><tr><td>HP<td>Atk<td>Def<td>SpA<td>SpD<td>Spe<tr>${f.stats.map(v=>'<td>'+v[1]).join('')}</table></div><h3>Locations</h3><ul>${E.join('')||'<li>No verified data. This does not mean it is unavailable.</li>'}</ul><h3>Learnset</h3><table>${L.map(x=>`<tr><td><button onclick="showMove('${x[0]}')">${nice(x[0])}</button> ${badge(MT[x[0]])}<td>${nice(x[1])}<td>${x[2]||''}`).join('')||'<tr><td>No data for this game.'}</table></details>`}).join('')}
function view(){if(curType&&tab=='Moves'&&!current&&!curMove)return showType(curType);game=regional()?HOME[region]:localStorage.game||'emerald';if(HIDE.includes(game))game='emerald';if(current)return show(current);if(curMove)return showMove(curMove);return views[tab]()}
$('nav').innerHTML=Object.keys(views).map(k=>`<button onclick="tab='${k}';remember();current=curMove=curType=null;view()">${k}</button>`).join('');
const trail=[];
function remember(){trail.push({tab,current,curMove,curType,y:scrollY});if(trail.length>50)trail.shift();scrollTo(0,0)}
$('nav').insertAdjacentHTML('afterbegin','<button id="back">‹ Back</button>');
$('#back').onclick=async()=>{const p=trail.pop();if(!p)return;({tab,current,curMove,curType}=p);await view();scrollTo(0,p.y)};
$('h1').insertAdjacentHTML('beforeend',' <small style="font-size:.45em">version 25</small>');
navigator.serviceWorker?.register('sw.js');navigator.storage?.persist?.();open.then(view);
