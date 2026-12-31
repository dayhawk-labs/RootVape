import fs from 'node:fs';import {BRAND,ROOT_MARK_PATHS} from '../src/ui/brand';import {ICON_PATHS} from '../src/ui/iconPaths';
const mark=ROOT_MARK_PATHS.map(d=>`<path d="${d}"/>`).join('');
const assets:Record<string,string>={
 'public/rootvape-logo.svg':`<svg xmlns="http://www.w3.org/2000/svg" width="460" height="110" viewBox="0 0 460 110"><svg x="4" y="5" width="90" height="90" viewBox="0 0 48 48" fill="${BRAND.forest}">${mark}</svg><g font-family="Inter,system-ui,sans-serif" fill="${BRAND.forest}"><text x="114" y="59" font-size="54" font-weight="750" letter-spacing="-1">rootvape<tspan fill="#82a66c">.</tspan></text><text x="116" y="88" font-size="18" fill="#52675a">by EntExchange</text></g></svg>\n`,
 'public/rootvape-mark.svg':`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="${BRAND.forest}">${mark}</svg>\n`,
 'public/rootvape.svg':`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="13" fill="${BRAND.night}"/><g fill="${BRAND.leaf}">${ROOT_MARK_PATHS.map(d=>`<path d="${d}"/>`).join('')}</g></svg>\n`,
};
for(const [name,colour]of [['chevron-down','#526c5b'],['chevron-down-light','#d7e5c9']] as const)assets['src/ui/assets/'+name+'.svg']=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${colour}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON_PATHS['chevron-down']}"/></svg>\n`;
for(const [file,content]of Object.entries(assets)){if(process.argv.includes('--check')){if(fs.readFileSync(file,'utf8')!==content)throw Error('Generated UI asset is stale: '+file);}else fs.writeFileSync(file,content);}
console.log(process.argv.includes('--check')?'Shared UI assets match.':'Shared UI assets updated.');
