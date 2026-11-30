import type { ReactNode } from 'react';
import { solarizedPalette } from '../tokens/md3';
import type { MeshCanvasHost } from './accordeon-shaders';

export type GalaxyGlContext = WebGLRenderingContext;
export type GalaxyVec3 = readonly [number, number, number];
export type GalaxyCanvasHost = Omit<MeshCanvasHost, 'getAttribute'>;
export type GalaxyForceMode = 'repel' | 'attract';

export interface GalaxyProps {
  readonly id?: string;
  readonly focal?: readonly [number, number];
  readonly rotation?: readonly [number, number];
  readonly starSpeed?: number;
  readonly density?: number;
  readonly hueShift?: number;
  readonly disableAnimation?: boolean;
  readonly speed?: number;
  readonly mouseInteraction?: boolean;
  readonly glowIntensity?: number;
  readonly saturation?: number;
  readonly mouseRepulsion?: boolean;
  readonly repulsionMode?: GalaxyForceMode;
  readonly repulsionStrength?: number;
  readonly twinkleIntensity?: number;
  readonly rotationSpeed?: number;
  readonly autoCenterRepulsion?: number;
  readonly transparent?: boolean;
  readonly spikeCount?: number;
  readonly spikeAngle?: number;
  readonly forceFallback?: boolean;
  readonly ariaLabel?: string;
  readonly locale?: string;
  readonly className?: string;
  readonly dataTestId?: string;
  readonly children?: ReactNode;
}

export interface GalaxyConfig {
  readonly focalX: number;
  readonly focalY: number;
  readonly rotX: number;
  readonly rotY: number;
  readonly starSpeed: number;
  readonly density: number;
  readonly hueShift: number;
  readonly disableAnimation: boolean;
  readonly speed: number;
  readonly mouseInteraction: boolean;
  readonly glowIntensity: number;
  readonly saturation: number;
  readonly mouseRepulsion: boolean;
  readonly repulsionMode: GalaxyForceMode;
  readonly repulsionStrength: number;
  readonly twinkleIntensity: number;
  readonly rotationSpeed: number;
  readonly autoCenterRepulsion: number;
  readonly transparent: boolean;
  readonly spikeCount: number;
  readonly spikeAngleRad: number;
}

export interface GalaxyPalette {
  readonly bg: GalaxyVec3;
  readonly surface: GalaxyVec3;
  readonly starRed: GalaxyVec3;
  readonly starYellow: GalaxyVec3;
  readonly starBlue: GalaxyVec3;
  readonly starWhite: GalaxyVec3;
}

const parseByte = (hex: string, idx: number): number =>
  Math.round((Number.parseInt(hex.slice(idx, idx + 2), 16) / 255) * 1000) /
  1000;
const parseUncheckedHex = (hex: string): GalaxyVec3 => [
  parseByte(hex, 1),
  parseByte(hex, 3),
  parseByte(hex, 5),
];
const hexToVec3 = (raw: string): GalaxyVec3 | null =>
  /^#[0-9a-fA-F]{6}$/.test(raw.trim()) ? parseUncheckedHex(raw.trim()) : null;

export const DEFAULT_GALAXY_PALETTE: GalaxyPalette = {
  bg: parseUncheckedHex(solarizedPalette.base03),
  surface: parseUncheckedHex(solarizedPalette.base02),
  starRed: parseUncheckedHex(solarizedPalette.red),
  starYellow: parseUncheckedHex(solarizedPalette.yellow),
  starBlue: parseUncheckedHex(solarizedPalette.blue),
  starWhite: parseUncheckedHex(solarizedPalette.base3),
} as const;

const pickToken = (
  readVar: ((k: string) => string) | undefined,
  token: string,
  fb: GalaxyVec3
): GalaxyVec3 => (readVar ? (hexToVec3(readVar(token)) ?? fb) : fb);

const resolveGalaxyPalette = (
  readVar?: (token: string) => string
): GalaxyPalette => ({
  bg: pickToken(readVar, '--theme-background', DEFAULT_GALAXY_PALETTE.bg),
  surface: pickToken(
    readVar,
    '--theme-surface',
    DEFAULT_GALAXY_PALETTE.surface
  ),
  starRed: pickToken(readVar, '--colors-red', DEFAULT_GALAXY_PALETTE.starRed),
  starYellow: pickToken(
    readVar,
    '--colors-yellow',
    DEFAULT_GALAXY_PALETTE.starYellow
  ),
  starBlue: pickToken(
    readVar,
    '--colors-blue',
    DEFAULT_GALAXY_PALETTE.starBlue
  ),
  starWhite: pickToken(
    readVar,
    '--colors-base3',
    DEFAULT_GALAXY_PALETTE.starWhite
  ),
});

