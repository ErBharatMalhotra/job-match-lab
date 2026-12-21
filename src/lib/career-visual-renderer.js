// A small, dependency-free perspective renderer. All coordinates are in scene space.
const TAU = Math.PI * 2;
const rad = degrees => degrees * Math.PI / 180;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const coast = [
  [[72,-168],[70,-130],[60,-125],[50,-124],[32,-117],[23,-105],[17,-88],[25,-81],[45,-65],[55,-60],[65,-80],[72,-100]],
  [[12,-81],[10,-63],[-5,-35],[-23,-43],[-54,-68],[-40,-75],[-15,-81]],
  [[36,-10],[59,-10],[71,25],[68,60],[74,105],[64,170],[52,155],[42,135],[22,120],[8,105],[1,103],[20,88],[8,77],[25,65],[36,45],[41,29],[36,10]],
  [[36,-17],[32,10],[31,32],[12,44],[-12,41],[-35,20],[-28,12],[-5,9],[5,-10],[15,-17]],
  [[-11,112],[-11,135],[-18,146],[-38,150],[-39,135],[-34,115],[-22,113]],
  [[60,-52],[82,-25],[83,-60],[72,-73]], [[45,132],[44,144],[35,141],[31,130]]
];
function onLand(lat, lon) {
  return coast.some(poly => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [yi, xi] = poly[i], [yj, xj] = poly[j];
      if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  });
}
function sphere(lat, lon, radius = 1) {
  const a = rad(lat), b = rad(lon);
  return [radius * Math.cos(a) * Math.sin(b), radius * Math.sin(a), radius * Math.cos(a) * Math.cos(b)];
}
let landPoints;
function getLandPoints() {
  if (!landPoints) {
    landPoints = [];
    for (let lat = -56; lat <= 80; lat += 3) for (let lon = -177; lon <= 180; lon += 3) {
      if (onLand(lat, lon)) landPoints.push(sphere(lat, lon, 1.002));
    }
  }
  return landPoints;
}
function rotate([x, y, z], yaw, pitch) {
  const a = x * Math.cos(yaw) + z * Math.sin(yaw);
  const b = -x * Math.sin(yaw) + z * Math.cos(yaw);
  return [a, y * Math.cos(pitch) - b * Math.sin(pitch), y * Math.sin(pitch) + b * Math.cos(pitch)];
}
function dot(ctx, x, y, r, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = color; ctx.fill();
}
function line(ctx, points, color, width = 1) {
  if (!points.length) return;
  ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y);
  points.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}
function polygon(ctx, points, color, stroke = '#396082') {
  ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y);
  points.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 0.65; ctx.stroke();
}
function label(ctx, p, text, color = '#dbeafe') {
  ctx.font = '600 12px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 14;
  const x = clamp(p.x + 9, 4, ctx.canvas.width / (ctx.getTransform().a || 1) - w - 4);
  const y = clamp(p.y - 23, 4, ctx.canvas.height / (ctx.getTransform().d || 1) - 24);
  ctx.fillStyle = '#101d34ed'; ctx.fillRect(x, y, w, 21);
  ctx.fillStyle = color; ctx.fillText(text, x + 7, y + 15);
}
function boxFaces(center, size, project, color) {
  const [x,y,z] = center, [a,b,c] = size;
  const pts = [[x-a,y-b,z-c],[x+a,y-b,z-c],[x+a,y+b,z-c],[x-a,y+b,z-c],
    [x-a,y-b,z+c],[x+a,y-b,z+c],[x+a,y+b,z+c],[x-a,y+b,z+c]].map(project);
  const faces = [[0,1,2,3],[4,5,6,7],[0,4,7,3],[1,5,6,2],[3,2,6,7],[0,1,5,4]];
  const shades = ['#17324d', color, '#1e4967', '#25617a', '#55c9c4', '#19334b'];
  return faces.map((face, i) => {
    const points = face.map(n => pts[n]);
    return { points, color: shades[i], depth: points.reduce((s,p) => s + p.z, 0) / 4 };
  });
}

