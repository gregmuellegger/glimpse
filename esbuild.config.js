import * as esbuild from 'esbuild'

await esbuild.build({
  entryPoints: ['src/client/index.jsx'],
  bundle: true,
  minify: process.env.NODE_ENV === 'production',
  sourcemap: process.env.NODE_ENV !== 'production',
  outfile: 'dist/client.js',
  format: 'esm',
  target: ['es2020'],
  jsx: 'automatic',
  jsxImportSource: 'preact',
})
