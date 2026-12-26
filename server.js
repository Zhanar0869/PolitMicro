'use strict';

var http=require('node:http');
var fs=require('node:fs');
var path=require('node:path');

var root=__dirname;
var dataDir=process.env.FEEDBACK_DATA_DIR||path.join(root,'data');
var feedbackFile=path.join(dataDir,'feedback.jsonl');
var port=Number(process.env.PORT||4173);

fs.mkdirSync(dataDir,{recursive:true});

function sendJson(res,status,body){
  var data=JSON.stringify(body);
  res.writeHead(status,{
    'Content-Type':'application/json; charset=utf-8',
    'Cache-Control':'no-store',
    'Content-Length':Buffer.byteLength(data)
  });
  res.end(data);
}

function readBody(req){
  return new Promise(function(resolve,reject){
    var chunks=[];
    var size=0;
    req.on('data',function(chunk){
      size+=chunk.length;
      if(size>16384){
        reject(new Error('payload_too_large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end',function(){
      try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))}
      catch(e){reject(new Error('invalid_json'))}
    });
  });
}

function appendFeedback(entry){
  fs.appendFileSync(feedbackFile,JSON.stringify(entry)+'\n','utf8');
}

function readFeedback(){
  if(!fs.existsSync(feedbackFile))return [];
  return fs.readFileSync(feedbackFile,'utf8').trim().split('\n').filter(Boolean).map(function(line){
    try{return JSON.parse(line)}catch(e){return null}
  }).filter(Boolean);
}

function summarize(entries){
  var counts={easy:0,medium:0,hard:0};
  var byQuestion={};
  entries.forEach(function(entry){
    if(!counts.hasOwnProperty(entry.rating))return;
    counts[entry.rating]++;
    var key=entry.lesson+':'+entry.question;
    if(!byQuestion[key])byQuestion[key]={lesson:entry.lesson,question:entry.question,easy:0,medium:0,hard:0};
    byQuestion[key][entry.rating]++;
  });
  return {total:entries.length,counts:counts,byQuestion:Object.values(byQuestion)};
}

function staticFile(urlPath){
  var pathname=decodeURIComponent(urlPath.split('?')[0]);
  var rel=pathname==='/'?'index.html':pathname.replace(/^\/+/,'');
  var file=path.resolve(root,rel);
  if(file!==root&&!file.startsWith(root+path.sep))return null;
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())return null;
  return file;
}

var types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json'};

var server=http.createServer(async function(req,res){
  var url=new URL(req.url,'http://localhost');

  if(url.pathname==='/.well-known/appspecific/com.chrome.devtools.json'){
    res.writeHead(204);res.end();
    return;
  }

  if(req.method==='POST'&&url.pathname==='/api/feedback'){
    try{
      var body=await readBody(req);
      if(!['easy','medium','hard'].includes(body.rating))throw new Error('invalid_rating');
      if(typeof body.lesson!=='string'||!body.lesson||typeof body.question!=='string'||!body.question)throw new Error('invalid_question');
      var entry={
        id:String(body.id||Date.now()+'-'+Math.random().toString(16).slice(2)),
        lesson:body.lesson.slice(0,80),
        question:body.question.slice(0,80),
        rating:body.rating,
        lang:body.lang==='kk'?'kk':'ru',
        createdAt:new Date().toISOString()
      };
      appendFeedback(entry);
      sendJson(res,201,{ok:true,entry:entry});
    }catch(e){
      var status=e.message==='payload_too_large'?413:e.message==='invalid_json'?400:400;
      sendJson(res,status,{ok:false,error:e.message});
    }
    return;
  }

  if(req.method==='GET'&&url.pathname==='/api/feedback/summary'){
    sendJson(res,200,summarize(readFeedback()));
    return;
  }

  if(req.method==='GET'||req.method==='HEAD'){
    var file=staticFile(url.pathname);
    if(!file){res.writeHead(404);res.end('Not found');return}
    var data=fs.readFileSync(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});
    if(req.method==='HEAD')res.end();else res.end(data);
    return;
  }

  res.writeHead(405,{'Allow':'GET, HEAD, POST'});
  res.end('Method not allowed');
});

if(require.main===module){
  server.listen(port,'0.0.0.0',function(){
    console.log('PolitMicro listening on http://localhost:'+port);
  });
}

module.exports={server:server,summarize:summarize,readFeedback:readFeedback,appendFeedback:appendFeedback};
