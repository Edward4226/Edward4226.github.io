import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
const args=process.argv.slice(2), values={}
if(args.includes('--help')||args.length===0){console.log('npm run new-post -- --lang zh --slug permanent-slug [--title "文章标题"] [--description "文章简介"] [--kind essay|note|signal] [--tone hot-take] [--dossier "专题名"]\n文章需要标题；随想可省略标题和简介。');process.exit(0)}
for(let i=0;i<args.length;i+=2){if(!['--lang','--slug','--title','--description','--kind','--tone','--dossier'].includes(args[i])||!args[i+1]||args[i+1].startsWith('--'))throw new Error('参数无效；运行 npm run new-post -- --help');values[args[i].slice(2)]=args[i+1]}
const kind=values.kind??'essay'
if(!['zh','en'].includes(values.lang)||!/^([a-z0-9]+-)*[a-z0-9]+$/.test(values.slug??''))throw new Error('必须提供语言和英文slug')
if(!['essay','note','signal'].includes(kind))throw new Error('kind应为essay、note或signal')
if(kind!=='signal'&&!values.title?.trim())throw new Error('文章需要标题')
if(values.tone&&(values.tone!=='hot-take'||kind!=='signal'))throw new Error('只有随想支持 --tone hot-take')
const target=path.join(process.cwd(),'src','content','blog',`${values.slug}-${values.lang}`)
const date=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'})
const frontmatter={...(values.title?{title:values.title}:{}),...(values.description?{description:values.description}:{}),date,lang:values.lang,urlSlug:values.slug,kind,...(values.tone?{tone:values.tone}:{}),...(values.dossier?{dossier:values.dossier}:{}),authors:['edward'],draft:true}
await mkdir(target,{recursive:true})
const file=path.join(target,'index.md')
await writeFile(file,'---\n'+Object.entries(frontmatter).map(([k,v])=>`${k}: ${JSON.stringify(v)}`).join('\n')+'\n---\n\n',{encoding:'utf8',flag:'wx'})
console.log(`已创建草稿：${file}\n编辑后运行 npm run dev；发布前运行 npm run check。`)
