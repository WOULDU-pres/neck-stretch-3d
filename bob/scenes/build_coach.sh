#!/bin/bash
# 형태, 자세 표, GLB를 차례로 다시 만든다. Linux에서 실행하고 python3에 numpy와 scipy가 있어야 한다.
set -e
cd "$(dirname "$0")"; mkdir -p form; bob=../bin/bob-linux-x86_64; i=0; pids=()
for n in bust _top shirt _arm pelvis leg shin foot hand ear zside zback zdeep; do
  "$bob" eval -q --set part=$i --out form/$n.obj coach_form.pipe & pids+=($!); i=$((i+1))
done
for p in "${pids[@]}"; do wait "$p"; done
python3 coach_pose.py > /dev/null
"$bob" eval --out coach.glb coach.pipe
