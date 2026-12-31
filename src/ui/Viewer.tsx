import { Component, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { DoubleSide, Plane, Vector3, PerspectiveCamera } from 'three';
import type { GeometryResult, MeshData } from '../geometry/types';
import type { Design } from '../model/design';
import { displayGeometry } from './displayGeometry';
import { CameraRig } from './cameraRig';
import {applyViewOffset,visibleViewOffset} from './viewOffset';
import type {SheetVisibility} from './BottomSheet';
import {coreTop} from '../model/design';
import {capTintUniforms,tintCoreCap,type CoreCapMask} from './coreCapTint';
import type {ThinSpot} from './inspection';
import {ViewGizmo} from './ViewGizmo';
import {OrientationStore,snapCamera,type CameraView} from './viewOrientation';

export type ViewMode = 'assembly' | 'cutaway' | 'section' | 'core' | 'ghost';
class ViewError extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="no-webgl"><strong>3D view is unavailable on this device.</strong><p>You can still edit, save your project and generate model exports.</p></div> : this.props.children; }
}
function Part({ data, color, clipped, ghost=false, capMask }: { data: MeshData; color?: string; clipped: boolean; ghost?: boolean; capMask?:CoreCapMask }) {
  const geometry = useMemo(() => {
    const g = displayGeometry(data); if (color) g.clearGroups(); return g;
  }, [data, color]);
  const planes = useMemo(() => [new Plane(new Vector3(0, 0, -1), 0)], []);
  const tint=useRef(capTintUniforms());
  tint.current.rvTintEnabled.value=capMask?1:0;
  if(capMask){tint.current.rvBoreRadius.value=capMask.radius;tint.current.rvCoreTop.value=capMask.top;tint.current.rvBoreSegments.value=capMask.segments;}
  useEffect(() => () => geometry.dispose(), [geometry]);
  const material = (shade: string, index?: number) => <meshStandardMaterial key={index ?? shade} attach={index === undefined ? 'material' : 'material-' + index} color={shade} metalness={0.4} roughness={0.48} side={DoubleSide} clippingPlanes={clipped ? planes : []} onBeforeCompile={s=>{if(index===1)tintCoreCap(s,tint.current);}} customProgramCacheKey={()=>index===1?'rootvape-core-cap-v1':'rootvape-standard-v1'}/>;
  const ghostMaterial=(shade:string,index?:number)=><meshBasicMaterial key={index??shade} attach={index===undefined?'material':'material-'+index} color={shade} transparent opacity={.18} depthWrite={false} clippingPlanes={clipped?planes:[]}/>;
  return <mesh geometry={geometry}>{ghost ? color ? ghostMaterial('#b6d0c3') : [ghostMaterial('#b6d0c3',0),ghostMaterial('#b6d0c3',1),ghostMaterial('#b6d0c3',2)] : color ? material(color) : [material('#a1b1aa', 0), material('#a3d28a', 1), <meshBasicMaterial key="cap" attach="material-2" color="#cbb98c" side={DoubleSide}/>]}</mesh>;
}
function Camera({ reset, dimensions, center, ready, sheet,orientation,request }: { reset: number; dimensions: number[]; center: number[]; ready: boolean; sheet:SheetVisibility;orientation:OrientationStore;request:{id:number;view:CameraView}|null }) {
  const { camera, invalidate, size } = useThree();
  const controls=useRef<ComponentRef<typeof OrbitControls>>(null), rig=useRef(new CameraRig());
  const offset=useRef(0),desired=sheet.mobile?visibleViewOffset(size.height,sheet.top,sheet.visible):0;
  useEffect(()=>invalidate(),[desired,size.width,size.height,invalidate]);
  useFrame((_,delta)=>{
    if(!(camera instanceof PerspectiveCamera))return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    offset.current=sheet.dragging||reduced?desired:offset.current+(desired-offset.current)*(1-Math.exp(-18*delta));
    if(Math.abs(desired-offset.current)<.1)offset.current=desired;else invalidate();
    applyViewOffset(camera,size.width,size.height,offset.current);
    orientation.set(camera.quaternion);
  });
  useEffect(() => {
    if(controls.current && camera instanceof PerspectiveCamera && rig.current.update(camera,controls.current,{ready,reset,dimensions,center,viewport:size}))invalidate();
  },[ready,reset,dimensions,center,size,camera,invalidate]);
  useEffect(()=>{if(request&&controls.current&&camera instanceof PerspectiveCamera){snapCamera(camera,controls.current,request.view);orientation.set(camera.quaternion);invalidate();}},[request,camera,orientation,invalidate]);
  useEffect(()=>()=>orientation.unavailable(),[orientation]);
  return <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.12} minDistance={8} maxDistance={500}/>;
}

