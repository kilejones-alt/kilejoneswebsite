/* Original ink-reveal renderer for KILE JONES. No third-party assets or code. */
(() => {
  'use strict';
  const VERTEX = `#version 300 es
precision highp float;
out vec2 uv;
void main(){
 vec2 p=gl_VertexID==0?vec2(-1.,-1.):gl_VertexID==1?vec2(3.,-1.):vec2(-1.,3.);
 uv=p*.5+.5;gl_Position=vec4(p,0.,1.);
}`;
  const FLOW = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D previous;
uniform vec2 pointer,previousPointer,motion;
uniform float aspect,delta,inject,time,radius;
out vec4 color;
const float zero=128./255.;
void main(){
 vec2 metric=vec2(aspect,1.);
 vec2 velocity=(texture(previous,uv).rg-zero)*2.;
 vec2 p=uv*metric;
 // Advect the pigment in square screen units, including on tall phones.
 vec2 q=p/radius;
 // Rotate the backtrace in overlapping eddies, strongest in a moving wake.
 vec2 curl=vec2(sin(q.y*3.1+time+.75*sin(2.4*q.x-time)),
                cos(q.x*3.7-time+.9*cos(3.1*q.y+time)));
 vec2 drift=velocity*.76+curl*(.04+min(.2,length(velocity))*.55)*min(1.,aspect);
 vec2 origin=clamp(uv-drift*delta/metric,vec2(0.),vec2(1.));
 vec4 old=texture(previous,origin);
 vec2 carried=(old.rg-zero)*2.;
 vec2 a=previousPointer*metric,b=pointer*metric;
 vec2 segment=b-a;
 float along=clamp(dot(p-a,segment)/max(dot(segment,segment),.000001),0.,1.);
 vec2 r=(p-mix(a,b,along))/radius;
 float phase=sin(2.6*q.x+1.3*q.y+time)+.56*sin(q.y*5.2-q.x*3.7-time);
 float d=dot(r,r);
 float shape=exp(-d*(1.53+.54*phase));
 float wake=exp(-d*.84);
 vec2 dir=segment/max(length(segment),.00001);
 // A pair of vortices form on opposite sides of each moving stroke.
 float side=dot(r,vec2(-dir.y,dir.x));
 vec2 spin=vec2(-r.y,r.x)*(.31*phase-.88*side);
 vec2 eddy=vec2(sin(q.y*4.+phase-time),cos(q.x*3.-phase+time));
 vec2 drive=(motion*(1.-.8*d)+spin*length(motion)+eddy*.27)*wake;
 vec2 v=carried*exp(-delta*3.2)+drive*inject*.46;
 // Subtractive loss prevents low concentrations sticking in byte textures.
 float loss=1.03+.53*sin(1.9*q.x+curl.y+.5*time)*cos(q.y*2.9+curl.x);
 float dye=max(0.,old.b*exp(-loss*delta)-.255*delta);
 dye=min(1.,dye+shape*inject*.89);
 color=vec4(clamp(v,vec2(-.94),vec2(.94))*.5+zero,dye,1.);
}`;
  const COMPOSITE = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D mask,relief,fluid;
uniform vec2 texel,offset,light;
uniform vec4 region;
uniform vec3 photoAxis;
uniform float time,radius;
out vec4 color;
float hash(vec2 p) {
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float noise(vec2 p) {
 vec2 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
            mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y)-.5;
}
float bell(float x){return exp(-x*x);}
void main(){
 vec2 letterUv=uv-vec2(offset.x,-offset.y);
 float glyph=texture(mask,letterUv).a;
 float aspect=texel.y/texel.x;
 vec4 ink=texture(fluid,uv);
 // The canvas sits above the moving photograph. Premultiplied alpha
 // lets the unpainted image show through at its original resolution.
 float depth=dot(vec3(uv.x,1.-uv.y,1.),photoAxis);
 float photo=smoothstep(0.,1.,depth);
 float sheet=1.-smoothstep(0.,.04,depth);
 vec4 paper=mix(vec4(sheet),vec4(vec3(.012),1.),glyph*(1.-.26*photo));
 if(ink.b<.024){color=paper;return;}
 // The ink front frays as it thins. Advected folds carry the fine droplets.
 vec2 st=uv*vec2(aspect,1.)/radius;
 vec2 v=ink.rg-128./255.;
 vec2 p=st-v*.55+vec2(.53,-.31)*time*.36;
 float broad=noise(p*2.7);
 vec2 ripple=vec2(broad,noise(p*2.7+12.8));
 p+=ripple*.47;
 float density=ink.b+(.39*broad+.117*noise(p*9.7)+.056*noise(p*23.))*smoothstep(.024,.13,ink.b);
 float edge=clamp(fwidth(density)*.59,.006,.065);
 float reveal=smoothstep(.17-edge,.17+edge,density);
 if(reveal<=0.){color=paper;return;}
 vec4 wash=vec4(vec3(.009),1.);
 if(photo>0.){
   // Reflect a narrow band of light in the advancing meniscus. Keep
   // detail visible through the dark wash on both skin and clothing.
   float rim=bell((density-.235)*17.);
   float fold=ink.b+.28*broad+.19*v.x-.12*v.y;
   float horizon=fold+.09*sin(st.y*2.8-time*.9)+.03*light.x;
   float refraction=bell((horizon-.52)*10.);
   float strip=bell((horizon-.66)*34.);
   float sheen=.048+.88*rim+.62*refraction+.57*strip+.20*bell((horizon-.92)*8.);
   float opacity=.55+.32*rim+.12*refraction;
   vec3 tint=vec3(.94,.96,1.)*min(sheen,1.);
   wash=mix(wash,vec4(tint*opacity,opacity),photo);
 }
 if(glyph<.001){color=mix(paper,wash,reveal);return;}

 // A precomputed inflated surface with ridges that gather at the seam.
 vec2 loc=letterUv*region.zw+region.xy;
 vec3 shape=texture(relief,loc).rgb;
 vec2 n=(shape.rg-128./255.)*2.;
 float h=shape.b;
 vec2 coord=loc*vec2(1.,region.z/region.w/aspect);
 vec2 tangent=vec2(-n.y,n.x)/max(length(n),.35);
 float gather=1.-smoothstep(.27,.86,h);
 float seam=bell((h-.22)*16.);
 vec2 grainUV=coord*58.;
 float crimp=sin(dot(grainUV,vec2(2.3,3.7))+noise(grainUV*.54)*7.+h*3.);
 float folds=noise(grainUV*.82)*.7+.35*crimp+noise(grainUV*1.88)*.34;
 vec2 facets=vec2(noise(grainUV*.22),noise(grainUV*.22+15.));
 n+=tangent*folds*(.026+.26*gather)+facets*(.117+.105*gather);
 n+=n*(seam*.17+folds*gather*.12);
 n+=vec2(.036*sin(15.*coord.y+coord.x*7.+time*.43),.051*sin(coord.x*13.-coord.y*7.-time*.24));
 vec3 normal=normalize(vec3(n,sqrt(max(.085,1.-dot(n,n)))));
 vec3 r=reflect(vec3(0.,0.,-1.),normal);
 // Long softboxes and narrow specular strips in a moving studio environment.
 vec2 tilt=light*vec2(.46,.34);
 float u=r.x+.27*r.z-.22*r.y+tilt.x;
 float y=r.y+.18*r.x+.09*r.z+tilt.y;
 float sweep=sin(coord.x*9.-time*.76+tilt.x)*.115;
 float horizon=y+.18*sin(u*3.+time*.2)+sweep;
 float value=.235+.33*smoothstep(-.24,.18,horizon);
 value+=.44*bell((horizon-.39)*4.8)+.36*bell((horizon+.58)*5.);
 value-=.17*bell((horizon+.11)*11.)+.24*bell((u+.55)*6.);
 value+=.52*bell((u-.29)*6.6)+.27*bell((u+.68)*20.);
 value+=.32*bell((horizon+.77)*19.)+.22*bell((u-.16)*29.);
 value+=.075*seam+.04*(hash(floor(letterUv/texel))-.5);
 float tone=clamp(value,.14,1.);
 vec3 silver=mix(vec3(.125,.125,.158),vec3(.995,.997,1.),(tone-.14)/.86);
 silver+=vec3(.0,.008,.035)*bell((tone-.49)*3.6);
 color=mix(paper,mix(wash,vec4(silver,1.),glyph),reveal);
}`;
  // A projected velocity field gives the ink coherent flow after a fast stroke.
  const DIVERGENCE = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D velocity;
uniform vec2 cell;
out vec4 color;
void main(){
 vec2 l=(texture(velocity,uv-vec2(cell.x,0.)).rg-128./255.)*2.;
 vec2 r=(texture(velocity,uv+vec2(cell.x,0.)).rg-128./255.)*2.;
 vec2 b=(texture(velocity,uv-vec2(0.,cell.y)).rg-128./255.)*2.;
 vec2 t=(texture(velocity,uv+vec2(0.,cell.y)).rg-128./255.)*2.;
 float divergence=(r.x-l.x+t.y-b.y)*.5;
 color=vec4(clamp(128./255.+divergence*.45,0.,1.),0.,0.,1.);
}`;
  const PRESSURE = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D previous,divergence;
uniform vec2 cell;
out vec4 color;
void main(){
 float l=texture(previous,uv-vec2(cell.x,0.)).r-128./255.;
 float r=texture(previous,uv+vec2(cell.x,0.)).r-128./255.;
 float b=texture(previous,uv-vec2(0.,cell.y)).r-128./255.;
 float t=texture(previous,uv+vec2(0.,cell.y)).r-128./255.;
 float d=texture(divergence,uv).r-128./255.;
 color=vec4(clamp(128./255.+(l+r+b+t-d)*.25,0.,1.),0.,0.,1.);
}`;
  const PROJECT = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D velocity,pressure;
uniform vec2 cell;
out vec4 color;
void main(){
 float l=texture(pressure,uv-vec2(cell.x,0.)).r;
 float r=texture(pressure,uv+vec2(cell.x,0.)).r;
 float b=texture(pressure,uv-vec2(0.,cell.y)).r;
 float t=texture(pressure,uv+vec2(0.,cell.y)).r;
 vec2 v=(texture(velocity,uv).rg-128./255.)*2.;
 v-=vec2(r-l,t-b)*(.5/.45);
 color=vec4(clamp(v,vec2(-.98),vec2(.98))*.5+128./255.,texture(velocity,uv).b,1.);
}`;
  function compile(gl,type,source){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)||'Shader failed');
    return shader;
  }
  function program(gl,fragment,names){
    const v=compile(gl,gl.VERTEX_SHADER,VERTEX),f=compile(gl,gl.FRAGMENT_SHADER,fragment);
    const p=gl.createProgram();gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);
    gl.deleteShader(v);gl.deleteShader(f);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'Program failed');
    return {p,u:Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(p,name)]))};
  }
  function texture(gl,width=1,height=1){
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    return t;
  }
  function target(gl,w,h){
    const t=texture(gl,w,h),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Fluid target incomplete');
    gl.viewport(0,0,w,h);gl.clearColor(128/255,128/255,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
    return {t,f};
  }
  // Inflate the exact typeset mask. Solving Poisson's equation inside the
  // strokes gives continuous curvature even at joins, counters and tight gaps.
  // Work only within a compact copy of the title, once per layout.
  function inflate(mask, bounds) {
    const {width:W, height:H} = mask;
    const [x0,y0,x1,y1] = bounds || [0,0,1,1];
    const scale = Math.min(1, 640 / ((x1-x0)*W), 384 / ((y1-y0)*H));
    const w=Math.ceil((x1-x0)*W*scale)+4, h=Math.ceil((y1-y0)*H*scale)+4;
    const copy=document.createElement('canvas');
    copy.width=w; copy.height=h;
    const c=copy.getContext('2d',{willReadFrequently:true});
    c.drawImage(mask,2-x0*W*scale,2-y0*H*scale,W*scale,H*scale);
    const alpha=c.getImageData(0,0,w,h).data;
    const field=new Float32Array(w*h), inside=new Int32Array(w*h);
    let n=0;
    for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
      const i=y*w+x;
      if(alpha[4*i+3]>110) inside[n++]=i;
    }
    // Over-relaxed sweeps. The outside of every glyph is held at zero.
    for(let pass=0;pass<38;pass++) {
      for(let j=0;j<n;j++) {
        const i=inside[j];
        const mean=(field[i-1]+field[i+1]+field[i-w]+field[i+w]+2)*.25;
        field[i]+=(mean-field[i])*1.76;
      }
    }
    const pixels=new Uint8Array(w*h*4);
    let peak=1;
    for(let j=0;j<n;j++){
      const i=inside[j];
      field[i]=Math.sqrt(Math.max(0,field[i]));
      peak=Math.max(peak,field[i]);
    }
    // The smoothed gradient becomes a normal. Preserve the full-resolution
    // silhouette separately so the metal and the resting text always align.
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x, k=((h-1-y)*w+x)*4;
      const dx=(field[i-1]-field[i+1])*.25+
        (field[i-1-w]+field[i-1+w]-field[i+1-w]-field[i+1+w])*.125;
      const dy=(field[i+w]-field[i-w])*.25+
        (field[i+w-1]+field[i+w+1]-field[i-w-1]-field[i-w+1])*.125;
      const s=127/Math.hypot(dx,dy,1);
      pixels[k]=Math.round(128+s*dx);
      pixels[k+1]=Math.round(128+s*dy);
      pixels[k+2]=Math.round(255*field[i]/peak);
      pixels[k+3]=255;
    }
    return {w,h,pixels,region:[(2-x0*W*scale)/w,1-(2+(1-y0)*H*scale)/h,W*scale/w,H*scale/h]};
  }


  function create(sourceCanvas){
    if(!sourceCanvas||!('WebGL2RenderingContext' in window))return null;
    const canvas=document.createElement('canvas');canvas.className='hero-ink-layer';
    canvas.setAttribute('aria-hidden','true');sourceCanvas.parentElement.append(canvas);
    const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    if(!gl){canvas.remove();return null;}
    let flow,divergenceProgram,pressureProgram,projectProgram,composite,glyph,relief,region,lastBounds;
    let fields=[],pressureFields=[],divergenceField=null,size=[1,1],ready=false,lost=false,last=null,lastPointer=null,wasActive=false,checkFrame=true;
    let quietSeconds=0, drawnX=0, drawnY=0;
    function initialize(){
      flow=program(gl,FLOW,['previous','pointer','previousPointer','motion','aspect','delta','inject','time','radius']);
      divergenceProgram=program(gl,DIVERGENCE,['velocity','cell']);
      pressureProgram=program(gl,PRESSURE,['previous','divergence','cell']);
      projectProgram=program(gl,PROJECT,['velocity','pressure','cell']);
      composite=program(gl,COMPOSITE,['mask','relief','fluid','texel','offset','light','time','radius','region','photoAxis']);
      glyph=texture(gl);relief=texture(gl);ready=true;
    }
    function resize(maskCanvas,bounds){
      if(!ready||lost)return;
      last=maskCanvas;lastBounds=bounds;checkFrame=true;quietSeconds=0;
      canvas.width=maskCanvas.width;canvas.height=maskCanvas.height;
      const surface=inflate(maskCanvas,bounds);
      region=surface.region;
      gl.bindTexture(gl.TEXTURE_2D,glyph);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,maskCanvas);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      gl.bindTexture(gl.TEXTURE_2D,relief);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,surface.w,surface.h,0,gl.RGBA,gl.UNSIGNED_BYTE,surface.pixels);
      for(const field of [...fields,...pressureFields,divergenceField].filter(Boolean)){
        gl.deleteTexture(field.t);gl.deleteFramebuffer(field.f);
      }
      const scale=Math.min(.55,320/Math.max(canvas.width,canvas.height));
      const w=Math.max(84,Math.round(canvas.width*scale));
      const h=Math.max(84,Math.round(canvas.height*scale));
      size=[w,h];fields=[target(gl,w,h),target(gl,w,h)];
      pressureFields=[target(gl,w,h),target(gl,w,h)];
      divergenceField=target(gl,w,h);lastPointer=null;
    }
    try{initialize();}catch(_){canvas.remove();return null;}
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault();lost=true;canvas.style.visibility='hidden';sourceCanvas.style.visibility='visible';
    });
    canvas.addEventListener('webglcontextrestored',()=>{
      try{initialize();lost=false;if(last)resize(last,lastBounds);}catch(_){ready=false;}
    });
    return {
      resize,
      render({width,height,x:letterX=0,y:letterY=0,pointerX,pointerY,trailX=pointerX,trailY=pointerY,
              impulseX,impulseY,energy=0,active=false,time=0,dt=.016,sweep=null,photoAxis=[0,0,0],strokeStart=null}){
        if(!ready||lost||!fields.length)return false;
        const x=sweep?sweep.x:(pointerX+1)*.5,y=sweep?1-sweep.y:(1-pointerY)*.5;
        const mode=sweep?'sweep':active?'pointer':false;
        const fresh=mode!==wasActive||!lastPointer;
        const prior=strokeStart || (fresh ? [x,y] : lastPointer);
        const aspect=width/height;
        const dx=(x-prior[0])*aspect,dy=y-prior[1];
        const moved=Math.hypot(dx,dy);
        const speed=Math.min(1,moved/(dt*1.05));
        const radius=Math.min(1,aspect)*(sweep ? .073 : width<701 ? .097 : .074);
        // A stationary cursor must not add a dot when the idle pass finishes.
        const paint=active && (strokeStart || (wasActive!=='sweep' && (fresh || moved>.00015)));
        const inject=sweep ? sweep.strength*Math.min(1,dt*36) : (paint ?
          Math.min(1.23,.37+speed*.64+Math.min(.14,energy*.08)):0);
        const gain=Math.min(.74/Math.max(.0001,moved),.82/dt);
        lastPointer=[x,y]; wasActive=mode;
        // Once every drop has dissipated and the springs have settled, leave
        // the last canvas frame on screen until there is something to update.
        quietSeconds=inject>0 ? 0 : quietSeconds+Math.min(.05,dt);
        if(!checkFrame && quietSeconds>2.8 &&
           Math.abs(letterX-drawnX)+Math.abs(letterY-drawnY)<.01)return true;
        drawnX=letterX; drawnY=letterY;
        gl.bindFramebuffer(gl.FRAMEBUFFER,fields[1].f);gl.viewport(0,0,...size);
        gl.useProgram(flow.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fields[0].t);
        gl.uniform1i(flow.u.previous,0);gl.uniform2f(flow.u.pointer,x,y);
        gl.uniform2f(flow.u.previousPointer,...prior);
        gl.uniform2f(flow.u.motion,dx*gain+impulseX*.24,dy*gain-impulseY*.24);
        gl.uniform1f(flow.u.radius,radius);
        gl.uniform1f(flow.u.aspect,width/height);gl.uniform1f(flow.u.delta,Math.max(.008,Math.min(.05,dt)));
        gl.uniform1f(flow.u.inject,inject);gl.uniform1f(flow.u.time,time);
        gl.drawArrays(gl.TRIANGLES,0,3);fields.reverse();
        const cell=[1/size[0],1/size[1]];
        gl.bindFramebuffer(gl.FRAMEBUFFER,divergenceField.f);
        gl.useProgram(divergenceProgram.p);gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D,fields[0].t);
        gl.uniform1i(divergenceProgram.u.velocity,0);
        gl.uniform2f(divergenceProgram.u.cell,...cell);
        gl.drawArrays(gl.TRIANGLES,0,3);
        // Reset pressure each frame; only the dye should retain a long trail.
        gl.bindFramebuffer(gl.FRAMEBUFFER,pressureFields[0].f);
        gl.clearColor(128/255,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(pressureProgram.p);
        gl.uniform2f(pressureProgram.u.cell,...cell);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D,divergenceField.t);
        gl.uniform1i(pressureProgram.u.divergence,1);
        for(let i=0;i<(width<700?6:11);i++){
          gl.bindFramebuffer(gl.FRAMEBUFFER,pressureFields[1].f);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D,pressureFields[0].t);
          gl.uniform1i(pressureProgram.u.previous,0);
          gl.drawArrays(gl.TRIANGLES,0,3);
          pressureFields.reverse();
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER,fields[1].f);
        gl.useProgram(projectProgram.p);gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D,fields[0].t);
        gl.uniform1i(projectProgram.u.velocity,0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D,pressureFields[0].t);
        gl.uniform1i(projectProgram.u.pressure,1);
        gl.uniform2f(projectProgram.u.cell,...cell);
        gl.drawArrays(gl.TRIANGLES,0,3);fields.reverse();
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);
        gl.useProgram(composite.p);
        for(const [index,t,name] of [[0,glyph,'mask'],[1,relief,'relief'],[2,fields[0].t,'fluid']]){
          gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(composite.u[name],index);
        }
        gl.uniform2f(composite.u.texel,1/canvas.width,1/canvas.height);
        gl.uniform2f(composite.u.offset,letterX/width,letterY/height);
        gl.uniform4fv(composite.u.region,region);
        gl.uniform3fv(composite.u.photoAxis,photoAxis);
        gl.uniform1f(composite.u.radius,radius);
        gl.uniform2f(composite.u.light,trailX+(sweep?sweep.light:0),-trailY);
        gl.uniform1f(composite.u.time,time);gl.drawArrays(gl.TRIANGLES,0,3);
        if(checkFrame){
          checkFrame=false;
          if(gl.getError()!==gl.NO_ERROR){ready=false;canvas.style.visibility='hidden';return false;}
        }
        canvas.style.visibility='visible';return true;
      }
    };
  }
  window.KBJInkRenderer={create};
})();
