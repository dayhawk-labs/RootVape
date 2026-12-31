/** Cutting-tap drill starts. Confirm the actual tool's recommended hole range. */
export const THREAD_STANDARDS=[
 {id:'10-24',label:'#10-24 UNC',major:4.826,pitch:25.4/24,drill:3.7973,drillLabel:'#25 / 3.797 mm',fit:'2B',detail:'Common handle / heatsink mount'},
 {id:'m4',label:'M4 × 0.7',major:4,pitch:.7,drill:3.3,drillLabel:'3.3 mm',fit:'6H',detail:'Metric option · original project size'},
 {id:'m5',label:'M5 × 0.8',major:5,pitch:.8,drill:4.2,drillLabel:'4.2 mm',fit:'6H',detail:'General metric option'},
 {id:'m6',label:'M6 × 1.0',major:6,pitch:1,drill:5,drillLabel:'5.0 mm',fit:'6H',detail:'General metric option'},
 {id:'10-32',label:'#10-32 UNF',major:4.826,pitch:25.4/32,drill:4.0386,drillLabel:'#21 / 4.039 mm',fit:'2B',detail:'General fine-thread alternative'},
] as const;
export const HANDLE_PREP_DEFAULTS={prep:'legacy' as 'legacy'|'tap-ready'|'supplier-tap',tapDrill:3.3,threadDepth:3,tapRunout:1.4,pointAngle:118,wallTarget:2,collarWidth:2};
export function matchingThread(h:{threadMajor:number;threadPitch:number}){return THREAD_STANDARDS.find(t=>Math.abs(t.major-h.threadMajor)<1e-5&&Math.abs(t.pitch-h.threadPitch)<1e-5);}
export function threadCallout(h:{threadMajor:number;threadPitch:number}){const t=matchingThread(h);return t?t.label+'-'+t.fit+' RH':'Custom Ø'+h.threadMajor.toFixed(3)+' / pitch '+h.threadPitch.toFixed(4)+' mm RH';}
