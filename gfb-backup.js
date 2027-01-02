/* GFB full backup: builds one ZIP (tables as JSON + CSV, attached files, README) in the browser and downloads it.
   Same file in every GFB app. No outside library. Used by admins from each app's settings page. */
(function(){
  const enc = new TextEncoder();
  const CRC = (() => { const t = new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c = c&1 ? 0xEDB88320^(c>>>1) : c>>>1; t[n]=c>>>0; } return t; })();
  const crc32 = u => { let c = 0xFFFFFFFF; for(let i=0;i<u.length;i++) c = CRC[(c^u[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; };
  const le = (n, b) => { const a = new Uint8Array(b); for(let i=0;i<b;i++) a[i] = (n>>>(8*i))&255; return a; };
  function dosTime(d){ return { time: (d.getHours()<<11)|(d.getMinutes()<<5)|(Math.floor(d.getSeconds()/2)), date: ((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate() }; }
  // store-only ZIP (no compression: photos and PDFs are already compressed)
  function zip(files){
    const parts = [], central = []; let off = 0; const now = dosTime(new Date());
    for(const f of files){
      const name = enc.encode(f.name), data = f.data instanceof Uint8Array ? f.data : enc.encode(String(f.data));
      const crc = crc32(data);
      const head = [le(0x04034b50,4), le(20,2), le(0x0800,2), le(0,2), le(now.time,2), le(now.date,2), le(crc,4), le(data.length,4), le(data.length,4), le(name.length,2), le(0,2), name];
      const hlen = head.reduce((a,x)=>a+x.length,0);
      parts.push(...head, data);
      central.push(le(0x02014b50,4), le(20,2), le(20,2), le(0x0800,2), le(0,2), le(now.time,2), le(now.date,2), le(crc,4), le(data.length,4), le(data.length,4), le(name.length,2), le(0,2), le(0,2), le(0,2), le(0,2), le(0,4), le(off,4), name);
      off += hlen + data.length;
    }
    const clen = central.reduce((a,x)=>a+x.length,0);
    const end = [le(0x06054b50,4), le(0,2), le(0,2), le(files.length,2), le(files.length,2), le(clen,4), le(off,4), le(0,2)];
    return new Blob([...parts, ...central, ...end], {type:"application/zip"});
  }
  function csv(rows){
    if(!rows || !rows.length) return "";
    const cols = [...rows.reduce((s,r)=>{ Object.keys(r||{}).forEach(k=>s.add(k)); return s; }, new Set())];
    const cell = v => { if(v==null) return ""; const s = typeof v === "object" ? JSON.stringify(v) : String(v); return /[",\n\r]/.test(s) ? '"'+s.replace(/"/g,'""')+'"' : s; };
    return "\uFEFF" + [cols.join(","), ...rows.map(r=>cols.map(c=>cell(r[c])).join(","))].join("\r\n");
  }
  const safe = s => String(s).replace(/[^A-Za-z0-9._\-\/]/g, "_").replace(/\.\.+/g, ".");
  /* run({app, fileStem, collect}) : collect(api) gets api.table(name, rows) and api.file(path, url) */
  async function run(opt){
    const files = [], counts = {}, fileList = [], failed = [];
    const progress = opt.progress || (()=>{});
    const api = {
      table(name, rows){ rows = rows || []; counts[name] = rows.length; files.push({name:`tables/${name}.json`, data: JSON.stringify(rows, null, 1)}); files.push({name:`tables/${name}.csv`, data: csv(rows)}); },
      async file(path, url){
        try{ const r = await fetch(url); if(!r.ok) throw new Error(r.status); const b = new Uint8Array(await r.arrayBuffer()); files.push({name:`files/${safe(path)}`, data:b}); fileList.push({path, bytes:b.length}); }
        catch(e){ failed.push(path); }
      },
      raw(name, text){ files.push({name, data: text}); },
      progress
    };
    await opt.collect(api);
    const stamp = new Date(Date.now()+8*3600000).toISOString().slice(0,16).replace("T"," ");
    const manifest = { app: opt.app, created_myt: stamp, tables: counts, files: fileList.length, file_bytes: fileList.reduce((a,x)=>a+x.bytes,0), files_failed: failed };
    files.unshift({name:"manifest.json", data: JSON.stringify(manifest, null, 2)});
    files.unshift({name:"README.txt", data:
`${opt.app} - full backup
Created: ${stamp} (Malaysia time)

tables/  one JSON file (exact copy, used to restore) and one CSV file (opens in Excel) per table
files/   photos, PDFs and other attachments, in the same folders as in the app
manifest.json  record counts and file list

Keep this ZIP somewhere outside the app, for example a OneDrive / SharePoint folder that only management can open.
It contains company data: do not email it or share it outside GFB.
To restore, send the ZIP to the person who looks after the app (Claude can rebuild the data from the JSON files).
${failed.length ? `\nFiles that could not be downloaded this time (${failed.length}):\n` + failed.join("\n") : ""}`});
    const blob = zip(files);
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${opt.fileStem}_backup_${stamp.slice(0,10)}.zip`;
    document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    return { ...manifest, zip_bytes: blob.size, name: a.download };
  }
  window.GFBBackup = { run, zip, csv };
})();