export function Viewer({ result, design, mode, reset, ghost=false, sheet, inspection }: { result: GeometryResult | null; design: Design; mode: ViewMode; reset: number; ghost?: boolean; sheet:SheetVisibility; inspection?:ThinSpot|null }) {
  const orientation=useMemo(()=>new OrientationStore(),[]),[request,setRequest]=useState<{id:number;view:CameraView}|null>(null);
  const transparent = ghost || mode==='ghost';
  // Bounds and labels are only shown for the current generated design.
  const lastBounds=useRef<GeometryResult['stats']['bounds']|undefined>(undefined);
  if(result)lastBounds.current=result.stats.bounds;
  const bounds = result?.stats.bounds ?? lastBounds.current;
  const minZ = bounds?.min[2] ?? -design.outlet.length, maxZ = bounds?.max[2] ?? design.body.length;
  const height = maxZ - minZ;
  const dimensions = [bounds ? bounds.max[0] - bounds.min[0] : design.body.outerDiameter, height, bounds ? bounds.max[1] - bounds.min[1] : design.body.outerDiameter];
  const center = [bounds ? (bounds.max[0] + bounds.min[0]) / 2 : 0, 0, bounds ? -(bounds.max[1] + bounds.min[1]) / 2 : 0];
  const capMask=design.assembly.mode==='fused'?{radius:design.body.outerDiameter/2-design.body.wall,top:coreTop(design),segments:result?.stats.quality==='fine'?160:96}:undefined;
  return <><ViewError><Canvas className="scene-canvas" aria-label={ghost?'Previous model shown as a transparent ghost. Current geometry is unavailable.':mode==='ghost'?'Interactive transparent 3D model. Drag to orbit, pan and zoom.':'Interactive 3D model. Drag to orbit, use two fingers to pan and pinch to zoom.'} frameloop="demand" dpr={[1, 1.5]} camera={{ fov: 38, near: 0.1, far: 1000 }} gl={{ antialias: true, alpha: true }} onCreated={({ gl }) => { gl.localClippingEnabled = true; }} fallback={<div className="no-webgl">This device cannot display WebGL 2. Project editing and model exports remain available.</div>}>
    <ambientLight intensity={1.1}/><directionalLight position={[30, 55, 40]} intensity={3.3}/><directionalLight position={[-30, 10, -25]} intensity={1.8} color="#accbc3"/>
    <Camera reset={reset} dimensions={dimensions} center={center} ready={!!result} sheet={sheet} orientation={orientation} request={request}/>
    <gridHelper args={[180, 36, '#37534a', '#243c32']} position={[0, -height / 2 - 0.4, 0]}/>
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, -(maxZ + minZ) / 2, 0]}>
      {result && (mode === 'core' ? result.parts.filter((part) => part.name === 'Core').map((part) => <Part key={part.name} data={part.mesh} color="#a3d28a" clipped={false} ghost={transparent}/>) : <Part data={mode === 'section' ? result.section : result.mesh} clipped={mode === 'cutaway'} ghost={transparent} capMask={capMask}/>)}
      {result && !ghost && inspection && <group position={inspection.location}>
        <mesh renderOrder={20}><sphereGeometry args={[.42,16,12]}/><meshBasicMaterial color="#ffc35c" depthTest={false} depthWrite={false}/></mesh>
        <mesh renderOrder={21}><sphereGeometry args={[1.05,16,12]}/><meshBasicMaterial color="#ffc35c" wireframe transparent opacity={.6} depthTest={false} depthWrite={false}/></mesh>
      </group>}
    </group>
  </Canvas></ViewError><ViewGizmo store={orientation} compact={sheet.mobile&&window.innerHeight-sheet.visible-sheet.top<190} onPick={view=>setRequest(r=>({id:(r?.id??0)+1,view}))}/></>;
}
