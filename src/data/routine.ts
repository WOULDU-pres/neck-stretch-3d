import type { FocusId, Side, StretchId } from '../types.ts'
import type { Block, Phase } from '../lib/engine.ts'
import { STRETCHES } from './stretches.ts'

export const FOCUSES: { id: FocusId; ko: string; note: string; order: StretchId[] }[] = [
  { id: 'side', ko: '목 옆', note: '옆으로 기울이는 동작부터', order: ['side_bend', 'diagonal_nod', 'chin_tuck'] },
  { id: 'back', ko: '목 뒤와 어깨 위', note: '비스듬히 숙이는 동작부터', order: ['diagonal_nod', 'side_bend', 'chin_tuck'] },
  { id: 'forward', ko: '앞으로 나온 목', note: '화면을 오래 봤다면 턱 당기기부터', order: ['chin_tuck', 'diagonal_nod', 'side_bend'] },
]

/** 반복 사이 휴식(초). 출처에 맞췄고, diagonal_nod는 출처에 초가 없어 앱에서 정했다. */
export const REST_SECONDS: Record<StretchId, number> = { side_bend: 15, diagonal_nod: 10, chin_tuck: 3 }

export const orderOf = (id: FocusId) =>
  FOCUSES.find((f) => f.id === id)!.order.map((s) => ({ ...STRETCHES[s], restSeconds: REST_SECONDS[s] }))

export const DISCLAIMER = '운동과 교육용 안내이며 의료 조언을 대신하지 않습니다.'
export const STOP = '통증, 저림, 어지러움이 있으면 바로 멈추세요.'

export const sideKo = (s: Side) => (s === 'R' ? '오른쪽' : '왼쪽')
const hand = (s: Side) => (s === 'R' ? '오른손' : '왼손')
const other = (s: Side): Side => (s === 'R' ? 'L' : 'R')

export const PHASE_KO: Record<Phase, string> = {
  ready: '준비', switch: '반대쪽 준비', next: '다음 동작', move: '자세로 가기', hold: '머물기', return: '돌아오기', rest: '잠깐 쉬기',
}

export const partOf = (b: Block) =>
  b.stretch === 'side_bend' ? `${sideKo(b.side!)} 목 옆`
    : b.stretch === 'diagonal_nod' ? `${sideKo(b.side!)} 목 뒤` : '목 앞 깊은 곳'

/** 산호색으로 물든 곳의 뜻. 턱 당기기는 늘리는 동작이 아니라서 따로 적는다. */
export const roleOf = (b: Block) => (b.stretch === 'chin_tuck' ? '힘을 쓰는 곳' : '늘어나는 곳')

/** 문구의 좌우는 언제나 사용자 몸 기준이고, 손의 위치는 인형의 클립과 같다. */
export function cueOf(phase: Phase, b: Block): string {
  const tuck = b.stretch === 'chin_tuck'
  if (phase === 'return') return tuck ? '힘을 풀고 처음 자세로 돌아옵니다.' : '손을 내리면서 천천히 가운데로 돌아옵니다.'
  if (phase === 'rest') return tuck ? '턱과 목의 힘을 뺍니다. 곧 다시 당깁니다.' : '두 손을 허벅지에 두고 어깨의 힘을 뺍니다. 곧 같은 쪽을 다시 합니다.'
  if (tuck) {
    if (phase === 'move') return '두 손은 허벅지 위에 두고, 고개를 숙이지 않은 채 턱을 뒤로 천천히 당깁니다.'
    if (phase === 'hold') return '정면을 보면서 목 앞 깊은 곳에 가볍게 힘을 줍니다. 목 뒤는 살짝 늘어납니다.'
    return '허리를 펴고 정면을 봅니다. 두 손은 허벅지 위에 둡니다.'
  }
  const near = sideKo(b.side!)
  const far = sideKo(other(b.side!))
  const nearHand = hand(b.side!)
  const farHand = hand(other(b.side!))
  const turn = phase === 'switch' ? '이번에는' : '먼저'
  if (b.stretch === 'side_bend') {
    if (phase === 'move') return `${farHand}을 머리 ${near} 위에 얹고 ${far} 어깨로 귀를 기울입니다. ${nearHand}은 의자 옆을 잡습니다.`
    if (phase === 'hold') return `${farHand}은 무게만 살짝 얹고 당기지 않습니다. ${nearHand}은 의자 옆을 잡고 어깨를 내립니다.`
    return `${turn} ${near} 목을 늘립니다. ${nearHand}으로 의자 옆을 잡고, ${farHand}은 머리 ${near} 위에 얹습니다.`
  }
  if (phase === 'move') return `${farHand}을 뒤통수에 얹고, 고개를 ${far}으로 45도쯤 돌려 겨드랑이를 보듯 숙입니다.`
  if (phase === 'hold') return `${farHand}은 무게만 살짝 얹고 당기지 않습니다. ${nearHand}은 허벅지 위에 둡니다.`
  return `${turn} ${near} 목 뒤를 늘립니다. ${farHand}은 뒤통수에 얹고, ${nearHand}은 허벅지 위에 둡니다.`
}

export function duration(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = Math.round(seconds % 60)
  return m ? (s ? `${m}분 ${s}초` : `${m}분`) : `${s}초`
}
