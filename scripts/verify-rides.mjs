// Private authoring helper. Use the same modules as Vite gameplay and raw pointer
// samples rather than injecting processed roads, pose changes or simulated hits.
import { createServer } from 'vite'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

export const read = path => JSON.parse(readFileSync(path,'utf8'))
export const pad = n => String(n).padStart(3,'0')
export const file = n => 'src/levels/level-'+pad(n)+'.json'
export const folder = 'qa-local/campaign'
mkdirSync(folder,{recursive:true})
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const version = hash(['package-lock.json','scripts/verify-rides.mjs',...[
  'core/config','core/math','core/game','character/pose','drawing/roads','physics/ride',
  'physics/objectives','physics/pickup','physics/units','physics/tumble','levels/level','levels/stone'
].map(f=>'src/'+f+'.ts')].map(f=>readFileSync(f,'utf8').replaceAll('\r','')))
export const template = t => read('src/levels/templates/'+t+'.json')
export const studies = {
  T01: [],
  T02: [[450,388],[690,291],[925,218]],
  T03: [[390,270],'catch'],
  T04: ['first','last'],
  T05: [[390,476],[650,491],[901,468]],
  T06: [[409,493],[532,577],[674,587],[895,520]],
  T07: ['dive','rise'],
  T08: ['launch-lip','landing'],
  T09: ['descent','pad','ascent'],
  T10: ['entry-scoop',[785,467],[898,436]]
}

export async function withEngine(fn) {
  const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true}})
  try {
    const mod = name=>vite.ssrLoadModule('/src/'+name+'.ts')
    const {loadLevel, canRegenerate} = await mod('levels/level')
    const {topEdge} = await mod('levels/stone')
    const {Game} = await mod('core/game')
    const {inkUsed} = await mod('drawing/roads')
    const {tuning} = await mod('core/config')
    function edges(level,id) {
      const block=level.platforms.find(p=>p.id===id)
      if(block) return topEdge(block)
      const mesh=level.meshes.find(m=>m.id===id)
      assert.ok(mesh,'Unknown stone '+id)
      return [mesh.top[0],mesh.top.at(-1)]
    }
    // A stone means leave its entire surface uninked. A null means lift the pencil.
    function strokes(level,plan) {
      let road=[edges(level,'launch')[1]]
      const strokes=[]
      const stop=()=>{if(road.length>1) strokes.push(road);road=[]}
      for(const item of [...plan,'finish']){
        if(item===null){stop();continue}
        if(typeof item==='string'){
          const [a,b]=edges(level,item)
          road.push(a);stop();road=[b]
        } else road.push({x:item[0],y:item[1]})
      }
      return strokes
    }
    function verify(data,plan) {
      const level = loadLevel(data)
      const path = folder+'/'+level.id+'.json'
      const input=plan===undefined ? read(path).input : strokes(level,plan)
      const digest=hash([version,data,input,level.coin,level.inkLimit])
      if(existsSync(path)){
        const saved=read(path)
        if(saved.digest===digest && saved.verified) return {...saved,cached:true}
      }
      const game=new Game(level,{play(){}})
      for(const road of input){
        game.begin(road[0],true,tuning.snap)
        for(const p of road.slice(1,-1)) game.book.move(p)
        game.book.finish(road.at(-1))
      }
      const length=inkUsed(game.book.roads)
      const left=level.platforms.find(b=>b.ledge==='left')
      assert.ok(left && length <= (level.inkLimit??Infinity)+1e-6)
      game.start()
      const ride=game.ride
      assert.equal(ride.world.getBodyCount(),4)
      assert.equal(ride.world.getJointCount(),2)
      for(const body of ride.wheels) {
        const {x,y}=body.getPosition()
        assert.ok(x*tuning.ppm >= tuning.radius && x*tuning.ppm+tuning.radius <= left.width+1e-5)
        assert.ok(Math.abs(y*tuning.ppm+tuning.radius-left.y)<1e-5)
      }
      const trace=[]
      let next=200,off
      const flights=[]
      while(ride.status==='riding'){
        game.step()
        const {x,y}=ride.frame
        if(ride.elapsed>tuning.step && ride.elapsed<0.04) assert.ok(ride.status==='riding' && ride.grounded>0,'Unsafe launch')
        if(!ride.grounded) off??=x
        else if(off!==undefined){if(x-off>20) flights.push([Math.round(off),Math.round(x)]);off=undefined}
        if(x>=next){trace.push(Math.round(y));next+=100}
      }
      const result={verified:ride.status==='victory'&&!ride.objectives.missing, digest,input,
        seconds:+ride.elapsed.toFixed(3),length:+length.toFixed(2),trace,flights}
      if(result.verified) writeFileSync(path,JSON.stringify(result)+'\n')
      else console.log('Failed',level.id,ride.reason??ride.status,ride.objectives.missing,
        Math.round(ride.frame.x),Math.round(ride.frame.y),JSON.stringify({trace,flights}))
      ride.dispose()
      return result
    }
    function verifyTemplates(){
      let failed=0
      for(const [t,plan] of Object.entries(studies)){
        const r=verify(template(t),plan)
        if(!r.verified)failed++
        else if(!r.cached)console.log(t,r.seconds,r.length)
      }
      assert.equal(failed,0,'Resolve template crossings first')
    }
    await fn({loadLevel,canRegenerate,verify,verifyTemplates,Game,inkUsed,tuning,
      ...await mod('physics/pickup'), ...await mod('core/math')})
  } finally {await vite.close()}
}
if(process.argv[1]===fileURLToPath(import.meta.url)) await withEngine(({verifyTemplates})=>verifyTemplates())
