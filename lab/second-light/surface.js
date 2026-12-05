// A drawable height field. The point light moves, the orthographic camera stays put.
export function surface(){
  const N=400,c=document.createElement('canvas')
  c.width=c.height=N
  const g=c.getContext('2d'),pic=g.createImageData(N,N)
  const H=new Float32Array(N*N),grain=H.slice()
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    grain[y*N+x]=.04*Math.sin(y*419+Math.sin(x*.04))+.014*Math.cos(x*98+y*54.4)
  }
  function line(a,b){
    const scale=N/1024,dx=(b[0]-a[0])*scale,dy=(b[1]-a[1])*scale
    const count=1+Math.ceil(Math.hypot(dx,dy))
    for(let j=0;j<=count;j++){
      const u=a[0]*scale+dx*j/count,v=a[1]*scale+dy*j/count
      for(let y=Math.max(1,Math.ceil(v-6));y<=Math.min(N-2,v+6);y++)
        for(let x=Math.max(1,Math.ceil(u-6));x<=Math.min(N-2,u+6);x++){
          H[y*N+x]=Math.min(H[y*N+x],-1.42*Math.exp(-((x-u)**2+(y-v)**2)/6))
        }
    }
  }
  function reset(example){
    H.fill(0)
    if(!example)return
    // Three orbits cut in different directions so successive arcs light up.
    for(let i=-1;i<2;i++){
      const a=i*Math.PI/3
      const p=q=>[512+110*Math.sin(q)*Math.cos(a)-292*Math.cos(q)*Math.sin(a),
                  512+110*Math.sin(q)*Math.sin(a)+292*Math.cos(q)*Math.cos(a)]
      for(let k=0;k<100;k++)line(p(k*Math.PI/50),p((k+1)*Math.PI/50))
    }
    line([512,512],[512,512])
  }
  function image(angle,rough){
    const sx=1.32*Math.sin(angle),sy=1.32*Math.cos(angle),aa=rough**4
    const tone=x=>255*Math.sqrt(x/(.6+x))
    for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
      const i=y*N+x,u=2*x/N-1,v=2*y/N-1
      const nx=(H[i-1]-H[i+1])*.5+.20*u
      const ny=(H[i-N]-H[i+N])*.5+.20*v+grain[i]
      const iz=1/Math.sqrt(1+nx*nx+ny*ny)
      const lx=sx-u,ly=sy-v,dist2=lx*lx+ly*ly+2.25
      const il=1/Math.sqrt(dist2)
      const ndl=Math.max(0,iz*il*(nx*lx+ny*ly+1.5))
      const ndh=(ndl+iz)/Math.sqrt(2+3*il)
      const term=1+(aa-1)*ndh*ndh
      const spec=aa/(Math.PI*term*term)
      const L=(.25+2.2*spec)*ndl/dist2
      pic.data[4*i]=tone(.007+L)
      pic.data[4*i+1]=tone(.013+.54*L)
      pic.data[4*i+2]=tone(.018+.19*L)
      pic.data[4*i+3]=255
    }
    g.putImageData(pic,0,0)
    return c
  }
  reset(true)
  return {reset,image,line}
}
