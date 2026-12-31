import {describe,expect,it} from 'vitest';import {PRINT_PRESETS,loadPrintPreset} from '../src/model/presetCatalog';import {presetAirflowEvidence} from '../src/model/presetEvidence';
describe('measured starting-point evidence',()=>{
 it.each(PRINT_PRESETS)('matches the exact physical recipe for $id',({id})=>{const d=loadPrintPreset(id),e=presetAirflowEvidence(id,d);expect(e).not.toBeNull();expect(e!.density).toBeGreaterThanOrEqual(.45);expect(e!.density).toBeLessThanOrEqual(.55);expect(e!.connectedArea).toBeGreaterThan(0);expect(e!.connectedArea).toBeLessThanOrEqual(e!.exposedArea);expect(e!.quality).toBe('fine');expect(e!.hasRoute).toBe(true);});
 it('rejects stale geometry but retains evidence on metadata-only edits',()=>{const d=loadPrintPreset('head-20-injector');d.goals.areaBasis='exposed';d.name='My project';expect(presetAirflowEvidence('head-20-injector',d)).not.toBeNull();d.core.twist=45;expect(presetAirflowEvidence('head-20-injector',d)).toBeNull();});
});
