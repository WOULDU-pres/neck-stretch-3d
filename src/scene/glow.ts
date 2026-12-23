import { Color, type Material, type MeshStandardMaterial } from 'three'

/**
 * 강조 부위 둘레의 피부를 부드럽게 물들인다. 처음 자세의 좌표로 부위를 고르므로 자세가 바뀌어도 따라간다.
 * kind: 0 목 옆, 1 목 뒤, 2 목 앞. side: 인형 몸 기준 왼쪽 1, 오른쪽 -1.
 */
export function skinGlow(source: Material, color: Color, neckY: number) {
  const uniforms = { uGlow: { value: 0 }, uKind: { value: 0 }, uSide: { value: 1 }, uTint: { value: color }, uNeck: { value: neckY } }
  const material = source.clone() as MeshStandardMaterial
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vRest;
        uniform float uGlow, uKind, uSide, uNeck;
        uniform vec3 uTint;
        float skinMask() {
          vec3 p = vec3(vRest.x * uSide, vRest.y - uNeck, vRest.z + 0.01);
          vec2 d = p.xz / max(length(p.xz), 0.001);
          if (uKind < 0.5) return smoothstep(0.35, 0.92, d.x) * smoothstep(-0.05, 0.0, p.y) * (1.0 - smoothstep(0.06, 0.125, p.y));
          if (uKind < 1.5) return smoothstep(0.3, 0.9, dot(d, normalize(vec2(0.62, -0.78)))) * smoothstep(-0.05, 0.0, p.y) * (1.0 - smoothstep(0.08, 0.145, p.y));
          return smoothstep(0.35, 0.95, d.y) * smoothstep(-0.03, 0.015, p.y) * (1.0 - smoothstep(0.045, 0.075, p.y));
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float tint = skinMask() * uGlow;
        diffuseColor.rgb = mix(diffuseColor.rgb, uTint, tint * 0.88);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += uTint * tint * 0.22;`)
  }
  material.customProgramCacheKey = () => 'skin-glow'
  return { material, uniforms }
}