const degToRad = (deg: number): number => (deg * Math.PI) / 180;
const num = (v: number | undefined, fb: number): number => v ?? fb;
const flag = (v: boolean | undefined, fb: boolean): boolean => v ?? fb;
const pairAt = (
  pair: readonly [number, number] | undefined,
  idx: 0 | 1,
  fb: number
): number => (pair ? pair[idx] : fb);

const forceMode = (v?: GalaxyForceMode): GalaxyForceMode =>
  v === 'attract' ? 'attract' : 'repel';

function resolveGalaxyConfig(p: GalaxyProps): GalaxyConfig {
  return {
    focalX: pairAt(p.focal, 0, 0.5),
    focalY: pairAt(p.focal, 1, 0.5),
    rotX: pairAt(p.rotation, 0, 1),
    rotY: pairAt(p.rotation, 1, 0),
    starSpeed: num(p.starSpeed, 0.5),
    density: Math.max(0.1, num(p.density, 1)),
    hueShift: num(p.hueShift, 0),
    disableAnimation: Boolean(p.disableAnimation),
    speed: num(p.speed, 1),
    mouseInteraction: flag(p.mouseInteraction, true),
    glowIntensity: Math.max(0, num(p.glowIntensity, 0.35)),
    saturation: Math.max(0, num(p.saturation, 1)),
    mouseRepulsion: flag(p.mouseRepulsion, true),
    repulsionMode: forceMode(p.repulsionMode),
    repulsionStrength: Math.max(0, num(p.repulsionStrength, 2)),
    twinkleIntensity: Math.max(0, num(p.twinkleIntensity, 0.3)),
    rotationSpeed: num(p.rotationSpeed, 0.1),
    autoCenterRepulsion: Math.max(0, num(p.autoCenterRepulsion, 0)),
    transparent: Boolean(p.transparent),
    spikeCount: Math.max(0, Math.round(num(p.spikeCount, 4))),
    spikeAngleRad: degToRad(num(p.spikeAngle, 0)),
  };
}

const isGalaxyWebGLSupported = (): boolean =>
  typeof globalThis.window !== 'undefined' &&
  Boolean(globalThis.window.WebGLRenderingContext);

const getDeviceScale = (): number =>
  typeof globalThis.window === 'undefined'
    ? 0.75
    : Math.min(globalThis.window.devicePixelRatio || 1, 1) * 0.75;

const resolveAxis = (
  override: number | undefined,
  client: number | undefined,
  fb: number
): number => override ?? (client || fb);

function measureGalaxyCanvas(
  canvas: GalaxyCanvasHost,
  size?: readonly [number, number]
) {
  const w = resolveAxis(size?.[0], canvas.clientWidth, 640);
  const h = resolveAxis(size?.[1], canvas.clientHeight, 360);
  const dpr = getDeviceScale();
  return {
    pw: Math.max(1, Math.round(w * dpr)),
    ph: Math.max(1, Math.round(h * dpr)),
    aspect: w / Math.max(1, h),
  };
}

