// Append to Dominion's existing meshes. No per-frame scene graph or new renderer.
(function (D, kit) {
  D.fieldMesh = function (mesh, name, team, shadow, x=0, y=0, z=0,
                          w=1, d=1, h=1, step=0, kick=0) {
    for (const [key, vertices, faces, channel, samples] of kit[name]) {
      const color = key === 'team' ? team : key === 'shadow' ? shadow : parseInt(key,16);
      const dx = samples ? samples[channel === 'step' ? step : kick] : 0;
      const points = vertices.map(([a,b,c]) => [x+(a+dx)*w,y+b*d,z+c*h]);
      for (const [a,b,c] of faces) mesh.face(points[a],points[b],points[c],color);
    }
  };
})(globalThis.D, FIELD_DATA);
