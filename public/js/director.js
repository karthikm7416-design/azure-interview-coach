/* The interviewer's brain. After every answer it decides what to ask next:
   - dig into a tool the candidate just mentioned,
   - probe a gap in the answer,
   - step back when the candidate does not know,
   - go deeper (scenario, comparison) when the answer was strong,
   - or move to a new topic that suits the level, the job and the time left.
   It never stops at a fixed number of questions. It runs until the time is up. */
(function(){
'use strict';
var C=window.CONCEPTS||[],BYID={};C.forEach(function(c){BYID[c.id]=c});
var ACRO={aks:1,acr:1,nsg:1,dns:1,rbac:1,pim:1,kql:1,rpo:1,rto:1,sast:1,oidc:1,sbom:1,udr:1,iac:1,vnet:1,sql:1,arm:1,slo:1,sli:1,hpa:1,waf:1,rdp:1,ssh:1,tls:1,api:1,cpu:1};
var kd=function(k){return ACRO[k]?k.toUpperCase():k};
var WEAKKEY={test:1,team:1,logs:1,log:1,compare:1,changes:1,review:1,script:1,metrics:1,who:1,what:1,repeat:1,early:1,scan:1,scale:1,version:1,trigger:1,template:1,parameters:1,rollback:1,tag:1,tags:1,check:1,stage:1,job:1,cache:1,pull:1,reuse:1,central:1,percent:1,traffic:1,output:1,policy:1,audit:1,rule:1,alert:1,query:1,scope:1,secret:1,schema:1,approval:1,green:1,blue:1,incident:1};
var DOMLABEL={pipelines:'Let us talk about pipelines and releases.',iac:'Now let us look at infrastructure as code.',containers:'Let us move to containers and Kubernetes.',security:'I would like to ask about security now.',admin:'Now a few questions on Azure administration and networking.',ops:'Let us talk about monitoring and operations.'};
var KINDLABEL={what:'Concept',design:'Design',pitfall:'Troubleshooting',experience:'Experience',scenario:'Scenario',compare:'Comparison',followup:'Follow-up',dig:'Follow-up',gap:'Follow-up',example:'Follow-up',deeper:'Deeper',rapid:'Quick-fire',classic:'Classic',cq:'Your questions',incident:'Behavioural'};
function pick(a){return a[Math.floor(Math.random()*a.length)]}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function words(t){return String(t).split(/\s+/).filter(Boolean).length}
function sentences(t){return (String(t).match(/[^.!?]+[.!?]+/g)||[String(t)]).map(function(x){return x.trim()})}

/* words in an answer that point to a topic Priya can dig into */
var WEAKIDS=['storage','cost','alerting','incident','drift','caching','templates','environments','rollback','vm','branching','testing','dr'];
var TRIG=[
 ['terraform',['tfstate','tfmodules','drift']],['\\bbicep\\b|arm template',['bicep']],['\\baks\\b|kubernetes|\\bk8s\\b',['aks','probes','autoscaling']],['docker|container image',['docker']],
 ['\\bhelm\\b',['helm']],['key ?vault',['keyvault']],['managed identit',['managedid']],['\\byaml\\b|multi-stage|azure pipelines',['yamlpipelines']],['log analytics|\\bkql\\b',['loganalytics']],
 ['app(lication)? insights|opentelemetry|tracing',['appinsights']],['blue[- ]green|swap slot|deployment slot|\\bslots?\\b',['bluegreen']],['canary',['canary']],['feature (flag|toggle)',['featureflags']],
 ['\\brbac\\b|role assignment|least privilege',['rbac']],['\\bpim\\b|just[- ]in[- ]time',['jit']],['private endpoint|private link',['privateendpoint']],['\\bnsg\\b|network security group|azure firewall|firewall',['nsg']],
 ['azure policy|initiative',['policy']],['landing zone|management group',['landingzone']],['flux|argo|gitops',['gitops']],['\\bhpa\\b|keda|autoscal',['autoscaling']],['\\bacr\\b|container registry',['acr']],
 ['self[- ]hosted|build agent|agent pool|scale set agent',['agents']],['service connection|service principal|workload identity',['serviceconn']],['approval|environment check|gates?',['environments']],
 ['hub[- ]and[- ]spoke|peering|\\bvnet\\b|virtual network',['hubspoke']],['cost|budget|reservation|rightsiz',['cost']],['backup|disaster recovery|\\bdr\\b|failover|\\brpo\\b|\\brto\\b',['dr']],
 ['sonar|checkov|tfsec|trivy|vulnerab|devsecops|\\bsast\\b|secret scan',['devsecops']],['sbom|supply chain|signed image',['supplychain']],['\\bpr\\b|pull request|branch polic|trunk|gitflow',['branching']],
 ['rollback|roll back',['rollback']],['migration|dacpac|flyway',['dbmigration']],['alert|pager|on-?call',['alerting']],['\\bslo\\b|error budget|\\bsli\\b',['slo']],['incident|outage|postmortem',['incident']],
 ['azure functions|serverless|logic app',['functions']],['storage account|blob',['storage']],['cach(e|ing)',['caching']],['unit test|smoke test|integration test|test automation',['testing']],
 ['artifact feed|azure artifacts|nuget|npm feed',['artifacts']],['drift|manual change',['drift']],['\\bvm\\b|virtual machine|vmss',['vm']],['\\btemplates?\\b|extends',['templates']]
].map(function(t){return{re:new RegExp(t[0],'i'),ids:t[1],weak:WEAKIDS.indexOf(t[1][0])>=0}});

function mentionsIn(text,skipId){
  var out=[],seen={};
  TRIG.forEach(function(t){
    var m=String(text).match(t.re);if(!m)return;
    var avail=t.ids.filter(function(id){return id!==skipId&&!seen[id]});if(!avail.length)return;
    var id=pick(avail);seen[id]=1;
    var e=m.index+m[0].length,txt=String(text);while(e<txt.length&&/[a-z]/i.test(txt[e]))e++;var raw=txt.slice(m.index,e).trim();
    out.push({id:id,said:raw.length>2?raw:BYID[id].n,weak:t.weak});
  });
  return out;
}
function lookupConcept(text){
  var m=mentionsIn(text);if(m.length)return BYID[m[0].id];
  var low=String(text).toLowerCase(),best=null,bs=0;
  C.forEach(function(c){var s=0;c.kw.forEach(function(k,i){if(low.indexOf(k)>=0)s+=3-Math.min(2,i/3)});if(s>bs){bs=s;best=c}});
  return bs>=3?best:null;
}

/* question builders */
var T={
 what:function(c){return pick(['Explain '+c.n+'. What problem does it solve?','How would you explain '+c.n+' to a new team member, and how have you used it?','What do you understand by '+c.n+'?'])},
 design:function(c){return pick(['How would you set up '+c.n+' for a production environment?','Walk me through how you design '+c.n+' in a real project.','What would your approach to '+c.n+' be on a new project, and why?'])},
 pitfall:function(c){return pick(['What problems or mistakes have you seen with '+c.n+', and how do you avoid them?','Where does '+c.n+' usually go wrong, and how do you prevent that?'])},
 experience:function(c){return pick(['Tell me about a time you worked with '+c.n+'. What was the situation, what did you do, and what was the result?','Describe a real project where '+c.n+' mattered. What was your part?'])}
};
var WHY={
 what:function(c){return 'The interviewer checks that you really understand '+c.n+', not only the tool name. Define it in one sentence, say why it matters, then add a short real example.'},
 design:function(c){return 'This tests whether you can plan '+c.n+' before building it: requirements, safe defaults, automation, and how you would verify it works.'},
 pitfall:function(c){return 'Experienced engineers know how things fail. Name two or three real problems with '+c.n+', how you notice them, and the habit that prevents them.'},
 experience:function(c){return 'Use the situation, action, result pattern. Pick a real project where '+c.n+' mattered and finish with a measurable result.'},
 scenario:function(c){return 'A scenario question checks your order of thinking under pressure: stabilise first, find the cause with evidence, fix it, then prevent a repeat.'},
 compare:function(c,o){return 'Comparisons test depth. Say what each of '+c.n+' and '+o.n+' is for, the trade-off between them, and the case in which you would pick each.'}
};
function build(c,kind,other){
  var q,ideal;
  if(kind==='compare'){
    q='How does '+c.n+' differ from '+other.n+', and how do you decide between them?';
    ideal=c.d+' '+other.d+' I choose between them by looking at risk, effort and what the team can operate safely.';
  }else if(kind==='scenario'){q=c.s;ideal=c.sf}
  else{
    q=T[kind](c);
    ideal=kind==='what'?c.d+' '+c.u+' For example: '+c.e
         :kind==='design'?c.f+' '+c.u+' For example: '+c.e
         :kind==='pitfall'?'The usual problems are: '+c.p+' To avoid them: '+c.f
         :'Using situation, action and result: '+c.e+' '+c.f;
  }
  return{id:c.id+':'+kind,concept:c.id,dom:c.dom,kind:kind,kindLabel:KINDLABEL[kind],topic:cap(c.n.length>38?c.n.split(' ').slice(0,4).join(' ').replace(/\s+(and|of|in|the|for|with)$/i,''):c.n),q:q,keys:c.kw.slice(),ideal:ideal,why:WHY[kind](c,other),example:c.e,cats:[c.dom]};
}
function kindsFor(c){
  var k=['what','design','pitfall','experience'];
  if(c.s)k.push('scenario');
  if((c.rel||[]).some(function(r){return BYID[r]}))k.push('compare');
  return k;
}

/* analysis of one answer */
var IDK=/\b(i (do not|don'?t) know|no idea|not sure|have not (worked|used)|haven'?t (worked|used)|never (used|worked|done)|no experience|not familiar|can'?t recall|cannot recall|i forgot)\b/i;
var HEDGE=/\b(i think|maybe|probably|i guess|something like|kind of|sort of)\b/i;
var CONCRETE=/(\d+\s?(%|percent|minutes?|mins?|hours?|seconds?|days?|weeks?|times|x\b|users|services|pipelines|environments|clusters)|\b(reduced|improved|cut|saved|increased|from .{1,25} to)\b)/i;
function analyze(answer,q){
  var low=String(answer||'').toLowerCase(),w=words(answer);
  var keys=(q.keys||[]).filter(function(k){return !WEAKKEY[k]});
  var allKeys=q.keys||[];
  var hit=keys.filter(function(k){return low.indexOf(k)>=0}),miss=keys.filter(function(k){return low.indexOf(k)<0});
  var cov=allKeys.length?allKeys.filter(function(k){return low.indexOf(k)>=0}).length/Math.min(allKeys.length,8):.5;
  var score=Math.round(Math.min(10,cov*7+Math.min(1,w/70)*3)*10)/10;
  var idk=IDK.test(answer)&&w<45;
  return{words:w,idk:idk,hedges:HEDGE.test(answer),concrete:CONCRETE.test(answer),hit:hit,miss:miss,score:score,
    mentions:mentionsIn(answer,q.concept),short:w<30};
}

var ACK={
 strong:['That is a solid answer, thank you.','Good, that is clear and practical.','Nice, you explained that well.','Very good. That is how I would expect a senior engineer to put it.'],
 ok:['Okay, thank you.','Alright, I see.','Understood, thank you.','Okay, that makes sense.'],
 weak:['Okay. That was a little brief, but let us continue.','Alright, noted. Let us go a bit deeper.','I see. I would have liked more detail there.'],
 idk:['That is fine, no problem. Let us try something simpler.','No worries. Let me ask it in a different way.','That is okay, honesty is good. Let us step back a little.']
};

/* ---------- the director ---------- */
function create(o){
  o=o||{};
  var D={
    level:2,asked:{},conceptKinds:{},unknown:{},pending:[],lastDoms:[],depth:0,mainCount:0,quick:false,cqDone:false,incidentDone:false,
    minutes:o.minutes||30,focus:o.focus||'mixed',follow:o.follow!==false,terms:o.terms||[],weak:o.weak||{},
    queue:(o.queue||[]).slice(),rapid:(o.rapid||[]).slice(),incident:o.incident,intro:o.intro,ruleFollowUp:o.ruleFollowUp,withIncident:!!o.withIncident,
    log:[]
  };
  function mark(q){D.asked[q.id]=1;if(q.concept){(D.conceptKinds[q.concept]=D.conceptKinds[q.concept]||{})[q.kind]=1}}
  function used(c,k){return !!(D.conceptKinds[c.id]&&D.conceptKinds[c.id][k])}
  function scoreConcept(c){
    var s=1+Math.random()*.9;
    var hay=(c.n+' '+c.kw.join(' ')).toLowerCase();
    var hits=0;D.terms.forEach(function(t){if(hay.indexOf(t)>=0)hits++});s+=Math.min(hits,4)*1.4;
    var f=D.focus;
    if(f==='scenario'){s+=(c.s?2.2:0)+(c.dom==='ops'?1:0)}else if(f&&f!=='mixed'&&f!=='weak'){s+=c.dom===f?3:-1.5}
    if(f==='weak'||D.weak){var key=Object.keys(D.weak).filter(function(t){return hay.indexOf(t.toLowerCase())>=0});if(key.length&&D.weak[key[0]]<5)s+=1.5}
    D.lastDoms.slice(-2).forEach(function(d){if(d===c.dom)s-=1.1});
    if(D.unknown[c.id])s-=2;
    var done=Object.keys(D.conceptKinds[c.id]||{}).length;s-=done*1.2;
    return s;
  }
  function chooseKind(c,forceEasy){
    var avail=kindsFor(c).filter(function(k){return !used(c,k)});
    if(D.unknown[c.id])avail=avail.filter(function(k){return k==='what'});
    if(!avail.length)return null;
    if(D.mainCount<2||forceEasy||D.level===1){var w=avail.filter(function(k){return k==='what'||k==='design'});if(w.length)return w.indexOf('what')>=0&&Math.random()<.65?'what':pick(w)}
    var pref=D.level===3?['scenario','compare','pitfall','design','experience','what']:['experience','design','pitfall','scenario','what','compare'];
    var order=pref.slice();
    var bag=[];order.forEach(function(k,i){if(avail.indexOf(k)>=0)for(var n=0;n<order.length-i;n++)bag.push(k)});
    return pick(bag);
  }
  function freshConcept(excludeDom){
    var pool=C.filter(function(c){return chooseKind(c,true)!==null});
    if(!pool.length)return null;
    var ranked=pool.map(function(c){return{c:c,s:scoreConcept(c)}}).sort(function(a,b){return b.s-a.s});
    return ranked[0].c;
  }
  function otherFor(c){
    var cands=(c.rel||[]).map(function(r){return BYID[r]}).filter(Boolean);
    return cands.length?pick(cands):null;
  }
  function conceptQuestion(c,kind,lead){
    var other=kind==='compare'?otherFor(c):null;
    if(kind==='compare'&&!other)kind='design';
    var q=build(c,kind,other);
    if(lead){q.q=lead+' '+q.q;q.kind='dig';q.kindLabel='Follow-up'}
    mark(build(c,kind,other));D.lastDoms.push(c.dom);return q;
  }
  function newTopic(allowBridge){
    if(D.queue.length){var qq=D.queue.shift();mark(qq);qq.kindLabel=qq.kindLabel||(qq.cats&&qq.cats.indexOf('jd')>=0?'Job-based':'Classic');D.mainCount++;return qq}
    /* a topic mentioned earlier but not yet asked about */
    var fresh=D.pending.filter(function(m){var c=BYID[m.id];return c&&chooseKind(c)!==null&&!D.unknown[m.id]});
    if(fresh.length&&Math.random()<.45){
      var m=fresh[0];D.pending=D.pending.filter(function(x){return x!==m});
      var c=BYID[m.id],k=chooseKind(c);
      var q=conceptQuestion(c,k,'Earlier you mentioned '+m.said+'.');q.say=null;D.mainCount++;D.depth=0;return q;
    }
    var c2=freshConcept();
    if(!c2)return null;
    var k2=chooseKind(c2),prevDom=D.lastDoms[D.lastDoms.length-1];
    var q2=conceptQuestion(c2,k2);
    if(allowBridge&&prevDom&&prevDom!==c2.dom&&D.mainCount>1)q2.say=DOMLABEL[c2.dom]+' '+q2.q;
    D.mainCount++;D.depth=0;return q2;
  }
  function gapQuestion(q,answer){
    if(!D.ruleFollowUp)return null;
    var f=D.ruleFollowUp(q,answer);f.kind='gap';f.kindLabel='Follow-up';return f;
  }

  D.first=function(){
    var q=D.intro||newTopic(false);
    if(q){mark(q);if(D.intro)D.mainCount++}
    return q;
  };

  /* ctx: {answer, q, leftMs, totalMs, skipped} */
  D.next=function(ctx){
    var q=ctx.q,left=ctx.leftMs,total=ctx.totalMs,elapsed=1-left/total;
    var a=ctx.skipped?{words:0,idk:true,score:0,hit:[],miss:[],mentions:[],short:true}:analyze(ctx.answer,q);
    var cur=q;
    D.log.push({id:q.id,score:a.score,idk:a.idk});
    /* level */
    if(!ctx.skipped){
      if(a.idk||a.score<3.2)D.level=Math.max(1,D.level-1);
      else if(a.score>=7.2&&a.words>=40)D.level=Math.min(3,D.level+1);
    }
    if(a.idk&&q.concept)D.unknown[q.concept]=1;
    a.mentions.forEach(function(m){if(!D.pending.some(function(p){return p.id===m.id})&&!(D.conceptKinds[m.id]))D.pending.push(m)});
    D.pending=D.pending.filter(function(m){return !D.conceptKinds[m.id]||Object.keys(D.conceptKinds[m.id]).length<2}).slice(-6);

    var tone=ctx.skipped?'ok':a.idk?'idk':a.score>=7?'strong':(a.score<4||a.words<20)?'weak':'ok';
    var ack=ctx.skipped?pick(['No problem. Let us move on.','Okay, we will skip that one.']):pick(ACK[tone]);
    if(tone==='strong'&&a.hit.length>=2&&Math.random()<.6)ack='You covered '+kd(a.hit[0])+' and '+kd(a.hit[1])+' well. Thank you.';

    var out=function(nq,why){if(!nq)return null;nq.adaptive=why;return{ack:ack,q:nq}};
    if(left<45000)return null;

    /* time zones: closing questions, behavioural question, quick-fire */
    var cqAt=D.minutes<=10?100000:170000;
    if(!D.cqDone&&left<cqAt){D.cqDone=true;return{ack:ack,q:{id:'cq',cq:true,topic:'Your questions',kindLabel:'Your questions',q:'We are almost at time. Before we close, do you have any questions for me?',keys:[],ideal:'',why:'',example:'',cats:[]},adaptive:'closing'}}
    if(D.withIncident&&!D.incidentDone&&D.incident&&D.minutes>=20&&elapsed>.5&&left>8*60000&&D.depth===0){D.incidentDone=true;mark(D.incident);D.incident.kindLabel='Behavioural';return out(D.incident,'behavioural question at the halfway point')}
    var rapidMin=Math.min(8,D.minutes*.35);
    if(left<rapidMin*60000&&D.rapid.length){
      var r=D.rapid.shift();mark(r);r.kindLabel='Quick-fire';
      if(!D.quick){D.quick=true;r.say='Now let us do a quick-fire round. Short, crisp answers please. '+r.q}
      D.depth=0;return out(r,'quick-fire round');
    }
    if(left<rapidMin*60000&&!D.rapid.length&&D.quick){/* quick-fire pool empty: carry on with new topics */}

    var canFollow=D.follow&&!ctx.skipped&&!q.rf&&!q.cq&&D.depth<2&&left>3*60000;

    /* the candidate does not know: step back, never push */
    if(a.idk&&!ctx.skipped){
      var cc=q.concept&&BYID[q.concept];
      if(cc&&!used(cc,'what')){var easy=conceptQuestion(cc,'what');easy.q='Let me put it more simply. '+easy.q;D.depth=0;return out(easy,'stepped back because you were unsure')}
      var rel=cc&&otherFor(cc);
      if(rel&&chooseKind(rel,true)==='what'){var e2=conceptQuestion(rel,'what');e2.say='Let us try a related area. '+e2.q;D.depth=0;return out(e2,'related easier topic')}
      return out(newTopic(true),'new topic after a gap');
    }

    if(canFollow&&a.words>=10){
      /* 1. a tool or practice the candidate mentioned: dig in */
      var dig=a.mentions.filter(function(m){var c=BYID[m.id];return c&&!D.unknown[m.id]&&chooseKind(c)!==null}).sort(function(x,y){return (x.weak?1:0)-(y.weak?1:0)});
      var chance=q.id==='intro'?1:(dig.length&&dig[0].weak?.3:.75);
      if(dig.length&&Math.random()<chance){
        var m=dig[0],c=BYID[m.id];D.pending=D.pending.filter(function(p){return p.id!==m.id});
        var kinds=kindsFor(c).filter(function(k){return !used(c,k)&&k!=='what'});
        var k=D.level>=3&&kinds.indexOf('scenario')>=0?'scenario':(kinds.indexOf('experience')>=0&&Math.random()<.55)?'experience':(kinds.indexOf('pitfall')>=0?'pitfall':(kinds[0]||'what'));
        var nq=conceptQuestion(c,k,'You mentioned '+m.said+'.');
        D.depth++;return out(nq,'you mentioned '+m.said);
      }
      /* 2. strong answer: go deeper on the same topic */
      var cur2=q.concept&&BYID[q.concept];
      if(a.score>=7&&cur2){
        var ks=kindsFor(cur2).filter(function(k){return !used(cur2,k)&&k!=='what'});
        var dk=ks.indexOf('scenario')>=0?'scenario':ks.indexOf('compare')>=0?'compare':ks.indexOf('pitfall')>=0?'pitfall':null;
        if(dk&&Math.random()<.8){
          var dq=conceptQuestion(cur2,dk,pick(['Good. Let me push you a little further.','Since you know this well, here is a harder one.','Let us go deeper on that.']));
          D.depth++;return out(dq,'went deeper because your answer was strong');
        }
      }
      /* 3. a gap, or no example: probe it */
      if(a.score<7&&(a.miss.length>=2||a.short||!a.concrete)&&Math.random()<.85){
        var g=gapQuestion(q,ctx.answer);if(g){D.depth++;return out(g,a.short?'asked for an example':'probed a gap in your answer')}
      }
    }
    return out(newTopic(true),'new topic');
  };
  D.stats=function(){return{level:D.level,pending:D.pending.length,unknown:Object.keys(D.unknown).length}};
  return D;
}
window.Director={create:create,analyze:analyze,lookupConcept:lookupConcept,mentionsIn:mentionsIn,CONCEPTS:C,totalPossible:function(){return C.reduce(function(n,c){return n+kindsFor(c).length},0)}};
})();
