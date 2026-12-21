<div align="center">

<img src="frontend/src/assets/icons/logo.svg" width="96" alt="SEMO 로고" />

# 세모 (SEMO) · Scene & Moment

**함께한 순간들을 다시 만나볼까요?**

친구들이 각자 찍은 사진을 한곳에 모으면,<br />
촬영 시간과 장소를 바탕으로 같은 순간끼리 자동으로 묶어 주는 공동 앨범 서비스

[🔗 서비스 바로가기](https://semo-scene-moment.vercel.app)

</div>

<br />

## 📌 기획 배경

사진은 함께한 시간을 가장 오래 남겨 주는 기록입니다. 이미 시중에는 다양한 사진 아카이빙 서비스가 있지만, 정해진 시간에 맞춰 새로 촬영해야 하는 방식은 처음엔 재미있어도 시간이 지날수록 기록 자체가 부담이 되곤 합니다.

**꼭 새로운 사진을 찍어야만 순간을 기록할 수 있을까요?**

우리는 이미 일상에서 수많은 사진을 찍고 있습니다. 같은 시간, 같은 장소에 있던 사람들도 각자의 휴대폰에는 서로 다른 장면이 남아 있죠.

**세모는 이렇게 흩어진 사진들을 하나의 순간으로 연결합니다.**<br />
사진에 담긴 정보를 바탕으로 함께했던 순간을 찾아내고, 서로 다른 시선으로 기록된 사진을 하나의 추억으로 모읍니다.
새로운 기록을 요구하는 대신, 이미 남겨진 기록에서 새로운 가치를 발견합니다.

<br />

## ✨ 주요 기능

### 1. 세모 만들기 · 초대 · 참여
- 회원가입 없이 바로 시작 (기기별 게스트 ID로 식별, 같은 기기·브라우저에서 재접속 시 참여 상태 유지)
- 세모 이름, 내 닉네임, 대표 사진으로 세모 생성 (생성자는 자동 참여)
- 처음 입력한 닉네임을 기본 닉네임으로 저장해, 다음 세모부터 자동으로 제안
- 세모마다 고유한 초대 링크 · 초대 코드 · QR코드 발급, 링크 복사와 모바일 공유 지원
- 초대받은 세모의 이름과 참여 인원을 확인한 뒤 닉네임만 입력하면 참여 완료

### 2. 사진 업로드 · 자동 분석
- 갤러리에서 여러 장의 사진을 한 번에 선택, 업로드 전 미리보기와 개별 선택 취소
- 원본 그대로 업로드 (JPEG/PNG, 장당 최대 20MB)
- 사진에 기록된 **촬영 시각 · GPS 위치**를 추출해 가까운 사진끼리 같은 순간(Moment)으로 자동 그룹화
- 같은 세모의 다른 참여자 사진과도 비교해, 서로 다른 사람이 찍은 같은 순간을 하나로 연결
- 분석 중 취소, 실패 시 다시 시도 지원

### 3. 매칭 결과 · 사진 확인
- 새로 발견된 순간과 사진이 담긴 순간을 한눈에 확인
- 촬영 정보가 부족하거나 후보가 여러 개인 사진은 자동으로 확정하지 않고 **"확인이 필요한 사진"** 으로 분류
- 사용자가 직접 기존 Moment를 고르거나 새 Moment로 넣어 정리

### 4. 파도형 타임라인
- 하루 동안의 순간들을 촬영 시간순으로 **파도 모양 타임라인**에 표시
- Moment에 담긴 사진이 많을수록 높은 파도
- 날짜별 탭, 순간 선택 시 대표 사진 · 시간 · 사진 수 · 참여자 수 미리보기
- 타임라인에서 바로 사진 추가, 친구 초대

### 5. Moment · 사진 상세
- Moment에 담긴 모든 사진 모아보기
- 사진을 원본 비율로 크게 보기, 촬영자 닉네임과 촬영 시각 표시 (정확한 GPS 좌표는 비공개)
- 좌우 버튼으로 이전 · 다음 사진 넘겨 보기
- 좋아요, 댓글 남기기, 사진 저장
- 내가 올린 사진은 다른 Moment로 이동하거나 삭제 가능 (삭제·이동 시 타임라인 자동 갱신)

### 6. 홈 · 마이
- 참여 중인 세모 목록과 **이어서 정리하기** (확인이 필요한 사진이 남은 세모 바로가기)
- 기본 닉네임 변경, 이용 안내
- 이 기기의 기록 삭제 (다른 참여자가 계속 볼 수 있도록 서버의 사진은 보존)

<br />

## 🖼 화면

| 홈 | 친구 초대 | 사진 업로드 |
| :---: | :---: | :---: |
| <img src="docs/screens/home.png" width="220" /> | <img src="docs/screens/invite.png" width="220" /> | <img src="docs/screens/upload.png" width="220" /> |

| 사진 분석 | 파도형 타임라인 | Moment 상세 |
| :---: | :---: | :---: |
| <img src="docs/screens/analysis.png" width="220" /> | <img src="docs/screens/semo.png" width="220" /> | <img src="docs/screens/moment.png" width="220" /> |

<br />

## 🛠 기술 스택

| 구분 | 기술 |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router |
| Backend | Java 21, Spring Boot, Spring Data JPA, MySQL <!-- TODO: Java 버전, 사진 저장소(S3 등) 확인 --> |
| Infra | Vercel (Frontend), Docker, GitHub Actions <!-- TODO: 백엔드 서버 환경(EC2 등) 확인 --> |
| Collaboration | GitHub, Notion, Figma |

<br />

## 🔄 서비스 흐름

```
세모 만들기 ─▶ 친구 초대 ─▶ 각자 사진 업로드
                                │
                                ▼
                    촬영 시각 · 위치 분석
                                │
               ┌────────────────┴────────────────┐
               ▼                                 ▼
      같은 순간끼리 자동 묶음            확인이 필요한 사진
               │                                 │
               │                     직접 Moment 선택 / 새 Moment
               └────────────────┬────────────────┘
                                ▼
                 세모 보기 (파도 타임라인 · Moment 상세)
```

<br />

## 👥 팀원

<table>
  <tr>
    <td align="center" width="180">
      <img src="docs/team/yeojin.png" width="110" /><br />
      <b><a href="https://github.com/yejn1402">정여진</a></b><br />
      <sub>PM / PD</sub><br />
      <sub>서비스 기획 및 디자인</sub>
    </td>
    <td align="center" width="180">
      <img src="docs/team/chaewon.png" width="110" /><br />
      <b><a href="https://github.com/chawon0429">유채원</a></b><br />
      <sub>Frontend</sub><br />
      <sub>세모 생성 · 초대 · 사진 업로드 · 매칭 + 초기 세팅</sub>
    </td>
    <td align="center" width="180">
      <img src="docs/team/juhyun.png" width="110" /><br />
      <b><a href="https://github.com/wngus0328">박주현</a></b><br />
      <sub>Frontend</sub><br />
      <sub>시작 · 홈 · 마이 · 세모 보기<br />+ 공통 컴포넌트</sub>
    </td>
    <td align="center" width="180">
      <img src="docs/team/jeongeun.png" width="110" /><br />
      <b><a href="https://github.com/abdc5307">이정은</a></b><br />
      <sub>Backend</sub><br />
      <sub>초기 세팅 + 사진 처리</sub>
    </td>
    <td align="center" width="180">
      <img src="docs/team/yujin.png" width="110" /><br />
      <b><a href="https://github.com/yulmoo75">천유진</a></b><br />
      <sub>Backend</sub><br />
      <sub>배포 + 세모 · 참여 · 홈 · 마이</sub>
    </td>
  </tr>
</table>

<br />

## 📁 폴더 구조

```
semo-scene-moment
├── frontend          # React + Vite 웹 앱 (Vercel 배포)
│   └── src
│       ├── api       # API 요청 함수 (공통 client)
│       ├── components
│       ├── hooks
│       ├── pages     # 화면 단위 페이지
│       ├── types
│       └── utils
└── backend           # Spring Boot API 서버
```

<br />

<div align="center">

**LIKELION DS 14th Demo Day**

</div>
