import {ICON_PATHS,type IconName} from './iconPaths';import {ROOT_MARK_PATHS} from './brand';
export function Icon({name,size=18,className=''}:{name:string;size?:number;className?:string}){
 return <svg className={'ui-icon icon-'+name+(className?' '+className:'')} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={ICON_PATHS[name as IconName]??ICON_PATHS.core}/></svg>;
}
export function RootMark(){return <svg className="brand-mark" width="34" height="34" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true" focusable="false"><g>{ROOT_MARK_PATHS.map(d=><path key={d} d={d}/>)}</g></svg>;}
