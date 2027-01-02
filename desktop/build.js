// Makes dist/Bubble Lagoon (a folder with Bubble Lagoon.exe). Use: node desktop/build.js <folder with the unpacked official Electron for Windows> [another place than dist]
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const from = process.argv[2], root = path.join(__dirname, '..'), out = path.join(process.argv[3] || path.join(root, 'dist'), 'Bubble Lagoon'), appDir = path.join(out, 'resources', 'app'), exe = path.join(out, 'Bubble Lagoon.exe');
if (!from || !fs.existsSync(path.join(from, 'electron.exe'))) throw 'Give me the folder with electron.exe';
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const ver = html.match(/GAME_VERSION = '([\d.]+)'/)[1];
fs.rmSync(out, {recursive:true, force:true}); // only ever holds what this script made. Saves are in %APPDATA%\Bubble Lagoon
fs.cpSync(from, out, {recursive:true, filter:f => !/default_app\.asar$/.test(f) && !(/locales[\\/].+\.pak$/.test(f) && !/en-US\.pak$/.test(f))});
fs.renameSync(path.join(out, 'electron.exe'), exe);
fs.mkdirSync(path.join(appDir, 'game'), {recursive:true});
for (const f of ['main.js', 'preload.js']) fs.copyFileSync(path.join(__dirname, f), path.join(appDir, f));
fs.writeFileSync(path.join(appDir, 'package.json'), JSON.stringify({...require('./package.json'), version:ver + '.0'}, null, 2));
// the font comes from our own folder, so the app needs no internet
const n = html.length; html = html.replace(/<link[^>]+(googleapis|gstatic)\.com[^>]*>\r?\n/g, '');
if (html.length === n || /fonts\.g(oogleapis|static)/.test(html)) throw 'The font links in index.html changed';
html = html.replace('<style>', `<style>
@font-face{font-family:Nunito;font-weight:200 1000;src:url(font/nunito-latin-ext.woff2) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C4,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:Nunito;font-weight:200 1000;src:url(font/nunito-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`);
fs.writeFileSync(path.join(appDir, 'game', 'index.html'), html);
fs.cpSync(path.join(root, 'assets'), path.join(appDir, 'game', 'assets'), {recursive:true});
fs.cpSync(path.join(__dirname, 'font'), path.join(appDir, 'game', 'font'), {recursive:true});
execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'stamp.ps1'), '-Exe', exe, '-Ico', path.join(__dirname, 'icon.ico'), '-Version', ver], {stdio:'inherit'});
console.log('made', exe, 'version', ver);
