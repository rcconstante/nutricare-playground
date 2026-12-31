const fs = require('fs'),
  esbuild = require('esbuild');
const read = (p) => fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
const data = (file, mime) =>
  'data:' +
  mime +
  ';base64,' +
  fs.readFileSync('public/' + file).toString('base64');
const css = read('app/styles.css').replace(
  /url\(\/(\w+\.ttf)\)/g,
  (_, f) => 'url(' + data(f, 'font/ttf') + ')',
);
const bundle = esbuild.buildSync({
  bundle: true,
  write: false,
  jsx: 'automatic',
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
  stdin: {
    loader: 'tsx',
    resolveDir: 'app',
    contents:
      read('app/Board.tsx')
        .replace('export default function Board', 'function Board')
        .replace('src="/mark.svg"', 'src={window.assets["/mark.svg"]}')
        .replace(/src=\{src\((.*?)\)\}/g, 'src={window.assets[src($1)]}')
        .replace(/href=\{src\((.*?)\)\}/g, 'href={window.assets[src($1)]}') +
      '\nimport {createRoot} from "react-dom/client";createRoot(document.getElementById("root")).render(<Board/>);',
  },
});
const credits = [
  'public/Inter-license.txt',
  'node_modules/lucide-react/LICENSE',
  'node_modules/react/LICENSE',
  'node_modules/react-dom/LICENSE',
]
  .map(read)
  .join('\n');
const assets = { '/mark.svg': data('mark.svg', 'image/svg+xml') };
for (const file of fs.readdirSync('public/screens'))
  if (file.endsWith('.webp'))
    assets['/screens/' + file] = data('screens/' + file, 'image/webp');
fs.writeFileSync(
  'NutriCare.html',
  '<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>NutriCare · Screen flows</title><style>' +
    css +
    '</style><div id=root></div><script>window.assets=' +
    JSON.stringify(assets) +
    ';' +
    bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') +
    '</script><!--' +
    credits.replaceAll('--', '- -') +
    '--></html>',
);
