import {applyThreadStandard} from './handleThreads';
import {fromTemplate,SCREENED_PRESETS,TEMPLATES,STUDY_PRESETS,parseDesign,type Design} from './design';
import {HEAD_EXAMPLES,loadHeadExample} from './headExamples';

/** Recipes enter this catalog only after the full Fine manufacturing gate. */
const reviewedStudies=new Set(['vascular-25','diamond-25-screened','pinecone-petals-25']);
export const PRINT_PRESETS=[
 ...SCREENED_PRESETS.filter(p=>['screened-gyroid-core','helical-hex-core'].includes(p.id)).map(p=>({id:p.id,group:'screened' as const})),
 ...HEAD_EXAMPLES.map(p=>({id:p.id,group:'envelope' as const})),
 ...STUDY_PRESETS.filter(p=>reviewedStudies.has(p.id)).map(p=>({id:p.id,group:'patterns' as const})),
];
const recipe=(id:string)=>{
 if(HEAD_EXAMPLES.some(p=>p.id===id))return loadHeadExample(id);
 const d=fromTemplate(id);
 // This study already has a short integrated ring, not the long reinforced boss.
 // Preserve its screened M4 blind pilot; the #10-24 variant has real wall/powder findings.
 if(id==='vascular-25')return d;
 return d.assembly.mode!=='core'&&d.heating.mode==='wireless'&&d.handle.enabled?applyThreadStandard(d,'10-24'):d;
};
const signature=(d:Design)=>{const {goals:_goals,name:_name,evaluation:_study,...print}=parseDesign(d);return JSON.stringify(print);};
// Previous complete-head recipes remain loadable and recognized by autosave.
const recipes=[...PRINT_PRESETS,...TEMPLATES].map(p=>({id:p.id,recipe:signature(recipe(p.id))}));
export function matchingPrintPreset(d:Design){const key=signature(d);return recipes.find(p=>p.recipe===key)?.id??null;}
export function loadPrintPreset(id:string){
 if(!PRINT_PRESETS.some(p=>p.id===id)&&!TEMPLATES.some(p=>p.id===id))throw Error('This study has not cleared the preset manufacturing gate. Use the profile editor for experimental designs.');
 return recipe(id);
}
