// Run in the project folder: node prepare-chapter1-v3.cjs [base-export.json]
// Reads only; never changes the app or browser storage. Writes a new import file.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const read = p => JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const baseFile = process.argv[2] || 'curriculum-v3-import-storage.json';
const output = 'curriculum-v3-chapter1-complete.json';
const base = read(baseFile);
const pack = read(path.join(__dirname,'it-academy-chapter1-remaining.json'));
const all = obj => obj.chapters.flatMap(c=>c.subchapters.flatMap(s=>s.lessons));
const old = all(base);
assert.equal(base.chapters.length,10,'Expected 10 chapters');
assert.equal(base.chapters.reduce((n,c)=>n+c.subchapters.length,0),33,'Expected 33 subchapters');
assert.equal(old.length,70,'Expected 70 lessons');
assert.equal(new Set(old.map(l=>l.id)).size,70,'Duplicate lesson ID');
const template = old.find(l=>l.id==='hw-storage-interfaces');
const second = old.find(l=>l.id==='hw-storage-compatibility');
assert(template?.content?.length>0 && second?.content?.length>0,'Use the export with both storage lessons already populated');
const fields = ['resources','videos','prompts','exercises','assessments'];
for(const f of fields) assert(template[f]?.length>0,`Missing populated example for ${f}`);
const clone = x=>JSON.parse(JSON.stringify(x));
const result = clone(base);
const targets = new Set(pack.lessons.map(l=>l.id));
const chapter = result.chapters.find(c=>c.id===pack.chapterId);
assert(chapter,'Hardware chapter missing');
const chapterLessons=chapter.subchapters.flatMap(s=>s.lessons);
assert.equal(chapterLessons.length,11);
assert.equal(targets.size,9);
// Derive nested record keys from the existing populated lesson, not a guessed schema.
function adapt(kind, source, index, lessonId) {
  const sample=template[kind][0];
  const id=source.id || `${lessonId}-${kind==='resources'?'res':'vid'}-${index+1}`;
  const title=source.title ?? source.titleHe ?? '';
  const description=source.descriptionHe ?? source.description ?? (kind==='prompts'?'תרגול מודרך לפי נושא השיעור':'');
  const values={
    id, title, titleHe:title, name:title, description, descriptionHe:description,
    url:source.url, link:source.url, type:kind==='resources'?'documentation':kind==='assessments'?'open':source.type,
    content:source.content, prompt:source.content, promptText:source.content, text:source.content,
    instructions:source.instructions, expectedResult:source.expectedResult, expectedResults:source.expectedResult, expectedOutcome:source.expectedResult, expectedOutcomes:source.expectedResult,
    question:source.question, answer:source.answer, correctAnswer:source.answer, explanation:source.answer,
    lessonId, order:index+1, options:[], choices:[], requirements:source.requirements,
    videoId:source.url?.includes('youtube.com/watch?v=')?new URL(source.url).searchParams.get('v'):undefined,
    platform:'youtube', language:'en', duration:'', durationMinutes:undefined,
  };
  const obj={};
  for(const [key, prior] of Object.entries(sample)) {
    let val=values[key];
    // Match the existing application's exercise fields, including plural aliases.
    if(kind==='exercises' && ['requirements','expectedResult','expectedResults','expectedOutcome','expectedOutcomes'].includes(key)) {
      if(typeof prior==='string') {
        val=Array.isArray(val)?val.join('\n'):(val ?? '');
      } else if(Array.isArray(prior)) {
        val=typeof val==='string'?(val.trim()?[val]:[]):(val ?? []);
      } else if(prior===null && val===undefined) val=null;
    }
    // Preserve the representation of optional empty fields, not prior lesson content.
    if(val===undefined) {
      if(prior===null || prior==='' || (Array.isArray(prior)&&prior.length===0)) val=clone(prior);
      else throw Error(`Unrecognized populated ${kind}.${key}; no file written. Inspect the schema.`);
    }
    if(prior!==null && typeof prior!==typeof val) throw Error(`Unexpected type for ${kind}.${key}; no file written.`);
    if(Array.isArray(prior)!==Array.isArray(val)) throw Error(`Unexpected array type for ${kind}.${key}`);
    obj[key]=val;
  }
  // A record with source content must have a usable destination field.
  if(kind==='resources'||kind==='videos') assert(Object.values(obj).includes(source.url),`Missing URL in ${kind}`);
  if(kind==='prompts') assert(Object.values(obj).includes(source.content),'Missing prompt content');
  if(kind==='exercises') {
    assert(Object.values(obj).includes(source.instructions),'Missing exercise instructions');
    assert(['expectedResult','expectedResults','expectedOutcome','expectedOutcomes'].some(k => obj[k]===source.expectedResult || (Array.isArray(obj[k]) && obj[k].join('\n')===source.expectedResult)), 'Missing exercise expected result');
  }
  if(kind==='assessments') assert(Object.values(obj).includes(source.question)&&Object.values(obj).includes(source.answer),'Missing assessment question/answer');
  return obj;
}
for(const src of pack.lessons) {
  const dst=chapterLessons.find(l=>l.id===src.id);
  assert(dst,`Lesson not found: ${src.id}`);
  assert(!dst.content && fields.every(f=>Array.isArray(dst[f])&&!dst[f].length),`Lesson ${src.id} already has content. Refusing to overwrite.`);
  assert.equal(typeof dst.description,'string');
  assert.equal(typeof dst.content,'string');
  dst.description=src.descriptionHe;
  dst.content=src.contentMarkdown;
  for(const f of fields) dst[f]=src[f].map((x,i)=>adapt(f,x,i,src.id));
}
const updated=all(result);
assert.equal(updated.length,70);
for (const l of old) {
  const newLesson=updated.find(x=>x.id===l.id);
  if(!targets.has(l.id)) assert.deepEqual(newLesson,l,`Unexpected modification: ${l.id}`);
  else assert(newLesson.content.length>0,`Missing content: ${l.id}`);
}
assert.equal(chapterLessons.filter(l=>l.content).length,11);
// Validate the complete document when the project's existing Ajv package is available.
if(fs.existsSync('curriculum-schema.json')) {
  let Ajv;
  try { Ajv=require('ajv'); } catch(e) { if(e.code!=='MODULE_NOT_FOUND') throw e; }
  if(Ajv) {
    const ajv=new Ajv({allErrors:true,strict:false,validateFormats:false});
    const validate=ajv.compile(read('curriculum-schema.json'));
    if(!validate(result)) throw Error('Schema validation failed: '+JSON.stringify(validate.errors));
    console.log('JSON schema validation passed.');
  } else console.log('Ajv not installed; structural checks passed. Use application import validation.');
}
assert(!fs.existsSync(output),`Output already exists: ${output}. Rename it before running again.`);
fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n',{encoding:'utf8',flag:'wx'});
console.log(`Created: ${path.resolve(output)}`);
console.log('10 chapters, 33 subchapters, 70 lessons; 9 updated, 61 unchanged; all 11 hardware lessons populated.');
