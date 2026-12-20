# 인트로 모션 및 상세 페이지 작업 기록

2026년 12월 20일 KST · `current/start-point`

인트로의 글자 전환과 등장·퇴장 방향을 조정하고, 화면 너비에 따라 문구가 읽히는 방식을 다듬었다. About과 프로젝트 임시 페이지에 흑백 색상을 적용하고, About의 문구와 사진 배치를 수정했다.

## 장면과 화면

| 구간 | 최종 구현 |
| --- | --- |
| MY SIGNAL → MY THOUGHT | 첫 화면 프리즘 빛의 맥동을 조금 빠르게 했다. SIGNAL이 위로 밀려나면서 아래에서 THOUGHT가 올라온다. MY THOUGHT가 완성된 뒤 읽을 시간을 조금 늘렸다. |
| THOUGHT BECOMES ACTION → ACTION BECOMES CONNECTION | 600px 이하에서는 첫 문구가 화면 위에서 들어오고 두 번째 문구는 아래로 퇴장한다. BECOMES CONNECTION은 어두운 배경에서 화면 왼쪽부터 오른쪽으로 드러난다. 넓은 화면에서는 아래에서 위로 드러난다. |
| MY SIGNAL CONNECTS TO YOU | 다섯 줄의 기준 위치를 중앙에 맞추고 세로 간격을 통일했다. 각 단어는 처음 등장할 때부터 퇴장 방향을 따라 잔잔하게 흐른다. CONNECTS는 화면 정중앙에 도착한 뒤 배경이 어두워질 때까지 그 자리에 머문다. |
| 마지막 화면과 다시보기 | 세 원이 그려지면 글씨와 함께 제자리에 멈추고, 여섯 교차점의 리퀴드 효과가 보인다. 새로고침하거나 상세 페이지에서 INTRO 링크로 돌아오면 마지막 화면을 표시한다. 오른쪽 아래의 다시보기 버튼은 첫 화면을 열고, 중앙 원을 누르면 재생을 시작한다. |
| About과 프로젝트 1~3 | 배경, 글자, 테두리와 선택 상태에 흑백 계열을 적용했다. About 제목을 MY SIGNAL CONNECTS TO YOU로 바꾸고 제공된 문구를 세 문단으로 배치했다. 데스크톱에서는 왼쪽에 빈 정사각형 사진 자리, 오른쪽에 왼쪽 정렬한 제목·본문·연락처를 두었다. 600px 이하에서는 사진 자리 아래에 텍스트를 배치한다. |

## 재생 시간과 검증

- 첫 클릭부터 마지막 링크가 표시되기 시작할 때까지 12초로 설정되어 있다.
- GitHub Pages에서 데스크톱과 모바일을 비롯해 600px 경계 양쪽의 문구 등장·퇴장 방향, CONNECTS의 중앙 위치, 다시보기와 INTRO 링크 동작을 확인했다. [공개 인트로](https://jellybean-star1.github.io/portfolio/?v=my-signal-intro-20)
- 배포된 About에서 320px, 390px, 600px, 601px, 1440px 화면의 사진 자리, 텍스트 정렬, 페이지 이동을 확인했다. [공개 About](https://jellybean-star1.github.io/portfolio/about.html?v=about-layout-1)

## 구현 이력

- 인트로의 다시보기, 글자 전환, 마지막 화면의 원과 리퀴드 효과를 조정했다. [cc6f5e0~36be25e 변경 비교](https://github.com/jellybean-star1/portfolio/compare/27cc533...36be25e)
- 좁은 화면의 와이프 방향과 Scene 11~15의 정렬 및 단어 흐름을 조정하고, 흑백 스타일과 About 문구를 반영했다. [973c2ab~88eb0e1 변경 비교](https://github.com/jellybean-star1/portfolio/compare/36be25e...88eb0e1)
- About에 사진 자리와 왼쪽 정렬한 텍스트 열을 배치했다. [e841962](https://github.com/jellybean-star1/portfolio/commit/e841962)
- 오늘의 코드 변경 7개 파일을 한 화면에서 확인할 수 있다. [전체 변경 비교](https://github.com/jellybean-star1/portfolio/compare/27cc533...e841962)
