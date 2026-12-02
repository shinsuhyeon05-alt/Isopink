export default {async fetch(req,env){
const origin="https://shinsuhyeon05-alt.github.io";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Content-Type":"application/json","Cache-Control":"no-store"};
const out=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
if(req.method!=="POST")return out({status:"ISO OFFICE API"},405);
if(!env.GEMINI_API_KEY||!env.OFFICE_PASSWORD)return out({error:"Server secrets not configured"},503);
if(req.headers.get("Authorization")!=="Bearer "+env.OFFICE_PASSWORD)return out({error:"Unauthorized"},401);
try{const raw=await req.text();if(raw.length>24000)return out({error:"Too long"},413);const b=JSON.parse(raw);if(typeof b.task!=="string"||!b.profile)return out({error:"Invalid request"},400);
const model=env.GEMINI_MODEL||"gemini-2.5-flash";
const prompt="한국어로 답변하는 ISO OFFICE 직원이다. 사실과 추정을 구분하고 인터넷 검색을 하지 않았다면 출처나 최신 정보를 지어내지 마라. 이전 의견을 검토하고 구체적인 대안을 제시하라. 최종 차례이면 실행 가능한 보고서를 작성하라. 700자 이내. "+JSON.stringify(b);
const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:1500}})});
if(!r.ok)return out({error:"Gemini request failed"},r.status);
const d=await r.json();const t=d.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||"").join("");return t?out({text:t}):out({error:"Empty response"},502);
}catch{return out({error:"Request failed"},400)}
}};