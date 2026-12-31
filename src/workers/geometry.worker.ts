/// <reference lib="webworker" />
import {analyzeAirflow} from '../airflow/analyze';
import Module from 'manifold-3d';
import wasmUrl from 'manifold-3d/manifold.wasm?url';
import { buildGeometry } from '../geometry/build';
import { prepareExport } from '../geometry/export';
import type { Design } from '../model/design';
import type { GeometryResult, Quality } from '../geometry/types';
import { screenManufacturing } from '../manufacturing/report';
import { coilFit } from '../model/coil';
import {assessmentContext} from '../manufacturing/assessment';

const ready = Module({ locateFile: () => wasmUrl }).then((api) => { api.setup(); return api; });
self.onmessage = async (event: MessageEvent<{ id: number; design: Design; quality: Quality; exportFormat?: 'stl' | '3mf'; checkResult?: GeometryResult }>) => {
  const { id, design, quality, exportFormat, checkResult } = event.data;
  try {
    if (exportFormat) { const coil = coilFit(design); if (coil.errors.length) throw new Error('Coil fit: ' + coil.errors.join(' ')); }
    const api = await ready;
    if (checkResult) {
      self.postMessage({ type: 'progress', id, message: 'Checking wall chords, overhangs and powder routes…' });
      const report = screenManufacturing(api, design, checkResult);
      self.postMessage({ type: 'checks', id, report });
      return;
    }
    self.postMessage({ type: 'progress', id, message: 'Building ' + design.core.profile + ' geometry…' });
    const result = buildGeometry(api, design, quality);
    if (exportFormat) {
      self.postMessage({ type: 'progress', id, message: 'Checking the detailed print bodies…' });
      const report = screenManufacturing(api, design, result);
      self.postMessage({type:'progress',id,message:'Analysing internal air for the export record…'});
      const airflow=design.assembly.mode!=='shell'?analyzeAirflow(api,design,result):undefined;
      const prepared = prepareExport(design, result, exportFormat, report,airflow);
      self.postMessage({ type: 'export', id, ...prepared, report, format: exportFormat, stats: result.stats }, [prepared.bytes.buffer]);
    } else {
      // Compute the reusable identity/topology evidence off the UI thread.
      // Structured clone preserves context.result === result on receipt.
      const assessment=assessmentContext(result);
      const buffers = [...new Set([result.mesh, result.section, ...(result.airflowSurface?[result.airflowSurface]:[]), ...result.parts.map((part) => part.mesh), ...result.printParts.map((part) => part.mesh)].flatMap((mesh) => [mesh.positions.buffer, mesh.indices.buffer]))];
      self.postMessage({ type: 'result', id, result, assessment }, buffers);
    }
  } catch (error) {
    self.postMessage({ type: 'error', id, message: error instanceof WebAssembly.RuntimeError ? 'This design exceeded the geometry engine limits. Increase cell size or reduce the body size.' : error instanceof Error ? error.message : 'Geometry generation failed.' });
  }
};
