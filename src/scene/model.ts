import { Vector3 } from 'three'
import type { Side, StretchId } from '../types'

export const MODEL_URL = `${import.meta.env.BASE_URL}models/coach.glb`

export const clipName = (id: StretchId, side: Side | null) => (side ? `${id}_${side}` : id)

export const zoneName = (id: StretchId, side: Side | null) =>
  id === 'side_bend' ? `zone_neck_side_${side}` : id === 'diagonal_nod' ? `zone_neck_back_${side}` : 'zone_neck_deep'

/** 인형의 목 위치. 인형이 매 프레임 갱신하고 카메라와 이름표가 읽는다. */
export const neck = new Vector3(0, 1.07, 0)
export const restNeck = new Vector3(0, 1.07, 0)

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
