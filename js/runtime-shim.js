/* Browser fallbacks for features that the Claude app normally provides:
   speech-to-text, file download. The AI reviewer ("sample") is not available here. */
/* Standalone shim: replaces the Claude artifact runtime so this page works in a normal browser. */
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
  /* "sample" (the AI reviewer) is not available outside Claude: the page falls back to keyword scoring and turns follow-ups off. */
  window.claude={use:function(n){return Promise.resolve(n==='dictation'?dictation:n==='downloads'?downloads:null)}};
})();
