# 라이선스

## 3D 인형과 그림

`public/models/coach.glb`와 `public/renders/`는 이 프로젝트에서 직접 만든 장면을 [Bob](https://github.com/Bndrwe/bob) v1.1.1로 계산한 결과입니다. Bob은 MIT 라이선스(Copyright (c) 2026 Andrew)이고, 프로그램 자체는 서비스에 들어가지 않습니다.

## 동작 안내

동작 설명, 유지 시간, 횟수는 아래 공개 자료를 참고해 우리말로 새로 썼습니다. 링크는 앱의 루틴 확인 화면에도 있습니다.

- [MyHealth Alberta, Neck Spasm: Exercises (동작 방법, 유지 시간과 횟수)](https://myhealth.alberta.ca/Health/aftercareinformation/pages/conditions.aspx?hwid=zp4500)
- [NHS inform, Exercises for neck muscle and joint problems (동작 방법)](https://www.nhsinform.scot/illnesses-and-conditions/muscle-bone-and-joints/neck-and-back-problems-and-conditions/exercises-for-neck-problems)
- [NISMAT, Upper Extremity and Neck Flexibility Program (동작 방법, 유지 시간과 횟수, 휴식)](https://nismat.org/patient-care/patient-education/injury-prevention/exercise-programs/upper-extremity-and-neck-flexibility-program)
- [ColumbiaDoctors, Levator scapula stretch (동작 방법, 유지 시간과 횟수)](https://www.columbiadoctors.org/health-library/multimedia/levator-scapula-stretch)
- [Robert Pettit, MD, Neck (Cervical Spine) Home Exercise Program (동작 방법, 45도, 유지 시간과 횟수)](https://robertpettitmd.com/exercise-programs/cervical.html)
- [Human Kinetics, Levator scapulae stretch (Stretching Anatomy) (동작 방법, 늘어나는 근육)](https://us.humankinetics.com/blogs/excerpt/levator-scapulae-stretch)
- [Sherwood Forest Hospitals NHS, Neck pain (동작 방법, 유지 시간과 횟수)](https://sfh-tr.nhs.uk/services/msk-together-partnership/self-care/neck-pain)
- [Cambridge University Hospitals NHS, Neck exercises and advice (동작 방법)](https://www.cuh.nhs.uk/patient-information/neck-exercises-and-advice)
- [MyHealth Alberta, Neck: Exercises (동작 방법, 반복 사이 휴식)](https://myhealth.alberta.ca/Health/aftercareinformation/pages/conditions.aspx?hwid=ad1500)

## 화면에 쓰는 패키지

| 패키지 | 버전 | 라이선스 |
|---|---|---|
| react, react-dom | 19.3.1 | MIT |
| three | 0.188.0 | MIT |
| @react-three/fiber | 9.8.2 | MIT |
| @react-three/drei | 10.7.9 | MIT |
| zustand | 5.1.1 | MIT |
| pretendard (글꼴) | 1.3.9 | SIL OFL 1.1 |
| @fontsource-variable/hahmlet (글꼴) | 5.3.1 | SIL OFL 1.1 |

## 개발에 쓰는 패키지

| 패키지 | 버전 | 라이선스 |
|---|---|---|
| vite | 8.4.5 | MIT |
| @vitejs/plugin-react | 6.4.0 | MIT |
| typescript | 7.1.2 | Apache-2.0 |
| @types/node, @types/react, @types/react-dom, @types/three | package.json 참고 | MIT |

신호음은 브라우저의 Web Audio로 만들며 음원 파일을 쓰지 않습니다.
