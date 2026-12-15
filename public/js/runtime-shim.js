/* Browser fallbacks for features that the Claude app normally provides:
   speech-to-text, file download, and the optional AI helper ("sample").
   "sample" talks to this project's own server (server.js, /api/llm) when that server has an API key.
   On a plain static host there is no server, so sample is null and the built-in engine is used. */
(function(){
  if(window.claude&&window.claude.use)return;
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  var dictation=null;
  if(SR){
    var rec=null,pCb=[],fCb=[],sCb=[],state='idle';
    var setState=function(s){state=s;sCb.forEach(function(f){f({state:s})})};
    dictation={
      onPartial:function(f){pCb.push(f)},onFinal:function(f){fCb.push(f)},onState:function(f){sCb.push(f)},
      start:function(o){return new Promise(function(res,rej){
        try{
          rec=new SR();rec.lang=(o&&o.language)||'en-IN';rec.continuous=true;rec.interimResults=true;
          rec.onstart=function(){setState('listening')};
          rec.onresult=function(e){var interim='';for(var i=e.resultIndex;i<e.results.length;i++){var t=e.results[i][0].transcript;if(e.results[i].isFinal){fCb.forEach(function(f){f({text:t})})}else interim+=t}pCb.forEach(function(f){f({text:interim})})};
          rec.onerror=function(e){setState('idle');if(e.error==='not-allowed'||e.error==='service-not-allowed')rej({code:'not_granted'})};
          rec.onend=function(){setState('idle')};
          rec.start();res();
        }catch(err){rej({code:'unavailable'})}
      })},
      stop:function(){return new Promise(function(res){try{if(rec)rec.stop()}catch(e){}setTimeout(res,200)})}
    };
  }
  var downloads={save:function(r){return new Promise(function(res){
    var blob=r.data instanceof Blob?r.data:new Blob([r.data]);
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=r.filename;document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000);res({status:'saved'});
  })}};

  /* optional AI helper through the project's own server */
  var samplePromise=null;
  function getSample(){
    if(samplePromise)return samplePromise;
    samplePromise=fetch('api/health',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(j){
      if(!j||!j.ai)return null;
      function post(prompt,opts){
        var tier=(opts&&opts.modelTier)||'default';
        return fetch('api/llm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:String(prompt),tier:tier})})
          .then(function(r){return r.json().then(function(b){if(!r.ok)throw {code:'error',message:b&&b.error||('HTTP '+r.status)};return b})});
      }
      var sample=function(prompt,opts){return post(prompt,opts).then(function(b){return{text:b.text,truncated:false}})};
      sample.json=function(prompt,opts){return post(prompt,opts).then(function(b){
        var t=String(b.text||'').replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'').trim();
        try{return JSON.parse(t)}catch(e){var m=t.match(/[\[{][\s\S]*[\]}]/);if(m)return JSON.parse(m[0]);throw e}
      })};
      return sample;
    }).catch(function(){return null});
    return samplePromise;
  }
  window.claude={use:function(n){
    if(n==='dictation')return Promise.resolve(dictation);
    if(n==='downloads')return Promise.resolve(downloads);
    if(n==='sample')return getSample();
    return Promise.resolve(null);
  }};
})();
