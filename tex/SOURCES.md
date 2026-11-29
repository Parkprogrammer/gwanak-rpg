# tex/ 와 models/hf/ 출처 (2026-11-29)
모두 Higgsfield로 생성 (유료 플랜, 사용자 계정). 참조 사진은 위키미디어 공용 CC0 / CC BY-SA (photos/photos.json).
- tex/facades/ (동별 실제 외벽, 2026-11-29 외벽 텍스처 스레드): Higgsfield 안 씀. tools/facades/gen.py 절차 생성 + CC0 사진 결(70·84). 동별 출처·라이선스는 tex/facades/facades.json 의 src·license, 표는 project/memory/gwanak-facades.md
- facade-brick: GPT Image 2.6, 참조 = 법학도서관 사진(CC0)
- facade-concrete: GPT Image 2.6, 참조 = 박물관 사진(CC0)
- facade-glass: GPT Image 2.6, 참조 = 국제백신연구소 사진(CC BY-SA 4.0, Mccannc)
- facade-stone: GPT Image 2.6, 참조 = 규장각 사진(CC BY-SA 4.0, Ismoon)
- facade-dorm, facade-dark, roof-green, roof-grey, asphalt, paver, grass, forest: GPT Image 2.6 (텍스트만)
- models/hf/gate.json: 정문 사진(CC0, H. Y. Shin 000) → GPT Image 2.6 정리 렌더 → Meshy 7 image-to-3D (1만 삼각형)
- models/hf/bus.json, cat.json: GPT Image 2.6 → Meshy 7 image-to-3D
변환: gltf-transform (텍스처 1024/512 JPEG, quantize) → glTF JSON(base64 내장).
