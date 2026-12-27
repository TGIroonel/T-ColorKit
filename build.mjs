import { build } from 'vite'
import { gzipSync } from 'node:zlib'
import { readFile, writeFile } from 'node:fs/promises'
import { minify } from 'terser'
import ts from 'typescript'

// Type-check everything but publish only the self-contained public declaration.
const config = ts.getParsedCommandLineOfConfigFile('tsconfig.json', {}, {
  ...ts.sys, onUnRecoverableConfigFileDiagnostic(d) { throw new Error(String(d.messageText)) }
})
const program = ts.createProgram(config.fileNames, config.options)
const result = program.emit(program.getSourceFile('src/index.ts'))
const errors = [...config.errors, ...ts.getPreEmitDiagnostics(program), ...result.diagnostics]
if (errors.length || result.emitSkipped) {
  throw Error(ts.formatDiagnostics(errors, { ...ts.sys, getCanonicalFileName: name => name }))
}

for (const full of [true, false]) {
  const base = full ? 't-colorkit' : 't-colorkit.min'
  await build({
    configFile: false, logLevel:'warn', define: { __FULL__: String(full) },
    build: {
      target: 'es2020', emptyOutDir: false, minify: false, cssMinify:'esbuild',
      lib: { entry: 'src/index.ts', formats: ['es','iife'], name: full ? 'TColorKit' : 'TColorKitMin',
        fileName: format => base + (format === 'es' ? '.js' : '.global.js') },
      rollupOptions: { output: { exports: 'named' } }
    }
  })
  await writeFile(`dist/${base}.d.ts`,"export * from './index'\n")
  for (const suffix of ['.js','.global.js']) {
    const path = 'dist/' + base + suffix
    const {code} = await minify(await readFile(path,'utf8'),{
      module:suffix === '.js', compress:{passes:3}, format:{comments:false}
    })
    const b = Buffer.from(code)
    await writeFile(path,b)
    console.log(base + suffix, b.length, 'bytes, gzip -9:', gzipSync(b, {level: 9}).length)
  }
}

// One downloadable HTML file works on file:// and on static hosts.
const demo = await readFile('docs/demo.template','utf8')
const full = await readFile('dist/t-colorkit.global.js','utf8')
await writeFile('index.html',demo.replace('/* bundle */',()=>full.replace(/<\/script/gi,'<\\/script')))
