# 앉아서 목 풀기

앉은 자리에서 3D 인형을 보며 목과 어깨를 푸는 웹앱입니다. 뻐근한 곳을 고르면 스트레칭 세 가지의 순서를 정하고, 인형이 타이머에 맞춰 동작을 보여 줍니다.

운동과 교육용 안내이며 의료 조언을 대신하지 않습니다. 통증, 저림, 어지러움이 있으면 바로 멈추세요.

![첫 화면](docs/screenshot-home.png)
![따라 하기](docs/screenshot-routine.png)
![루틴 확인](docs/screenshot-plan.png)

## 실행

Node.js 24 이상에서 확인했습니다.

```bash
npm install
npm run dev       # http://127.0.0.1:5198
npm run build
npm run preview   # http://127.0.0.1:5199
npm test
```

## 사용법

1. 목 옆, 목 뒤와 어깨 위, 앞으로 나온 목 가운데 뻐근한 곳을 고릅니다.
2. 동작 세 개의 유지 시간, 횟수, 방법, 출처를 확인하고 시작합니다.
3. 준비, 자세로 가기, 머물기, 돌아오기가 차례로 이어지고 반복 사이에는 동작마다 정한 시간만큼 쉽니다. 쉬는 중에 다음을 누르면 바로 다음 회로 갑니다. 좌우와 다음 동작도 자동으로 넘어갑니다.
4. 마치면 한 동작과 걸린 시간을 보여 줍니다. 기록은 저장하거나 보내지 않습니다.

스페이스로 멈추고 좌우 화살표로 이동합니다. 인형을 끌면 다른 각도에서 볼 수 있습니다. 다른 탭으로 가면 멈춥니다.

문구의 왼쪽과 오른쪽은 언제나 사용자 몸 기준입니다. 거울 모드에서는 화면에서 사용자와 같은 쪽이 늘어나도록 인형이 반대쪽 동작을 합니다. 거울 모드를 끄면 인형도 자기 몸 기준으로 같은 쪽을 늘립니다.

## Bob을 쓴 방법

인형과 그림은 텍스트로 장면을 쓰는 3D 도구 [Bob](https://github.com/Bndrwe/bob) v1.1.1로 만들었습니다. 원본은 `bob/scenes/`에 있습니다.

- `coach.pipe`에 인형과 스툴의 형태, 뼈대, 클립 6개를 적고 GLB 하나로 내보냈습니다. 클립은 `idle`, `side_bend_L/R`, `diagonal_nod_L/R`, `chin_tuck`입니다.
- `render_*.pipe`는 같은 인형을 경로 추적으로 계산한 정지 그림입니다. 첫 화면과 루틴 확인 화면에 씁니다.
- 스트레칭 클립은 8초입니다. 0~2초에 자세로 가고, 2~6초에 머물고, 6~8초에 돌아옵니다. 앱은 2~6초를 동작의 유지 시간만큼 되풀이해 타이머와 인형을 맞춥니다.

웹앱을 실행할 때는 Bob이 필요하지 않습니다.

## 구조

- `src/lib/engine.ts`: 시간표, 진행, 클립 시각, 좌우를 계산하는 순수 함수. `engine.test.ts`로 검사합니다.
- `src/scene/`: three.js와 React Three Fiber로 만든 인형, 카메라, 조명, 강조 부위.
- `src/ui/`: 첫 화면, 루틴 확인, 따라 하기, 마침.
- `src/data/stretches.ts`: 동작 설명, 유지 시간, 횟수, 출처.

## 출처

- [MyHealth Alberta, Neck Spasm: Exercises (동작 방법, 유지 시간과 횟수)](https://myhealth.alberta.ca/Health/aftercareinformation/pages/conditions.aspx?hwid=zp4500)
- [NHS inform, Exercises for neck muscle and joint problems (동작 방법)](https://www.nhsinform.scot/illnesses-and-conditions/muscle-bone-and-joints/neck-and-back-problems-and-conditions/exercises-for-neck-problems)
- [NISMAT, Upper Extremity and Neck Flexibility Program (동작 방법, 유지 시간과 횟수, 휴식)](https://nismat.org/patient-care/patient-education/injury-prevention/exercise-programs/upper-extremity-and-neck-flexibility-program)
- [ColumbiaDoctors, Levator scapula stretch (동작 방법, 유지 시간과 횟수)](https://www.columbiadoctors.org/health-library/multimedia/levator-scapula-stretch)
- [Robert Pettit, MD, Neck (Cervical Spine) Home Exercise Program (동작 방법, 45도, 유지 시간과 횟수)](https://robertpettitmd.com/exercise-programs/cervical.html)
- [Human Kinetics, Levator scapulae stretch (Stretching Anatomy) (동작 방법, 늘어나는 근육)](https://us.humankinetics.com/blogs/excerpt/levator-scapulae-stretch)
- [Sherwood Forest Hospitals NHS, Neck pain (동작 방법, 유지 시간과 횟수)](https://sfh-tr.nhs.uk/services/msk-together-partnership/self-care/neck-pain)
- [Cambridge University Hospitals NHS, Neck exercises and advice (동작 방법)](https://www.cuh.nhs.uk/patient-information/neck-exercises-and-advice)
- [MyHealth Alberta, Neck: Exercises (동작 방법, 반복 사이 휴식)](https://myhealth.alberta.ca/Health/aftercareinformation/pages/conditions.aspx?hwid=ad1500)

패키지와 글꼴의 라이선스는 [docs/licenses.md](docs/licenses.md)에 있습니다.

## 한계

- 안내하는 동작은 세 가지이고, 유지 시간과 횟수는 바꿀 수 없습니다.
- 대각선으로 고개 숙이기의 휴식 시간은 출처에 초가 없어 앱에서 정한 값입니다. 더 쉬고 싶으면 멈춤을 누르세요.
- 카메라로 사용자의 자세를 확인하지 않습니다.
- 인형은 자세를 보여 주는 단순한 모형이라 관절과 근육의 움직임이 실제와 다를 수 있습니다. 산호색은 늘어나거나 쓰는 부위의 대략적인 위치입니다.
- 동작 자료는 공개 안내문을 참고했으며 의료인이 이 앱을 검토하지 않았습니다.
- WebGL 2를 쓸 수 없으면 3D 대신 그림과 타이머로 진행합니다.