export const GALAXY_SHADERS = {
  vertex: `precision highp float;attribute vec2 position;varying vec2 vUv;void main(){vUv=position*0.5+0.5;gl_Position=vec4(position,0.0,1.0);}`,
  fragment: [
    'precision highp float;',
    'const float NUM_LAYER=3.0,PERIOD=3.0;',
    'uniform float uTime,uStarSpeed,uDensity,uHueShift,uSpeed,uGlowIntensity,uSaturation,uMouseRepulsion,uRepulsionDir,uTwinkleIntensity,uRotationSpeed,uRepulsionStrength,uMouseActiveFactor,uAutoCenterRepulsion,uTransparent,uSpikeCount,uSpikeAngle;',
    'uniform vec3 uResolution,uBgColor,uSurfaceColor,uStarRed,uStarYellow,uStarBlue,uStarWhite;uniform vec2 uFocal,uRotation,uMouse;varying vec2 vUv;',
    'float Hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float tri(float x){return abs(fract(x)*2.0-1.0);}',
    'float tris(float x){float t=fract(x);return 1.0-smoothstep(0.0,1.0,abs(2.0*t-1.0));}',
    'float trisn(float x){return 2.0*tris(x)-1.0;}',
    'vec3 rgb2hsv(vec3 c){vec4 K=vec4(0.0,-1.0/3.0,2.0/3.0,-1.0),p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)),q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.0*d+1e-6)),d/(q.x+1e-6),q.x);}',
    'vec3 hsv2rgb(vec3 c){vec4 K=vec4(1.0,2.0/3.0,1.0/3.0,3.0);vec3 p=abs(fract(c.xxx+K.xyz)*6.0-K.www);return c.z*mix(K.xxx,clamp(p-K.xxx,0.0,1.0),c.y);}',
    'vec3 KelvinColor(vec2 si,float isLight){float k=Hash21(si+vec2(11.73,29.17));vec3 kelvin=mix(mix(uStarRed,uStarYellow,smoothstep(0.08,0.46,k)),uStarBlue,smoothstep(0.54,0.92,k));vec3 lifted=mix(kelvin,uStarWhite,mix(0.28,0.0,isLight));vec3 satRgb=mix(vec3(dot(lifted,vec3(0.299,0.587,0.114))),lifted,uSaturation);if(abs(uHueShift)>0.01){vec3 h=rgb2hsv(clamp(satRgb,0.0,1.0));h.x=fract(h.x+uHueShift/360.0);return hsv2rgb(h);}return clamp(satRgb,0.0,1.0);}',
    'float StarCore(float d){return ((0.048*uGlowIntensity)/max(d,0.003))*smoothstep(0.75,0.14,d);}',
    'float StarSpikes(vec2 q,float flare,vec4 sc){if(flare<=0.001)return 0.0;float r2=dot(q,q);if(r2>=0.7225)return 0.0;float r=sqrt(r2);vec2 rq=vec2(sc.x*q.x+sc.y*q.y,-sc.y*q.x+sc.x*q.y);float dTheta=abs(mod(atan(rq.y,rq.x)+sc.w+6.2831853,sc.z)-sc.w);if(dTheta>=1.45)return 0.0;float dPerp=r*sin(dTheta),dPara=r*cos(dTheta);float tip=smoothstep(0.0,0.2,dPara/max(r,1e-4));return (0.011/(dPerp+0.0085))*exp(-dPara*4.0)*tip*smoothstep(0.85,0.08,r)*flare*uGlowIntensity*2.4;}',
    'void main(){vec2 focalPx=uFocal*uResolution.xy,sPixel=(vUv*uResolution.xy-focalPx)/uResolution.y,repCenter=vec2(0.0),panOff=vec2(0.0);float isLight=step(0.5,dot(uBgColor,vec3(0.299,0.587,0.114))),repK=0.0,coreMask=1.0;',
    'if(uAutoCenterRepulsion>0.0){repK=uRepulsionDir*0.05*uAutoCenterRepulsion;}else if(uMouseRepulsion>0.5){repCenter=(uMouse*uResolution.xy-focalPx)/uResolution.y;repK=uRepulsionDir*0.05*uRepulsionStrength*uMouseActiveFactor;}else{panOff=(uMouse-vec2(0.5))*0.1*uMouseActiveFactor;}',
    'vec2 wPixel=sPixel+panOff,wLookup=wPixel;bool hasRep=abs(repK)>1e-6;if(hasRep){vec2 d=sPixel-repCenter;float r=length(d),wMag=r+repK/(r+0.1);vec2 dir=r>1e-5?d/r:vec2(1.0,0.0);wPixel=repCenter+dir*max(0.0,wMag);coreMask=smoothstep(-0.04,0.02,wMag);if(repK>0.0){float rc=max(r,max(0.0,sqrt(repK)-0.1));wLookup=repCenter+dir*(rc+repK/(rc+0.1));}else{wLookup=wPixel;}}',
    'float aa=uTime*uRotationSpeed,sector=6.2831853/max(1.0,floor(uSpikeCount+0.5));vec4 spCfg=vec4(cos(uSpikeAngle),sin(uSpikeAngle),sector,0.5*sector);vec2 ru=length(uRotation)>1e-5?normalize(uRotation):vec2(1.0,0.0);mat2 totRot=mat2(ru.x,-ru.y,ru.y,ru.x)*mat2(cos(aa),-sin(aa),sin(aa),cos(aa)),invRot=mat2(totRot[0][0],totRot[1][0],totRot[0][1],totRot[1][1]);',
    'vec3 starAccum=vec3(0.0);float weightAccum=0.0;bool hasSpikes=uSpikeCount>=0.5;',
    'for(float i=0.0;i<1.0;i+=1.0/NUM_LAYER){float depth=fract(i+uStarSpeed*uSpeed),scale=mix(17.0*uDensity,0.7*uDensity,depth),fade=depth*smoothstep(1.0,0.88,depth);vec2 shift=vec2(i*453.32),uvCore=(totRot*wPixel)*scale+shift,gvCore=fract(uvCore)-0.5,idCore=floor(uvCore);',
    'for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){vec2 off=vec2(float(x),float(y)),si=idCore+off;float seed=Hash21(si),size=fract(seed*345.32);vec2 pad=vec2(tris(seed*34.0+uTime*uSpeed*0.1),tris(seed*38.0+uTime*uSpeed*0.0333))-0.5,dUv=gvCore-off-pad;float d2=dot(dUv,dUv);if(d2<0.7225){float w=d2<0.5625?StarCore(sqrt(d2))*coreMask:0.0;if(hasSpikes&&!hasRep&&size>0.74){float fl=smoothstep(0.74,0.98,size)*(0.68+0.32*tri(uStarSpeed/(PERIOD*seed+1.0)+seed));w+=StarSpikes(invRot*dUv,fl,spCfg);}if(w>0.0005){float tw=w*mix(1.0,trisn(uTime*uSpeed+seed*6.2831)*0.5+1.0,uTwinkleIntensity)*size*fade;starAccum+=tw*KelvinColor(si,isLight);weightAccum+=tw;}}}}',
    'if(hasSpikes&&hasRep){vec2 idSp=floor((totRot*wLookup)*scale+shift);for(int sy=-1;sy<=1;sy++){for(int sx=-1;sx<=1;sx++){vec2 si=idSp+vec2(float(sx),float(sy));float seed=Hash21(si),size=fract(seed*345.32);if(size>0.74){float flare=smoothstep(0.74,0.98,size)*(0.68+0.32*tri(uStarSpeed/(PERIOD*seed+1.0)+seed)),spVal=0.0;vec2 pad=vec2(tris(seed*34.0+uTime*uSpeed*0.1),tris(seed*38.0+uTime*uSpeed*0.0333))-0.5,wStar=invRot*((si+vec2(0.5)+pad-shift)/scale);',
    'vec2 dw=wStar-repCenter;float wm=length(dw),disc=(wm+0.1)*(wm+0.1)-4.0*repK;if(disc>=0.0){vec2 wDir=wm>1e-5?dw/wm:vec2(1.0,0.0);float rd=sqrt(disc),rp=0.5*(wm-0.1+rd),rm=0.5*(wm-0.1-rd);if(rp>=0.0){spVal+=StarSpikes((sPixel-(repCenter+wDir*rp))*scale,flare,spCfg);}if(rm>=0.0&&rd>1e-4){spVal+=StarSpikes((sPixel-(repCenter+wDir*rm))*scale,flare*0.6,spCfg);}}',
    'if(spVal>0.0005){float sw=spVal*mix(1.0,trisn(uTime*uSpeed+seed*6.2831)*0.5+1.0,uTwinkleIntensity)*size*fade;starAccum+=sw*KelvinColor(si,isLight);weightAccum+=sw;}}}}}}',
    'float vig=smoothstep(0.0,0.95,length(sPixel));vec3 sky=mix(mix(mix(uBgColor,uSurfaceColor,0.52),uBgColor,vig),mix(uBgColor,mix(uBgColor,uSurfaceColor,0.72),vig),isLight);',
    'vec3 avgStar=starAccum/max(weightAccum,1e-4),darkStar=mix(avgStar,uStarWhite,smoothstep(0.75,2.4,weightAccum)*0.55);',
    'vec3 darkOut=mix(mix(sky,min(uStarWhite,sky+starAccum*1.15),clamp(1.0-exp(-weightAccum*1.35),0.0,1.0)),uStarWhite,smoothstep(1.3,3.2,weightAccum)*0.45);',
    'vec3 lightOut=mix(sky,mix(avgStar,uSurfaceColor*0.18+avgStar*0.82,smoothstep(1.2,2.8,weightAccum)*0.22),clamp(1.0-exp(-weightAccum*1.85),0.0,1.0));',
    'if(uTransparent>0.5){float a=clamp(1.0-exp(-weightAccum*1.6),0.0,1.0);gl_FragColor=vec4(mix(darkStar,avgStar,isLight)*a,a);}else{gl_FragColor=vec4(clamp(mix(darkOut,lightOut,isLight),0.0,1.0),1.0);}}',
  ].join('\n'),
} as const;

export const galaxyShaders = {
  DEFAULT_GALAXY_PALETTE,
  GALAXY_SHADERS,
  resolveGalaxyPalette,
  resolveGalaxyConfig,
  isGalaxyWebGLSupported,
  measureGalaxyCanvas,
} as const;
