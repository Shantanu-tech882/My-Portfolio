import * as T from 'three'
import panorama from '../assets/valley.webp'
import { random } from './world'
import { xyz } from './kit'

// Three tileable noise channels, each with a different spatial frequency.
export function grains() {
  const n = 256,
    rng = random(1743),
    data = new Uint8Array(n * n * 4)
  for (let k = 0; k < 3; k++) {
    const size = [16, 64, 256][k],
      g = Float32Array.from({ length: size * size }, rng)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x * size) / n,
          v = (y * size) / n,
          i = Math.floor(u),
          j = Math.floor(v)
        let a = u - i,
          b = v - j
        a = a * a * (3 - 2 * a)
        b = b * b * (3 - 2 * b)
        const q = (xx: number, yy: number) => g[(yy % size) * size + (xx % size)]
        data[(y * n + x) * 4 + k] =
          255 *
          ((1 - b) * ((1 - a) * q(i, j) + a * q(i + 1, j)) +
            b * ((1 - a) * q(i, j + 1) + a * q(i + 1, j + 1)))
        data[(y * n + x) * 4 + 3] = 255
      }
  }
  const tex = new T.DataTexture(data, n, n)
  tex.wrapT = tex.wrapS = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
export async function water(scene: T.Scene, noise: T.Texture, small: boolean) {
  const photo = await new T.TextureLoader().loadAsync(panorama)
  photo.colorSpace = T.SRGBColorSpace
  const night = { value: 0 },
    clock = { value: 0 }
  const sky = new T.Mesh(
    new T.BoxGeometry(2, 2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      side: T.BackSide,
      uniforms: { night, clock, photo: { value: photo }, noise: { value: noise } },
      vertexShader: `
   varying vec3 dir;
   void main(){
     dir=position;
     vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
     gl_Position=p.xyww;
   }`,
      fragmentShader: `
   uniform sampler2D photo, noise;
   uniform float night,clock;
   varying vec3 dir;
   void main(){
    vec3 d=normalize(dir);
    float theta=atan(d.x,-d.z);
    float x=1.-abs(fract(theta/3.14159265+.238)*2.-1.);
    float v=.715-2.045*d.y;
    float y=clamp(v,.008,.86)*.5;
    vec3 a=texture2D(photo,vec2(x,1.-y)).rgb;
    vec3 b=texture2D(photo,vec2(x,.5-y)).rgb;
    vec2 q=d.xz/(max(0.,d.y)+.28)*.16+clock*.001;
    float clouds=texture2D(noise,q).x*.74+texture2D(noise,q*1.87).y*.26;
    vec3 haze=mix(vec3(.45,.52,.49),vec3(.029,.068,.163),night);
    vec3 horizon=mix(mix(a,b,night),haze,smoothstep(.49,.774,v));
    vec3 upper=mix(vec3(.17,.33,.5)+vec3(.19,.16,.14)*clouds,vec3(.005,.016,.048),night);
    vec3 col=mix(horizon,upper,smoothstep(.32,.52,d.y));
    float w=max(0.,dot(d,normalize(vec3(-.59,.217,-.82))));
    col+=vec3(1.,.57,.18)*(.23*pow(w,23.)+.47*pow(w,191.)+2.*pow(w,1940.))*(1.-night);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -100
  scene.add(sky)
  const mirror = new T.PerspectiveCamera()
  const target = new T.WebGLRenderTarget(small ? 384 : 720, small ? 240 : 424, { depthBuffer: true })
  const plane = new T.PlaneGeometry(386, 238, 224, 132).rotateX(-Math.PI / 2)
  const project = new T.Matrix4()
  const ripple = { value: new T.Vector3(-100, -100, -100) }
  const water = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      uniforms: {
        night,
        clock,
        mirror: { value: target.texture },
        project: { value: project },
        noise: { value: noise },
        ripple,
      },
      vertexShader: `
   varying vec3 world;
   uniform float clock;
   varying vec4 uvRef;
   uniform mat4 project;
   void main(){
    world=position;
    float x=world.x,z=world.z;
    world.y=.054*sin(.85*x+.44*z+clock*1.75)+.035*sin(.53*z-.27*x-clock*1.15)+.014*cos(2.11*x+1.37*z+clock*2.4);
    uvRef=project*vec4(x,0.,z,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
      fragmentShader: `
   uniform float night,clock;
   uniform sampler2D mirror,noise;
   varying vec3 world;
   varying vec4 uvRef;
   uniform vec3 ripple;
   void main(){
     vec3 toEye=cameraPosition-world;
     float dist=length(toEye);
     vec3 V=normalize(toEye);
     float x=world.x,z=world.z,t=clock;
     vec2 a=texture2D(noise,world.xz*vec2(.016,.039)+vec2(t*.006,-t*.01)).rg-.5;
     vec2 b=texture2D(noise,world.zx*vec2(.038,.017)+vec2(-t*.008,-t*.003)).rg-.5;
     vec2 extra=texture2D(noise,world.zx*.074+t*.013).rg-.5;
     float f=cos(.85*x+.44*z+t*1.75);
     vec2 grad=(a+b)*vec2(.08,.11)+extra*.044+.038*vec2(f,cos(.53*z-.27*x-t*1.15));
     float age=clock-ripple.z;
     float radius=length(world.xz-ripple.xy);
     float ring=radius-age*1.65;
     grad+=.12*sin(ring*22.)*exp(-ring*ring*5.-age)*normalize(world.xz-ripple.xy+vec2(.0001));
     grad*=1.-smoothstep(28.,110.,dist)*.72;
     vec3 N=normalize(vec3(grad.x,1.,grad.y));
     float fresnel=pow(1.-max(.0,dot(V,N)),3.);
     vec2 uv=uvRef.xy/uvRef.w*.5+.5;
     uv+=grad*vec2(.18,.49);
     vec3 reflected=texture2D(mirror,clamp(uv,.002,.998)).rgb;
     vec3 deep=mix(vec3(.018,.188,.167),vec3(.003,.021,.05),night);
     vec3 col=mix(deep,reflected*(.91+.1*fresnel),.24+.69*fresnel);
     vec3 sun=normalize(mix(vec3(-.59,.21,-.82),vec3(-.48,.33,-.91),night));
     vec3 R=reflect(-V,N);
     float glint=pow(max(0.,dot(R,sun)),275.);
     col+=mix(vec3(2.,1.12,.49),vec3(.25,.46,.85),night)*glint;
     col=mix(col,mix(vec3(.54,.59,.56),vec3(.027,.052,.11),night),smoothstep(65.,203.,dist)*.68);
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`,
    }),
  )
  scene.add(water)
  const aim = xyz(0, 0, 0),
    clip = [new T.Plane(xyz(0, 1, 0), 0.07)]
  function reflect(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    mirror.position.copy(camera.position)
    mirror.position.y *= -1
    camera.getWorldDirection(aim)
    aim.y *= -1
    mirror.up.set(0, -1, 0)
    mirror.lookAt(aim.add(mirror.position))
    mirror.updateMatrixWorld()
    project.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    water.visible = false
    renderer.setRenderTarget(target)
    renderer.clippingPlanes = clip
    // Draw only the landscape, vehicles and sky in the reflection.
    renderer.render(scene, mirror)
    renderer.clippingPlanes = []
    renderer.setRenderTarget(null)
    water.visible = true
  }
  return {
    reflect,
    clock,
    night,
    ripple,
    dispose: () => {
      target.dispose()
      photo.dispose()
    },
  }
}
