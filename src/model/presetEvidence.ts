import data from './presetAirflow.json';import {geometryKey,type Design} from './design';
/** Evidence is displayed only for the exact measured physical recipe. */
export function presetAirflowEvidence(id:string,d:Design){const row=data[id as keyof typeof data];return row?.geometryKey===geometryKey(d)?row:null;}