export function drawCareerScene(canvas, type, data, selected, camera, width, height, ratio) {
  const ctx = canvas.getContext('2d');
  if (!ctx || width < 1 || height < 1) return [];
  canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#101d37'); bg.addColorStop(1, '#081425');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
  const isColumns = type === 'terrain' || type === 'board';
  const scale = Math.min(width * (isColumns ? .27 : .34), height * (isColumns ? .27 : .40)) * camera.zoom;
  const cx = width / 2, cy = height * (isColumns ? .56 : .5);
  const project = point => {
    const [x,y,z] = rotate(point, camera.yaw, camera.pitch);
    const f = 4 / Math.max(1.3, 4 - z);
    return { x: cx + x * scale * f, y: cy - y * scale * f, z };
  };
  const hits = [];
  if (type === 'globe') {
    const r = scale * 0.96;
    const glow = ctx.createRadialGradient(cx - r * .4, cy - r * .5, 0, cx, cy, r * 1.14);
    glow.addColorStop(0, '#215d79'); glow.addColorStop(.8, '#123654'); glow.addColorStop(1, '#0b1c33');
    dot(ctx, cx, cy, r, glow);
    const orth = point => {
      const [x,y,z] = rotate(point, camera.yaw, camera.pitch);
      return { x: cx + x*r, y: cy-y*r, z };
    };
    ctx.save(); ctx.beginPath(); ctx.arc(cx,cy,r,0,TAU); ctx.clip();
    const trace = points => {
      let segment = [];
      for (const p of points) {
        if (p.z >= 0) segment.push(p);
        else { if (segment.length > 1) line(ctx, segment, '#39728b66', .7); segment = []; }
      }
      if (segment.length > 1) line(ctx, segment, '#39728b66', .7);
    };
    for (let lat = -60; lat <= 60; lat += 30) trace(Array.from({length: 121}, (_,i) => orth(sphere(lat, -180+i*3))));
    for (let lon = -180; lon < 180; lon += 30) trace(Array.from({length: 61}, (_,i) => orth(sphere(-90+i*3, lon))));
    for (const p of getLandPoints()) {
      const q = orth(p);
      if (q.z > .02) dot(ctx, q.x, q.y, Math.max(.65, r * .006), '#65b9bd');
    }
    ctx.restore();
    for (const node of data.nodes) {
      const p = orth(sphere(...node.point));
      if (p.z < .08) continue;
      const active = node.id === selected;
      dot(ctx, p.x,p.y, active ? 7 : 4, active ? '#ffd27d' : '#45e0c1');
      hits.push({ id: node.id, x: p.x, y: p.y });
      if (active) label(ctx, p, node.label + ' · ' + node.count, '#ffd27d');
    }
  } else if (type === 'galaxy') {
    // Three orbital guides give rotation a visible spatial reference.
    for (let plane = 0; plane < 3; plane++) {
      const ring = Array.from({ length: 81 }, (_, i) => {
        const a = i / 80 * TAU, x = Math.cos(a), y = Math.sin(a);
        return project(plane === 0 ? [x,y*.88,0] : plane === 1 ? [x,0,y] : [0,x*.88,y]);
      });
      line(ctx, ring, '#34547365', .8);
    }
    const points = new Map();
    data.nodes.forEach((node, i) => {
      const y = 1 - 2 * (i + .5) / Math.max(1, data.nodes.length);
      const r = Math.sqrt(1 - y*y), a = i * 2.399963;
      points.set(node.id, project([r*Math.cos(a), y*.88, r*Math.sin(a)]));
    });
    data.edges.forEach(e => {
      const a = points.get(e.a), b = points.get(e.b);
      if (a && b) line(ctx, [a,b], e.a === selected || e.b === selected ? '#58e3c3a0' : '#4679a850', Math.min(2.5, .6 + Math.log1p(e.weight)*.4));
    });
    [...data.nodes].sort((a,b) => points.get(a.id).z - points.get(b.id).z).forEach(node => {
      const p = points.get(node.id), active = node.id === selected;
      const color = node.state === 'confirmed' ? '#45e0c1' : node.state === 'hypothetical' ? '#ffc46a' : '#83aaff';
      const size = active ? 10 : 5 + Math.min(4, Math.log1p(node.count));
      dot(ctx,p.x,p.y,size + 3, '#66c9e524');
      dot(ctx,p.x,p.y,size,color);
      hits.push({ id: node.id, x: p.x, y: p.y });
    });
    const occupied = [];
    const priority = [...data.nodes].sort((a,b) => Number(b.id === selected) - Number(a.id === selected) || b.count - a.count);
    for (const node of priority.slice(0, 7)) {
      const p = points.get(node.id);
      ctx.font = '600 12px system-ui, sans-serif';
      const text = node.label + ' · ' + node.count;
      const w = ctx.measureText(text).width + 14;
      const x = clamp(p.x + 9, 4, width - w - 4), y = clamp(p.y - 23, 4, height - 54);
      if (occupied.some(r => x < r.x + r.w + 3 && x + w + 3 > r.x && y < r.y + 23 && y + 23 > r.y)) continue;
      occupied.push({ x, y, w });
      label(ctx, p, text, node.id === selected ? '#ffd27d' : '#c7dbf2');
    }
  } else {
    const nodes = type === 'terrain' ? data.nodes.slice(0, 8) : data.nodes;
    const max = Math.max(1, ...nodes.map(n => n.count));
    const faces = [];
    for (let i = -3; i <= 3; i++) {
      const v = i / 3;
      line(ctx,[project([-1,-.55,v]),project([1,-.55,v])],'#31506b75');
      line(ctx,[project([v,-.55,-1]),project([v,-.55,1])],'#31506b75');
    }
    nodes.forEach((node, i) => {
      const columns = type === 'terrain' ? 4 : 3;
      const x = (i % columns - (columns-1)/2) * (type === 'terrain' ? .52 : .67);
      const z = (Math.floor(i/columns) - .5) * .8;
      const h = Math.max(.012, .9 * node.count / max);
      const p = project([x,-.55+2*h,z]);
      const active = node.id === selected;
      faces.push(...boxFaces([x,-.55+h,z],[type === 'terrain' ? .19 : .24,h,.26],project,active ? '#d59b45' : '#287c91'));
      hits.push({ id: node.id, x:p.x, y:p.y });
    });
    faces.sort((a,b) => a.depth - b.depth).forEach(f => polygon(ctx,f.points,f.color));
    const hit = hits.find(h => h.id === selected);
    if (hit) label(ctx, hit, selected + ' · ' + (nodes.find(n => n.id === selected)?.count ?? 0), '#ffd27d');
  }
  return hits;
}
