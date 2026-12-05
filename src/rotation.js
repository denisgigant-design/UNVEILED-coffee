// Unit quaternions [x,y,z,w]. Apply drags around the screen axes, so
// dragging remains predictable even when the pouch is upside down.
export const front=[0,0,0,1];
export function turn(q,x,y,z=0){
  const angle=Math.hypot(x,y,z);
  if(!angle)return q;
  const k=Math.sin(angle/2)/angle, w=Math.cos(angle/2);
  x*=k;y*=k;z*=k;
  const [a,b,c,d]=q;
  const next=[w*a+x*d+y*c-z*b,w*b+y*d+z*a-x*c,w*c+z*d+x*b-y*a,w*d-x*a-y*b-z*c];
  const norm=Math.hypot(...next);
  return next.map(n=>n/norm);
}
export function unwind(q,radians){
  const [x,y,z,w]=q;
  const half=Math.atan2(Math.hypot(x,y,z),Math.abs(w));
  if(half<=radians/2)return front;
  const k=Math.sin(half-radians/2)/Math.sin(half)*(w<0?-1:1);
  return [x*k,y*k,z*k,Math.cos(half-radians/2)];
}
export function matrix([x,y,z,w]){
  return [
    1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y),
    2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x),
    2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)
  ];
}
// Fit the rotated mesh inside one shelf slot. Only reduce the zoom
// when a corner would be clipped or extend across another pouch.
export function fit(m,points){
  let h=0,v=0;
  for(let j=0;j<points.length;j+=3){
    const x=points[j],y=points[j+1],z=points[j+2];
    h=Math.max(h,Math.abs(m[0]*x+m[3]*y+m[6]*z));
    v=Math.max(v,Math.abs(m[1]*x+m[4]*y+m[7]*z));
  }
  return Math.min(1,.30*.23/h,.501*.23/v);
}
