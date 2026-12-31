import {describe,it,expect} from 'vitest';
import {ShaderLib} from 'three';
import {boreRadiusAt,isShellCap,capTintUniforms,tintCoreCap} from '../src/ui/coreCapTint';
import {renderToStaticMarkup} from 'react-dom/server';
import {PresetPicker,PRESET_OPTIONS} from '../src/ui/PresetPicker';

describe('coplanar shell/core cap attribution',()=>{
  it('uses the actual faceted bore boundary, including vertices and facet midpoints',()=>{
    for(const segments of [96,160]){
      expect(boreRadiusAt(0,8.6,segments)).toBeCloseTo(8.6,12);
      expect(boreRadiusAt(Math.PI/segments,8.6,segments)).toBeCloseTo(8.6*Math.cos(Math.PI/segments),12);
      for(const angle of [-3,-.1,.1,3])expect(boreRadiusAt(angle,8.6,segments)).toBeCloseTo(boreRadiusAt(angle+2*Math.PI,8.6,segments),12);
    }
  });
  it('colors only the shared top strip as shell and preserves interior passages and other surfaces',()=>{
    const mask={radius:8.6,top:26,segments:160};
    expect(isShellCap([8.8,0,26],mask)).toBe(true);expect(isShellCap([8.4,0,26],mask)).toBe(false);
    expect(isShellCap([8.8,0,25.9],mask)).toBe(false);expect(isShellCap([0,0,26],mask)).toBe(false);
  });
  it('patches the installed standard shader and keeps live uniforms for dimension/mode changes',()=>{
    const uniforms=capTintUniforms(),shader={uniforms:{},vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader};
    tintCoreCap(shader as Parameters<typeof tintCoreCap>[0],uniforms);
    expect(shader.vertexShader).toContain('rvCadPosition = position;');expect(shader.fragmentShader).toContain('diffuseColor.rgb = rvShellColor;');
    expect(shader.uniforms).toHaveProperty('rvTintEnabled',uniforms.rvTintEnabled);
    uniforms.rvBoreRadius.value=11.1;expect((shader.uniforms as typeof uniforms).rvBoreRadius.value).toBe(11.1);
  });
});
describe('preset browsing',()=>{
  it('offers only manufacturing-gated starts as descriptive cards without native select/optgroup menus',()=>{
    expect(PRESET_OPTIONS).toHaveLength(21);expect(new Set(PRESET_OPTIONS.map(p=>p.id)).size).toBe(21);
    const html=renderToStaticMarkup(<PresetPicker selected="pinecone-petals-25" onSelect={()=>{}}/>);
    expect(html).toContain('Pinecone louvers');expect(html).toContain('Fine twisted louvers');
    expect(html).toContain('25 mm');expect(html).not.toContain('<select');expect(html).not.toContain('<optgroup');
  });
});
