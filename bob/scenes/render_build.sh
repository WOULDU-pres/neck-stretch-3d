#!/bin/bash
# 정지 그림 장면 네 개(render_*.pipe)를 만든다. 순서: render_form.py로 메시를 만든 뒤 이 파일을 돌린다.
# 렌더: 이 폴더에서 bob eval -q --render hero.png render_hero.pipe
set -e
cd "$(dirname "$0")"
make() { # 이름 몸방향 화분x 카메라 크기 spp
  {
    echo "# render_build.sh가 만든 파일. 인형은 coach.pipe의 자세(render_form.py), 방은 render_room.part"
    echo "def put(n) = load(\"render_form/$1_\" + n + \".obj\") | rot(0, 0, $2)"
    echo 'stool = put("stool") | smooth(50) | mat("oak", color="#dcbf94")'
    for n in body ears arms feet; do echo "$n = put(\"$n\") | smooth(180) | mat(\"clay\", color=\"#e4dacd\", roughness=0.62)"; done
    echo 'top = put("top") | smooth(60) | mat("top", color="#1f5458", roughness=0.88)'
    echo 'collar = put("collar") | smooth(180) | mat("top", color="#1f5458", roughness=0.88)'
    echo 'pants = put("pants") | smooth(50) | mat("pants", color="#17383f", roughness=0.9)'
    [ "$1" = hero ] || echo 'zone = put("zone") | smooth(80) | mat("zone", color="#ea6a4d", roughness=0.5)'
    sed "s/PLANTX/$3/" render_room.part
    echo "camera($4)"
    echo "render(size=$5, spp=$6, bounces=6, ground=false, exposure=1.0, tonemap=agx)"
  } > "render_$1.pipe"
}
C="(-0.45, -2.75, 1.25), (0.05, 0, 1.07), fov=21, aperture=0.012, focus=2.75"
make hero         -14 0.80 "(-0.70, -3.9, 1.12), (-0.70, 0, 0.74), fov=28, aperture=0.012, focus=3.95" "(2400,1500)" 104
make side_bend     32 0.98 "$C" "(1200,1200)" 224
make diagonal_nod  72 0.98 "(-0.45, -2.75, 1.22), (0.10, 0, 0.99), fov=24.5, aperture=0.012, focus=2.75" "(1200,1200)" 224
make chin_tuck    -22 0.98 "(-0.45, -2.75, 1.22), (0.05, 0, 0.99), fov=24.5, aperture=0.012, focus=2.75" "(1200,1200)" 224
