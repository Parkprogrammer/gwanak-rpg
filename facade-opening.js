/* Build the interior of a rectangular window opening. Callers cut the hole in
   their wall and map these local faces into their own building and materials.
   X runs along the wall, Y is up, and positive Z faces the street. */
(function () {
  "use strict";

  function write(emit, options) {
    const {left, right, bottom, top, depth = 0.24, frame = 0.06, frameDepth = 0.075,
      verticals = [], horizontals = [], sillProjection = 0, sillThickness = 0.065} = options;
    const w = right - left, h = top - bottom;
    if (!(w > 0 && h > 0 && depth > 0)) return;
    const rim = Math.max(0, Math.min(frame, w / 6, h / 6));
    const x0 = left + rim, x1 = right - rim, y0 = bottom + rim, y1 = top - rim;
    const glass = -depth, nose = Math.min(0, glass + Math.max(0, frameDepth));

    function front(kind, a, b, lo, hi, z) {
      emit(kind, [[a,lo,z], [b,lo,z], [b,hi,z], [a,hi,z]], [0,0,1]);
    }
    function jamb(kind, x, lo, hi, back, fore, sign) {
      const face = [[x,lo,back], [x,hi,back], [x,hi,fore], [x,lo,fore]];
      emit(kind, sign > 0 ? face : face.reverse(), [sign,0,0]);
    }
    function ledge(kind, y, a, b, back, fore, sign) {
      const face = [[a,y,back], [a,y,fore], [b,y,fore], [b,y,back]];
      emit(kind, sign > 0 ? face : face.reverse(), [0,sign,0]);
    }

    jamb("reveal", left, bottom, top, nose, 0, 1);
    jamb("reveal", right, bottom, top, nose, 0, -1);
    ledge("reveal", top, left, right, nose, 0, -1);
    ledge("reveal", bottom, left, right, nose, 0, 1);
    front("glass", x0, x1, y0, y1, glass);
    if (rim > 0) {
      front("frame", left, x0, bottom, top, nose);
      front("frame", x1, right, bottom, top, nose);
      front("frame", x0, x1, bottom, y0, nose);
      front("frame", x0, x1, y1, top, nose);
      jamb("frame", x0, y0, y1, glass, nose, 1);
      jamb("frame", x1, y0, y1, glass, nose, -1);
      ledge("frame", y0, x0, x1, glass, nose, 1);
      ledge("frame", y1, x0, x1, glass, nose, -1);

      // Meeting rails sit one profile behind the mullions at intersections.
      const half = rim * 0.48;
      const railZ = glass + (nose - glass) * 0.68;
      // A sliding lower sash can stop at a transom below fixed glazing.
      for (const division of verticals) {
        const [fraction, low = 0, high = 1] = Array.isArray(division) ? division : [division];
        const x = left + w * fraction;
        if (x - half <= x0 || x + half >= x1) continue;
        const lo = Math.max(y0,bottom+h*low), hi = Math.min(y1,bottom+h*high);
        front("frame", x - half, x + half, lo, hi, nose);
        jamb("frame", x - half, lo, hi, glass, nose, -1);
        jamb("frame", x + half, lo, hi, glass, nose, 1);
      }
      for (const fraction of horizontals) {
        const y = bottom + h * fraction;
        if (y - half <= y0 || y + half >= y1) continue;
        front("frame", x0, x1, y - half, y + half, railZ);
        ledge("frame", y - half, x0, x1, glass, railZ, -1);
        ledge("frame", y + half, x0, x1, glass, railZ, 1);
      }
    }
    // Apartment guards are outside the glazing. The template is instanced only near the facade.
    if (options.guard) {
      const rail = bottom + options.guard, z = .092;
      front("guard",left,right,rail-.026,rail+.026,z);
      ledge("guard",rail+.026,left,right,.035,z,1);
      const bars = Math.max(2,Math.round(w/.16));
      for (let j=0;j<=bars;j++) {
        const x = left + .027 + j*(w-.054)/bars;
        front("guard",x-.012,x+.012,bottom,rail,z-.014);
        jamb("guard",x+.012,bottom,rail,.035,z-.014,1);
      }
    }
    if (sillProjection > 0 && sillThickness > 0) {
      const overhang = Math.min(sillProjection, 0.08);
      const a = left - overhang, b = right + overhang, lo = bottom - sillThickness;
      front("sill", a, b, lo, bottom, sillProjection);
      ledge("sill", bottom, a, b, 0, sillProjection, 1);
      ledge("sill", lo, a, b, 0, sillProjection, -1);
      jamb("sill", a, lo, bottom, 0, sillProjection, -1);
      jamb("sill", b, lo, bottom, 0, sillProjection, 1);
    }
  }

  // Emit only the cladding that surrounds the opening on this floor and bay.
  function surround(emit, width, height, opening) {
    const {left, right, bottom, top} = opening;
    function panel(a, b, lo, hi) {
      if (b > a && hi > lo) emit("wall", [[a,lo,0],[b,lo,0],[b,hi,0],[a,hi,0]], [0,0,1]);
    }
    panel(0, width, 0, bottom);
    panel(0, width, top, height);
    panel(0, left, bottom, top);
    panel(right, width, bottom, top);
  }

  // These building batches use the same four attributes. Write directly into
  // the final arrays so constructing a detailed elevation doesn't keep a second
  // expanded set of JS numbers alive. Linear colours may exceed 1 in shaded
  // porticos, so store them as half floats instead of clamping highlights.
  function geometry(groups) {
    const T=window.THREE, g=new T.BufferGeometry();
    const size=groups.reduce((sum,[a])=>sum+a.p.length/3,0);
    const position=new Float32Array(3*size),normal=new Int8Array(3*size);
    const uv=new Float32Array(2*size),color=new Uint16Array(3*size);
    let offset=0;
    for(const [a,material] of groups){
      const count=a.p.length/3;
      if(!count)continue;
      position.set(a.p,offset*3);
      uv.set(a.u,offset*2);
      for(let i=0;i<a.p.length;i++){
        normal[offset*3+i]=Math.round(127*Math.max(-1,Math.min(1,a.n[i])));
        color[offset*3+i]=T.DataUtils.toHalfFloat(a.c[i]);
      }
      g.addGroup(offset,count,material);
      offset+=count;
    }
    g.setAttribute("position",new T.BufferAttribute(position,3));
    g.setAttribute("normal",new T.BufferAttribute(normal,3,true));
    g.setAttribute("uv",new T.BufferAttribute(uv,2));
    g.setAttribute("color",new T.Float16BufferAttribute(color,3));
    g.computeBoundingSphere();g.computeBoundingBox();
    return g;
  }


  window.FacadeOpening = {write, surround, geometry};
})();
