const fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict');
const entries=fs.readdirSync('Payload',{recursive:true}).map(s=>'Payload/'+s.replaceAll('\\','/')).filter(s=>fs.statSync(s).isFile()&&!s.endsWith('prompts.md')).sort();
assert(entries.every(s=>s.startsWith('Payload/Forma.app/')&&!s.includes('..')));
assert.equal(entries.filter(s=>s.endsWith('.mp4')).length,28);
const executable='Payload/Forma.app/Forma';
assert.equal(fs.readFileSync(executable).readUInt32LE(0),0xfeedfacf);
function zip(file,paths){
const local=[],central=[];let offset=0;
const date=new Date(),datebits=((date.getFullYear()-1980)<<9)|((date.getMonth()+1)<<5)|date.getDate(),timebits=(date.getHours()<<11)|(date.getMinutes()<<5)|(date.getSeconds()>>1);
for(const s of paths){
 const name=Buffer.from(s),raw=fs.readFileSync(s),data=z.deflateRawSync(raw,{level:6});
 const a=Buffer.alloc(30),b=Buffer.alloc(46);
 a.writeUInt32LE(0x04034b50,0);a.writeUInt16LE(20,4);a.writeUInt16LE(0x800,6);a.writeUInt16LE(8,8);
 a.writeUInt16LE(timebits,10);a.writeUInt16LE(datebits,12);a.writeUInt32LE(z.crc32(raw),14);a.writeUInt32LE(data.length,18);a.writeUInt32LE(raw.length,22);a.writeUInt16LE(name.length,26);
 b.writeUInt32LE(0x02014b50,0);b.writeUInt16LE(0x0314,4);a.copy(b,6,4);b.writeUInt32LE(((s===executable||s.endsWith('.sh'))?0o100755:0o100644)*65536,38);b.writeUInt32LE(offset,42);
 local.push(a,name,data);central.push(b,name);offset+=a.length+name.length+data.length;
}
const end=Buffer.alloc(22),cd=Buffer.concat(central);
end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(paths.length,8);end.writeUInt16LE(paths.length,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(offset,16);
fs.writeFileSync(file,Buffer.concat([...local,cd,end]));console.log(file,paths.length,fs.statSync(file).size);
}
zip('Forma-4.1.ipa',entries);
zip('Forma-4.1-source.zip',[...entries.filter(s=>s!==executable),'source/Forma.m','build-mac.sh','README.txt']);
