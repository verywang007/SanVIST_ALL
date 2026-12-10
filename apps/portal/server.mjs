import http from 'node:http';
import {readFileSync} from 'node:fs';
const files={'/':'index.html','/portal.js':'portal.js','/portal.css':'portal.css'};
http.createServer((req,res)=>{const file=files[new URL(req.url,'http://localhost').pathname];if(!file){res.writeHead(404);return res.end('Not found');}res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(readFileSync(new URL(file,import.meta.url)));}).listen(Number(process.env.PORT || 5180),'127.0.0.1');
