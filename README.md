# Rosebound Romance Realms

모바일 화면에 최적화된 로맨스 AI 채팅 플랫폼 웹앱을 만들어줘. 화면 맨 아래에는 고정된 하단 내비게이션 바(4개 탭)가 있어야 해.

1. 하단 내비게이션 바 (4개 탭):

- ① 탐색하기: 등록된 모든 로맨스 작품(캐릭터) 카드 목록. 클릭 시 작품 상세 소개 팝업이 뜨고 '대화 시작하기'를 누르면 채팅방으로 이동.

- ② 채팅하기: 내가 대화를 나눈 적 있는 캐릭터들의 최근 채팅 목록(마지막 메시지 및 시간 표시). 클릭 시 이어서 대화.

- ③ 창작하기: 새로운 로맨스 작품(캐릭터)을 직접 만드는 페이지. (작품 제목, 캐릭터 이름, 아바타 선택, 한 줄 소개, 첫 인사말, 상세 성격/세계관 시스템 프롬프트 입력 후 저장)

- ④ 마이페이지: OpenRouter API 키 입력칸, AI 모델명 설정(기본값: cognitivecomputations/dolphin-mistral-24b-venice-edition:free), 내가 만든 작품 관리(수정/삭제) 기능.

2. 디자인 및 기능:

- 감성적인 다크 로맨스 톤(블랙 & 딥로즈 포인트 컬러) 적용.

- 모든 데이터(작품 목록, 대화 내역, API 키)는 브라우저(localStorage)에 안전하게 저장.

- 첫 접속 시 테스트할 수 있도록 매력적인 샘플 작품 2개를 기본으로 넣어줘.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://rosebound-romance-realms.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2a831385-b606-5a6b-87d3-adc028b5d6cf).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
