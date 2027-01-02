const fs = require('node:fs'),
  path = require('node:path'),
  esbuild = require('esbuild');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const dir = path.resolve('capture/.output');
fs.mkdirSync(dir, { recursive: true });
async function build() {
  const shim = path.resolve('capture/native.jsx');
  await esbuild.build({
    entryPoints: ['capture/entry.jsx'],
    outfile: dir + '/bundle.js',
    bundle: true,
    jsx: 'automatic',
    define: { __DEV__: 'false', 'process.env.NODE_ENV': '"production"' },
    resolveExtensions: [
      '.web.tsx',
      '.web.ts',
      '.web.jsx',
      '.web.js',
      '.tsx',
      '.ts',
      '.jsx',
      '.js',
      '.json',
    ],
    loader: { '.js': 'jsx', '.png': 'dataurl' },
    alias: {
      react: 'react',
      'react-native': 'react-native-web',
      'react-native-heroicons': 'react-native-heroicons',
      'react-native-svg': 'react-native-svg',
      'react-native-qrcode-svg': 'react-native-qrcode-svg',
      '@react-navigation/native': shim,
      '@react-navigation/native-stack': shim,
      '@react-navigation/bottom-tabs': shim,
      '@react-navigation/elements': shim,
      'react-native-safe-area-context': shim,
      'expo-image-picker': shim,
      'expo-crypto': shim,
      'expo-sqlite/kv-store': shim,
    },
    plugins: [
      {
        name: 'fixture',
        setup(b) {
          b.onLoad({ filter: /[\\/]cloud[\\/](client|useCloud)\.ts$/ }, () => ({
            contents:
              'export const preview=true,ready=false;export function client(){throw Error("Offline capture")} export const write=client,disconnect=client,useCloud=client;',
          }));
          b.onLoad({ filter: /NativeSvgSoundModule/ }, () => ({
            contents: 'export default null',
          }));
          b.onLoad({ filter: /RootNavigator\.tsx$/ }, (args) => ({
            loader: 'tsx',
            contents:
              'import {Fixture} from ' +
              JSON.stringify(path.resolve('capture/entry.jsx')) +
              ';' +
              fs
                .readFileSync(args.path, 'utf8')
                .replace('<DataProvider>', '<DataProvider><Fixture/>'),
          }));
        },
      },
    ],
  });
  const fonts = [
    '400Regular',
    '500Medium',
    '600SemiBold',
    '700Bold',
    '800ExtraBold',
  ]
    .map((k) => {
      const filename = 'Inter_' + k + '.ttf';
      fs.copyFileSync(
        '../nutricare/node_modules/@expo-google-fonts/inter/' +
          k +
          '/' +
          filename,
        dir + '/' + filename,
      );
      return (
        '@font-face{font-family:Inter_' + k + ';src:url(' + filename + ')}'
      );
    })
    .join('');
  fs.writeFileSync(
    dir + '/index.html',
    '<!doctype html><meta charset=utf-8><style>' +
      fonts +
      '[role=tab] svg:last-of-type{position:relative}html,body,#root{margin:0;height:100%;display:flex;flex-direction:column;background:#fbfcfe;color:#102444;font-family:Inter_400Regular}*::-webkit-scrollbar{display:none}.head{position:relative;font:17px Inter_600SemiBold;text-align:center;padding:17px 0}.head b{position:absolute;font:32px/18px Arial;left:18px;color:#174DA6}.overlay{width:100vw;height:100vh;max-width:none;max-height:none;border:0;margin:0;padding:0;color:#102444;position:fixed;inset:0;background:#10244470;z-index:1000;display:grid;place-items:center}.overlay>div{background:white;padding:24px;border-radius:18px;width:250px;line-height:1.45}.overlay button{border:0;background:white;font:14px Inter_600SemiBold;color:#174da6;padding:8px}</style><div id="root"></div><script src=bundle.js></script>',
  );
}
async function run() {
  await build();
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    headless: true,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 822 },
      deviceScaleFactor: 2,
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
    const open = async (url) => {
      await page.goto(pathToFileURL(dir + '/index.html').href + '?' + url);
      await page.waitForTimeout(125);
      await page.evaluate(() => document.fonts.ready);
    };
    await require('./check-announcements.cjs')({ page, open });
    if (!process.env.ANNOUNCEMENTS_ONLY) {
      await require('./check-login.cjs')({ page, open });
      await require('./check-settings.cjs')({ page, open });
      await require('./check-care.cjs')({ page, open });
      await require('./check-terms.cjs')({ page, open });
      await require('./flows.cjs')({ page, open, dir });
    }
    if (errors.length) throw Error(errors.join('\n'));
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
