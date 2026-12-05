export default {async fetch(req,env){
const origin="https://shinsuhyeon05-alt.github.io";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Content-Type":"application/json","Cache-Control":"no-store"};
const out=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
if(req.method==="GET")return out({status:"ISO OFFICE API",keyConfigured:!!env.GEMINI_API_KEY,passwordConfigured:!!env.OFFICE_PASSWORD});
if(req.method!=="POST")return out({error:"Method not allowed"},405);
if(!env.GEMINI_API_KEY||!env.OFFICE_PASSWORD)return out({error:"Cloudflare 비밀 변수 누락: "+[!env.GEMINI_API_KEY?"GEMINI_API_KEY":"",!env.OFFICE_PASSWORD?"OFFICE_PASSWORD":""].filter(Boolean).join(", ")},503);
if(req.headers.get("Authorization")!=="Bearer "+env.OFFICE_PASSWORD)return out({error:"사무실 비밀번호 불일치"},401);
try{const raw=await req.text();if(raw.length>24000)return out({error:"Too long"},413);const b=JSON.parse(raw);if(typeof b.task!=="string"||!b.profile)return out({error:"Invalid request"},400);
const model=env.GEMINI_MODEL||"gemini-3.1-flash-lite";
const prompt="한국어로 답변하는 ISO OFFICE 직원이다. 사실과 추정을 구분하고 인터넷 검색을 하지 않았다면 출처나 최신 정보를 지어내지 마라. 이전 의견을 검토하고 구체적인 대안을 제시하라. 최종 차례이면 실행 가능한 보고서를 작성하라. 700자 이내. "+JSON.stringify(b);
const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:1500}})});
if(!r.ok){const detail=await r.json().catch(()=>({}));const reason=detail.error?.details?.find(x=>typeof x.reason==="string")?.reason;const status=detail.error?.status;return out({error:r.status===429?"Gemini 무료 한도 또는 요청 제한":r.status===503?"Gemini 서비스 일시 불가":r.status===400||r.status===403?"Gemini API 키 또는 프로젝트 설정 확인 필요":r.status===404?"Gemini 모델 사용 불가":"Gemini 오류 "+r.status,detail:[r.status,status,reason].filter(Boolean).join(" / ")},r.status);}
const d=await r.json();const t=d.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||"").join("");return t?out({text:t}):out({error:"Empty response"},502);
}catch{return out({error:"Request failed"},400)}
}};