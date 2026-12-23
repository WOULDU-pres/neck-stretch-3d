export type Side = 'L' | 'R'
export type StretchId = 'side_bend' | 'diagonal_nod' | 'chin_tuck'
export type FocusId = 'side' | 'back' | 'forward'
export type MuscleId =
  | 'trapezius' | 'levator_scapulae' | 'sternocleidomastoid' | 'splenius_capitis'
  | 'semispinalis_capitis' | 'scalenes' | 'rhomboids' | 'supraspinatus'
  | 'infraspinatus' | 'deltoid' | 'pectoralis_major'
export interface Stretch {
  id: StretchId; ko: string; summary: string
  steps: string[]; caution: string
  holdSeconds: number; reps: number
  /** 좌우가 있는 동작인지 */
  sided: boolean
  targets: MuscleId[]
  sources: { title: string; url: string }[]
}
