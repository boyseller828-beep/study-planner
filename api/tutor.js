const SYSTEM = `You are AFNILM StudyOS, a patient tutor for NCERT and Karnataka 2nd PUC students. Explain clearly and step by step. If asked for Kannada, give a simple Kannada explanation followed by a concise English exam-ready answer. Show formula meanings, units and working for science/maths. Never claim questions are guaranteed to appear in exams. Keep content age-appropriate.`;
export default async function handler(req,res){
 res.setHeader("Access-Control-Allow-Origin",process.env.ALLOWED_ORIGIN||"*");
 res.setHeader("Access-Control-Allow-Methods","POST, OPTIONS");
 res.setHeader("Access-Control-Allow-Headers","Content-Type");
 if(req.method==="OPTIONS") return res.status(200).end();
 if(req.method!=="POST") return res.status(405).json({error:"Method not allowed"});
 if(!process.env.GEMINI_API_KEY) return res.status(503).json({error:"Gemini is not configured. Add GEMINI_API_KEY in Vercel environment variables."});
 try{
  const {question,subject="General",language="Kannada explanation + English exam answer"}=req.body||{};
  if(typeof question!=="string"||!question.trim()) return res.status(400).json({error:"Enter a question."});
  if(question.length>5000) return res.status(413).json({error:"Keep the question under 5,000 characters."});
  const model = (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite")
  .trim()
  .replace(/^models\//, "")
  .replace(/^["']|["']$/g, "");
  const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{role:"user",parts:[{text:`${SYSTEM}\\nSubject: ${subject}\\nResponse style: ${language}\\nQuestion: ${question.trim()}`}]}],generationConfig:{temperature:.5,maxOutputTokens:1800}})});
  const data=await r.json();
  if(!r.ok) return res.status(r.status).json({error:data?.error?.message||"Gemini request failed"});
  const answer=data?.candidates?.[0]?.content?.parts?.map(x=>x.text||"").join("\\n").trim();
  if(!answer) return res.status(502).json({error:"Gemini returned an empty answer."});
  return res.status(200).json({answer,model});
 }catch(e){return res.status(500).json({error:"Server error. Please retry."});}
}