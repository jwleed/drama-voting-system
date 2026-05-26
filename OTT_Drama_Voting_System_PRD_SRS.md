# OTT 오리지널 드라마 인기 평가 시스템
### 제품 요구사항 정의서(PRD) · 소프트웨어 요구사항 명세서(SRS) · 화면 설계서

---

> **버전** 1.5  
> **작성일** 2026-05-10  
> **최종 수정** 2026-05-26 (별점 시스템 전환 완료 · SCR-01~09 Google Stitch HTML 전체 반영)  
> **네트워크** Ethereum Sepolia Testnet (Chain ID: 11155111)  
> **대상 OTT** Netflix · Wavve · Disney+ · Tving (확장 가능)

---

## 목차

1. [제품 요구사항 정의서 (PRD)](#1-제품-요구사항-정의서-prd)
   - 1.1 제품 개요
   - 1.2 목표 및 배경
   - 1.3 대상 사용자
   - 1.4 핵심 기능 요약
   - 1.5 성공 지표
   - 1.6 범위 (In/Out of Scope)
2. [소프트웨어 요구사항 명세서 (SRS)](#2-소프트웨어-요구사항-명세서-srs)
   - 2.1 시스템 개요
   - 2.2 시스템 아키텍처
   - 2.3 사용자 역할 정의
   - 2.4 기능 요구사항
   - 2.5 스마트 컨트랙트 명세
   - 2.6 데이터 모델
   - 2.7 API 명세
   - 2.8 비기능 요구사항
   - 2.9 환경 변수 명세
   - 2.10 제약사항 및 가정
3. [화면 설계서 (Screen Design)](#3-화면-설계서-screen-design)
   - 3.1 전체 화면 목록
   - 3.2 공통 컴포넌트
   - 3.3 메인 / 드라마 랭킹 홈 화면 (SCR-01)
   - 3.4 OTT별 랭킹 화면 (SCR-02)
   - 3.5 드라마 상세 화면 (SCR-03)
   - 3.6 별점 평가 확인 모달 (SCR-04)
   - 3.7 트랜잭션 처리 오버레이 (SCR-05)
   - 3.8 관리자 인증 화면 (SCR-06)
   - 3.9 관리자 드라마 목록 화면 (SCR-07)
   - 3.10 드라마 등록 화면 (SCR-08)
   - 3.11 드라마 수정 화면 (SCR-09)
   - 3.12 MetaMask 연동 플로우
4. [부록](#4-부록)
   - 4.1 용어 정의
   - 4.2 외부 의존성
   - 4.3 기술 검증 결과 요약
   - 4.4 구현 시작 체크리스트
5. [구현 계획](#5-구현-계획)
   - Phase 1: 개발 환경 구성 & 스마트 컨트랙트
   - Phase 2: DB 스키마 & 백엔드 골격
   - Phase 3: 백엔드 관리자 API & IPFS 연동
   - Phase 4: 백엔드 공개 조회 API
   - Phase 5: 백엔드 이벤트 리스너 & 별점 캐시
   - Phase 6: 백엔드 스케줄러 & Reconciliation
   - Phase 7: 프론트엔드 기반 & 지갑 연동
   - Phase 8: 프론트엔드 드라마 목록 & OTT 순위
   - Phase 9: 프론트엔드 드라마 상세 & 별점 평가 플로우
   - Phase 10: 프론트엔드 관리자 인증 & 드라마 목록
   - Phase 11: 프론트엔드 관리자 드라마 등록 & 수정
   - Phase 12: 통합 테스트 & 최종 검증
6. [Google Stitch 화면 디자인 참고 코드](#6-google-stitch-화면-디자인-참고-코드)
   - SCR-01 · 메인 / 드라마 랭킹 홈 화면
   - SCR-02 · OTT별 랭킹 화면
   - SCR-03 · 드라마 상세 화면
   - SCR-04 · 별점 평가 확인 모달
   - SCR-05 · 트랜잭션 처리 오버레이
   - SCR-06 · 관리자 인증 화면
   - SCR-07 · 관리자 드라마 목록 화면
   - SCR-08 · 드라마 등록 화면
   - SCR-09 · 드라마 수정 화면

---

## 1. 제품 요구사항 정의서 (PRD)

### 1.1 제품 개요

OTT 오리지널 드라마 별점 랭킹 시스템은 넷플릭스·웨이브·디즈니+·티빙 등 주요 OTT 플랫폼의 오리지널 드라마에 대해 일반 사용자가 **MetaMask 지갑을 통해 1~5점 별점을 평가**하고, 그 기록이 **이더리움 세폴리아 블록체인**에 영구 보존되는 탈중앙화 인기 순위 서비스이다.

관리자가 드라마를 등록하면, 사용자는 드라마별로 1회 별점(1~5점)을 제출할 수 있으며 실시간으로 드라마별·OTT별 평균 별점 순위를 확인할 수 있다.

### 1.2 목표 및 배경

| 구분 | 내용 |
|------|------|
| **배경** | 기존 OTT 인기 순위는 플랫폼 자체 집계로 신뢰성 논란이 존재. 블록체인을 활용하면 평가 조작·중복 평가가 구조적으로 불가능한 투명한 시스템 구현 가능 |
| **목표 1** | 별점 기록의 불변성(Immutability) 보장 — 스마트 컨트랙트로 1인 1회 평가 강제 |
| **목표 2** | 드라마 및 OTT 단위의 실시간 인기 순위 제공 |
| **목표 3** | 지갑 연동만으로 별도 회원가입 없이 참여 가능한 UX 구현 |

### 1.3 대상 사용자

| 역할 | 정의 |
|------|------|
| **일반 사용자** | MetaMask 지갑을 보유하고 드라마에 별점을 평가하려는 OTT 시청자 |
| **관리자** | 스마트 컨트랙트 배포 시 등록된 Owner 지갑 주소 보유자. 드라마 등록·수정·비활성화 권한 보유 |

### 1.4 핵심 기능 요약

| # | 기능 | 설명 |
|---|------|------|
| F-01 | MetaMask 지갑 연동 | Chrome MetaMask 확장을 통한 지갑 연결/해제 |
| F-02 | 드라마 별점 평가 | 연결된 지갑 주소로 드라마별 1~5점 별점 1회 제출 (온체인). 제출 후 수정 불가 |
| F-03 | 평가 이중 방지 | 동일 지갑 주소 + 동일 드라마 ID 조합은 컨트랙트 레벨에서 차단 |
| F-04 | 드라마별 순위 | 전체 드라마 평균 별점 기준 실시간 인기 순위 |
| F-05 | OTT별 순위 | OTT 플랫폼별 평균 별점 집계 및 OTT 순위 |
| F-06 | 드라마 상세 | 드라마 포스터·제목·OTT·평균 별점(4.2★)·참여자 수·별점 분포 바차트·내 별점 조회 |
| F-07 | 관리자 드라마 관리 | Owner 지갑 주소로 인증된 관리자 전용 드라마 등록/수정/비활성화 |

### 1.5 성공 지표

| 지표 | 목표치 |
|------|--------|
| 별점 평가 트랜잭션 성공률 | ≥ 95% |
| 중복 평가 차단율 | 100% (컨트랙트 보장) |
| 순위 데이터 갱신 지연 | 트랜잭션 컨펌 후 ≤ 30초 |
| MetaMask 연동 성공률 | ≥ 98% (MetaMask 설치 전제) |

### 1.6 범위 (In/Out of Scope)

**In Scope**
- 이더리움 세폴리아 테스트넷 연동
- MetaMask Chrome Extension 연동
- 드라마 등록/별점 평가/순위 조회 웹 UI
- IPFS 포스터 이미지 저장
- 온체인 별점 기록 (드라마 ID + 평가자 지갑 주소 + 별점 점수)
- 오프체인 드라마 메타데이터 DB 저장
- 평균 별점, 참여자 수, 별점 분포(1~5점 바차트) 표시

**Out of Scope**
- 이더리움 메인넷 배포
- 모바일 앱
- 소셜 로그인 / 전통적 회원 시스템
- 텍스트 리뷰·댓글 등 정성적 평가
- OTT 플랫폼 API 직접 연동
- 실시간 알림(Push Notification)
- 별점 수정 (1회 제출 후 변경 불가)

---

## 2. 소프트웨어 요구사항 명세서 (SRS)

### 2.1 시스템 개요

```
[Chrome Browser]
  └── MetaMask Extension (지갑 서명)
  └── Web Frontend (React / Next.js)
        ├── 공개 페이지: 드라마 목록, 순위, 상세
        └── 관리자 페이지: 드라마 CRUD

[Backend API Server]
  ├── 드라마 메타데이터 CRUD
  ├── IPFS 업로드 인터페이스
  └── 온체인 이벤트 인덱싱 (별점 캐싱)

[IPFS]
  └── 포스터 이미지 저장 (CID 반환)

[Ethereum Sepolia]
  └── Smart Contract
        ├── 별점 기록 저장
        ├── 이중 평가 방지 (mapping)
        └── 드라마별 별점 합계·참여자 수 집계

[Database]
  ├── 드라마 메타데이터 (dramas: 제목, OTT, 포스터 CID, blockchain_status)
  ├── 별점 캐시 및 정렬 기준 (vote_cache: rating_sum, rating_count, avg_rating, last_vote_at)
  ├── 별점 분포 캐시 (rating_distribution: drama_id, star, count)
  ├── 평가 이력 오프체인 인덱스 (vote_votes: voter_address, rating, tx_hash)
  ├── 일일 순위 스냅샷 (vote_cache_history: avg_rating, rank_position, recorded_date)
  └── 이벤트 리스너 체크포인트 (sync_state: last_processed_block)
```

### 2.2 시스템 아키텍처

#### 2.2.1 레이어 구성

| 레이어 | 기술 스택 | 역할 |
|--------|----------|------|
| 프론트엔드 | React / Next.js | UI 렌더링, MetaMask 연동 (ethers.js / wagmi) |
| 백엔드 API | Node.js (Express / Fastify) | 드라마 메타데이터 관리, IPFS 업로드, 이벤트 인덱싱 |
| 데이터베이스 | PostgreSQL | 드라마 메타데이터 (오프체인) |
| 파일 저장소 | IPFS (Pinata 또는 자체 노드) | 포스터 이미지 |
| 블록체인 | Ethereum Sepolia | 별점 기록 (온체인) |
| 스마트 컨트랙트 | Solidity ^0.8.x | 별점 평가 로직, 이중 평가 방지, 집계 |

#### 2.2.2 데이터 흐름

```
[별점 평가 흐름]
사용자 → 별점(1~5) 선택 → "평가하기" 클릭 → 평가 확인 모달(SCR-04)
  → MetaMask 서명 요청 → Frontend에서 contract.rateDrama(dramaId, rating) 호출
  → 스마트 컨트랙트: ① isRegistered 확인 ② active 확인 ③ starRating[voter][dramaId] == 0 확인 ④ rating 1~5 유효성 확인
  → 검사 통과 → ratingSum += rating / ratingCount++ / starRating 기록 → RatingSubmitted 이벤트 발행
  → [Frontend] tx.wait() 완료 → contract.getDramaStats(dramaId) 직접 호출
    → 평균 별점·참여자 수 즉시 업데이트 (낙관적 갱신)
  → [Backend] RatingSubmitted 이벤트 수신 → vote_cache 업데이트 (rating_sum, rating_count, avg_rating)
    → vote_votes 삽입 (최근 평가자 캐싱, rating 포함) → last_processed_block 갱신

[드라마 등록 흐름]
관리자 → 폼 입력 (제목, OTT, 이미지) → [Backend] IPFS 업로드 → CID 반환
  → [Backend] DB INSERT dramas (blockchain_status = 'pending') → id 반환
  → [Frontend] MetaMask 서명 → contract.registerDrama(id) 호출
  → 트랜잭션 컨펌 → [Backend] blockchain_status = 'confirmed' 갱신
  → 실패 시 blockchain_status = 'failed', 재시도 버튼 표시

[비활성화/재활성화 흐름]
관리자 → 버튼 클릭 → 확인 다이얼로그
  → [Frontend] MetaMask 서명 → contract.setDramaActive(id, bool) 호출
  → 트랜잭션 컨펌 → [Backend] DramaActiveChanged 이벤트 수신
  → DB is_active 동기화
```

### 2.3 사용자 역할 정의

#### 2.3.1 일반 사용자 (Voter)

- MetaMask가 설치된 Chrome 브라우저를 사용
- 지갑 연결 후 드라마 별점 평가 가능
- 자신의 별점 평가 내역 조회 가능
- 드라마 목록 및 순위는 지갑 미연결 상태에서도 열람 가능

#### 2.3.2 관리자 (Admin / Owner)

- 스마트 컨트랙트 배포 시 `owner`로 등록된 지갑 주소 보유자
- 드라마 등록, 수정, 비활성화 권한 보유
- 관리자 페이지 접근: `/admin` 경로에서 MetaMask 연결 시 owner 여부 자동 검증
- owner가 아닌 지갑 주소로 접근 시 접근 차단

### 2.4 기능 요구사항

#### 2.4.1 지갑 연동 (FR-01)

| ID | 요구사항 |
|----|---------|
| FR-01-01 | 사용자는 "지갑 연결" 버튼을 클릭하여 MetaMask 연결 요청을 발생시킬 수 있다 |
| FR-01-02 | MetaMask 미설치 시 설치 안내 메시지와 MetaMask 공식 사이트 링크를 표시한다 |
| FR-01-03 | 연결된 지갑 주소를 헤더에 축약형(0x1234...5678)으로 표시한다 |
| FR-01-04 | 연결된 네트워크가 Sepolia가 아닐 경우 네트워크 전환 안내 팝업을 표시한다 |
| FR-01-05 | 사용자는 지갑을 연결 해제할 수 있다 |
| FR-01-06 | 페이지 재방문 시 `eth_accounts` 조회로 이전 연결 주소를 자동 복원한다. MetaMask 팝업은 발생하지 않는다. MetaMask가 잠금 상태이거나 연결 기록이 없으면 복원하지 않고 "지갑 연결" 상태를 표시한다 |
| FR-01-07 | MetaMask에서 네트워크를 변경하면 `chainChanged` 이벤트를 감지하여 즉시 네트워크 뱃지와 버튼 상태를 갱신한다 |

#### 2.4.2 드라마 목록 조회 (FR-02)

| ID | 요구사항 |
|----|---------|
| FR-02-01 | 등록된 드라마 목록을 카드 형태로 표시한다 (포스터, 제목, OTT 뱃지, 평균 별점, 참여자 수) |
| FR-02-02 | 평균 별점 기준 내림차순으로 기본 정렬한다. 동점 시 `vote_cache.last_vote_at` 내림차순 |
| FR-02-03 | OTT 플랫폼별 필터링 기능을 제공한다 (전체 / Netflix / Wavve / Disney+ / Tving) |
| FR-02-04 | 지갑 연결 상태이면 각 드라마 카드에 본인의 별점 제출 여부를 시각적으로 표시한다 |
| FR-02-05 | 드라마 목록은 페이지네이션 또는 무한 스크롤로 표시한다 |

#### 2.4.3 드라마 상세 조회 (FR-03)

| ID | 요구사항 |
|----|---------|
| FR-03-01 | 드라마 포스터(IPFS 이미지), 제목, OTT 플랫폼, 평균 별점(소수점 1자리, 예: 4.2★), 참여자 수를 표시한다 |
| FR-03-02 | 별점 분포 바차트(1점~5점별 비율)를 표시한다 |
| FR-03-03 | 지갑 연결 상태이면 별점 선택 UI(1~5점 인터랙티브 별)와 "평가하기" / "이미 평가함(N점)" 버튼을 표시한다 |
| FR-03-04 | 트랜잭션 탐색기(Sepolia Etherscan) 링크를 제공한다 |

#### 2.4.4 별점 평가 (FR-04)

| ID | 요구사항 |
|----|---------|
| FR-04-01 | 지갑이 연결된 사용자만 별점 선택 및 평가 버튼이 활성화된다 |
| FR-04-02 | 별점(1~5점)을 선택한 후 "평가하기" 버튼 클릭 시 평가 확인 모달(SCR-04)이 표시된다. 모달에서 "확인"을 누르면 MetaMask 트랜잭션 서명 요청 팝업이 표시된다 |
| FR-04-03 | 스마트 컨트랙트의 `rateDrama(uint256 dramaId, uint8 rating)` 함수를 호출한다 |
| FR-04-04 | 동일 지갑 주소가 동일 드라마에 2회 이상 평가 시 컨트랙트에서 revert하고 프론트엔드에 "이미 평가한 드라마입니다" 메시지를 표시한다 |
| FR-04-05 | 트랜잭션 제출 후 "처리 중" 상태를 표시한다 |
| FR-04-06 | 트랜잭션 컨펌 완료 시 평가 성공 메시지와 업데이트된 평균 별점·참여자 수를 표시한다 |
| FR-04-07 | 트랜잭션 실패(사용자 거부, 가스 부족 등) 시 오류 원인을 사용자 친화적으로 표시한다 |
| FR-04-08 | 평가 완료 후 별점 선택 UI와 "평가하기" 버튼은 비활성화되고 "이미 평가함(N점★)" 상태로 표시된다. 별점은 수정 불가 |

#### 2.4.5 드라마 순위 (FR-05)

| ID | 요구사항 |
|----|---------|
| FR-05-01 | 전체 드라마 평균 별점 기준 실시간 인기 순위 1위~N위를 표시한다 |
| FR-05-02 | 순위는 평균 별점 내림차순, 동점 시 `vote_cache.last_vote_at` (가장 최근 평가 시각) 내림차순으로 정렬한다 |
| FR-05-03 | 순위 변동(전일 대비 상승/하락/유지)을 표시한다 |
| FR-05-04 | 각 드라마 순위 항목에 평균 별점(소수점 1자리)과 참여자 수를 함께 표시한다 |

#### 2.4.6 OTT별 순위 (FR-06)

| ID | 요구사항 |
|----|---------|
| FR-06-01 | 각 OTT 플랫폼의 평균 별점(산하 드라마 전체 ratingSum / ratingCount 합산)을 집계하여 표시한다 |
| FR-06-02 | OTT별 평균 별점 기준 내림차순 순위를 표시한다 |
| FR-06-03 | 각 OTT 항목에 총 참여자 수를 함께 표시한다 |
| FR-06-04 | 각 OTT 항목 클릭 시 해당 OTT 드라마 목록 페이지로 이동한다 |

#### 2.4.7 관리자 인증 (FR-07)

| ID | 요구사항 |
|----|---------|
| FR-07-01 | `/admin` 접근 시 MetaMask 지갑 연결을 요구한다 |
| FR-07-02 | 연결된 지갑 주소를 컨트랙트의 `owner()` 함수와 대조하여 일치하면 관리자 페이지를 노출한다 |
| FR-07-03 | owner 주소가 아닌 경우 "권한 없음" 안내 페이지로 리디렉션한다 |

#### 2.4.8 드라마 관리 (FR-08)

| ID | 요구사항 |
|----|---------|
| FR-08-01 | 관리자는 드라마 제목, OTT 플랫폼(선택), 포스터 이미지를 입력하여 드라마를 등록할 수 있다 |
| FR-08-02 | 포스터 이미지는 IPFS에 업로드 후 CID를 DB에 저장한다 |
| FR-08-03 | 이미지 업로드 전 미리보기를 제공한다 |
| FR-08-04 | 드라마 등록 순서: ① IPFS 포스터 업로드 → ② DB INSERT (`blockchain_status = 'pending'`) → ③ 컨트랙트 `registerDrama(dramaId)` MetaMask 서명 → ④ 트랜잭션 컨펌 시 `blockchain_status = 'confirmed'` 갱신. 트랜잭션 실패 시 `blockchain_status = 'failed'`로 갱신하고 재시도 버튼 표시 |
| FR-08-05 | 관리자는 드라마 제목, OTT, 포스터를 수정할 수 있다 (별점 데이터는 변경 불가) |
| FR-08-06 | 관리자는 드라마를 비활성화하거나 재활성화할 수 있다. 비활성화 시 컨트랙트 `setDramaActive(id, false)` 호출 후 DB `is_active = false` 갱신. 재활성화 시 `setDramaActive(id, true)` 호출 후 DB `is_active = true` 갱신. 비활성화된 드라마는 일반 목록에서 숨겨지며, 이미 별점을 제출한 사용자는 재활성화 후에도 재평가 불가 |
| FR-08-07 | 등록된 드라마 목록을 테이블로 표시하며 드라마 ID, 제목, OTT, 평균 별점, 참여자 수, 등록일, 상태를 보여준다 |

### 2.5 스마트 컨트랙트 명세

#### 2.5.1 컨트랙트 구조

**컨트랙트명:** `DramaVoting`  
**네트워크:** Ethereum Sepolia  
**솔리디티 버전:** ^0.8.20

#### 2.5.2 상태 변수

| 변수 | 타입 | 설명 |
|------|------|------|
| `owner` | `address public` | 컨트랙트 배포자 (관리자). `public` 선언으로 getter 자동 생성 |
| `registeredDramaCount` | `uint256` | 온체인에 등록된 드라마 수 (통계용, ID 발급과 무관) |
| `dramas` | `mapping(uint256 => Drama)` | 드라마 ID → Drama 구조체 |
| `isRegistered` | `mapping(uint256 => bool)` | 드라마 ID → 등록 여부 (중복 등록 방지용) |
| `starRating` | `mapping(uint256 => mapping(address => uint8))` | 드라마 ID → 평가자 주소 → 별점(1~5). 0이면 미평가 |

#### 2.5.3 구조체

```
struct Drama {
    uint256 id;           // 드라마 ID
    uint256 ratingSum;    // 별점 합계 (총합 / 참여자 수 = 평균)
    uint256 ratingCount;  // 평가 참여자 수
    bool active;          // 활성화 여부
}
```

#### 2.5.4 이벤트

| 이벤트 | 파라미터 | 발생 시점 |
|--------|---------|----------|
| `DramaRegistered` | `uint256 indexed dramaId` | 드라마 등록 시 |
| `RatingSubmitted` | `address indexed rater, uint256 indexed dramaId, uint8 rating` | 별점 평가 성공 시 |
| `DramaActiveChanged` | `uint256 indexed dramaId, bool active` | 드라마 활성화/비활성화 상태 변경 시 |

#### 2.5.5 함수 명세

| 함수 | 접근 제어 | 설명 |
|------|----------|------|
| `registerDrama(uint256 dramaId)` | `onlyOwner` | 드라마를 온체인에 등록. `isRegistered[dramaId]`가 이미 true이면 `revert("Already registered")`로 중복 등록 방지. dramaId는 백엔드 DB의 PK를 사용 |
| `rateDrama(uint256 dramaId, uint8 rating)` | `public` | 별점 평가. ① `isRegistered[dramaId]` 미등록 시 `revert("Drama not found")` ② `dramas[dramaId].active`가 false이면 `revert("Drama not active")` ③ `starRating[dramaId][msg.sender] != 0`이면 `revert("Already rated")` ④ `rating < 1 \|\| rating > 5`이면 `revert("Invalid rating")`. 검사 통과 후 ratingSum 증가, ratingCount 증가, starRating 기록, RatingSubmitted 이벤트 발행 |
| `setDramaActive(uint256 dramaId, bool active)` | `onlyOwner` | 드라마 활성화(`true`) 또는 비활성화(`false`) 전환. 별점 기록(`starRating`)은 변경하지 않음 |
| `getDramaStats(uint256 dramaId)` | `view` | 특정 드라마의 `ratingSum`, `ratingCount` 반환. 평균은 프론트엔드/백엔드에서 계산 |
| `getUserRating(uint256 dramaId, address user)` | `view` | 특정 사용자의 별점 반환 (0이면 미평가) |

> **`owner()` 함수:** `address public owner` 상태변수로 선언 시 Solidity가 getter를 자동 생성하므로 별도 함수 작성 불필요.

> **재활성화 후 평가 정책:** `setDramaActive(id, true)`로 재활성화해도 `starRating`은 초기화하지 않는다. 이미 평가한 사용자는 재활성화 후에도 재평가 불가. 이는 의도된 설계(평가 기록의 불변성)이며 UI에서 "이미 평가함(N점★)" 상태로 표시한다.

#### 2.5.6 전체 컨트랙트 코드 (Solidity)

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract DramaVoting {

    address public owner;
    uint256 public registeredDramaCount;

    struct Drama {
        uint256 id;
        uint256 ratingSum;   // 별점 합계
        uint256 ratingCount; // 평가 참여자 수
        bool active;
    }

    mapping(uint256 => Drama) public dramas;
    mapping(uint256 => bool) public isRegistered;
    // 드라마 ID → 평가자 주소 → 별점(1~5). 0 = 미평가
    mapping(uint256 => mapping(address => uint8)) public starRating;

    event DramaRegistered(uint256 indexed dramaId);
    event RatingSubmitted(address indexed rater, uint256 indexed dramaId, uint8 rating);
    event DramaActiveChanged(uint256 indexed dramaId, bool active);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function registerDrama(uint256 dramaId) external onlyOwner {
        require(!isRegistered[dramaId], "Already registered");
        isRegistered[dramaId] = true;
        dramas[dramaId] = Drama({ id: dramaId, ratingSum: 0, ratingCount: 0, active: true });
        registeredDramaCount++;
        emit DramaRegistered(dramaId);
    }

    function rateDrama(uint256 dramaId, uint8 rating) external {
        require(isRegistered[dramaId], "Drama not found");
        require(dramas[dramaId].active, "Drama not active");
        require(starRating[dramaId][msg.sender] == 0, "Already rated");
        require(rating >= 1 && rating <= 5, "Invalid rating");
        starRating[dramaId][msg.sender] = rating;
        dramas[dramaId].ratingSum += rating;
        dramas[dramaId].ratingCount++;
        emit RatingSubmitted(msg.sender, dramaId, rating);
    }

    function setDramaActive(uint256 dramaId, bool active) external onlyOwner {
        require(isRegistered[dramaId], "Drama not found");
        dramas[dramaId].active = active;
        emit DramaActiveChanged(dramaId, active);
    }

    function getDramaStats(uint256 dramaId) external view returns (uint256 ratingSum, uint256 ratingCount) {
        Drama storage d = dramas[dramaId];
        return (d.ratingSum, d.ratingCount);
    }

    function getUserRating(uint256 dramaId, address user) external view returns (uint8) {
        return starRating[dramaId][user];
    }
}
```

#### 2.5.7 컨트랙트 배포 절차

**도구:** Hardhat

**프로젝트 구조:**
```
contracts/
  DramaVoting.sol
scripts/
  deploy.js
hardhat.config.js
.env
```

**배포 스크립트 (scripts/deploy.js):**
```javascript
const { ethers } = require("hardhat");

async function main() {
    const DramaVoting = await ethers.getContractFactory("DramaVoting");
    const contract = await DramaVoting.deploy();
    await contract.waitForDeployment();
    console.log("DramaVoting deployed to:", await contract.getAddress());
}

main().catch((error) => { console.error(error); process.exit(1); });
```

**hardhat.config.js 핵심 설정:**
```javascript
networks: {
    sepolia: {
        url: process.env.SEPOLIA_RPC_URL,
        accounts: [process.env.DEPLOYER_PRIVATE_KEY]
    }
}
```

**배포 명령:**
```
npx hardhat compile
npx hardhat run scripts/deploy.js --network sepolia
```

배포 완료 후 출력된 컨트랙트 주소를 프론트엔드·백엔드 환경 변수에 저장.

#### 2.5.8 보안 고려사항

| 항목 | 조치 |
|------|------|
| 이중 평가 | `starRating[dramaId][msg.sender] == 0` 검사로 컨트랙트 레벨 차단 |
| 유효하지 않은 별점 | `rating >= 1 && rating <= 5` 범위 검사로 컨트랙트 레벨 차단 |
| 중복 드라마 등록 | `isRegistered[dramaId]` mapping으로 동일 ID 재등록 차단 |
| 관리자 위장 | `onlyOwner` modifier로 owner 외 관리 함수 호출 차단 |
| 정수 오버플로 | Solidity ^0.8.x 기본 오버플로 검사 |
| 재진입 공격 | 평가는 상태 변경(`starRating` 기록, `ratingSum++`, `ratingCount++`) → 이벤트 순서로 처리. 외부 콜 없음 |
| 비활성 드라마 평가 | `rateDrama()` 함수에서 `active` 여부 require로 차단 |

### 2.6 데이터 모델

#### 2.6.1 오프체인 DB (PostgreSQL)

**dramas 테이블**

| 컬럼 | 타입 | 설명 |
|------|------|------|
| `id` | SERIAL PRIMARY KEY | DB 내부 ID (= 온체인 dramaId). 먼저 DB INSERT로 PK 확보 후 컨트랙트에 전달 |
| `title` | VARCHAR(200) NOT NULL | 드라마 제목 |
| `ott_platform` | ENUM('netflix','wavve','disney_plus','tving','other') | OTT 플랫폼. `disney_plus`로 통일 (UI 표시명: "Disney+") |
| `poster_ipfs_cid` | VARCHAR(100) | IPFS CID |
| `blockchain_status` | ENUM('pending','confirmed','failed') DEFAULT 'pending' | 온체인 등록 상태. `confirmed`인 드라마만 공개 목록에 노출. 등록 트랜잭션 실패 시 `failed`로 갱신 |
| `is_active` | BOOLEAN DEFAULT TRUE | 활성화 여부 (컨트랙트 `setDramaActive()`와 동기화) |
| `created_at` | TIMESTAMP | 등록일시 |
| `updated_at` | TIMESTAMP | 수정일시 |

> **등록 흐름 순서 및 실패 처리:** ① IPFS 포스터 업로드 → ② `dramas` DB INSERT (`blockchain_status = 'pending'`) → ③ 컨트랙트 `registerDrama()` 호출 → ④ 트랜잭션 컨펌 시 `blockchain_status = 'confirmed'` 갱신. 컨트랙트 호출 실패 시 `blockchain_status = 'failed'`로 갱신하고 관리자에게 재시도 안내. `pending` 상태 드라마는 공개 목록에 미표시.

**vote_cache 테이블** (온체인 이벤트 인덱싱 캐시)

| 컬럼 | 타입 | 설명 |
|------|------|------|
| `drama_id` | INTEGER PRIMARY KEY REFERENCES dramas(id) | 드라마 ID. 중복 행 방지를 위해 PRIMARY KEY 설정 |
| `rating_sum` | BIGINT DEFAULT 0 | 캐시된 별점 합계 (온체인 ratingSum과 동기화) |
| `rating_count` | BIGINT DEFAULT 0 | 캐시된 평가 참여자 수 (온체인 ratingCount와 동기화) |
| `avg_rating` | NUMERIC(3,2) DEFAULT 0.00 | 평균 별점 = rating_sum / rating_count. 조회 성능을 위해 사전 계산하여 저장 |
| `last_vote_at` | TIMESTAMP NULL | 가장 최근 평가 발생 시각. 동점 시 순위 정렬 기준 (FR-05-02) |
| `last_synced_at` | TIMESTAMP | 마지막 온체인 동기화 시각 |

> **avg_rating 갱신:** `RatingSubmitted` 이벤트 수신 시 `avg_rating = (rating_sum + new_rating) / (rating_count + 1)` 공식으로 즉시 갱신. `NUMERIC(3,2)` 타입으로 최대 9.99까지 저장 가능 (실사용 범위 1.00~5.00).

> **진실의 원천(Source of Truth):** 별점 데이터의 최종 권위는 스마트 컨트랙트. `vote_cache`는 조회 성능을 위한 캐시이며, 불일치 시 온체인 값이 우선. 백엔드 재시작 시 마지막 동기화 블록 이후의 `RatingSubmitted` 이벤트를 재처리하여 누락된 평가를 복구한다 (catch-up reconciliation).

**rating_distribution 테이블** (별점 분포 캐시)

| 컬럼 | 타입 | 설명 |
|------|------|------|
| `drama_id` | INTEGER NOT NULL REFERENCES dramas(id) | 드라마 ID |
| `star` | SMALLINT NOT NULL CHECK (star BETWEEN 1 AND 5) | 별점 (1~5) |
| `count` | BIGINT DEFAULT 0 | 해당 별점을 준 평가자 수 |
| PRIMARY KEY | `(drama_id, star)` | 드라마별·별점별 1행 보장 |

> **용도:** SCR-03 드라마 상세 화면의 별점 분포 바차트(1점~5점 각각의 비율) 표시에 사용. `RatingSubmitted` 이벤트 수신 시 `count`를 INCREMENT하여 갱신. 초기화: 드라마 등록 시 star 1~5에 대해 각 count=0인 5개 행 INSERT.

**vote_votes 테이블** (평가 이력 오프체인 인덱스)

| 컬럼 | 타입 | 설명 |
|------|------|------|
| `id` | SERIAL PRIMARY KEY | - |
| `drama_id` | INTEGER NOT NULL REFERENCES dramas(id) | 드라마 ID |
| `voter_address` | VARCHAR(42) NOT NULL | 평가자 지갑 주소 (소문자 정규화) |
| `rating` | SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5) | 제출한 별점 |
| `voted_at` | TIMESTAMP NOT NULL DEFAULT NOW() | 평가 시각 |
| `transaction_hash` | VARCHAR(66) | 트랜잭션 해시 |
| UNIQUE | `(drama_id, voter_address)` | 동일 지갑 중복 행 방지 |

> **용도:** 드라마 상세 화면(SCR-03)의 "최근 평가자 주소" 표시에 사용. `RatingSubmitted` 이벤트 리스너가 수신 시 삽입. 온체인 `starRating` mapping이 진실의 원천이며 이 테이블은 조회 최적화용 캐시.

**vote_cache_history 테이블** (순위 변동 추적용 일일 스냅샷)

| 컬럼 | 타입 | 설명 |
|------|------|------|
| `id` | SERIAL PRIMARY KEY | - |
| `drama_id` | INTEGER NOT NULL REFERENCES dramas(id) | 드라마 ID |
| `avg_rating` | NUMERIC(3,2) NOT NULL | 해당 날짜 기준 평균 별점 |
| `rating_count` | BIGINT NOT NULL | 해당 날짜 기준 평가 참여자 수 |
| `rank_position` | INTEGER NOT NULL | 해당 날짜 기준 순위 |
| `recorded_date` | DATE NOT NULL | 스냅샷 날짜 |
| UNIQUE | `(drama_id, recorded_date)` | 날짜당 드라마 1행 보장 |

> **스냅샷 주기:** 매일 자정(UTC 00:00) 스케줄러가 현재 `vote_cache`를 읽어 `vote_cache_history`에 삽입. 전일 대비 순위 변동(▲/▼/─)은 현재 순위와 `recorded_date = TODAY - 1`의 `rank_position` 비교로 계산.

**sync_state 테이블** (이벤트 리스너 체크포인트)

| 컬럼 | 타입 | 설명 |
|------|------|------|
| `key` | VARCHAR(50) PRIMARY KEY | 상태 키 (예: `'last_processed_block'`) |
| `value` | VARCHAR(200) NOT NULL | 상태 값 (예: `'5890123'`) |
| `updated_at` | TIMESTAMP DEFAULT NOW() | 마지막 갱신 시각 |

> **용도:** 백엔드 이벤트 리스너가 처리한 마지막 블록 번호를 저장. 재시작 시 이 블록 이후부터 `RatingSubmitted` / `DramaActiveChanged` 이벤트를 `queryFilter`로 재처리하여 누락 없이 복구.

**OTT별 순위 집계 쿼리** (별도 테이블 불필요, dramas + vote_cache 조인으로 계산)

현재 OTT 순위 (평균 별점 기준):
```sql
SELECT d.ott_platform,
       SUM(vc.rating_sum)   AS total_rating_sum,
       SUM(vc.rating_count) AS total_rating_count,
       CASE WHEN SUM(vc.rating_count) > 0
            THEN ROUND(SUM(vc.rating_sum)::NUMERIC / SUM(vc.rating_count), 2)
            ELSE 0
       END AS avg_rating,
       COUNT(d.id) AS drama_count,
       ROW_NUMBER() OVER (
           ORDER BY CASE WHEN SUM(vc.rating_count) > 0
                         THEN SUM(vc.rating_sum)::NUMERIC / SUM(vc.rating_count)
                         ELSE 0 END DESC
       ) AS rank
FROM dramas d
JOIN vote_cache vc ON d.id = vc.drama_id
WHERE d.blockchain_status = 'confirmed'
GROUP BY d.ott_platform
ORDER BY avg_rating DESC;
```

전일 대비 OTT 순위 변동 (`vote_cache_history`에서 파생):
```sql
WITH yesterday AS (
    SELECT d.ott_platform,
           ROUND(SUM(vch.avg_rating * vch.rating_count) / NULLIF(SUM(vch.rating_count), 0), 2) AS avg_rating,
           ROW_NUMBER() OVER (
               ORDER BY SUM(vch.avg_rating * vch.rating_count) / NULLIF(SUM(vch.rating_count), 0) DESC
           ) AS rank
    FROM dramas d
    JOIN vote_cache_history vch ON d.id = vch.drama_id
    WHERE vch.recorded_date = CURRENT_DATE - INTERVAL '1 day'
    GROUP BY d.ott_platform
)
SELECT today.ott_platform, today.rank AS current_rank,
       COALESCE(yesterday.rank, 0) AS yesterday_rank
FROM ( /* 위 현재 OTT 순위 쿼리 */ ) today
LEFT JOIN yesterday USING (ott_platform);
```

#### 2.6.2 온체인 데이터

| 데이터 | 저장 위치 | 비고 |
|--------|----------|------|
| 별점 기록 (rater address + dramaId + rating) | 스마트 컨트랙트 `starRating` mapping | 불변, 영구 보존 |
| 드라마별 별점 합계 | 스마트 컨트랙트 `dramas[id].ratingSum` | 실시간 집계 |
| 드라마별 평가 참여자 수 | 스마트 컨트랙트 `dramas[id].ratingCount` | 실시간 집계 |
| 드라마 활성화 여부 | 스마트 컨트랙트 `dramas[id].active` | - |

### 2.7 API 명세

#### 2.7.1 드라마 API

| Method | Endpoint | 설명 | 인증 |
|--------|----------|------|------|
| `GET` | `/api/dramas` | 드라마 목록 조회 (쿼리: `ott`, `sort`, `page`) | 불필요 |
| `GET` | `/api/dramas/rankings` | 전체 드라마 평균 별점 순위 (`:id` 라우트보다 먼저 등록 필요) | 불필요 |
| `GET` | `/api/dramas/:id` | 드라마 상세 조회 | 불필요 |
| `GET` | `/api/ott/rankings` | OTT별 순위 | 불필요 |
| `GET` | `/api/admin/auth-nonce` | EIP-191 서명용 nonce 발급 (쿼리: `address`) | 불필요 |
| `POST` | `/api/admin/dramas` | 드라마 등록 | Owner 서명 검증 |
| `PATCH` | `/api/admin/dramas/:id` | 드라마 메타데이터 수정 (제목, OTT, 포스터) | Owner 서명 검증 |
| `PATCH` | `/api/admin/dramas/:id/blockchain-status` | 온체인 등록 상태 갱신 (`pending`→`confirmed`/`failed`) | Owner 서명 검증 |
| `DELETE` | `/api/admin/dramas/:id` | DB 레코드 삭제 (미확정 드라마 정리용. 온체인 등록 완료 드라마는 `setDramaActive(id, false)`로 비활성화) | Owner 서명 검증 |
| `POST` | `/api/admin/upload/poster` | IPFS 포스터 업로드 | Owner 서명 검증 |

> **라우팅 주의:** Express/Fastify에서 `GET /api/dramas/rankings`는 반드시 `GET /api/dramas/:id` 보다 먼저 등록해야 한다. 그렇지 않으면 "rankings" 문자열이 `:id` 파라미터로 처리된다.

> **DELETE vs 비활성화:** `DELETE /api/admin/dramas/:id`는 `blockchain_status = 'pending'` 또는 `'failed'` 상태의 미확정 드라마를 DB에서 제거할 때 사용한다. 온체인에 이미 등록된(`blockchain_status = 'confirmed'`) 드라마는 컨트랙트 레벨에서 삭제가 불가능하므로 `setDramaActive(id, false)` 호출로 비활성화하고 DB `is_active`를 동기화한다.

> **blockchain_status 갱신 주체:** `PATCH /api/admin/dramas/:id/blockchain-status`는 프론트엔드가 트랜잭션 컨펌 후 명시적으로 호출하거나, 백엔드 이벤트 리스너가 `DramaRegistered` 이벤트 수신 시 자동 갱신하는 폴백(fallback) 용도로 사용한다. 이벤트 리스너 자동 갱신이 정상 경로이며 API는 보조 수단이다.

#### 2.7.2 주요 API 요청/응답 스키마

**GET /api/dramas** — 드라마 목록

```
Query: ?ott=netflix&sort=popular&page=1&per_page=20

Response 200:
{
  "data": [
    {
      "id": 1,
      "title": "오징어게임 시즌2",
      "ott_platform": "netflix",
      "ott_display_name": "Netflix",
      "poster_url": "https://gateway.pinata.cloud/ipfs/QmXxx...",
      "avg_rating": 4.2,          // 평균 별점 (소수점 1자리)
      "rating_count": 3456,       // 평가 참여자 수
      "rank": 1,
      "rank_change": "UP",        // "UP" | "DOWN" | "SAME" | "NEW"
      "is_active": true,
      "user_rating": 0            // 쿼리 파라미터 ?voter=0x... 전달 시 포함. 0=미평가, 1~5=제출한 별점
    }
  ],
  "pagination": { "page": 1, "per_page": 20, "total": 45 }
}
```

**GET /api/dramas/rankings** — 전체 순위 (상위 N개)

```
Query: ?limit=10

Response 200:
{
  "data": [
    {
      "rank": 1,
      "drama_id": 1,
      "title": "오징어게임 시즌2",
      "ott_display_name": "Netflix",
      "poster_url": "https://...",
      "avg_rating": 4.2,
      "rating_count": 3456,
      "rank_change": "SAME"
    }
  ],
  "updated_at": "2026-05-10T12:00:00Z"
}
```

**GET /api/dramas/:id** — 드라마 상세

```
Response 200:
{
  "id": 1,
  "title": "오징어게임 시즌2",
  "ott_platform": "netflix",
  "ott_display_name": "Netflix",
  "poster_url": "https://gateway.pinata.cloud/ipfs/QmXxx...",
  "poster_ipfs_cid": "QmXxx...",
  "avg_rating": 4.2,
  "rating_count": 3456,
  "rating_distribution": {       // 별점 분포 (바차트용)
    "1": 120,
    "2": 230,
    "3": 580,
    "4": 1200,
    "5": 1326
  },
  "rank": 1,
  "rank_change": "SAME",
  "is_active": true,
  "recent_voters": [
    { "address": "0xABCD...1234", "rating": 5 },
    { "address": "0x5678...EFGH", "rating": 4 }
  ],
  "contract_address": "0xCONTRACT...",
  "etherscan_url": "https://sepolia.etherscan.io/address/0xCONTRACT...#events"
}

Response 404:
{ "error": "Drama not found" }
```

**GET /api/ott/rankings** — OTT별 순위

```
Response 200:
{
  "data": [
    {
      "ott_platform": "netflix",
      "ott_display_name": "Netflix",
      "avg_rating": 4.1,          // OTT 전체 평균 별점
      "total_rating_count": 45678, // OTT 전체 평가 참여자 수
      "drama_count": 12,
      "rank": 1,
      "rank_change": "SAME"
    }
  ],
  "total_rating_count_all": 150000
}
```

**POST /api/admin/upload/poster** — IPFS 이미지 업로드

```
Request: multipart/form-data
  file: <이미지 파일>  (JPG/PNG/WebP, ≤ 5MB)

Response 200:
{
  "cid": "QmXxx...",
  "url": "https://gateway.pinata.cloud/ipfs/QmXxx..."
}

Response 400:
{ "error": "File too large" | "Unsupported file type" }
```

**POST /api/admin/dramas** — 드라마 등록

```
Request:
{
  "title": "드라마 제목",
  "ott_platform": "netflix",
  "poster_ipfs_cid": "QmXxx..."
}

Response 201:
{
  "id": 5,
  "title": "드라마 제목",
  "ott_platform": "netflix",
  "poster_ipfs_cid": "QmXxx...",
  "blockchain_status": "pending",
  "is_active": true,
  "created_at": "2026-05-10T00:00:00Z"
}
```

**PATCH /api/admin/dramas/:id/blockchain-status** — 트랜잭션 컨펌 후 상태 갱신

```
Request:
{
  "blockchain_status": "confirmed"   // "confirmed" | "failed"
}

Response 200:
{ "id": 5, "blockchain_status": "confirmed" }
```

**PATCH /api/admin/dramas/:id** — 드라마 메타데이터 수정

```
Request (변경할 필드만 포함):
{
  "title": "수정된 제목",
  "ott_platform": "wavve",
  "poster_ipfs_cid": "QmYyy..."
}

Response 200:
{ "id": 5, "title": "수정된 제목", "ott_platform": "wavve", ... }
```

**DELETE /api/admin/dramas/:id** — DB 레코드 삭제 (`pending`/`failed` 상태 드라마 정리용)

```
Response 200:
{ "id": 5, "deleted": true }

Response 409:
{ "error": "Cannot delete confirmed drama. Use setDramaActive(id, false) instead." }
```

> 온체인에 이미 등록된 드라마(`blockchain_status = 'confirmed'`)는 삭제할 수 없다. 비활성화는 컨트랙트 `setDramaActive(id, false)` 호출로 처리한다.

> **공통 오류 응답:**
> - `401`: Authorization 헤더 없음 또는 서명 검증 실패 → `{ "error": "Unauthorized" }`
> - `403`: owner 주소 불일치 → `{ "error": "Forbidden" }`
> - `500`: 서버 내부 오류 → `{ "error": "Internal server error" }`

#### 2.7.3 관리자 API 인증 방식

> **프론트엔드 vs 백엔드 인증 구분:**
> - **프론트엔드(UI 접근 제어):** 연결된 지갑 주소를 `contract.owner()` 온체인 호출 결과와 비교. 일치하면 관리자 UI 노출. RPC 연결이 필요하므로 MetaMask가 활성 상태여야 함.
> - **백엔드(API 접근 제어):** EIP-191 서명 검증 후 복원된 주소를 서버의 `OWNER_ADDRESS` 환경 변수와 비교. 컨트랙트 호출 없이 검증 가능.
>
> 두 방식은 독립적으로 동작하며, 프론트엔드 우회 시도를 백엔드에서 2차로 차단한다.

**서명 메시지 형식 (EIP-191)**

```
Admin Auth\nTimestamp: {unix_timestamp}\nNonce: {nonce}
```

**요청 헤더:**

```
Authorization: Bearer {unix_timestamp}:{nonce}:{EIP-191-signature}
```

**검증 절차:**

1. `unix_timestamp`가 서버 현재 시각 ±5분 이내인지 확인 (재생 공격 방지 1차)
2. `nonce`가 Redis/DB의 사용된 nonce 목록에 없는지 확인 (재생 공격 방지 2차). 사용된 nonce는 10분 TTL로 저장
3. 위 메시지 형식으로 서명 복원(`ethers.verifyMessage(message, signature)`)
4. 복원된 주소가 `OWNER_ADDRESS` 환경 변수와 일치하는지 확인 (대소문자 무관 비교)

**nonce 발급 엔드포인트 (선택):**

```
GET /api/admin/auth-nonce
Response: { nonce: "uuid-v4", timestamp: 1715357123 }
```

클라이언트가 nonce를 직접 생성해도 무방하나, 서버 타임스탬프를 같이 받아 시계 오차를 보정할 수 있다.

> **보안 참고:** 타임스탬프만으로는 동일 서명이 ±5분 내에 재사용(replay)될 수 있으므로 nonce를 병행 사용한다. `localhost` 개발 환경에서는 HTTP를 허용하며, staging/production 환경에서는 HTTPS 필수.

### 2.8 비기능 요구사항

#### 2.8.1 성능

| 항목 | 요구사항 |
|------|---------|
| API 응답 시간 | 드라마 목록/순위 조회 ≤ 500ms (캐시 사용) |
| 트랜잭션 컨펌 대기 | Sepolia 평균 블록 시간 ~12초, UI에 단계별 진행 상태 표시 |
| 동시 사용자 | 100명 동시 조회 지원 |
| 순위 쿼리 최적화 | `vote_cache(avg_rating DESC, last_vote_at DESC)` 복합 인덱스 적용 |

#### 2.8.2 보안

| 항목 | 요구사항 |
|------|---------|
| 관리자 API | EIP-191 서명 기반 인증, HTTPS 필수 |
| 입력 검증 | 모든 API 입력값 서버 사이드 검증 (XSS, SQL Injection 방지) |
| CORS | 허용 오리진 명시적 설정 |
| IPFS CID | 업로드된 파일의 MIME 타입 및 크기 (≤ 5MB) 검증 |

#### 2.8.3 가용성

| 항목 | 요구사항 |
|------|---------|
| 서비스 가용성 | ≥ 99% (조회 기능은 블록체인 연결 없이도 DB 캐시로 서비스 가능) |
| 블록체인 연결 장애 | 별점 평가 기능만 일시 중단, 조회 기능은 캐시 데이터로 유지 |
| 이벤트 리스너 신뢰성 | 백엔드 재시작 시 마지막 처리 블록 번호를 DB에 저장하고, 시작 시 해당 블록 이후의 `RatingSubmitted` 이벤트를 `queryFilter`로 재처리하여 누락 평가 복구 |
| 캐시-온체인 정합성 | 주기적(1시간) reconciliation으로 `vote_cache`와 `getDramaStats()` 불일치 감지 및 자동 보정 |

#### 2.8.4 접근성 및 호환성

| 항목 | 요구사항 |
|------|---------|
| 브라우저 | Chrome (최신 버전 기준) |
| MetaMask | Chrome Extension v10.0 이상 |
| 반응형 | 데스크탑(1920×1080) 기준 최적화, 태블릿/모바일 기본 지원 |
| 화면 읽기 | 주요 UI 요소 aria-label 제공 |

### 2.9 환경 변수 명세

#### 2.9.1 프론트엔드 (.env.local)

```
# 컨트랙트
NEXT_PUBLIC_CONTRACT_ADDRESS=0x배포된_컨트랙트_주소
NEXT_PUBLIC_CHAIN_ID=11155111
NEXT_PUBLIC_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY

# 백엔드 API
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000

# IPFS 게이트웨이 (순서대로 폴백)
NEXT_PUBLIC_IPFS_GATEWAY_1=https://gateway.pinata.cloud/ipfs
NEXT_PUBLIC_IPFS_GATEWAY_2=https://ipfs.io/ipfs

# Etherscan
NEXT_PUBLIC_ETHERSCAN_BASE_URL=https://sepolia.etherscan.io
```

**IPFS 이미지 URL 생성 규칙:**
```javascript
// poster_ipfs_cid = "QmXxx..." → 표시 URL
const posterUrl = `${process.env.NEXT_PUBLIC_IPFS_GATEWAY_1}/${cid}`;
// 로딩 실패 시 GATEWAY_2로 폴백
// 예: https://gateway.pinata.cloud/ipfs/QmXxx...
```

**Etherscan 평가 기록 링크 생성 규칙:**
```javascript
// 특정 드라마의 RatingSubmitted 이벤트 필터 URL
const etherscanUrl =
  `${ETHERSCAN_BASE_URL}/address/${CONTRACT_ADDRESS}` +
  `#events`;
// 드라마별 필터는 프론트엔드에서 이벤트 로그를 queryFilter로 조회하거나
// Etherscan 이벤트 탭에서 수동 확인
```

#### 2.9.2 백엔드 (.env)

```
# 서버
PORT=4000
NODE_ENV=development
CORS_ORIGINS=http://localhost:3000

# 데이터베이스
DATABASE_URL=postgresql://postgres:password@localhost:5432/drama_voting

# 블록체인
CONTRACT_ADDRESS=0x배포된_컨트랙트_주소
RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
OWNER_ADDRESS=0x관리자_지갑_주소

# IPFS (Pinata)
PINATA_API_KEY=your_pinata_api_key
PINATA_SECRET_KEY=your_pinata_secret_key
PINATA_GATEWAY=https://gateway.pinata.cloud/ipfs

# 관리자 인증 (nonce 저장 방식)
# Redis 사용 시:
REDIS_URL=redis://localhost:6379
# Redis 미사용 시 PostgreSQL 사용 (별도 설정 불필요)
USE_REDIS_FOR_NONCE=false
```

#### 2.9.3 컨트랙트 배포 (.env — Hardhat 전용)

```
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
DEPLOYER_PRIVATE_KEY=0x배포자_프라이빗_키   # 절대 커밋 금지
ETHERSCAN_API_KEY=your_etherscan_api_key    # verify용 (선택)
```

### 2.10 제약사항 및 가정

| 구분 | 내용 |
|------|------|
| 네트워크 | Ethereum Sepolia Testnet 전용 (Chain ID: 11155111). 메인넷 미지원 |
| 지갑 | MetaMask Chrome Extension 전제. 다른 지갑 미지원 |
| 가스비 | Sepolia ETH는 무료 faucet으로 수급. 사용자가 가스비 부담 |
| 이미지 | IPFS 게이트웨이를 통한 이미지 로딩. 폴백 게이트웨이(최소 2개)를 환경 변수로 설정 |
| 관리자 | 1인 단독 관리자 (멀티시그 미지원) |
| OTT 범위 | Netflix, Wavve, Disney+, Tving, 기타(Other)로 고정. 추가 시 DB ENUM 변경 필요 |
| 평가 후 즉시 갱신 | 평가 성공 후 프론트엔드는 `contract.getDramaStats(id)`를 직접 호출하여 평균 별점·참여자 수를 즉시 표시. 백엔드 캐시 동기화를 기다리지 않는다 |
| 비밀키 관리 | `DEPLOYER_PRIVATE_KEY`는 `.gitignore`에 포함하고 절대 커밋하지 않는다 |

---

## 3. 화면 설계서 (Screen Design)

### 3.1 전체 화면 목록

| 화면 ID | 화면명 | 경로 | 접근 권한 |
|---------|--------|------|----------|
| SCR-01 | 메인 / 드라마 랭킹 홈 | `/` | 전체 공개 |
| SCR-02 | OTT별 랭킹 | `/ranking/ott` | 전체 공개 |
| SCR-03 | 드라마 상세 | `/drama/:id` | 전체 공개 |
| SCR-04 | 별점 평가 확인 모달 | (모달) | 지갑 연결 사용자 |
| SCR-05 | 트랜잭션 처리 오버레이 | (오버레이) | 지갑 연결 사용자 |
| SCR-06 | 관리자 인증 | `/admin` | 관리자(Owner) |
| SCR-07 | 관리자 드라마 목록 | `/admin/dramas` | 관리자(Owner) |
| SCR-08 | 드라마 등록 | `/admin/dramas/new` | 관리자(Owner) |
| SCR-09 | 드라마 수정 | `/admin/dramas/:id/edit` | 관리자(Owner) |

---

### 3.2 공통 컴포넌트

#### 3.2.1 헤더 (Global Header)

**배치:** 모든 페이지 최상단 고정

| 영역 | 요소 | 동작 |
|------|------|------|
| 좌측 | 서비스 로고 + 서비스명 | 클릭 시 `/` 이동 |
| 중앙 | 네비게이션: "드라마 순위" / "OTT 순위" | 각 페이지로 이동 |
| 우측 | 지갑 연결 버튼 or 연결된 주소 표시 | 미연결: "지갑 연결" 버튼 / 연결됨: `0x1234...5678` + 드롭다운(연결 해제) |
| 우측 | 네트워크 뱃지 | "Sepolia" 표시. 잘못된 네트워크이면 빨간색 경고 뱃지 |

**상태별 지갑 버튼 표시:**
- `미설치`: "MetaMask 설치 필요" (클릭 시 안내 팝업)
- `미연결`: "지갑 연결" (파란색 버튼)
- `연결 중`: "연결 중..." (로딩 스피너)
- `연결됨, 잘못된 네트워크`: 주소 표시 + 빨간 "Sepolia로 전환" 버튼
- `연결됨, Sepolia`: 주소 표시 (초록 점)

#### 3.2.2 드라마 카드 컴포넌트

| 요소 | 설명 |
|------|------|
| 포스터 이미지 | IPFS CID 기반 이미지 (16:9 또는 2:3 비율, 로딩 중 스켈레톤) |
| OTT 뱃지 | 카드 상단 좌측 (Netflix: 빨강, Wavve: 파랑, Disney+: 남색, Tving: 빨강계열) |
| 순위 번호 | 카드 상단 우측 (1~3위: 골드/실버/브론즈 강조) |
| 드라마 제목 | 포스터 하단 |
| 평균 별점 | 별 아이콘(★) + 소수점 1자리 숫자 (예: ★ 4.2) |
| 참여자 수 | 별점 옆 "N명 참여" 표시 |
| 평가 여부 | 지갑 연결 시: 평가 완료 = 별 채워짐(N점★) / 미평가 = 빈 별 |
| 평가 버튼 | 미평가 + 지갑 연결: "별점 주기" 버튼 활성 / 평가 완료: "평가 완료(N점★)" 비활성 / 미연결: "지갑을 연결하세요" 툴팁 |

---

### 3.3 메인 / 드라마 랭킹 홈 화면 (SCR-01)

**경로:** `/`

#### 레이아웃 구성

```
┌────────────────────────────────────────────────────────┐
│  [헤더: 로고 | 네비게이션 | 지갑 연결]                      │
├────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────┐  │
│  │  히어로 섹션                                        │  │
│  │  "OTT 오리지널 드라마 별점 랭킹"                        │  │
│  │  부제: 좋아하는 드라마에 별점을 주고 순위를 확인하세요        │  │
│  └──────────────────────────────────────────────────┘  │
├────────────────────────────────────────────────────────┤
│  OTT 필터 탭: [전체] [Netflix] [Wavve] [Disney+] [Tving] │
├────────────────────────────────────────────────────────┤
│  정렬 옵션: [인기순(기본)] [최신 등록순]                     │
├────────────────────────────────────────────────────────┤
│  드라마 카드 그리드 (3열 또는 4열)                          │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                  │
│  │ 카드1 │ │ 카드2 │ │ 카드3 │ │ 카드4 │                  │
│  └──────┘ └──────┘ └──────┘ └──────┘                  │
│  ...                                                  │
├────────────────────────────────────────────────────────┤
│  페이지네이션 또는 "더 보기" 버튼                            │
└────────────────────────────────────────────────────────┘
```

#### 기능 명세

| 기능 | 상세 |
|------|------|
| OTT 필터 탭 | 탭 선택 시 해당 OTT 드라마만 필터링. URL 쿼리 파라미터(`?ott=netflix`)로 상태 유지 |
| 정렬 옵션 | 인기순(평균 별점 내림차순) / 최신 등록순 |
| 드라마 카드 | 클릭 시 해당 드라마 상세 페이지(SCR-03)로 이동 |
| 평가 버튼 | 카드 내 "별점 주기" 버튼 클릭 시 평가 확인 모달(SCR-04) 표시 |
| 실시간 업데이트 | 평가 완료 후 해당 카드의 평균 별점 및 순위 즉시 반영 |
| 빈 상태 | 선택한 OTT에 드라마 없을 경우 "등록된 드라마가 없습니다" 안내 |

---

### 3.4 OTT별 랭킹 화면 (SCR-02)

**경로:** `/ranking/ott`

#### 레이아웃 구성

```
┌────────────────────────────────────────────────────────┐
│  [헤더]                                                │
├────────────────────────────────────────────────────────┤
│  페이지 타이틀: "OTT 플랫폼 인기 순위"                       │
├────────────────────────────────────────────────────────┤
│  OTT 순위 카드 (세로 목록)                                 │
│  ┌─────────────────────────────────────────────────┐   │
│  │  🥇 1위  Netflix    [로고]   ★4.3  12,456명  →  │   │
│  └─────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────┐   │
│  │  🥈 2위  Wavve      [로고]   ★4.1   9,821명  →  │   │
│  └─────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────┐   │
│  │  🥉 3위  Disney+    [로고]   ★3.9   7,620명  →  │   │
│  └─────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────┐   │
│  │   4위  Tving       [로고]   ★3.7   5,410명  →   │   │
│  └─────────────────────────────────────────────────┘   │
├────────────────────────────────────────────────────────┤
│  전체 총 참여자 수: XX,XXX명                              │
└────────────────────────────────────────────────────────┘
```

#### 기능 명세

| 기능 | 상세 |
|------|------|
| OTT 순위 카드 | 평균 별점 내림차순. 순위 번호, OTT 로고, OTT명, 평균 별점(★N.N), 참여자 수 표시 |
| 순위 아이콘 | 1위: 금메달, 2위: 은메달, 3위: 동메달, 4위~: 숫자 |
| 순위 변동 | 전일 대비 상승(▲ 초록), 하락(▼ 빨강), 유지(─) 표시 |
| 상세 이동 | 카드 클릭 / "→" 버튼 클릭 시 해당 OTT 필터가 적용된 메인 페이지(`/?ott=netflix`)로 이동 |
| 전체 총계 | 하단에 모든 OTT의 총 참여자 수 표시 |
| 차트 | (선택) 파이 차트 또는 바 차트로 OTT별 참여자 비율 시각화 |

---

### 3.5 드라마 상세 화면 (SCR-03)

**경로:** `/drama/:id`

#### 레이아웃 구성

```
┌────────────────────────────────────────────────────────┐
│  [헤더]                                                │
├────────────────────────────────────────────────────────┤
│  ← 뒤로 가기                                           │
├──────────────────┬─────────────────────────────────────┤
│  포스터 이미지    │  드라마 정보                           │
│  (2:3 비율)      │                                     │
│                  │  [OTT 뱃지]  Netflix                │
│                  │  드라마 제목 (대형 폰트)               │
│                  │                                     │
│                  │  ★ 4.2  (3,456명 참여)              │
│                  │  현재 순위: # 3위                    │
│                  │                                     │
│                  │  별점 분포:                          │
│                  │  5★ ████████████  45%              │
│                  │  4★ ██████████    35%              │
│                  │  3★ ████          17%              │
│                  │  2★ █              2%              │
│                  │  1★ █              1%              │
│                  │                                     │
│                  │  ☆ ☆ ☆ ☆ ☆  (별점 선택)            │
│                  │  ┌──────────────────────────────┐  │
│                  │  │  [평가하기] 또는 [평가 완료★N]  │  │
│                  │  └──────────────────────────────┘  │
│                  │                                     │
│                  │  [Etherscan에서 평가 기록 확인 →]    │
├──────────────────┴─────────────────────────────────────┤
│  최근 평가자 섹션                                        │
│  최근: 0xABCD...1234 (★5)  |  0x5678...EFGH (★4)  │
└────────────────────────────────────────────────────────┘
```

#### 기능 명세

| 기능 | 상세 |
|------|------|
| 포스터 이미지 | IPFS 게이트웨이를 통한 이미지 로딩. 로딩 중 스켈레톤 표시. 로딩 실패 시 기본 이미지 |
| 별점 분포 바차트 | 1~5점별 참여자 수 비율을 가로 바로 시각화. 비율(%) 및 절대 수 함께 표시 |
| 별점 선택 UI | 인터랙티브 별(☆→★) 1~5점 선택. 호버 시 미리 채워짐 |
| 평가 버튼 상태 | 미연결: 회색 비활성 + "지갑을 연결하세요" / 미평가: 파란 "평가하기" / 평가 완료: 초록 "평가 완료 N점★" 비활성 |
| 평가하기 클릭 | 별점 미선택 시 안내 메시지 → 평가 확인 모달(SCR-04) 표시 |
| Etherscan 링크 | 드라마 ID에 해당하는 RatingSubmitted 이벤트 필터 URL로 외부 링크 |
| 최근 평가자 | `vote_votes` 테이블에서 가장 최근 평가자 주소(최대 10건)와 제출 별점 표시 (축약형) |
| 뒤로 가기 | 이전 화면 또는 메인으로 이동 |

---

### 3.6 별점 평가 확인 모달 (SCR-04)

**트리거:** 드라마 카드 또는 상세 화면의 "평가하기" 버튼 클릭

#### 레이아웃 구성

```
┌───────────────────────────────────────┐
│            별점 평가 확인               │
├───────────────────────────────────────┤
│  [포스터 썸네일]  드라마 제목             │
│                  OTT: Netflix          │
│                  현재 평균: ★ 4.2      │
│                  참여자: 3,456명       │
├───────────────────────────────────────┤
│       선택한 별점: ★ ★ ★ ★ ☆  (4점)   │
├───────────────────────────────────────┤
│  ℹ️ 한 번 제출하면 수정할 수 없습니다.   │
│  MetaMask에서 트랜잭션을 승인해주세요.    │
├───────────────────────────────────────┤
│  [취소]            [평가하기 →]         │
└───────────────────────────────────────┘
```

#### 기능 명세

| 기능 | 상세 |
|------|------|
| 드라마 정보 확인 | 포스터 썸네일, 제목, OTT, 현재 평균 별점, 참여자 수 표시 |
| 선택 별점 확인 | 사용자가 선택한 별점을 시각적 별(★)로 표시 |
| 평가 불가역성 안내 | "블록체인에 기록되면 수정 불가" 안내 문구 |
| 취소 버튼 | 모달 닫기, 아무 동작 없음 |
| 평가하기 버튼 | MetaMask 트랜잭션 요청 발생 → 트랜잭션 처리 오버레이(SCR-05)로 전환 |
| 배경 클릭 / ESC | 모달 닫기 |

---

### 3.7 트랜잭션 처리 오버레이 (SCR-05)

**표시 조건:** MetaMask 트랜잭션 제출 후 컨펌까지

#### 상태별 화면

**[대기 중 — MetaMask 팝업 열린 상태]**
```
┌───────────────────────────────────────┐
│                                       │
│      🦊 MetaMask에서 트랜잭션을         │
│         승인해주세요                    │
│                                       │
│      [처리 중 스피너]                   │
│                                       │
│      [취소]                            │
└───────────────────────────────────────┘
```

**[트랜잭션 제출됨 — 블록 컨펌 대기]**
```
┌───────────────────────────────────────┐
│                                       │
│      ⛓ 블록체인에 기록 중...            │
│      예상 대기 시간: ~12초              │
│                                       │
│      [프로그레스 바]                    │
│      트랜잭션 해시: 0xABCD...          │
│      [Etherscan에서 확인 →]           │
└───────────────────────────────────────┘
```

**[평가 성공]**
```
┌───────────────────────────────────────┐
│                                       │
│         ✅ 평가 완료!                  │
│                                       │
│      드라마명에 N점★ 평가가 기록되었습니다. │
│      현재 평균: ★4.2  |  순위: #3위    │
│                                       │
│      [확인]                            │
└───────────────────────────────────────┘
```

**[오류 발생]**
```
┌───────────────────────────────────────┐
│                                       │
│         ❌ 평가 실패                   │
│                                       │
│      [오류 원인 메시지]                  │
│      예: "이미 평가한 드라마입니다"       │
│      예: "MetaMask에서 거부되었습니다"   │
│                                       │
│      [닫기]                            │
└───────────────────────────────────────┘
```

#### 기능 명세

| 상태 | 동작 |
|------|------|
| MetaMask 대기 | 사용자가 MetaMask 팝업에서 승인 또는 거부 대기. 취소 버튼 클릭 시 오버레이를 닫고 평가를 취소함. MetaMask 팝업 자체는 dApp에서 프로그래밍적으로 닫을 수 없으며 사용자가 MetaMask에서 직접 닫아야 함 |
| 트랜잭션 제출 | 트랜잭션 해시 표시, Etherscan 링크 제공. 배경 클릭 비활성화 (이탈 방지) |
| 평가 성공 | 업데이트된 평균 별점과 순위 표시. "확인" 클릭 시 오버레이 닫고 화면 갱신 |
| 오류 처리 | 오류 코드별 사용자 친화적 메시지 (이중 평가 / 사용자 거부 / 가스 부족 / 네트워크 오류 분기) |

---

### 3.8 관리자 인증 화면 (SCR-06)

**경로:** `/admin`

#### 레이아웃 구성

```
┌────────────────────────────────────────┐
│  [헤더]                                │
├────────────────────────────────────────┤
│                                        │
│       🔐 관리자 페이지                  │
│                                        │
│  관리자 권한은 스마트 컨트랙트의         │
│  Owner 지갑 주소에만 부여됩니다.         │
│                                        │
│  ┌────────────────────────────────┐    │
│  │    🦊 MetaMask로 관리자 인증    │    │
│  └────────────────────────────────┘    │
│                                        │
│  ─── 또는 ───                          │
│                                        │
│  [이미 연결된 경우 Owner 확인 중...]     │
│                                        │
└────────────────────────────────────────┘
```

#### 기능 명세

| 기능 | 상세 |
|------|------|
| MetaMask 연결 버튼 | 클릭 시 MetaMask 연결 요청 발생 |
| Owner 검증 | 연결된 주소 == `contract.owner()` 이면 `/admin/dramas`로 자동 이동 |
| 권한 없음 | 연결 후 owner가 아니면 "접근 권한이 없습니다. 관리자 지갑으로 연결하세요." 경고 표시 |
| 이미 연결됨 | 페이지 진입 시 이미 지갑이 연결되어 있으면 자동으로 owner 확인 후 리디렉션 |

---

### 3.9 관리자 드라마 목록 화면 (SCR-07)

**경로:** `/admin/dramas`  
**접근 조건:** Owner 지갑 연결 필수

#### 레이아웃 구성

```
┌────────────────────────────────────────────────────────────────┐
│  [헤더]                                                        │
├────────────────────────────────────────────────────────────────┤
│  관리자 > 드라마 관리                          [+ 드라마 등록]   │
├────────────────────────────────────────────────────────────────┤
│  검색: [드라마 제목 검색...]  필터: [전체 OTT ▼] [전체 상태 ▼]  │
├──────┬──────────────┬──────────┬──────────┬──────────┬─────────┤
│  ID  │  드라마 제목  │  OTT     │ 평균 별점 │ 참여자 수 │  상태    │  관리   │
├──────┼──────────────┼──────────┼──────────┼──────────┼──────────┼─────────┤
│  1   │  오징어게임2  │ Netflix  │  ★4.2   │  3,456  │  활성    │ 수정/숨김│
│  2   │  드라마B     │ Wavve    │  ★3.9   │  1,234  │  활성    │ 수정/숨김│
│  3   │  드라마C     │ Disney+  │  ★3.5   │    567  │  비활성  │ 수정/활성│
└──────┴──────────────┴──────────┴──────────┴──────────┴─────────┘
│  페이지네이션                                                    │
└────────────────────────────────────────────────────────────────┘
```

#### 기능 명세

| 기능 | 상세 |
|------|------|
| 드라마 등록 버튼 | 드라마 등록 화면(SCR-08)으로 이동 |
| 검색 | 드라마 제목 실시간 필터링 |
| OTT 필터 | 드롭다운으로 OTT별 필터링 |
| 상태 필터 | 활성/비활성 필터링 |
| 수정 | 드라마 수정 화면(SCR-09)으로 이동 |
| 숨김/활성 토글 | 드라마 비활성화(숨김)/재활성화. 확인 다이얼로그 표시 후 컨트랙트 `setDramaActive(id, bool)` 호출 → 컨펌 후 DB 동기화 |
| 평균 별점·참여자 수 | DB 캐시 값 표시. 온체인 값과 괴리 시 경고 아이콘 |
| 상태 표시 | 활성: 초록 뱃지 / 비활성: 회색 뱃지 |

---

### 3.10 드라마 등록 화면 (SCR-08)

**경로:** `/admin/dramas/new`

#### 레이아웃 구성

```
┌────────────────────────────────────────────────────────┐
│  [헤더]                                                │
├────────────────────────────────────────────────────────┤
│  관리자 > 드라마 관리 > 새 드라마 등록                    │
├────────────────────────────────────────────────────────┤
│                                                        │
│  드라마 제목 *                                          │
│  ┌──────────────────────────────────────────────────┐  │
│  │  드라마 제목을 입력하세요                           │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
│  OTT 플랫폼 *                                          │
│  ┌────────────────────────────┐                        │
│  │  플랫폼 선택 ▼              │                        │
│  │  ○ Netflix                │                        │
│  │  ○ Wavve                  │                        │
│  │  ○ Disney+                │                        │
│  │  ○ Tving                  │                        │
│  │  ○ 기타                   │                        │
│  └────────────────────────────┘                        │
│                                                        │
│  포스터 이미지 *                                        │
│  ┌──────────────────────────────────────────────────┐  │
│  │                                                  │  │
│  │   [이미지를 드래그하거나 클릭하여 업로드]            │  │
│  │   지원 형식: JPG, PNG, WebP / 최대 5MB            │  │
│  │                                                  │  │
│  └──────────────────────────────────────────────────┘  │
│  [이미지 미리보기 영역 — 업로드 시 표시]                  │
│                                                        │
│  [취소]                     [등록하기 →]                │
└────────────────────────────────────────────────────────┘
```

#### 기능 명세

| 기능 | 상세 |
|------|------|
| 드라마 제목 입력 | 필수 입력. 최대 200자. 특수문자 허용 |
| OTT 플랫폼 선택 | 드롭다운 또는 라디오 버튼. 필수 선택 |
| 이미지 업로드 | 드래그&드롭 또는 클릭하여 파일 선택. JPG/PNG/WebP, ≤ 5MB 검증 |
| 이미지 미리보기 | 선택 즉시 미리보기 표시. 크롭 기능(선택사항) |
| 등록하기 클릭 절차 | ① 유효성 검사 → ② IPFS 업로드 (로딩 표시) → ③ DB INSERT (`blockchain_status = 'pending'`) → ④ 컨트랙트 `registerDrama(dramaId)` MetaMask 서명 요청 → ⑤ 트랜잭션 컨펌 대기 → ⑥ `blockchain_status = 'confirmed'` 갱신 → ⑦ 성공 메시지. 트랜잭션 실패 시 `blockchain_status = 'failed'`로 갱신 후 재시도 버튼 표시 |
| 등록 진행 상태 | 단계별 진행 표시바: [IPFS 업로드 중] → [블록체인 등록 중] → [완료] |
| 오류 처리 | IPFS 업로드 실패 / 트랜잭션 거부 / 네트워크 오류 각각 안내 |
| 취소 | 드라마 목록 화면으로 돌아가기. 작성 내용 있을 경우 확인 다이얼로그 |

---

### 3.11 드라마 수정 화면 (SCR-09)

**경로:** `/admin/dramas/:id/edit`

#### 기능 명세

| 기능 | 상세 |
|------|------|
| 기존 정보 로드 | 진입 시 드라마 제목, OTT, 포스터 현재값 미리 채워짐 |
| 수정 가능 항목 | 드라마 제목, OTT 플랫폼, 포스터 이미지 |
| 수정 불가 항목 | 평균 별점, 참여자 수 (읽기 전용으로 표시) |
| 포스터 변경 | 새 이미지 선택 시 IPFS 재업로드 후 CID 갱신 |
| 저장 절차 | ① 유효성 검사 → ② (이미지 변경 시) IPFS 업로드 → ③ DB 업데이트 → ④ 성공 메시지 (오프체인 메타데이터 수정이므로 컨트랙트 호출 불필요) |
| 취소 | 드라마 목록으로 이동. 변경사항 있을 경우 확인 다이얼로그 |

---

### 3.12 MetaMask 연동 플로우 (UX Flow)

#### 3.12.1 정상 연동 플로우

```
페이지 로드 시 (자동 복원 시도)
       ↓
eth_accounts 조회 (MetaMask 팝업 없음)
 ├── 이미 연결된 주소 있음 → 헤더에 주소 표시 (자동 복원)
 └── 없음 → "지갑 연결" 버튼 표시
       ↓
사용자 클릭: "지갑 연결" (수동 연결)
       ↓
MetaMask 설치 여부 확인 (window.ethereum 존재 여부)
 ├── 미설치 → 안내 팝업 (MetaMask 설치 링크)
 └── 설치됨 ↓
       ↓
eth_requestAccounts → MetaMask 계정 선택 팝업
 ├── 사용자 거부 → 연결 취소, 버튼 초기화
 └── 승인 ↓
       ↓
연결된 네트워크 확인 (Chain ID = 11155111 검사)
 ├── Sepolia 아님 → "Sepolia로 전환" 버튼 표시 → wallet_switchEthereumChain 요청
 └── Sepolia ↓
       ↓
헤더에 지갑 주소 표시 (연결 완료)
       ↓
각 드라마 카드에 별점 제출 여부 표시 업데이트

chainChanged 이벤트 상시 감지:
MetaMask 네트워크 변경 → Chain ID 재확인 → 헤더 네트워크 뱃지 즉시 갱신
```

#### 3.12.2 별점 평가 실패 시 오류 메시지 매핑

| 오류 상황 | 표시 메시지 |
|----------|------------|
| 이중 평가 (컨트랙트 revert) | "이미 이 드라마에 별점을 평가하셨습니다." |
| 유효하지 않은 별점 | "별점은 1~5점 사이여야 합니다." |
| MetaMask 사용자 거부 | "MetaMask에서 트랜잭션을 취소하셨습니다." |
| 가스 부족 | "Sepolia ETH가 부족합니다. Faucet에서 받아주세요." |
| 잘못된 네트워크 | "Sepolia 네트워크로 전환 후 다시 시도해주세요." |
| 드라마 비활성 | "현재 평가가 불가능한 드라마입니다." |
| 네트워크 오류 | "네트워크 연결을 확인하고 다시 시도해주세요." |

---

## 4. 부록

### 4.1 용어 정의

| 용어 | 정의 |
|------|------|
| **Sepolia** | 이더리움 공식 테스트넷. 실제 ETH 대신 테스트 ETH 사용 |
| **MetaMask** | 브라우저 기반 이더리움 지갑 Chrome 확장 프로그램 |
| **온체인(On-chain)** | 블록체인 스마트 컨트랙트에 직접 저장되는 데이터 |
| **오프체인(Off-chain)** | 중앙 DB 등 블록체인 외부에 저장되는 데이터 |
| **IPFS** | 탈중앙화 파일 저장 프로토콜. CID(Content Identifier)로 파일 식별 |
| **CID** | IPFS에서 파일을 고유하게 식별하는 해시 기반 식별자 |
| **Owner** | 스마트 컨트랙트 배포 시 지정된 최고 권한 지갑 주소 |
| **EIP-191** | 이더리움 서명 메시지 표준. 지갑 소유 증명에 사용 |
| **RatingSubmitted** | 별점 평가 성공 시 스마트 컨트랙트에서 발행되는 이벤트 |
| **Faucet** | 테스트넷 ETH를 무료로 지급하는 서비스 |
| **revert** | 컨트랙트 함수 실행 실패 시 모든 상태 변경을 원복하는 동작 |

### 4.2 외부 의존성

| 의존성 | 용도 | 비고 |
|--------|------|------|
| Ethereum Sepolia RPC | 블록체인 연결 | Alchemy 또는 Infura 권장. 공개 RPC는 rate limit 위험 |
| MetaMask Extension | 사용자 지갑 | Chrome Web Store. Chain ID 11155111 (Sepolia) |
| IPFS / Pinata | 포스터 이미지 저장 | 폴백 게이트웨이 최소 2개 설정 필요 |
| Sepolia Etherscan | 트랜잭션 탐색 | 외부 링크 제공용 |
| Sepolia Faucet | 테스트 ETH 수급 | 복수 faucet 링크 제공 (Alchemy / Chainlink / Paradigm) |
| ethers.js v6 / wagmi | 프론트엔드 Web3 연동 | MetaMask 연결, 컨트랙트 호출, 이벤트 구독 |
| Cron Scheduler | 순위 스냅샷 생성 | 매일 자정 `vote_cache` → `vote_cache_history` 적재 |
| Redis (선택) | nonce 저장 (재생 공격 방지) | TTL 10분. 없을 경우 PostgreSQL 대체 가능 |

### 4.3 기술 검증 결과 요약

> 버전 1.1 및 1.2에서 아래 항목들이 수정/보완되었습니다. v1.1 항목은 기술 검증 결과 반영, v1.2 항목은 구현 가능성 검토 반영. v1.5 항목은 별점 시스템 전환 반영.

**v1.5 변경 사항 (별점 시스템 전환)**

| 구분 | 변경 내용 |
|------|----------|
| 스마트 컨트랙트 | `hasVoted(bool)` → `starRating(uint8)`, `vote()` → `rateDrama(uint8)`, `VoteCast` → `RatingSubmitted(rating 포함)`, `getVoteCount` → `getDramaStats`, `hasUserVoted` → `getUserRating` |
| DB 스키마 | `vote_cache`: `vote_count` 삭제 → `rating_sum`, `rating_count`, `avg_rating` 추가. `rating_distribution` 테이블 신규 추가. `vote_votes`: `rating` 컬럼 추가. `vote_cache_history`: `vote_count` → `avg_rating`, `rating_count` |
| API 응답 | `vote_count` → `avg_rating`, `rating_count`, `rating_distribution`. `user_voted` → `user_rating`. `total_votes` → `avg_rating`, `total_rating_count` |
| UI/UX | 하트(❤)/투표 수 → 별(★)/평균 별점/참여자 수. 별점 분포 바차트 추가. 별점 선택 인터랙티브 UI. 수정 불가(1회 제출 후 변경 불가) |

| 심각도 | 항목 | 조치 내용 |
|--------|------|----------|
| 🔴 블로커 | 재활성화 함수 누락 | `deactivateDrama()` → `setDramaActive(id, bool)`로 교체 |
| 🔴 블로커 | 드라마 등록 트랜잭션 실패 처리 | `dramas.blockchain_status` 컬럼 추가, IPFS→DB→컨트랙트 순서 명확화 |
| 🔴 블로커 | 순위 변동 추적 데이터 없음 | `vote_cache_history` 테이블 추가, 일일 스냅샷 스케줄러 명세 |
| 🔴 블로커 | `vote_cache` PRIMARY KEY 없음 | `drama_id PRIMARY KEY` 설정 |
| 🔴 블로커 | 동점 정렬 기준 컬럼 없음 | `vote_cache.last_vote_at` 추가 |
| 🔴 블로커 | EIP-191 재사용 공격 취약 | nonce 병행 사용, 메시지 형식 명시 |
| 🟡 중요 | 중복 드라마 등록 방지 없음 | 컨트랙트 `isRegistered` mapping + `require` 추가 |
| 🟡 중요 | 최근 평가자 조회 구조 없음 | `vote_votes` 테이블 추가 (rating 컬럼 포함) |
| 🟡 중요 | 이벤트 리스너 이벤트 누락 위험 | catch-up reconciliation 메커니즘 명세 추가 |
| 🟡 중요 | OTT 명칭 불일치 | DB enum `disney` → `disney_plus` 통일 |
| 🟡 중요 | MetaMask 자동 복원 동작 모호 | `eth_accounts` 방식, 잠금 상태 동작 명시 |
| 🟡 중요 | chainChanged 이벤트 미명시 | FR-01-07 추가, 연동 플로우에 상시 감지 로직 추가 |
| 🟢 낮음 | `owner()` 함수 불필요 | `public address owner` 자동 getter 사용으로 정정 |
| 🟢 낮음 | Sepolia Chain ID 미명시 | Chain ID: 11155111 전체 문서에 반영 |
| 🟢 낮음 | IPFS 단일 게이트웨이 SPOF | 폴백 게이트웨이 명세 추가 |
| 🔴 블로커 | 실제 Solidity 코드 없음 | 2.5.6에 전체 컨트랙트 코드 추가 (v1.2) |
| 🔴 블로커 | 환경 변수 명세 없음 | 2.9에 프론트/백엔드/배포 .env 템플릿 추가 (v1.2) |
| 🔴 블로커 | API 요청/응답 바디 스키마 없음 | 2.7.2에 주요 엔드포인트 스키마 추가 (v1.2) |
| 🔴 블로커 | 컨트랙트 배포 절차 없음 | 2.5.7에 Hardhat 배포 절차 추가 (v1.2) |
| 🔴 블로커 | sync_state 테이블 없음 | 2.6.1에 테이블 정의 추가 (v1.2) |
| 🟡 중요 | 평가 후 프론트엔드 즉시 갱신 방식 미정 | 2.2.2 데이터흐름 및 2.10 제약사항에 명시 (v1.2) |
| 🟡 중요 | OTT 순위 집계 쿼리 미정의 | 2.6.1에 SQL 쿼리 추가 (v1.2) |
| 🟡 중요 | GET /rankings vs /:id 라우팅 충돌 위험 | 2.7.1에 라우팅 우선순위 주의사항 추가 (v1.2) |
| 🟡 중요 | IPFS URL 생성 규칙 미정 | 2.9.1에 URL 생성 규칙 명시 (v1.2) |
| 🟡 중요 | 데이터 흐름도 구 버전 정보 포함 | 2.2.2 전면 재작성 (v1.2) |
| 🟢 낮음 | 구현 시작 순서 안내 없음 | 4.4 구현 시작 체크리스트 추가 (v1.2) |

---

### 4.4 구현 시작 체크리스트

개발자가 이 문서를 받았을 때 구현을 시작하기 위한 최소 준비 단계.

```
[ ] 1. Alchemy(또는 Infura)에서 Sepolia RPC URL 발급
[ ] 2. MetaMask에서 관리자용 지갑 생성, Sepolia faucet에서 ETH 수령
[ ] 3. Pinata 계정 생성, API Key / Secret Key 발급
[ ] 4. PostgreSQL 인스턴스 준비, drama_voting DB 생성
[ ] 5. 위 DB에 dramas / vote_cache / vote_votes /
        vote_cache_history / sync_state 테이블 생성
[ ] 6. 2.5.6의 Solidity 코드를 contracts/DramaVoting.sol로 저장
[ ] 7. Hardhat으로 컨트랙트 컴파일 및 Sepolia 배포
[ ] 8. 배포된 컨트랙트 주소를 프론트엔드·백엔드 .env에 기록
[ ] 9. 백엔드 .env의 OWNER_ADDRESS에 관리자 지갑 주소 기록
[ ] 10. 프론트엔드 기동(next dev), 백엔드 기동(node server.js) 확인
[ ] 11. MetaMask로 지갑 연결 → 관리자 페이지(/admin) 접근 확인
[ ] 12. 드라마 1건 등록 → 공개 목록 노출 확인
[ ] 13. 다른 지갑으로 별점 평가 → 온체인 기록 확인 (Etherscan)
```

---

## 5. 구현 계획

### 개요

1인 개발자 기준으로 Phase별 약 1 man/day(8시간) 규모로 설계한다. 각 Phase는 **구현 → 코드 리뷰(자체 검토) → 단위/통합 테스트 → 사이드 이펙트 검증 → 전체 누적 Phase 회귀 테스트** 순서로 완료한다. 블록체인·백엔드·프론트엔드 순으로 진행하여 상위 레이어가 하위 레이어에 의존하는 방향을 엄수한다.

> **Phase별 완료 기준:** 해당 Phase의 모든 기능이 동작하고, 이전 Phase에서 검증된 기능이 회귀 없이 유지됨을 확인한다.

> **프론트엔드 구현 시 디자인 기준:** Phase 7~11(프론트엔드) 구현 시 **반드시 섹션 6의 Google Stitch HTML 코드를 참고하여 동일한 디자인으로 구현**한다. 색상 토큰, 컴포넌트 구조, 레이아웃, 폰트, 아이콘 등 섹션 6에 명시된 디자인 시스템을 준수한다.

---

### Phase 1 — 개발 환경 구성 & 스마트 컨트랙트

**목표:** 블록체인 레이어 완성. 이후 모든 Phase의 기반이 되는 컨트랙트를 Sepolia에 배포한다.

#### 구현 항목

| 항목 | 상세 |
|------|------|
| 개발 도구 설치 | Node.js, pnpm/npm, Git, VS Code (Solidity Extension) |
| 외부 서비스 준비 | Alchemy Sepolia RPC 발급, MetaMask 관리자 지갑 생성, Sepolia faucet ETH 수령, Pinata 계정 및 API Key 발급 |
| Hardhat 프로젝트 초기화 | `npx hardhat init`, `.env` 템플릿 작성 (SEPOLIA_RPC_URL, DEPLOYER_PRIVATE_KEY) |
| 스마트 컨트랙트 작성 | `contracts/DramaVoting.sol` — 2.5.6 전체 코드 구현 |
| 배포 스크립트 작성 | `scripts/deploy.js` — 2.5.7 배포 절차대로 구현 |
| 컨트랙트 배포 | `npx hardhat compile` → `npx hardhat run scripts/deploy.js --network sepolia` |
| 배포 결과 기록 | 컨트랙트 주소를 별도 메모 파일에 저장 |

#### 테스트

```
[ ] Hardhat 로컬 테스트넷에서 registerDrama / rateDrama / setDramaActive 함수 단위 테스트
[ ] 이중 등록 revert 확인 (isRegistered 중복 차단)
[ ] 이중 평가 revert 확인 (starRating 중복 차단)
[ ] 유효하지 않은 별점(0, 6) revert 확인 (rating 범위 검사)
[ ] onlyOwner 함수를 비-owner 주소로 호출 시 revert 확인
[ ] Sepolia 배포 후 Etherscan에서 컨트랙트 주소 조회 확인
[ ] getDramaStats / getUserRating / owner() view 함수 반환값 확인
```

#### 사이드 이펙트 검증

- `.env`에 민감 키 포함 여부 확인 → `.gitignore` 등록 확인
- 배포 후 컨트랙트 owner 주소가 DEPLOYER 지갑과 일치하는지 Etherscan에서 확인

---

### Phase 2 — DB 스키마 & 백엔드 골격

**목표:** 데이터베이스 전체 스키마를 확정하고, 백엔드 서버가 기동·헬스체크되는 상태를 만든다.

#### 구현 항목

| 항목 | 상세 |
|------|------|
| PostgreSQL 준비 | `drama_voting` DB 생성, 로컬 접속 확인 |
| 테이블 DDL 작성 | `dramas`, `vote_cache`, `rating_distribution`, `vote_votes`, `vote_cache_history`, `sync_state` — 2.6.1 스키마 전체 구현 |
| 인덱스 생성 | `vote_cache(avg_rating DESC, last_vote_at DESC)` 복합 인덱스, `vote_votes(drama_id, voter_address)` UNIQUE, `rating_distribution(drama_id, star)` PRIMARY KEY |
| 백엔드 프로젝트 초기화 | Express 또는 Fastify, TypeScript 설정, ESLint, Prettier |
| `.env` 구성 | 2.9.2 백엔드 환경 변수 전체 설정 |
| 헬스체크 엔드포인트 | `GET /health` → `{ status: "ok", db: "connected" }` |
| DB 연결 모듈 | `pg` 또는 `prisma` ORM 설정, 연결 풀 구성 |
| CORS 설정 | 허용 오리진 `CORS_ORIGINS` 환경 변수로 관리 |

#### 테스트

```
[ ] DB 마이그레이션 스크립트 실행 → 6개 테이블 생성 확인 (rating_distribution 포함)
[ ] GET /health → 200 응답, DB 연결 상태 정상 확인
[ ] 잘못된 DB URL 설정 시 서버 기동 실패 및 명확한 오류 메시지 확인
[ ] CORS 헤더 올바른 오리진에서만 허용 확인
```

#### 사이드 이펙트 검증

- Phase 1 컨트랙트 주소·ABI가 환경 변수에 올바르게 기록되었는지 재확인
- DDL 재실행 시 `IF NOT EXISTS` 조건으로 멱등성 보장 확인

---

### Phase 3 — 백엔드 관리자 API & IPFS 연동

**목표:** 관리자가 드라마를 등록·수정·삭제할 수 있는 API와 IPFS 포스터 업로드를 완성한다.

#### 구현 항목

| 항목 | 상세 |
|------|------|
| EIP-191 인증 미들웨어 | `Authorization: Bearer {timestamp}:{nonce}:{signature}` 파싱 → `ethers.verifyMessage()` 주소 복원 → `OWNER_ADDRESS` 비교 |
| Nonce 저장소 | PostgreSQL 기반 nonce 저장 (TTL 10분). `USE_REDIS_FOR_NONCE=true`이면 Redis 사용 |
| `GET /api/admin/auth-nonce` | UUID v4 nonce + 서버 타임스탬프 반환 |
| `POST /api/admin/upload/poster` | Pinata SDK로 IPFS 업로드. MIME 타입(JPG/PNG/WebP) 및 크기(≤5MB) 검증. CID + URL 반환 |
| `POST /api/admin/dramas` | dramas 테이블 INSERT (`blockchain_status='pending'`), id 반환 |
| `PATCH /api/admin/dramas/:id` | 제목·OTT·포스터 CID 업데이트 |
| `PATCH /api/admin/dramas/:id/blockchain-status` | `pending→confirmed/failed` 상태 갱신 |
| `DELETE /api/admin/dramas/:id` | `blockchain_status='confirmed'` 이면 409 반환, 아니면 DB 삭제 |
| 입력값 검증 | 모든 엔드포인트에 서버 사이드 유효성 검사 적용 (XSS, SQL Injection 방지) |

#### 테스트

```
[ ] 유효한 Owner 서명 → 201 등록 성공
[ ] 잘못된 서명 → 401 반환
[ ] Owner 아닌 주소 서명 → 403 반환
[ ] 5MB 초과 이미지 → 400 반환
[ ] 지원하지 않는 MIME 타입 → 400 반환
[ ] IPFS 업로드 성공 → CID 반환, Pinata 대시보드에서 파일 확인
[ ] confirmed 드라마 DELETE → 409 반환
[ ] pending 드라마 DELETE → 200 + DB 레코드 삭제 확인
[ ] blockchain-status PATCH → DB 값 변경 확인
```

#### 사이드 이펙트 검증

- Phase 2 헬스체크 엔드포인트 여전히 정상 동작 확인
- nonce 재사용 시 재생 공격 차단 확인 (같은 nonce로 2회 요청 시 401)

---

### Phase 4 — 백엔드 공개 조회 API

**목표:** 일반 사용자가 드라마 목록·순위·상세를 조회할 수 있는 공개 API를 완성한다.

#### 구현 항목

| 항목 | 상세 |
|------|------|
| `GET /api/dramas` | `ott`, `sort`, `page`, `per_page`, `voter` 쿼리 파라미터 지원. `blockchain_status='confirmed'` 드라마만 반환. `voter` 파라미터 있으면 `vote_votes` 조인하여 `user_rating` 포함 |
| `GET /api/dramas/rankings` | `vote_cache.avg_rating` 기준 상위 N개. `rank_change`는 `vote_cache_history` 전일 데이터와 비교 |
| `GET /api/dramas/:id` | 드라마 상세 + `rating_distribution` + `recent_voters`(최대 10건, rating 포함) + `rank` + `rank_change` + `etherscan_url` |
| `GET /api/ott/rankings` | 2.6.1의 OTT 별점 집계 SQL 실행. `total_rating_count_all` 포함 |
| 라우팅 우선순위 | `/api/dramas/rankings`를 `/api/dramas/:id`보다 먼저 등록 |
| 페이지네이션 | `page`, `per_page` 기반 OFFSET/LIMIT, `total` 카운트 반환 |
| IPFS URL 생성 | `poster_ipfs_cid`로 `poster_url` 생성 (게이트웨이 1번 사용) |

#### 테스트

```
[ ] GET /api/dramas → 전체 목록, blockchain_status='confirmed'만 포함 확인
[ ] GET /api/dramas?ott=netflix → Netflix 드라마만 반환 확인
[ ] GET /api/dramas?voter=0x... → user_rating 필드 포함 확인
[ ] GET /api/dramas/rankings → avg_rating 내림차순 정렬 확인
[ ] GET /api/dramas/rankings → "rankings"가 :id로 파싱되지 않는지 확인
[ ] GET /api/dramas/:id → rating_distribution 포함 확인
[ ] GET /api/dramas/:id → 존재하지 않는 ID → 404 반환
[ ] GET /api/ott/rankings → OTT별 평균 별점·참여자 수, 순위 확인
[ ] 페이지네이션 → page=2, per_page=5 응답 구조 확인
```

#### 사이드 이펙트 검증

- Phase 3 관리자 API 여전히 정상 동작 확인
- vote_cache 데이터 없는 드라마의 avg_rating이 0.00으로 표시되는지 확인

---

### Phase 5 — 백엔드 이벤트 리스너 & 별점 캐시

**목표:** 스마트 컨트랙트의 `RatingSubmitted` · `DramaRegistered` · `DramaActiveChanged` 이벤트를 실시간으로 수신하여 DB 캐시를 최신 상태로 유지한다.

#### 구현 항목

| 항목 | 상세 |
|------|------|
| ethers.js Provider 초기화 | `JsonRpcProvider` 또는 WebSocket Provider로 Sepolia RPC 연결 |
| `RatingSubmitted` 이벤트 리스너 | 이벤트 수신 시 `vote_cache.rating_sum += rating`, `vote_cache.rating_count++`, `vote_cache.avg_rating` 재계산, `vote_cache.last_vote_at` 갱신, `rating_distribution.count` 해당 star++ (ON CONFLICT DO UPDATE), `vote_votes` INSERT (ON CONFLICT DO NOTHING), `sync_state.last_processed_block` 갱신 |
| `DramaRegistered` 이벤트 리스너 | `blockchain_status='pending'`인 drama를 `'confirmed'`로 자동 갱신. `rating_distribution`에 star 1~5 초기 행(count=0) INSERT |
| `DramaActiveChanged` 이벤트 리스너 | `dramas.is_active` 동기화 |
| 백엔드 시작 시 catch-up reconciliation | `sync_state.last_processed_block` 이후 블록의 `RatingSubmitted` 이벤트를 `queryFilter`로 재처리하여 누락된 평가 복구 |
| `vote_cache` 초기화 | drama가 드라마 DB에 존재하지만 `vote_cache`에 없으면 `rating_sum=0, rating_count=0, avg_rating=0`으로 INSERT |

#### 테스트

```
[ ] 테스트 지갑으로 rateDrama(id, 4) 트랜잭션 → vote_cache.rating_count 증가, avg_rating 갱신 확인 (≤30초)
[ ] vote_votes에 (drama_id, voter_address, rating, tx_hash) 행 삽입 확인
[ ] rating_distribution.count 해당 star 증가 확인
[ ] sync_state.last_processed_block 갱신 확인
[ ] 백엔드 재시작 후 catch-up → 재시작 중 발생한 평가가 vote_cache에 반영 확인
[ ] DramaActiveChanged 이벤트 → dramas.is_active 동기화 확인
[ ] 동일 지갑 중복 RatingSubmitted 이벤트 수신 시 vote_votes UNIQUE 제약 위반 없이 처리 확인
```

#### 사이드 이펙트 검증

- Phase 4 API가 vote_cache 갱신 값을 즉시 반영하는지 확인
- RPC 연결 끊김 시 백엔드 서버 크래시 없이 재연결 시도하는지 확인

---

### Phase 6 — 백엔드 스케줄러 & Reconciliation

**목표:** 일일 순위 스냅샷 생성과 온체인-캐시 정합성 검증을 자동화하여 시스템 신뢰성을 확보한다.

#### 구현 항목

| 항목 | 상세 |
|------|------|
| 일일 스냅샷 스케줄러 | 매일 UTC 00:00 — `vote_cache` 현재 값을 읽어 `vote_cache_history` INSERT (ON CONFLICT DO UPDATE). `rank_position`은 현재 순위 계산 후 기록 |
| Cron 라이브러리 | `node-cron` 또는 `agenda`로 스케줄 등록 |
| 시간별 Reconciliation | 매 1시간 — `getDramaStats(dramaId)` 온체인 호출 결과(ratingSum, ratingCount)와 `vote_cache.rating_sum`, `rating_count` 비교. 불일치 시 온체인 값으로 보정, `avg_rating` 재계산, 로그 기록 |
| 수동 Reconciliation 엔드포인트 | `POST /api/admin/reconcile` (Owner 인증 필요) — 즉시 reconciliation 실행 |

---

## 6. Google Stitch 화면 디자인 참고 코드

> 아래 HTML 코드는 Google Stitch로 생성한 실제 UI 디자인 레퍼런스입니다.  
> 프론트엔드 구현 시 이 디자인을 기준으로 컴포넌트를 작성하세요.  
> **디자인 시스템:** Tailwind CSS, Material Symbols, Inter 폰트, 다크 테마  
>
> **⚠️ 별점 시스템 적용 안내 (v1.5 변경 사항):**  
> **SCR-01 ~ SCR-09 전체**: 별점 시스템 기반 신규 Stitch HTML 교체 완료 ✓  
> 구현 시 아래 각 SCR 섹션의 HTML 코드를 디자인 기준으로 사용하세요.

---

### SCR-01 · 메인 / 드라마 랭킹 홈 화면

```html
<!DOCTYPE html>

<html class="dark" lang="ko"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<style>
        body {
            font-family: 'Inter', sans-serif;
            background-color: #10131a;
            color: #e0e2ec;
            -webkit-font-smoothing: antialiased;
        }
        .glass-card {
            background: rgba(29, 32, 39, 0.7);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.05);
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .glass-card:hover {
            transform: translateY(-8px);
            border-color: rgba(255, 255, 255, 0.15);
            background: rgba(44, 48, 56, 0.8);
        }
        .shimmer {
            background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0) 100%);
            background-size: 200% 100%;
            animation: shimmer 2s infinite;
        }
        @keyframes shimmer {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
        }
        .hero-gradient {
            background: radial-gradient(circle at 50% -20%, rgba(59, 130, 246, 0.15) 0%, rgba(16, 19, 26, 0) 70%);
        }
    </style>
<script id="tailwind-config">
        tailwind.config = {
            darkMode: "class",
            theme: {
                extend: {
                    "colors": {
                        "on-surface-variant": "#c4c6d0",
                        "on-secondary": "#002e6a",
                        "on-error": "#690005",
                        "background": "#10131a",
                        "on-secondary-fixed-variant": "#004395",
                        "primary-fixed-dim": "#adc6ff",
                        "tertiary-fixed-dim": "#e9c400",
                        "on-primary-container": "#385283",
                        "on-secondary-container": "#e6ecff",
                        "secondary-fixed-dim": "#adc6ff",
                        "surface": "#10131a",
                        "on-surface": "#e0e2ec",
                        "secondary-container": "#0566d9",
                        "surface-dim": "#10131a",
                        "on-tertiary-fixed": "#221b00",
                        "surface-container": "#1d2027",
                        "tertiary-fixed": "#ffe16d",
                        "on-primary-fixed": "#001a42",
                        "tertiary-container": "#e8c400",
                        "surface-container-high": "#272a31",
                        "error": "#ffb4ab",
                        "inverse-surface": "#e0e2ec",
                        "on-tertiary-container": "#625100",
                        "tertiary": "#ffe16c",
                        "error-container": "#93000a",
                        "surface-variant": "#32353c",
                        "on-tertiary": "#3a3000",
                        "surface-tint": "#adc6ff",
                        "secondary-fixed": "#d8e2ff",
                        "outline": "#8e909a",
                        "on-secondary-fixed": "#001a42",
                        "secondary": "#adc6ff",
                        "surface-container-highest": "#32353c",
                        "primary-fixed": "#d8e2ff",
                        "on-primary": "#122f5f",
                        "on-primary-fixed-variant": "#2c4677",
                        "on-background": "#e0e2ec",
                        "on-error-container": "#ffdad6",
                        "surface-container-lowest": "#0b0e15",
                        "primary": "#d8e2ff",
                        "inverse-on-surface": "#2d3038",
                        "on-tertiary-fixed-variant": "#544600",
                        "surface-bright": "#363941",
                        "surface-container-low": "#191b23",
                        "inverse-primary": "#455e90",
                        "primary-container": "#adc6ff",
                        "outline-variant": "#44474f"
                    },
                    "borderRadius": {
                        "DEFAULT": "0.25rem",
                        "lg": "0.5rem",
                        "xl": "0.75rem",
                        "full": "9999px"
                    },
                    "spacing": {
                        "sm": "16px",
                        "base": "4px",
                        "margin-mobile": "16px",
                        "xs": "8px",
                        "gutter": "20px",
                        "xl": "64px",
                        "md": "24px",
                        "margin-desktop": "80px",
                        "lg": "40px"
                    },
                    "fontFamily": {
                        "headline-md": ["Inter"],
                        "label-lg": ["Inter"],
                        "display-lg": ["Inter"],
                        "headline-lg": ["Inter"],
                        "body-lg": ["Inter"],
                        "label-sm": ["Inter"],
                        "body-md": ["Inter"]
                    },
                    "fontSize": {
                        "headline-md": ["24px", {"lineHeight": "32px", "fontWeight": "700"}],
                        "label-lg": ["14px", {"lineHeight": "20px", "letterSpacing": "0.01em", "fontWeight": "600"}],
                        "display-lg": ["48px", {"lineHeight": "56px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                        "headline-lg": ["32px", {"lineHeight": "40px", "fontWeight": "700"}],
                        "body-lg": ["18px", {"lineHeight": "28px", "fontWeight": "400"}],
                        "label-sm": ["12px", {"lineHeight": "16px", "letterSpacing": "0.02em", "fontWeight": "600"}],
                        "body-md": ["16px", {"lineHeight": "24px", "fontWeight": "400"}]
                    }
                }
            }
        }
    </script>
</head>
<body class="bg-background text-on-surface min-h-screen">
<!-- TopAppBar -->
<header class="sticky top-0 w-full z-50 flex justify-between items-center px-margin-desktop h-20 bg-background/60 backdrop-blur-md border-b border-white/5">
<div class="flex items-center gap-md">
<div class="flex items-center gap-xs cursor-pointer active:scale-95 transition-transform">
<img alt="DRAMA STAR Logo" class="w-10 h-10 object-contain" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAABAAAAAQACAYAAAB/HSuDAAAQAElEQVR4Aez9CZxlV30Y+P9OVaOSNUHOH01GGScycTAYy8IxqJG6qyVhQWRjGSGpq90gm8UGIwyI3VvwvpJ4dzLxZEwWh2yykFpSIJpRJuOe2K3ulgL2hMloxjAmBJvEBIGMrRGSuuud/++WWqK7VVVdy1vu8u3PO1317rv3nN/ve169e+/v1bs1F/4RIECAAAECBAgQIECAAAECfRcIBYDeT7EECRAgQIAAAQIECBAgQIBAKAB4EhAgQIAAAQIECBAgQIAAgd4LZIJ+AyAR3AgQIECAAAECBAgQIECAQJ8FmtwUABoFjQABAgQIECBAgAABAgQI9FdgJTMFgBUG/xEgQIAAAQIECBAgQIAAgb4KPJ6XAsDjDv4nQIAAAQIECBAgQIAAAQL9FDiRlQLACQhfCBAgQIAAAQIECBAgQIBAHwWeyEkB4AkJXwkQIECAAAECBAgQIECAQP8EnsxIAeBJCt8QIECAAAECBAgQIECAAIG+CXwpHwWAL1n4jgABAgQIECBAgAABAgQI9EvgpGwUAE7C8C0BAgQIECBAgAABAgQIEOiTwMm5KACcrOF7AgQIECBAgAABAgQIECDQH4FTMlEAOIXDHQIECBAgQIAAAQIECBAg0BeBU/NQADjVwz0CBAgQIECAAAECBAgQINAPgdOyUAA4DcRdAgQIECBAgAABAgQIECDQB4HTc1AAOF3EfQIECBAgQIAAAQIECBAg0H2Bp2SgAPAUEgsIECBAgAABAgQIECBAgEDXBZ4avwLAU00sIUCAAAECBAgQIECAAAEC3RZYJXoFgFVQLCJAgAABAgQIECBAgAABAl0WWC12BYDVVCwjQIAAAQIECBAgQIAAAQLdFVg1cgWAVVksJECAAAECBAgQIECAAAECXRVYPW4FgNVdLCVAgAABAgQIECBAgAABAt0UWCNqBYA1YCwmQIAAAQIECBAgQIAAAQJdFFgrZgWAtWQsJ0CAAAECBAgQIECAAAEC3RNYM2IFgDVpPECAAAECBAgQIECAAAECBLomsHa8CgBr23iEAAECBAgQIECAAAECBAh0S2CdaBUA1sHxEAECBAgQIECAAAECBAgQ6JLAerEqAKyn4zECBAgQIECAAAECBAgQINAdgXUjVQBYl8eDBAgQIECAAAECBAgQIECgKwLrx6kAsL6PRwkQIECAAAECBAgQIECAQDcEzhClAsAZgDxMgAABAgQIECBAgAABAgS6IHCmGBUAziTkcQIECBAgQIAAAQIECBAg0H6BM0aoAHBGIisQIECAAAECBAgQIECAAIG2C5w5PgWAMxtZgwABAgQIECBAgAABAgQItFtgA9EpAGwAySoECBAgQIAAAQIECBAgQKDNAhuJTQFgI0rWIUCAAAECBAgQIECAAAEC7RXYUGQKABtishIBAgQIECBAgAABAgQIEGirwMbiUgDYmJO1CBAgQIAAAQIECBAgQIBAOwU2GJUCwAahrEaAAAECBAgQIECAAAECBNoosNGYFAA2KmU9AgQIECBAgAABAgQIECDQPoENR6QAsGEqKxIgQIAAAQIECBAgQIAAgbYJbDweBYCNW1mTAAECBAgQIECAAAECBAi0S2AT0SgAbALLqgQIECBAgAABAgQIECBAoE0Cm4lFAWAzWtYlQIAAAQIECBAgQIAAAQLtEdhUJAoAm+KyMgECBAgQIECAAAECBAgQaIvA5uJQANicl7UJECBAgAABAgQIECBAgEA7BDYZhQLAJsGsToAAAQIECBAgQIAAAQIE2iCw2RgUADYrZn0CBAgQIECAAAECBAgQIDB7gU1HoACwaTIbECBAgAABAgQIECBAgACBWQtsfnwFgM2b2YIAAQIECBAgQIAAAQIECMxWYAujKwBsAc0mBAgQIECAAAECBAgQIEBglgJbGVsBYCtqtiFAgAABAgQIECBAgAABArMT2NLICgBbYrMRAQIECBAgQIAAAQIECBCYlcDWxlUA2JqbrQgQIECAAAECBAgQIECAwGwEtjiqAsAW4WxGgAABAgQIECBAgAABAgRmIbDVMRUAtipnOwIECBAgQIAAAQIECBAgMH2BLY+oALBlOhsSIECAAAECBAgQIECAAIFpC2x9PAWArdvZkgABAgQIECBAgAABAgQITFdgG6MpAGwDz6YECBAgQIAAAQIECBAgQGCaAtsZSwFgO3q2JUCAAAECBAgQIECAAAEC0xPY1kgKANviszEBAgQIECBAgAABAgQIEJiWwPbGUQDYnp+tCRAgQIAAAQIECBAgQIDAdAS2OYoCwDYBbU6AAAECBAgQIECAAAECBKYhsN0xFAC2K2h7AgQIECBAgAABAgQIECAweYFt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"/>
<span class="font-headline-lg text-headline-lg font-black tracking-tighter text-primary dark:text-primary-fixed-dim">DRAMA STAR</span>
</div>
<nav class="hidden md:flex items-center gap-lg ml-xl">
<a class="text-primary font-bold border-b-2 border-primary pb-1 font-label-lg text-label-lg hover:text-primary transition-all duration-300" href="#">드라마 순위</a>
<a class="text-on-surface-variant font-medium font-label-lg text-label-lg hover:text-primary transition-all duration-300" href="#">OTT 순위</a>
</nav>
</div>
<div class="flex items-center gap-sm">
<div class="bg-success/10 text-[#00E676] px-3 py-1 rounded-full text-label-sm font-bold border border-[#00E676]/20">
                Sepolia
            </div>
<button class="bg-[#3B82F6] text-white px-md py-2 rounded-full font-label-lg text-label-lg font-bold hover:brightness-110 active:scale-95 transition-all">
                지갑 연결
            </button>
</div>
</header>
<main class="relative">
<!-- Hero Section -->
<section class="hero-gradient px-margin-desktop py-xl text-center">
<div class="max-w-4xl mx-auto">
<h1 class="font-display-lg text-display-lg text-white mb-sm">
                    OTT 오리지널 드라마 별점 랭킹
                </h1>
<p class="font-body-lg text-body-lg text-on-surface-variant max-w-2xl mx-auto mb-lg">
                    좋아하는 드라마에 별점을 주고 전 세계 유저들과 함께 리얼타임 순위를 확인하세요.
                </p>
</div>
</section>
<!-- Filters & Sorting -->
<section class="px-margin-desktop mb-lg">
<div class="flex flex-col md:flex-row justify-between items-end md:items-center gap-md">
<div class="flex flex-wrap gap-xs">
<button class="px-md py-2 rounded-full bg-primary-container text-on-primary font-bold transition-all shadow-lg shadow-primary/10">전체</button>
<button class="px-md py-2 rounded-full bg-surface-container text-on-surface-variant hover:bg-surface-container-high transition-all">Netflix</button>
<button class="px-md py-2 rounded-full bg-surface-container text-on-surface-variant hover:bg-surface-container-high transition-all">Wavve</button>
<button class="px-md py-2 rounded-full bg-surface-container text-on-surface-variant hover:bg-surface-container-high transition-all">Disney+</button>
<button class="px-md py-2 rounded-full bg-surface-container text-on-surface-variant hover:bg-surface-container-high transition-all">Tving</button>
</div>
<div class="flex items-center gap-md font-label-lg text-label-lg">
<button class="text-primary font-bold">인기순</button>
<span class="w-px h-3 bg-outline-variant/30"></span>
<button class="text-on-surface-variant hover:text-on-surface transition-colors">최신 등록순</button>
</div>
</div>
</section>
<!-- Drama Grid -->
<section class="px-margin-desktop pb-xl">
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter">
<!-- Drama Card 1 -->
<div class="glass-card rounded-xl overflow-hidden group">
<div class="relative aspect-[2/3] w-full overflow-hidden">
<div class="absolute inset-0 shimmer"></div>
<img alt="Drama Poster" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" data-alt="A high-contrast cinematic poster for a modern Korean thriller drama. The image features a mysterious silhouette standing in a rain-slicked dark alleyway illuminated by flickering blue and red neon signs. The atmosphere is intense and noir-inspired, with deep shadows and sharp highlights. The overall aesthetic is premium, moody, and sleek, fitting for a top-tier OTT original production." src="https://lh3.googleusercontent.com/aida-public/AB6AXuCTq8_jRpUOpTnBKig88DkEB2NCBkFabe9SfhiRW47R_5r1n_ecJcMMWJwMKwZv2OBMzLIfnc7_JOR-p6buPTFwLogMPp9dvKpKcDnrHP02KV8_2EzfF_6Zab6oJz95Procohf4z_KnKAmaODThE5Ol7pbcp3wreXTTyjWm0jMjCRX2OQMimKZJVNN6KUNyJwZsl4cJ-TStSG6qyW26wkrKX4CeKli8JTSHAmeJgpmP7oLmYxQKpxglz8OkDYCbZgu_mEcG1CBaFQ"/>
<div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
<!-- Badges -->
<div class="absolute top-3 left-3 flex gap-2">
<span class="bg-[#E50914] text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-lg">NETFLIX</span>
</div>
<div class="absolute top-3 right-3 flex flex-col items-end gap-1">
<span class="bg-[#FFD700] text-black font-black text-label-sm px-2 py-0.5 rounded-sm shadow-xl">1위</span>
<div class="flex items-center gap-0.5 bg-black/40 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] text-[#00E676] font-bold">
<span class="material-symbols-outlined text-[12px]" style="font-variation-settings: 'FILL' 1;">arrow_drop_up</span>
                                2
                            </div>
</div>
</div>
<div class="p-sm">
<h3 class="font-headline-md text-headline-md text-white mb-1 truncate">그들의 침묵</h3>
<div class="flex items-center justify-between mb-md">
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[#FFD700] text-sm" style="font-variation-settings: 'FILL' 1;">star</span>
<span class="font-label-lg text-label-lg text-[#FFD700]">4.9</span>
<span class="text-[12px] text-on-surface-variant">(12,456)</span>
</div>
</div>
<button class="w-full py-2 bg-[#3B82F6] text-white rounded-full font-bold text-label-lg hover:brightness-110 transition-all">별점 주기</button>
</div>
</div>
<!-- Drama Card 2 -->
<div class="glass-card rounded-xl overflow-hidden group">
<div class="relative aspect-[2/3] w-full overflow-hidden">
<div class="absolute inset-0 shimmer"></div>
<img alt="Drama Poster" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" data-alt="A lush and vibrant cinematic poster for a romantic period drama. The scene shows a couple in traditional elegant attire walking through a garden filled with glowing fireflies and blossoming trees under a massive full moon. The lighting is ethereal and soft, with a focus on warm golden tones and deep indigo skies. The mood is romantic and fantastical, utilizing a high-end cinematic lens effect." src="https://lh3.googleusercontent.com/aida-public/AB6AXuA_U7X4mduP_MPQNth9My6UTY6xxufHPfN5gxFtx7C-JqCpBMwWZlcYbBLlFTYl1ABB76ekxz63lKK2ohf6IlBkmJhO7OB67Y1FJdWgXIDt2K0PHs2kWFwgOBcmtQ_N5jKbWtl4IVhldJRUcz4FGh0-Fz-YxVkhGwZ-Sw2ZmQsj-d4Hy6aKndJCUioQjLrKo24kklvJXTDUuORKsHAs_lcAMjDoNDLzb48A3fwGCdWHpUmS8MML-M2ub5Cp_4Ze9M-FN4aqD2Y7ng"/>
<div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
<div class="absolute top-3 left-3 flex gap-2">
<span class="bg-[#0050ff] text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-lg">WAVVE</span>
</div>
<div class="absolute top-3 right-3 flex flex-col items-end gap-1">
<span class="bg-[#C0C0C0] text-black font-black text-label-sm px-2 py-0.5 rounded-sm shadow-xl">2위</span>
<div class="flex items-center gap-0.5 bg-black/40 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] text-[#00E676] font-bold">
<span class="material-symbols-outlined text-[12px]" style="font-variation-settings: 'FILL' 1;">arrow_drop_up</span>
                                2
                            </div>
</div>
</div>
<div class="p-sm">
<h3 class="font-headline-md text-headline-md text-white mb-1 truncate">달빛의 조각</h3>
<div class="flex items-center justify-between mb-md">
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[#FFD700] text-sm" style="font-variation-settings: 'FILL' 1;">star</span>
<span class="font-label-lg text-label-lg text-[#FFD700]">4.7</span>
<span class="text-[12px] text-on-surface-variant">(8,912)</span>
</div>
</div>
<button class="w-full py-2 bg-[#3B82F6] text-white rounded-full font-bold text-label-lg hover:brightness-110 transition-all">별점 주기</button>
</div>
</div>
<!-- Drama Card 3 -->
<div class="glass-card rounded-xl overflow-hidden group">
<div class="relative aspect-[2/3] w-full overflow-hidden">
<div class="absolute inset-0 shimmer"></div>
<img alt="Drama Poster" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" data-alt="A gritty and suspenseful poster for a crime procedural drama. A detective's desk is seen in a dark, dusty office, cluttered with case files, a glass of amber liquid, and old polaroid photos. The lighting is low-key, with dramatic shadows and a single warm desk lamp providing the main light source. The color palette consists of sepia tones, deep blacks, and muted grays, creating a heavy and serious atmosphere." src="https://lh3.googleusercontent.com/aida-public/AB6AXuAVWLPQ7RLiD47CIjluk5m1RX4u8D8rZW_dOQogvk5dC1Fby7bQTTQwpOjCxU9je1vkmxa8dqvQSiLgpoIpOFo_-CDwh9cGXQiSreaz6lTsxAkNCE6D7wqSVHT0l9lNXiXxBr_GOTA5ADDAjuzP-PEdXGJbWquykYHAolPmfYkCjPHkcQQb2_bILkvQq6bNGGhzNKuK-ppHTQ_YT4k8sUhR_hyB3LSAmb12ZjSUhtQlVvR2RNKgMHarywyjhZaHAEAvPz2PK6EoZw"/>
<div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
<div class="absolute top-3 left-3 flex gap-2">
<span class="bg-[#ff153c] text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-lg">TVING</span>
</div>
<div class="absolute top-3 right-3 flex flex-col items-end gap-1">
<span class="bg-[#CD7F32] text-white font-black text-label-sm px-2 py-0.5 rounded-sm shadow-xl">3위</span>
<div class="flex items-center gap-0.5 bg-black/40 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] text-[#00E676] font-bold">
<span class="material-symbols-outlined text-[12px]" style="font-variation-settings: 'FILL' 1;">arrow_drop_up</span>
                                2
                            </div>
</div>
</div>
<div class="p-sm">
<h3 class="font-headline-md text-headline-md text-white mb-1 truncate">마지막 퍼즐</h3>
<div class="flex items-center justify-between mb-md">
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[#FFD700] text-sm" style="font-variation-settings: 'FILL' 1;">star</span>
<span class="font-label-lg text-label-lg text-[#FFD700]">4.5</span>
<span class="text-[12px] text-on-surface-variant">(6,720)</span>
</div>
</div>
<button class="w-full py-2 bg-[#3B82F6] text-white rounded-full font-bold text-label-lg hover:brightness-110 transition-all">별점 주기</button>
</div>
</div>
<!-- Drama Card 4 -->
<div class="glass-card rounded-xl overflow-hidden group">
<div class="relative aspect-[2/3] w-full overflow-hidden">
<div class="absolute inset-0 shimmer"></div>
<img alt="Drama Poster" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" data-alt="A futuristic sci-fi drama poster showcasing a sprawling cyberpunk city at night. Towering skyscrapers with holograms of digital avatars rise into a smoggy sky. Neon purple and cyan lighting dominates the scene, reflecting off wet metallic surfaces. The perspective is from high up, looking down into the dense urban canyon. The visual style is sharp, detailed, and technologically sophisticated." src="https://lh3.googleusercontent.com/aida-public/AB6AXuC_N-bVFjIVqriD3i9Cbi1WisoN9TDqOqopsjts5dLYNSKVUO_o7SYCs7tgPHeABEcyGvW1bD9kMdPKUI_XgQGLJ9ViPammj4qZmcLnmGFicnGOnNHI5AYUPjX5mQkCvpJi1qo33dVhw3Jntn_X9mWiePNffskYRqYcmU5uK7G6e6NWEiLZUozhVgzobKPwZLuQrg2G5CBSk2q1r6C_2-Btzj23chcS0RRnqhPuYUiwC1DBjcH7EOhO9yD21Z1LQO5mh5Si_fpmeQ"/>
<div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
<div class="absolute top-3 left-3 flex gap-2">
<span class="bg-[#00A4E4] text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-lg">DISNEY+</span>
</div>
<div class="absolute top-3 right-3 flex flex-col items-end gap-1">
<span class="bg-white/10 backdrop-blur-sm text-white font-black text-label-sm px-2 py-0.5 rounded-sm">4위</span>
</div>
</div>
<div class="p-sm">
<h3 class="font-headline-md text-headline-md text-white mb-1 truncate">네온 하트</h3>
<div class="flex items-center justify-between mb-md">
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[#FFD700] text-sm" style="font-variation-settings: 'FILL' 1;">star</span>
<span class="font-label-lg text-label-lg text-[#FFD700]">4.2</span>
<span class="text-[12px] text-on-surface-variant">(3,456)</span>
</div>
</div>
<button class="w-full py-2 bg-[#3B82F6] text-white rounded-full font-bold text-label-lg hover:brightness-110 transition-all">별점 주기</button>
</div>
</div>
<!-- Drama Card 5-8 (simplified clones for mockup) -->
<div class="glass-card rounded-xl overflow-hidden group hidden lg:block">
<div class="relative aspect-[2/3] w-full overflow-hidden">
<img alt="Drama" class="w-full h-full object-cover grayscale opacity-50" data-alt="A minimalist cinematic poster featuring a vast, empty beach at dusk with a single lone chair facing the ocean. The colors are muted pastels and soft grays, evoking a sense of calm and melancholy. The lighting is soft and natural, emphasizing the vastness of the space and the quiet mood of the scene. Professional film-like quality with subtle grain." src="https://lh3.googleusercontent.com/aida-public/AB6AXuBmdSreqOmIlz43jNiDEPEn_1FNLLZctt3yU5PwW4japiWS5ax8gzc37zUgKlA0vyj3dL2WV2YhBsJfp-QjGslsQ-0zyIf0jDMJHJ4YPtfkI_UBrJUAr4uEDUIGL6FcnUhvXeesQOr3bv8fiXGOUNz_fsd-rkSsFjAm5K9dFf1aU-2AdmYmbPyhOjbxjg5om5c6bbx6JGsCMmlReDBe_2jWHoOuqkFPLQf67-FwfKVeaFUGncmZ_-DteI1aPIDwGI1mcG_PaydgYw"/>
<div class="absolute inset-0 bg-black/60 flex items-center justify-center font-bold">5위</div>
</div>
<div class="p-sm opacity-60">
<h3 class="font-headline-md text-headline-md text-white mb-1">침묵의 바다</h3>
<button class="w-full py-2 border border-outline-variant text-on-surface-variant rounded-full font-bold text-label-lg">별점 주기</button>
</div>
</div>
<div class="glass-card rounded-xl overflow-hidden group hidden lg:block">
<div class="relative aspect-[2/3] w-full overflow-hidden">
<img alt="Drama" class="w-full h-full object-cover grayscale opacity-50" data-alt="An atmospheric poster of a vintage cinema lobby with velvet red curtains and glowing warm lamps. The floor is polished marble reflecting the dim interior lighting. The mood is nostalgic and grand, reminiscent of the golden age of cinema. The visual style is rich and detailed with high dynamic range and deep color saturation." src="https://lh3.googleusercontent.com/aida-public/AB6AXuApVQYjfhUCVc0vaCC7BrcfKNwIQ46ne_gt8F--HfxelLtYw3f78oGvh4MY94Khk8pMRxC3Kws5ol4DJedz9kX6mcNkyU1ZtfZK6LbtxnaLXRvCHa4KB8JN5jzzroxPbCraEdIlC9qWn3Ui2L9X9-Weu7tEeYJehxFltxnlGIK9JSSKi0Y0q_dTeUabhmiMiGu2ri8Jewcg3eEyo5IJngHdKbDtWqDvanjFjJuZdnw9jR46wSj0a5r1D3PIb574bibbL9gae3fcww"/>
<div class="absolute inset-0 bg-black/60 flex items-center justify-center font-bold">6위</div>
</div>
<div class="p-sm opacity-60">
<h3 class="font-headline-md text-headline-md text-white mb-1">골든 필름</h3>
<button class="w-full py-2 border border-outline-variant text-on-surface-variant rounded-full font-bold text-label-lg">별점 주기</button>
</div>
</div>
<div class="glass-card rounded-xl overflow-hidden group hidden lg:block">
<div class="relative aspect-[2/3] w-full overflow-hidden">
<img alt="Drama" class="w-full h-full object-cover grayscale opacity-50" data-alt="A dramatic architectural poster featuring the sharp angles of a modern brutalist concrete building against a stormy, dark gray sky. The lighting is harsh and directional, creating deep shadows that emphasize the texture of the raw concrete. The overall feel is imposing, powerful, and stark, using a limited monochromatic color palette." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDkXOVuFZbkpyYjzIhH13DEghdW3YtEslS7c4ia_qPHQUEPmrxor2FXGDowG_upOh_X_iPNw655UK2WCAgSHtAm_qq6b7fLp9TH5YF0kxnGoOWtgeHAHmKZxmN99UUxIz1OaP0-PmbOM6drz3wTqqeAgvmUpAMS8DxY3aNEP3RCDWClQB-Z8lnbT2mngbV-G84kHoRGLrENsqqGcdjGYmc13p_Ae6vFXDf5I14YQuDCk7T_eTz1jjnA9iEYxyJ2Jyxv0NfE3ivqlg"/>
<div class="absolute inset-0 bg-black/60 flex items-center justify-center font-bold">7위</div>
</div>
<div class="p-sm opacity-60">
<h3 class="font-headline-md text-headline-md text-white mb-1">콘크리트 시티</h3>
<button class="w-full py-2 border border-outline-variant text-on-surface-variant rounded-full font-bold text-label-lg">별점 주기</button>
</div>
</div>
<div class="glass-card rounded-xl overflow-hidden group hidden lg:block">
<div class="relative aspect-[2/3] w-full overflow-hidden">
<img alt="Drama" class="w-full h-full object-cover grayscale opacity-50" data-alt="A dreamy and colorful poster depicting a high-speed train window with the landscape outside blurred into streaks of vibrant light as the sun sets. Warm oranges and deep purples blend together in the sky. The mood is one of transition and wanderlust, captured with a beautiful long-exposure motion blur effect. High-end digital photography style." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDApiS-ghDKoShLBHdG2dyIxu010vu8Hhf0TDJwSKk3MB9-JHlLBXReG2mdX1HTtPDbT6zFQDKZog1CGMrr_7zMzZgwyF7sGEX9uzyb09y8hGwZLAFti4YXczLCexcM9Kh8a6UWHpQLOB6JqrNJ35xEEksgXQYboUWVM0qX7pjcwk02K_6TPJI4xFbLcm-f1MHkbdxJg14GSEuzlMB0QwE1SeUmS7fZc1p1gfVPWnXTV97OCw4FmwzZhx5s4RH-vm5UhlAhTPKbsw"/>
<div class="absolute inset-0 bg-black/60 flex items-center justify-center font-bold">8위</div>
</div>
<div class="p-sm opacity-60">
<h3 class="font-headline-md text-headline-md text-white mb-1">야간 열차</h3>
<button class="w-full py-2 border border-outline-variant text-on-surface-variant rounded-full font-bold text-label-lg">별점 주기</button>
</div>
</div>
</div>
<!-- Footer Large Button -->
<div class="mt-xl flex justify-center">
<button class="px-xl py-4 bg-surface-container-highest hover:bg-surface-variant text-primary font-bold rounded-full border border-white/5 transition-all active:scale-95">
                    더 보기
                </button>
</div>
</section>
</main>
<!-- Footer -->
<footer class="w-full py-xl px-margin-desktop flex flex-col items-center gap-md border-t border-outline-variant/20 bg-surface-container-lowest">
<div class="font-headline-md text-headline-md font-bold text-on-surface opacity-60">DRAMA STAR</div>
<div class="flex flex-wrap justify-center gap-md">
<a class="text-on-surface-variant hover:text-tertiary transition-colors font-label-sm text-label-sm" href="#">이용약관</a>
<a class="text-on-surface-variant hover:text-tertiary transition-colors font-label-sm text-label-sm" href="#">개인정보처리방침</a>
<a class="text-on-surface-variant hover:text-tertiary transition-colors font-label-sm text-label-sm" href="#">문의하기</a>
<a class="text-on-surface-variant hover:text-tertiary transition-colors font-label-sm text-label-sm" href="#">더 보기</a>
</div>
<p class="font-body-md text-body-md text-on-surface-variant/50">
            © 2024 DRAMA STAR. Premium Drama Ranking Service.
        </p>
</footer>
<script>
        // Simple star interaction simulation
        document.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('mouseenter', () => {
                if(btn.innerText === "별점 주기") {
                    btn.classList.add('shadow-lg', 'shadow-blue-500/20');
                }
            });
            btn.addEventListener('mouseleave', () => {
                btn.classList.remove('shadow-lg', 'shadow-blue-500/20');
            });
        });
    </script>
</body></html>
```

#### 디자인 토큰 요약 (프론트엔드 구현 시 참고)

| 항목 | 값 |
|------|-----|
| 배경색 | `#10131a` |
| 카드 배경 | `#1d2027` (surface-container) |
| 주요 색상 | `#adc6ff` (primary) |
| 별점 Gold | `#ffe16d` (tertiary-fixed), `#e8c400` (tertiary-container) |
| 텍스트 | `#e0e2ec` (on-surface), `#c4c6d0` (on-surface-variant) |
| 1위 순위 색 | `#FFD700` (금색) |
| 2위 순위 색 | `#C0C0C0` (은색) |
| 3위 순위 색 | `#CD7F32` (동색) |
| 폰트 | Inter (400/600/700/800/900) |
| 아이콘 | Material Symbols Outlined |
---

### SCR-02 · OTT별 랭킹 화면

```html
<!DOCTYPE html>

<html class="dark" lang="ko"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>DRAMA STAR - OTT 순위</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
        tailwind.config = {
            darkMode: "class",
            theme: {
                extend: {
                    "colors": {
                        "on-tertiary-container": "#625100",
                        "on-background": "#e0e2ec",
                        "on-surface": "#e0e2ec",
                        "on-secondary-fixed": "#001a42",
                        "surface-dim": "#10131a",
                        "secondary": "#adc6ff",
                        "on-error-container": "#ffdad6",
                        "error": "#ffb4ab",
                        "outline": "#8e909a",
                        "primary-fixed": "#d8e2ff",
                        "surface-container-highest": "#32353c",
                        "primary-fixed-dim": "#adc6ff",
                        "outline-variant": "#44474f",
                        "tertiary": "#ffe16c",
                        "on-error": "#690005",
                        "secondary-fixed-dim": "#adc6ff",
                        "on-surface-variant": "#c4c6d0",
                        "inverse-primary": "#455e90",
                        "inverse-surface": "#e0e2ec",
                        "surface-container-low": "#191b23",
                        "on-tertiary-fixed-variant": "#544600",
                        "surface-bright": "#363941",
                        "tertiary-fixed-dim": "#e9c400",
                        "tertiary-fixed": "#ffe16d",
                        "primary": "#d8e2ff",
                        "surface-container": "#1d2027",
                        "secondary-container": "#0566d9",
                        "on-primary": "#122f5f",
                        "tertiary-container": "#e8c400",
                        "secondary-fixed": "#d8e2ff",
                        "inverse-on-surface": "#2d3038",
                        "surface-container-high": "#272a31",
                        "error-container": "#93000a",
                        "surface-tint": "#adc6ff",
                        "on-tertiary-fixed": "#221b00",
                        "background": "#10131a",
                        "on-primary-fixed-variant": "#2c4677",
                        "on-primary-fixed": "#001a42",
                        "on-primary-container": "#385283",
                        "surface-variant": "#32353c",
                        "on-secondary-container": "#e6ecff",
                        "on-tertiary": "#3a3000",
                        "surface-container-lowest": "#0b0e15",
                        "on-secondary": "#002e6a",
                        "on-secondary-fixed-variant": "#004395",
                        "primary-container": "#adc6ff",
                        "surface": "#10131a"
                    },
                    "borderRadius": {
                        "DEFAULT": "0.25rem",
                        "lg": "0.5rem",
                        "xl": "0.75rem",
                        "full": "9999px"
                    },
                    "spacing": {
                        "base": "4px",
                        "md": "24px",
                        "xs": "8px",
                        "sm": "16px",
                        "margin-desktop": "80px",
                        "gutter": "20px",
                        "xl": "64px",
                        "margin-mobile": "16px",
                        "lg": "40px"
                    },
                    "fontFamily": {
                        "headline-md": ["Inter"],
                        "label-sm": ["Inter"],
                        "body-md": ["Inter"],
                        "body-lg": ["Inter"],
                        "display-lg": ["Inter"],
                        "label-lg": ["Inter"],
                        "display-lg-mobile": ["Inter"],
                        "headline-lg": ["Inter"]
                    },
                    "fontSize": {
                        "headline-md": ["24px", {"lineHeight": "32px", "fontWeight": "700"}],
                        "label-sm": ["12px", {"lineHeight": "16px", "letterSpacing": "0.02em", "fontWeight": "600"}],
                        "body-md": ["16px", {"lineHeight": "24px", "fontWeight": "400"}],
                        "body-lg": ["18px", {"lineHeight": "28px", "fontWeight": "400"}],
                        "display-lg": ["48px", {"lineHeight": "56px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                        "label-lg": ["14px", {"lineHeight": "20px", "letterSpacing": "0.01em", "fontWeight": "600"}],
                        "display-lg-mobile": ["32px", {"lineHeight": "40px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                        "headline-lg": ["32px", {"lineHeight": "40px", "fontWeight": "700"}]
                    }
                },
            },
        }
    </script>
<style>
        .glass-card {
            background: rgba(29, 32, 39, 0.6);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.05);
        }
        .material-symbols-outlined {
            font-variation-settings: 'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24;
        }
        .star-gold { color: #FFD700; }
        .platform-netflix { background: #E50914; }
        .platform-wavve { background: #0056fb; }
        .platform-disney { background: #0063be; }
        .platform-tving { background: #ff153c; }

        @keyframes float {
            0% { transform: translateY(0px); }
            50% { transform: translateY(-10px); }
            100% { transform: translateY(0px); }
        }
        .floating { animation: float 6s ease-in-out infinite; }
    </style>
</head>
<body class="bg-background text-on-background font-body-md selection:bg-primary/30 selection:text-primary">
<!-- TopAppBar -->
<header class="sticky top-0 w-full z-50 flex justify-between items-center px-margin-mobile md:px-margin-desktop h-20 bg-background/60 backdrop-blur-md border-b border-white/5">
<div class="flex items-center gap-sm">
<img alt="DRAMA STAR Logo" class="w-10 h-10 object-contain" src="https://lh3.googleusercontent.com/aida/ADBb0ui-MpzoZYJQpow6hg6vA5an6SfeFVilV69fB7Ja1mw6dCaJhdKiXOedM08_hbiAzntzmYLIV7zJjK6GJUe5ELmp7xk6X2J7uzFUe5gc8am5SKWhNdxZp7gtNDkQzg1iQ76jFtC6StFei1g9ebfew5N-WGjQmGSmCT2ORqFwOcjrQDN4fZmsRpSfAa-h29COGpSmFNEwKhMuVKIcIpjp2gHD_PMGIeRaZfegh6h6x__3wMM6eA61G74Xmg"/>
<span class="font-headline-lg text-headline-lg font-black tracking-tighter text-primary dark:text-primary-fixed-dim">DRAMA STAR</span>
</div>
<nav class="hidden md:flex items-center gap-lg">
<a class="text-on-surface-variant font-medium hover:text-primary transition-all duration-300 font-label-lg text-label-lg cursor-pointer active:scale-95" href="#">드라마 순위</a>
<a class="text-primary font-bold border-b-2 border-primary pb-1 font-label-lg text-label-lg cursor-pointer active:scale-95" href="#">OTT 순위</a>
</nav>
<div class="flex items-center gap-sm">
<span class="hidden sm:inline-block px-3 py-1 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">Sepolia</span>
<button class="bg-primary text-on-primary px-sm py-2 rounded-full font-label-lg text-label-lg hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/20">지갑 연결</button>
</div>
</header>
<main class="min-h-screen px-margin-mobile md:px-margin-desktop py-xl max-w-[1440px] mx-auto">
<!-- Hero Section -->
<div class="mb-lg">
<h1 class="font-display-lg-mobile md:font-display-lg text-display-lg-mobile md:text-display-lg text-on-surface mb-xs">OTT 플랫폼 인기 순위</h1>
<p class="font-body-lg text-body-lg text-on-surface-variant">별점 기준 OTT 플랫폼 선호도 순위입니다</p>
</div>
<div class="grid grid-cols-1 lg:grid-cols-3 gap-lg">
<!-- Left Column: Rankings -->
<div class="lg:col-span-2 space-y-sm">
<!-- Rank 1 -->
<div class="glass-card p-sm md:p-md rounded-xl flex items-center gap-sm md:gap-md group hover:bg-white/5 transition-all cursor-pointer">
<div class="w-12 h-12 flex items-center justify-center text-4xl">🥇</div>
<div class="flex-1 flex flex-col md:flex-row md:items-center justify-between gap-xs md:gap-md">
<div class="flex items-center gap-xs">
<span class="w-3 h-3 rounded-full platform-netflix shadow-[0_0_8px_rgba(229,9,20,0.6)]"></span>
<span class="font-headline-md text-headline-md">Netflix</span>
</div>
<div class="flex items-center gap-md">
<div class="flex items-center gap-1">
<span class="material-symbols-outlined star-gold" style="font-variation-settings: 'FILL' 1;">star</span>
<span class="font-headline-md text-headline-md star-gold">4.3</span>
</div>
<div class="flex flex-col">
<span class="text-on-surface-variant font-label-sm text-label-sm">12,456명 참여</span>
<span class="text-[#00c853] font-label-sm text-label-sm flex items-center gap-0.5">▲2 <span class="text-[10px]">Rank</span></span>
</div>
</div>
</div>
<button class="w-10 h-10 rounded-full border border-primary/20 flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors">
<span class="material-symbols-outlined">chevron_right</span>
</button>
</div>
<!-- Rank 2 -->
<div class="glass-card p-sm md:p-md rounded-xl flex items-center gap-sm md:gap-md group hover:bg-white/5 transition-all cursor-pointer">
<div class="w-12 h-12 flex items-center justify-center text-4xl">🥈</div>
<div class="flex-1 flex flex-col md:flex-row md:items-center justify-between gap-xs md:gap-md">
<div class="flex items-center gap-xs">
<span class="w-3 h-3 rounded-full platform-wavve shadow-[0_0_8px_rgba(0,86,251,0.6)]"></span>
<span class="font-headline-md text-headline-md">Wavve</span>
</div>
<div class="flex items-center gap-md">
<div class="flex items-center gap-1">
<span class="material-symbols-outlined star-gold" style="font-variation-settings: 'FILL' 1;">star</span>
<span class="font-headline-md text-headline-md star-gold">4.1</span>
</div>
<div class="flex flex-col">
<span class="text-on-surface-variant font-label-sm text-label-sm">9,821명 참여</span>
<span class="text-on-surface-variant font-label-sm text-label-sm">─</span>
</div>
</div>
</div>
<button class="w-10 h-10 rounded-full border border-primary/20 flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors">
<span class="material-symbols-outlined">chevron_right</span>
</button>
</div>
<!-- Rank 3 -->
<div class="glass-card p-sm md:p-md rounded-xl flex items-center gap-sm md:gap-md group hover:bg-white/5 transition-all cursor-pointer">
<div class="w-12 h-12 flex items-center justify-center text-4xl">🥉</div>
<div class="flex-1 flex flex-col md:flex-row md:items-center justify-between gap-xs md:gap-md">
<div class="flex items-center gap-xs">
<span class="w-3 h-3 rounded-full platform-disney shadow-[0_0_8px_rgba(0,99,190,0.6)]"></span>
<span class="font-headline-md text-headline-md">Disney+</span>
</div>
<div class="flex items-center gap-md">
<div class="flex items-center gap-1">
<span class="material-symbols-outlined star-gold" style="font-variation-settings: 'FILL' 1;">star</span>
<span class="font-headline-md text-headline-md star-gold">3.9</span>
</div>
<div class="flex flex-col">
<span class="text-on-surface-variant font-label-sm text-label-sm">7,620명 참여</span>
<span class="text-error font-label-sm text-label-sm flex items-center gap-0.5">▼1 <span class="text-[10px]">Rank</span></span>
</div>
</div>
</div>
<button class="w-10 h-10 rounded-full border border-primary/20 flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors">
<span class="material-symbols-outlined">chevron_right</span>
</button>
</div>
<!-- Rank 4 -->
<div class="glass-card p-sm md:p-md rounded-xl flex items-center gap-sm md:gap-md group hover:bg-white/5 transition-all cursor-pointer">
<div class="w-12 h-12 flex items-center justify-center">
<span class="font-display-lg-mobile text-on-surface/20">4</span>
</div>
<div class="flex-1 flex flex-col md:flex-row md:items-center justify-between gap-xs md:gap-md">
<div class="flex items-center gap-xs">
<span class="w-3 h-3 rounded-full platform-tving shadow-[0_0_8px_rgba(255,21,60,0.6)]"></span>
<span class="font-headline-md text-headline-md">Tving</span>
</div>
<div class="flex items-center gap-md">
<div class="flex items-center gap-1">
<span class="material-symbols-outlined star-gold" style="font-variation-settings: 'FILL' 1;">star</span>
<span class="font-headline-md text-headline-md star-gold">3.7</span>
</div>
<div class="flex flex-col">
<span class="text-on-surface-variant font-label-sm text-label-sm">5,410명 참여</span>
<span class="text-[#00c853] font-label-sm text-label-sm flex items-center gap-0.5">▲1 <span class="text-[10px]">Rank</span></span>
</div>
</div>
</div>
<button class="w-10 h-10 rounded-full border border-primary/20 flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors">
<span class="material-symbols-outlined">chevron_right</span>
</button>
</div>
</div>
<!-- Right Column: Chart -->
<div class="lg:col-span-1">
<div class="glass-card rounded-xl p-md flex flex-col items-center sticky top-24">
<h3 class="font-headline-md text-headline-md self-start mb-md">참여 비중</h3>
<div class="relative w-64 h-64 flex items-center justify-center">
<!-- Custom SVG Donut Chart -->
<svg class="w-full h-full transform -rotate-90" viewbox="0 0 100 100">
<!-- Netflix 40% -->
<circle cx="50" cy="50" fill="transparent" r="40" stroke="#E50914" stroke-dasharray="100.53 151.47" stroke-dashoffset="0" stroke-width="12"></circle>
<!-- Wavve 27% -->
<circle cx="50" cy="50" fill="transparent" r="40" stroke="#0056fb" stroke-dasharray="67.86 184.14" stroke-dashoffset="-100.53" stroke-width="12"></circle>
<!-- Disney+ 21% -->
<circle cx="50" cy="50" fill="transparent" r="40" stroke="#0063be" stroke-dasharray="52.78 199.22" stroke-dashoffset="-168.39" stroke-width="12"></circle>
<!-- Tving 12% -->
<circle cx="50" cy="50" fill="transparent" r="40" stroke="#ff153c" stroke-dasharray="30.16 221.84" stroke-dashoffset="-221.17" stroke-width="12"></circle>
</svg>
<div class="absolute inset-0 flex flex-col items-center justify-center text-center">
<span class="text-on-surface-variant font-label-sm text-label-sm">전체</span>
<span class="font-headline-md text-headline-md">35,307명</span>
</div>
</div>
<div class="mt-lg w-full grid grid-cols-2 gap-sm">
<div class="flex items-center gap-2">
<span class="w-2.5 h-2.5 rounded-full platform-netflix"></span>
<div class="flex flex-col">
<span class="font-label-lg text-label-lg">Netflix</span>
<span class="text-on-surface-variant font-label-sm text-label-sm">40%</span>
</div>
</div>
<div class="flex items-center gap-2">
<span class="w-2.5 h-2.5 rounded-full platform-wavve"></span>
<div class="flex flex-col">
<span class="font-label-lg text-label-lg">Wavve</span>
<span class="text-on-surface-variant font-label-sm text-label-sm">27%</span>
</div>
</div>
<div class="flex items-center gap-2">
<span class="w-2.5 h-2.5 rounded-full platform-disney"></span>
<div class="flex flex-col">
<span class="font-label-lg text-label-lg">Disney+</span>
<span class="text-on-surface-variant font-label-sm text-label-sm">21%</span>
</div>
</div>
<div class="flex items-center gap-2">
<span class="w-2.5 h-2.5 rounded-full platform-tving"></span>
<div class="flex flex-col">
<span class="font-label-lg text-label-lg">Tving</span>
<span class="text-on-surface-variant font-label-sm text-label-sm">12%</span>
</div>
</div>
</div>
</div>
</div>
</div>
<!-- Stat Bar -->
<div class="mt-xl pt-lg border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-sm">
<div class="flex items-center gap-sm">
<span class="material-symbols-outlined text-primary">groups</span>
<span class="font-body-md text-body-md text-on-surface-variant">현재 실시간 전체 참여자 수 <strong class="text-on-surface">35,307명</strong></span>
</div>
<div class="flex gap-md">
<span class="text-on-surface-variant font-label-sm text-label-sm">업데이트 시간: 2024-05-20 14:30</span>
</div>
</div>
</main>
<!-- Footer -->
<footer class="w-full py-xl px-margin-mobile md:px-margin-desktop flex flex-col items-center gap-md border-t border-outline-variant/20 bg-surface-container-lowest">
<div class="flex items-center gap-sm mb-sm">
<span class="font-headline-md text-headline-md font-bold text-on-surface">DRAMA STAR</span>
</div>
<div class="flex flex-wrap justify-center gap-md mb-md">
<a class="text-on-surface-variant font-label-sm text-label-sm hover:text-tertiary transition-colors opacity-100 hover:opacity-80" href="#">이용약관</a>
<a class="text-on-surface-variant font-label-sm text-label-sm hover:text-tertiary transition-colors opacity-100 hover:opacity-80 underline text-primary" href="#">개인정보처리방침</a>
<a class="text-on-surface-variant font-label-sm text-label-sm hover:text-tertiary transition-colors opacity-100 hover:opacity-80" href="#">문의하기</a>
<a class="text-on-surface-variant font-label-sm text-label-sm hover:text-tertiary transition-colors opacity-100 hover:opacity-80" href="#">더 보기</a>
</div>
<p class="text-on-surface-variant font-body-md text-body-md opacity-60">© 2024 DRAMA STAR. Premium Drama Ranking Service.</p>
</footer>
<script>
        // Simple micro-interaction for ranking cards
        document.querySelectorAll('.glass-card').forEach(card => {
            card.addEventListener('mouseenter', () => {
                card.style.transform = 'translateY(-4px)';
            });
            card.addEventListener('mouseleave', () => {
                card.style.transform = 'translateY(0px)';
            });
        });
    </script>
</body></html>
```

#### SCR-02 디자인 특이사항

| 항목 | 값 |
|------|------|
| 레이아웃 | 2/3 랭킹 리스트 + 1/3 도넛 차트 (lg 이상) |
| 플랫폼 색상 | Netflix `#E50914`, Wavve `#0056fb`, Disney+ `#0063be`, Tving `#ff153c` |
| 별점 표시 | gold star + 평균 별점 + 참여자 수 |
| 순위 변동 | 상승 `#00c853`(▲), 하락 `error`(▼), 유지 `─` |
| 차트 | SVG 도넛 차트 — 플랫폼별 참여자 비중 % |
| 1위 | 🥇 이모지, 2위 🥈, 3위 🥉, 4위~ 숫자 |
| 폰트 | Inter (400/500/600/700/800/900) |
| 아이콘 | Material Symbols Outlined |
---

### SCR-03 · 드라마 상세 화면

```html
<!DOCTYPE html>

<html class="dark" lang="ko"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@200..300,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
      tailwind.config = {
        darkMode: "class",
        theme: {
          extend: {
            "colors": {
                "inverse-primary": "#455e90",
                "error": "#ffb4ab",
                "on-tertiary": "#3a3000",
                "on-tertiary-container": "#625100",
                "surface-container-low": "#191b23",
                "on-tertiary-fixed-variant": "#544600",
                "tertiary": "#ffe16c",
                "surface": "#10131a",
                "on-primary": "#122f5f",
                "primary-container": "#adc6ff",
                "surface-container-highest": "#32353c",
                "surface-container-lowest": "#0b0e15",
                "primary-fixed": "#d8e2ff",
                "on-error-container": "#ffdad6",
                "surface-tint": "#adc6ff",
                "error-container": "#93000a",
                "surface-variant": "#32353c",
                "on-primary-container": "#385283",
                "on-secondary-fixed-variant": "#004395",
                "on-error": "#690005",
                "secondary-fixed": "#d8e2ff",
                "outline-variant": "#44474f",
                "tertiary-fixed": "#ffe16d",
                "on-surface-variant": "#c4c6d0",
                "primary": "#d8e2ff",
                "surface-container": "#1d2027",
                "on-secondary-fixed": "#001a42",
                "tertiary-fixed-dim": "#e9c400",
                "surface-container-high": "#272a31",
                "surface-dim": "#10131a",
                "outline": "#8e909a",
                "on-surface": "#e0e2ec",
                "inverse-surface": "#e0e2ec",
                "secondary-fixed-dim": "#adc6ff",
                "on-secondary-container": "#e6ecff",
                "inverse-on-surface": "#2d3038",
                "background": "#10131a",
                "tertiary-container": "#e8c400",
                "secondary": "#adc6ff",
                "on-tertiary-fixed": "#221b00",
                "on-primary-fixed-variant": "#2c4677",
                "on-primary-fixed": "#001a42",
                "secondary-container": "#0566d9",
                "primary-fixed-dim": "#adc6ff",
                "surface-bright": "#363941",
                "on-background": "#e0e2ec",
                "on-secondary": "#002e6a",
                "star-gold": "#FFD700",
                "netflix-red": "#E50914"
            },
            "borderRadius": {
                "DEFAULT": "0.25rem",
                "lg": "0.5rem",
                "xl": "0.75rem",
                "full": "9999px"
            },
            "spacing": {
                "margin-desktop": "80px",
                "xl": "64px",
                "md": "24px",
                "lg": "40px",
                "margin-mobile": "16px",
                "gutter": "20px",
                "sm": "16px",
                "base": "4px",
                "xs": "8px"
            },
            "fontFamily": {
                "headline-md": ["Inter"],
                "display-lg-mobile": ["Inter"],
                "label-lg": ["Inter"],
                "display-lg": ["Inter"],
                "headline-lg": ["Inter"],
                "body-lg": ["Inter"],
                "label-sm": ["Inter"],
                "body-md": ["Inter"]
            },
            "fontSize": {
                "headline-md": ["24px", {"lineHeight": "32px", "fontWeight": "700"}],
                "display-lg-mobile": ["32px", {"lineHeight": "40px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                "label-lg": ["14px", {"lineHeight": "20px", "letterSpacing": "0.01em", "fontWeight": "600"}],
                "display-lg": ["48px", {"lineHeight": "56px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                "headline-lg": ["32px", {"lineHeight": "40px", "fontWeight": "700"}],
                "body-lg": ["18px", {"lineHeight": "28px", "fontWeight": "400"}],
                "label-sm": ["12px", {"lineHeight": "16px", "letterSpacing": "0.02em", "fontWeight": "600"}],
                "body-md": ["16px", {"lineHeight": "24px", "fontWeight": "400"}]
            }
          },
        },
      }
    </script>
<style>
        .glass-card {
            background-color: #1d2027;
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.05);
        }
        .poster-shadow {
            box-shadow: 0 10px 50px -10px rgba(229, 9, 20, 0.4);
        }
        .shimmer {
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.05), transparent);
            background-size: 200% 100%;
            animation: shimmer 2s infinite linear;
        }
        @keyframes shimmer {
            from { background-position: -200% 0; }
            to { background-position: 200% 0; }
        }
        .material-symbols-outlined {
            font-variation-settings: 'FILL' 0, 'wght' 200, 'GRAD' 0, 'opsz' 24;
        }
        .star-active {
            font-variation-settings: 'FILL' 1;
            color: #FFD700;
        }
    </style>
</head>
<body class="bg-surface text-on-surface font-body-md min-h-screen overflow-x-hidden selection:bg-primary/30">
<!-- TopNavBar -->
<nav class="fixed top-0 w-full z-50 bg-surface/80 dark:bg-surface/80 backdrop-blur-xl border-b border-white/5 h-20 flex justify-between items-center px-margin-desktop">
<div class="flex items-center gap-lg">
<span class="font-headline-md text-headline-md text-primary tracking-tighter">DRAMA STAR</span>
<div class="hidden md:flex gap-md">
<a class="font-label-lg text-label-lg text-primary border-b-2 border-primary pb-1 transition-all" href="#">드라마 순위</a>
<a class="font-label-lg text-label-lg text-on-surface-variant hover:text-on-surface transition-colors" href="#">OTT 순위</a>
</div>
</div>
<div class="flex items-center gap-md">
<div class="flex items-center gap-xs px-sm py-xs bg-white/5 rounded-full border border-white/10 hover:bg-white/10 transition-all cursor-pointer active:scale-95">
<span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
<span class="font-label-sm text-label-sm text-primary">0x1234...5678</span>
</div>
<button class="w-10 h-10 flex items-center justify-center hover:bg-white/5 rounded-full transition-all duration-300">
<span class="material-symbols-outlined text-primary">stars</span>
</button>
</div>
</nav>
<!-- Main Content -->
<main class="pt-32 pb-xl px-margin-mobile md:px-margin-desktop max-w-[1440px] mx-auto">
<!-- Breadcrumb -->
<div class="mb-lg">
<a class="flex items-center gap-xs text-on-surface-variant hover:text-primary transition-colors group" href="#">
<span class="material-symbols-outlined group-hover:-translate-x-1 transition-transform">arrow_back</span>
<span class="font-label-lg text-label-lg">뒤로 가기</span>
</a>
</div>
<!-- 12-column grid -->
<div class="grid grid-cols-4 md:grid-cols-12 gap-lg">
<!-- Left Column: Poster -->
<div class="col-span-4 md:col-span-4 flex flex-col gap-md">
<div class="relative aspect-[2/3] rounded-xl overflow-hidden poster-shadow group">
<img alt="오징어게임 시즌 2" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDyZkkHBehsyPz74S9ssTuKgIyYQMM-7Ebs0DERkDrGpS7JMV885EVXaVzPhKHDiBoWxgLjfS3hnJWmsBwW9GK6e1RKugo-FGnwON8VuymBdHICGSoYYNbm22lpBfEUVy5PAO7deAbas-zgGJns0X3h9fI9P9X-nUKM0OGf6DMxGuxMCz0-JZny75mmG5CvN2mzny9lJ4Xl8xbdgdf7l70RIe4P2ct0yVtmahSZNiow0DqeMcRNyrQpdrvIt1MCXZX_jcGMMHdkJw"/>
<!-- Shimmer Loading Overlay (Simulated) -->
<div class="absolute inset-0 shimmer pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity"></div>
<div class="absolute bottom-0 left-0 w-full h-1/3 bg-gradient-to-t from-surface to-transparent"></div>
</div>
</div>
<!-- Right Column: Details -->
<div class="col-span-4 md:col-span-8 flex flex-col gap-lg">
<div class="flex flex-col gap-xs">
<div class="inline-flex items-center px-sm py-base bg-netflix-red/10 border border-netflix-red/20 rounded-full w-fit">
<span class="text-netflix-red font-label-sm text-label-sm">Netflix</span>
</div>
<h1 class="font-headline-lg text-headline-lg md:text-display-lg md:font-display-lg">오징어게임 시즌 2</h1>
<div class="flex flex-wrap items-center gap-md mt-sm">
<div class="flex items-center gap-xs">
<div class="flex">
<span class="material-symbols-outlined star-active text-star-gold">star</span>
<span class="material-symbols-outlined star-active text-star-gold">star</span>
<span class="material-symbols-outlined star-active text-star-gold">star</span>
<span class="material-symbols-outlined text-outline">star</span>
<span class="material-symbols-outlined text-outline">star</span>
</div>
<span class="font-label-lg text-label-lg text-star-gold">4.2점</span>
</div>
<span class="text-on-surface-variant font-label-sm text-label-sm">(3,456명 참여)</span>
<div class="flex items-center gap-xs bg-surface-container px-sm py-base rounded-full">
<span class="font-label-lg text-label-lg">현재 순위 #3위</span>
<span class="flex items-center text-emerald-400 font-label-sm text-label-sm">
<span class="material-symbols-outlined text-[14px]">arrow_drop_up</span>
                                1
                            </span>
</div>
</div>
</div>
<!-- Rating Distribution -->
<section class="glass-card p-md rounded-xl flex flex-col gap-md">
<h2 class="font-label-lg text-label-lg text-on-surface">별점 분포</h2>
<div class="flex flex-col gap-xs">
<!-- 5 Star -->
<div class="flex items-center gap-md">
<span class="w-10 font-label-sm text-label-sm text-on-surface-variant">5★</span>
<div class="flex-1 h-2 bg-surface-container-high rounded-full overflow-hidden">
<div class="h-full bg-gradient-to-r from-[#3B82F6] to-[#adc6ff] w-[45%]"></div>
</div>
<span class="w-24 font-label-sm text-label-sm text-on-surface text-right">45% (1,553명)</span>
</div>
<!-- 4 Star -->
<div class="flex items-center gap-md">
<span class="w-10 font-label-sm text-label-sm text-on-surface-variant">4★</span>
<div class="flex-1 h-2 bg-surface-container-high rounded-full overflow-hidden">
<div class="h-full bg-gradient-to-r from-[#3B82F6] to-[#adc6ff] w-[35%]"></div>
</div>
<span class="w-24 font-label-sm text-label-sm text-on-surface text-right">35% (1,207명)</span>
</div>
<!-- 3 Star -->
<div class="flex items-center gap-md">
<span class="w-10 font-label-sm text-label-sm text-on-surface-variant">3★</span>
<div class="flex-1 h-2 bg-surface-container-high rounded-full overflow-hidden">
<div class="h-full bg-gradient-to-r from-[#3B82F6] to-[#adc6ff] w-[17%]"></div>
</div>
<span class="w-24 font-label-sm text-label-sm text-on-surface text-right">17% (587명)</span>
</div>
<!-- 2 Star -->
<div class="flex items-center gap-md">
<span class="w-10 font-label-sm text-label-sm text-on-surface-variant">2★</span>
<div class="flex-1 h-2 bg-surface-container-high rounded-full overflow-hidden">
<div class="h-full bg-gradient-to-r from-[#3B82F6] to-[#adc6ff] w-[2%]"></div>
</div>
<span class="w-24 font-label-sm text-label-sm text-on-surface text-right">2% (69명)</span>
</div>
<!-- 1 Star -->
<div class="flex items-center gap-md">
<span class="w-10 font-label-sm text-label-sm text-on-surface-variant">1★</span>
<div class="flex-1 h-2 bg-surface-container-high rounded-full overflow-hidden">
<div class="h-full bg-gradient-to-r from-[#3B82F6] to-[#adc6ff] w-[1%]"></div>
</div>
<span class="w-24 font-label-sm text-label-sm text-on-surface text-right">1% (35명)</span>
</div>
</div>
</section>
<!-- Interactive Selector -->
<div class="flex flex-col gap-sm">
<p class="font-label-lg text-label-lg text-on-surface text-center">별점을 선택하세요</p>
<div class="flex justify-center gap-xs">
<button class="group p-xs">
<span class="material-symbols-outlined text-[48px] text-outline group-hover:text-star-gold transition-colors" data-star="1">star</span>
</button>
<button class="group p-xs">
<span class="material-symbols-outlined text-[48px] text-outline group-hover:text-star-gold transition-colors" data-star="2">star</span>
</button>
<button class="group p-xs">
<span class="material-symbols-outlined text-[48px] text-outline group-hover:text-star-gold transition-colors" data-star="3">star</span>
</button>
<button class="group p-xs">
<span class="material-symbols-outlined text-[48px] text-outline group-hover:text-star-gold transition-colors" data-star="4">star</span>
</button>
<button class="group p-xs">
<span class="material-symbols-outlined text-[48px] text-outline group-hover:text-star-gold transition-colors" data-star="5">star</span>
</button>
</div>
<button class="w-full bg-[#3B82F6] hover:bg-[#3B82F6]/90 text-white font-headline-md text-headline-md h-16 rounded-full shadow-[0_0_30px_rgba(59,130,246,0.3)] hover:shadow-[0_0_40px_rgba(59,130,246,0.5)] transition-all active:scale-[0.98]">
                        평가하기
                    </button>
<a class="flex items-center justify-center gap-xs text-on-surface-variant hover:text-primary font-label-sm text-label-sm transition-colors mt-base" href="#">
                        Etherscan에서 평가 기록 확인
                        <span class="material-symbols-outlined text-[16px]">open_in_new</span>
</a>
</div>
</div>
</div>
<!-- Recent Voters Section -->
<section class="mt-xl">
<h2 class="font-headline-md text-headline-md mb-lg">최근 평가자</h2>
<div class="grid grid-cols-2 md:grid-cols-5 gap-md">
<!-- Voter Card 1 -->
<div class="glass-card p-md rounded-xl flex flex-col items-center gap-sm hover:translate-y-[-4px] transition-transform cursor-default">
<div class="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 border-2 border-white/10"></div>
<span class="font-label-sm text-label-sm text-on-surface-variant">0xABCD...1234</span>
<div class="bg-star-gold/10 px-sm py-base rounded-full">
<span class="text-star-gold font-label-lg text-label-lg">★5</span>
</div>
</div>
<!-- Voter Card 2 -->
<div class="glass-card p-md rounded-xl flex flex-col items-center gap-sm hover:translate-y-[-4px] transition-transform cursor-default">
<div class="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 border-2 border-white/10"></div>
<span class="font-label-sm text-label-sm text-on-surface-variant">0xEFGH...5678</span>
<div class="bg-star-gold/10 px-sm py-base rounded-full">
<span class="text-star-gold font-label-lg text-label-lg">★4</span>
</div>
</div>
<!-- Voter Card 3 -->
<div class="glass-card p-md rounded-xl flex flex-col items-center gap-sm hover:translate-y-[-4px] transition-transform cursor-default">
<div class="w-16 h-16 rounded-full bg-gradient-to-br from-rose-500 to-orange-500 border-2 border-white/10"></div>
<span class="font-label-sm text-label-sm text-on-surface-variant">0xIJKL...9012</span>
<div class="bg-star-gold/10 px-sm py-base rounded-full">
<span class="text-star-gold font-label-lg text-label-lg">★5</span>
</div>
</div>
<!-- Voter Card 4 -->
<div class="glass-card p-md rounded-xl flex flex-col items-center gap-sm hover:translate-y-[-4px] transition-transform cursor-default">
<div class="w-16 h-16 rounded-full bg-gradient-to-br from-sky-500 to-blue-500 border-2 border-white/10"></div>
<span class="font-label-sm text-label-sm text-on-surface-variant">0xMNOP...3456</span>
<div class="bg-star-gold/10 px-sm py-base rounded-full">
<span class="text-star-gold font-label-lg text-label-lg">★4</span>
</div>
</div>
<!-- Voter Card 5 -->
<div class="glass-card p-md rounded-xl flex flex-col items-center gap-sm hover:translate-y-[-4px] transition-transform cursor-default">
<div class="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-500 to-lime-500 border-2 border-white/10"></div>
<span class="font-label-sm text-label-sm text-on-surface-variant">0xQRST...7890</span>
<div class="bg-star-gold/10 px-sm py-base rounded-full">
<span class="text-star-gold font-label-lg text-label-lg">★5</span>
</div>
</div>
</div>
</section>
</main>
<!-- Footer -->
<footer class="w-full py-xl border-t border-white/5 bg-surface-container-lowest flex flex-col md:flex-row justify-between items-center px-margin-desktop gap-md">
<span class="font-headline-md text-headline-md text-primary">DRAMA STAR</span>
<div class="flex gap-md">
<a class="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Privacy Policy</a>
<a class="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Terms of Service</a>
<a class="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Cookie Policy</a>
</div>
<p class="font-label-sm text-label-sm text-on-surface-variant">© 2024 DRAMA STAR. All rights reserved.</p>
</footer>
<script>
        // Micro-interactions for Star Rating
        const starButtons = document.querySelectorAll('[data-star]');
        starButtons.forEach((btn, index) => {
            btn.addEventListener('mouseenter', () => {
                for (let i = 0; i <= index; i++) {
                    starButtons[i].querySelector('span').classList.add('star-active');
                    starButtons[i].querySelector('span').classList.remove('text-outline');
                }
            });
            btn.addEventListener('mouseleave', () => {
                starButtons.forEach(s => {
                    s.querySelector('span').classList.remove('star-active');
                    s.querySelector('span').classList.add('text-outline');
                });
            });
        });

        // Atmospheric parallax effect on poster
        document.addEventListener('mousemove', (e) => {
            const poster = document.querySelector('.poster-shadow');
            if(!poster) return;
            const rect = poster.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            poster.style.transform = `perspective(1000px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`;
        });
    </script>
</body></html>
```

#### SCR-03 디자인 특이사항

| 항목 | 값 |
|------|------|
| 레이아웃 | 4col 포스터 + 8col 상세 (12컬럼 그리드) |
| 별점 분포 | 5★~1★ 바차트, `#3B82F6`→`#adc6ff` 그라디언트 |
| 별점 선택 | 48px star 아이콘 5개, hover 시 gold fill |
| CTA 버튼 | "평가하기" `#3B82F6`, h-16, rounded-full, glow shadow |
| 최근 평가자 | 5-col 그리드, 지갑주소 + 별점 뱃지 (gold bg) |
| 포스터 효과 | poster-shadow, hover parallax (perspective 1000px) |
| star-gold | `#FFD700`, netflix-red `#E50914` |
| 폰트 | Inter (400/600/700/800) |
| 아이콘 | Material Symbols Outlined |
---

### SCR-04 · 별점 평가 확인 모달

```html
<!DOCTYPE html>

<html class="dark" lang="ko"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
      tailwind.config = {
        darkMode: "class",
        theme: {
          extend: {
            "colors": {
                    "on-tertiary-fixed": "#221b00",
                    "surface-container": "#1d2027",
                    "secondary": "#adc6ff",
                    "error": "#ffb4ab",
                    "surface-bright": "#363941",
                    "secondary-fixed": "#d8e2ff",
                    "on-primary-fixed": "#001a42",
                    "outline": "#8e909a",
                    "on-secondary-container": "#e6ecff",
                    "on-tertiary-container": "#625100",
                    "primary-fixed": "#d8e2ff",
                    "outline-variant": "#44474f",
                    "tertiary-container": "#e8c400",
                    "on-surface-variant": "#c4c6d0",
                    "on-surface": "#e0e2ec",
                    "surface": "#10131a",
                    "primary-fixed-dim": "#adc6ff",
                    "on-secondary-fixed-variant": "#004395",
                    "primary-container": "#adc6ff",
                    "on-secondary": "#002e6a",
                    "tertiary": "#ffe16c",
                    "on-error-container": "#ffdad6",
                    "secondary-fixed-dim": "#adc6ff",
                    "surface-container-low": "#191b23",
                    "on-tertiary-fixed-variant": "#544600",
                    "on-primary-container": "#385283",
                    "background": "#10131a",
                    "on-background": "#e0e2ec",
                    "inverse-primary": "#455e90",
                    "surface-dim": "#10131a",
                    "tertiary-fixed": "#ffe16d",
                    "surface-container-highest": "#32353c",
                    "inverse-on-surface": "#2d3038",
                    "surface-tint": "#adc6ff",
                    "primary": "#d8e2ff",
                    "secondary-container": "#0566d9",
                    "on-primary-fixed-variant": "#2c4677",
                    "surface-container-high": "#272a31",
                    "tertiary-fixed-dim": "#e9c400",
                    "on-secondary-fixed": "#001a42",
                    "on-tertiary": "#3a3000",
                    "on-primary": "#122f5f",
                    "surface-variant": "#32353c",
                    "inverse-surface": "#e0e2ec",
                    "surface-container-lowest": "#0b0e15"
            },
            "borderRadius": {
                    "DEFAULT": "0.25rem",
                    "lg": "0.5rem",
                    "xl": "0.75rem",
                    "full": "9999px"
            },
            "spacing": {
                    "margin-desktop": "80px",
                    "base": "4px",
                    "sm": "16px",
                    "margin-mobile": "16px",
                    "lg": "40px",
                    "md": "24px",
                    "xl": "64px",
                    "gutter": "20px",
                    "xs": "8px"
            },
            "fontFamily": {
                    "label-sm": ["Inter"],
                    "body-md": ["Inter"],
                    "display-lg": ["Inter"],
                    "label-lg": ["Inter"],
                    "body-lg": ["Inter"],
                    "headline-md": ["Inter"],
                    "headline-lg": ["Inter"],
                    "display-lg-mobile": ["Inter"]
            },
            "fontSize": {
                    "label-sm": ["12px", {"lineHeight": "16px", "letterSpacing": "0.02em", "fontWeight": "600"}],
                    "body-md": ["16px", {"lineHeight": "24px", "fontWeight": "400"}],
                    "display-lg": ["48px", {"lineHeight": "56px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                    "label-lg": ["14px", {"lineHeight": "20px", "letterSpacing": "0.01em", "fontWeight": "600"}],
                    "body-lg": ["18px", {"lineHeight": "28px", "fontWeight": "400"}],
                    "headline-md": ["24px", {"lineHeight": "32px", "fontWeight": "700"}],
                    "headline-lg": ["32px", {"lineHeight": "40px", "fontWeight": "700"}],
                    "display-lg-mobile": ["32px", {"lineHeight": "40px", "letterSpacing": "-0.02em", "fontWeight": "800"}]
            }
          },
        },
      }
    </script>
<style>.glass-card {
    background: #1d2027;
    backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.05)
    }
.material-symbols-outlined {
    font-variation-settings: "FILL" 0, "wght" 300, "GRAD" 0, "opsz" 24
    }
.star-filled {
    font-variation-settings: "FILL" 1;
    color: #FFD700
    }
.glow-button {
    box-shadow: 0 0 20px rgba(59, 130, 246, 0.4);
    transition: all 0.3s ease
    }
.glow-button:hover {
    box-shadow: 0 0 30px rgba(59, 130, 246, 0.6);
    transform: scale(1.02)
    }
.bg-screen-overlay {
    background-image: linear-gradient(rgba(11, 19, 26, 0.7), rgba(11, 19, 26, 0.7)), url(https://lh3.googleusercontent.com/aida-public/AB6AXuBBzRiLyuAMEW9OBq2Uz9aDx-Kb-r-sBpa7KtFHFGvh0Zqb5a4ynRrcDbT6LKSbfEVahlbQySoW9eawn4wpzk0cIZTKFOd6dvLKvlG2T8qVxj3jbtSLHOdD2CtGsJ4Dxx8PCz6llKLo5dD7TeHxzwc3kRwMokzwdIMAULf-qNQBJvIxkaijrxlYsbbAuAaSI_OE__CHvOpVPiXEq6DxfZNGnKB6txbleXigcMBoShp-59uNWQL0a4Xon8i7QPcGcUQIRZLPO-QLsg);
    background-size: cover;
    background-position: center;
    filter: blur(8px)
    }</style>
</head>
<body class="bg-background text-on-surface font-body-md overflow-hidden">
<!-- Background Layer (Simulating Screen 4 with high blur) -->
<div class="fixed inset-0 bg-screen-overlay z-0 scale-105"></div>
<!-- Main Modal Container -->
<div class="fixed inset-0 z-50 flex flex-col items-center justify-center p-sm bg-surface-container-lowest/60 backdrop-blur-xl">
<!-- Modal Card -->
<div class="glass-card w-full max-w-[420px] rounded-xl flex flex-col shadow-2xl animate-in fade-in zoom-in duration-300">
<!-- Modal Header -->
<div class="flex items-center justify-between px-md py-sm border-b border-white/5">
<h2 class="font-headline-md text-headline-md text-on-surface">별점 평가 확인</h2>
<button aria-label="Close" class="p-base hover:bg-white/5 rounded-full transition-colors active:scale-90">
<span class="material-symbols-outlined text-on-surface-variant">close</span>
</button>
</div>
<!-- Content Container -->
<div class="flex flex-col">
<!-- Section 1: Drama Info Row -->
<div class="p-md flex gap-sm border-b border-white/5">
<div class="flex-shrink-0 w-[80px] h-[120px] rounded-lg overflow-hidden shadow-lg border border-white/10">
<img alt="" class="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida/ADBb0uhXzZDmNy8P0tDMALec0pY2_OiThlu6WUwCs1xF0Y0WJqM5j5-5DqXZHSSAOYo9dPEJ0pQ9jKC_wUxEH3fCpnIsNE8AmaWSeYP2_jAHBfvMJh6zShSAhjSR4_qe-2OCdPzI2l6yYDDtLvuWVkut2tVq9aLiRTXW33ARPcOrZuWydiojyn2CxdTVub5eto6HqjTltOrxRmn1D1P2rtfB6h-GkYpcRgLAjpDadSqib1l3Wg8cFjOCZyno"/>
</div>
<div class="flex flex-col justify-center gap-base">
<div class="flex items-center gap-xs">
<h3 class="font-headline-md text-[20px] leading-tight text-on-surface">오징어게임 시즌 2</h3>
</div>
<div class="flex items-center">
<span class="bg-[#E50914] text-white text-[10px] font-bold px-1.5 py-0.5 rounded leading-none">Netflix</span>
</div>
<div class="mt-base space-y-0.5">
<p class="font-label-lg text-label-lg text-[#FFD700]">현재 평균: ★4.2</p>
<p class="font-label-sm text-label-sm text-on-surface-variant">참여자: 3,456명</p>
</div>
</div>
</div>
<!-- Section 2: Selected Rating Display -->
<div class="p-md flex flex-col items-center justify-center gap-xs">
<div class="flex items-center gap-1">
<span class="material-symbols-outlined star-filled text-[48px]">star</span>
<span class="material-symbols-outlined star-filled text-[48px]">star</span>
<span class="material-symbols-outlined star-filled text-[48px]">star</span>
<span class="material-symbols-outlined star-filled text-[48px]">star</span>
<span class="material-symbols-outlined text-on-surface-variant text-[48px]">star</span>
</div>
<span class="font-label-lg text-label-lg text-on-surface-variant">(4점)</span>
</div>
<!-- Section 3: Info Notice Box -->
<div class="mx-md mb-md p-sm rounded-xl bg-secondary-container/20 border border-secondary-container/30 flex gap-sm">
<span class="material-symbols-outlined text-tertiary flex-shrink-0">info</span>
<div class="flex flex-col">
<p class="font-label-lg text-label-lg text-on-surface font-bold">한 번 제출하면 수정할 수 없습니다.</p>
<p class="font-label-sm text-label-sm text-on-surface-variant">MetaMask에서 트랜잭션을 승인해주세요.</p>
</div>
</div>
<!-- Section 4: Button Row -->
<div class="p-md pt-0 grid grid-cols-2 gap-sm">
<button class="w-full h-12 rounded-full border border-white/20 text-on-surface font-label-lg hover:bg-white/5 transition-colors active:scale-95">
                        취소
                    </button>
<button class="w-full h-12 rounded-full bg-[#3B82F6] text-white font-label-lg glow-button active:scale-95 flex items-center justify-center gap-xs">
                        평가하기
                        <span class="material-symbols-outlined text-[20px]">arrow_forward</span>
</button>
</div>
</div>
<!-- Modal Footer -->
<div class="pb-sm text-center">
<p class="font-label-sm text-label-sm text-on-surface-variant/60">ESC 키를 눌러 닫기</p>
</div>
</div>
<!-- External Footer Component (Reference from Shared Components) -->
<footer class="fixed bottom-0 w-full py-xl border-t border-white/5 bg-surface-container-lowest flex flex-col md:flex-row justify-between items-center px-margin-desktop gap-md z-10 hidden">
<span class="font-headline-md text-headline-md text-primary">DRAMA STAR</span>
<p class="font-label-sm text-label-sm text-on-surface-variant">© 2024 DRAMA STAR. All rights reserved.</p>
<div class="flex gap-md">
<a class="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Privacy Policy</a>
<a class="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Terms of Service</a>
<a class="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Cookie Policy</a>
</div>
</footer>
</div>
<script>
        // Handle ESC key to "close" modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                console.log('Close modal action');
                const modal = document.querySelector('.animate-in');
                modal.classList.add('animate-out', 'fade-out', 'zoom-out');
                setTimeout(() => {
                    alert('모달이 닫혔습니다.');
                }, 200);
            }
        });

        // Simple button interaction
        document.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', () => {
                if(btn.innerText.includes('평가하기')) {
                    btn.innerHTML = `<span class="inline-block animate-spin border-2 border-white/20 border-t-white rounded-full w-5 h-5 mr-2"></span> 승인 대기 중...`;
                }
            });
        });
    </script>
</body></html>
```

#### SCR-04 디자인 특이사항

| 항목 | 값 |
|------|------|
| 형태 | 모달 오버레이 — 뒷 배경 blur(8px) 처리 |
| 모달 크기 | max-w-[420px], glass-card (`#1d2027`, blur 20px) |
| 별점 표시 | 48px star × 5개, 선택된 별 gold fill (`#FFD700`) |
| 경고 문구 | "한 번 제출하면 수정할 수 없습니다." — tertiary color info 아이콘 |
| 버튼 | 취소(border/ghost) + 평가하기(`#3B82F6`, glow-button) |
| 평가하기 클릭 | 버튼 → 스피너 + "승인 대기 중..." 전환 |
| ESC | 모달 fade-out 후 닫힘 |
| 폰트 | Inter (400/600/700/800) |
| 아이콘 | Material Symbols Outlined |

---

### SCR-05 · 트랜잭션 처리 상태 화면 (4가지 상태)

> 4가지 상태(MetaMask 승인 대기 / 블록체인 기록 중 / 평가 완료 / 평가 실패)를 2×2 그리드로 한 파일에 표시

```html
<!DOCTYPE html>

<html class="dark" lang="ko"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>DRAMA STAR - Transaction Flow</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
        tailwind.config = {
          darkMode: "class",
          theme: {
            extend: {
              "colors": {
                      "background": "#10131a",
                      "on-error-container": "#ffdad6",
                      "surface-container-highest": "#32353c",
                      "on-error": "#690005",
                      "surface-variant": "#32353c",
                      "inverse-surface": "#e0e2ec",
                      "tertiary-fixed-dim": "#e9c400",
                      "on-tertiary": "#3a3000",
                      "secondary-container": "#0566d9",
                      "on-secondary-fixed-variant": "#004395",
                      "primary-fixed-dim": "#adc6ff",
                      "on-secondary": "#002e6a",
                      "secondary-fixed": "#d8e2ff",
                      "inverse-primary": "#455e90",
                      "surface-container-lowest": "#0b0e15",
                      "on-tertiary-container": "#625100",
                      "on-primary-container": "#385283",
                      "outline-variant": "#44474f",
                      "surface": "#10131a",
                      "secondary-fixed-dim": "#adc6ff",
                      "on-tertiary-fixed-variant": "#544600",
                      "on-primary-fixed-variant": "#2c4677",
                      "surface-container": "#1d2027",
                      "on-secondary-container": "#e6ecff",
                      "error-container": "#93000a",
                      "on-background": "#e0e2ec",
                      "surface-dim": "#10131a",
                      "error": "#ffb4ab",
                      "tertiary": "#ffe16c",
                      "surface-container-low": "#191b23",
                      "tertiary-fixed": "#ffe16d",
                      "surface-bright": "#363941",
                      "secondary": "#adc6ff",
                      "on-tertiary-fixed": "#221b00",
                      "surface-tint": "#adc6ff",
                      "primary-fixed": "#d8e2ff",
                      "primary-container": "#adc6ff",
                      "on-primary": "#122f5f",
                      "surface-container-high": "#272a31",
                      "tertiary-container": "#e8c400",
                      "primary": "#d8e2ff",
                      "outline": "#8e909a",
                      "on-surface-variant": "#c4c6d0",
                      "on-surface": "#e0e2ec",
                      "on-secondary-fixed": "#001a42",
                      "inverse-on-surface": "#2d3038",
                      "on-primary-fixed": "#001a42"
              },
              "borderRadius": {
                      "DEFAULT": "0.25rem",
                      "lg": "0.5rem",
                      "xl": "0.75rem",
                      "full": "9999px"
              },
              "spacing": {
                      "xs": "8px",
                      "gutter": "20px",
                      "sm": "16px",
                      "md": "24px",
                      "margin-mobile": "16px",
                      "margin-desktop": "80px",
                      "base": "4px",
                      "xl": "64px",
                      "lg": "40px"
              },
              "fontFamily": {
                      "headline-md": ["Inter"],
                      "label-sm": ["Inter"],
                      "headline-lg": ["Inter"],
                      "body-md": ["Inter"],
                      "body-lg": ["Inter"],
                      "display-lg": ["Inter"],
                      "label-lg": ["Inter"],
                      "display-lg-mobile": ["Inter"]
              },
              "fontSize": {
                      "headline-md": ["24px", {"lineHeight": "32px", "fontWeight": "700"}],
                      "label-sm": ["12px", {"lineHeight": "16px", "letterSpacing": "0.02em", "fontWeight": "600"}],
                      "headline-lg": ["32px", {"lineHeight": "40px", "fontWeight": "700"}],
                      "body-md": ["16px", {"lineHeight": "24px", "fontWeight": "400"}],
                      "body-lg": ["18px", {"lineHeight": "28px", "fontWeight": "400"}],
                      "display-lg": ["48px", {"lineHeight": "56px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                      "label-lg": ["14px", {"lineHeight": "20px", "letterSpacing": "0.01em", "fontWeight": "600"}],
                      "display-lg-mobile": ["32px", {"lineHeight": "40px", "letterSpacing": "-0.02em", "fontWeight": "800"}]
              }
            },
          },
        }
    </script>
<style>
        .glass-modal {
            background-color: rgba(29, 32, 39, 0.7);
            backdrop-filter: blur(24px);
            border: 1px solid rgba(255, 255, 255, 0.08);
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
        }
        .shimmer-bar {
            background: linear-gradient(90deg, #3B82F6 0%, #adc6ff 50%, #3B82F6 100%);
            background-size: 200% 100%;
            animation: shimmer 2s infinite linear;
        }
        @keyframes shimmer {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
        }
        .spinning {
            animation: spin 1s linear infinite;
        }
        @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        .pulsing-glow {
            animation: pulse-glow 2s infinite;
        }
        @keyframes pulse-glow {
            0%, 100% { opacity: 0.6; transform: scale(1); }
            50% { opacity: 1; transform: scale(1.1); }
        }
    </style>
</head>
<body class="bg-background text-on-background font-body-md min-h-screen">
<!-- Top Navigation Anchor -->
<header class="sticky top-0 w-full z-50 flex justify-between items-center px-margin-desktop h-20 bg-background/60 backdrop-blur-md border-b border-white/5">
<div class="font-headline-lg text-headline-lg font-black tracking-tighter text-primary dark:text-primary-fixed-dim">
            DRAMA STAR
        </div>
<nav class="hidden md:flex gap-xl items-center">
<a class="text-primary font-bold border-b-2 border-primary pb-1 font-label-lg text-label-lg" href="#">드라마 순위</a>
<a class="text-on-surface-variant font-medium hover:text-primary transition-all duration-300 font-label-lg text-label-lg" href="#">OTT 순위</a>
</nav>
<div class="flex items-center gap-md">
<span class="text-on-surface-variant font-medium font-label-lg text-label-lg">Sepolia</span>
<button class="bg-primary-container text-on-primary font-bold py-2 px-6 rounded-full cursor-pointer active:scale-95 transition-transform">
                0xABCD...5678
            </button>
</div>
</header>
<!-- Background Layer (Simulated Drama Detail Page) -->
<main class="relative w-full min-h-[calc(100vh-80px)] overflow-hidden">
<div class="absolute inset-0 z-0">
<img alt="Cinematic background" class="w-full h-full object-cover blur-md brightness-[0.2]" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDq2fZsLH7ICI9iKVpu9Mnsnx-mMHs7sIvqJnuE5jMdlT-BGTIzrdeH98Yu6x7Dl2sHDdCMj7E_ruUctvjlha6D8IY8saQ63bEAD7OJXS5-xjNC5zo25TBHPyv7o87_wSuZuHbcehyL1ThH6Avev6rd6oLrVzspXmd7ChKHsL4_jKHVdc_cxFnLh4wCVvTI7w3uEN-WyHnpMzWodfPV83s-gZr7eVZwqtWoKmFxFmfhKX5gmjWy7K-2wv1Am89e4Vq9oEyRb-UJAQ"/>
</div>
<!-- 2x2 Modal States Grid -->
<div class="relative z-10 container mx-auto px-margin-desktop py-xl grid grid-cols-1 md:grid-cols-2 gap-xl">
<!-- State 1: MetaMask Waiting -->
<section class="flex flex-col items-center justify-center min-h-[400px]">
<div class="glass-modal w-full max-w-sm rounded-xl p-xl text-center flex flex-col items-center gap-md">
<div class="w-16 h-16 flex items-center justify-center text-4xl mb-2">
                        🦊
                    </div>
<h2 class="font-headline-md text-headline-md text-on-surface">MetaMask에서 트랜잭션을 승인해주세요</h2>
<div class="relative w-12 h-12">
<div class="absolute inset-0 border-4 border-white/10 rounded-full"></div>
<div class="absolute inset-0 border-4 border-[#3B82F6] border-t-transparent rounded-full spinning"></div>
</div>
<p class="text-on-surface-variant font-body-md">네트워크 수수료 확인 및 서명이 필요합니다.</p>
<button class="w-full mt-4 py-3 px-6 rounded-full border border-outline text-on-surface-variant font-label-lg hover:bg-white/5 transition-colors">
                        취소
                    </button>
</div>
</section>
<!-- State 2: Transaction Submitted -->
<section class="flex flex-col items-center justify-center min-h-[400px]">
<div class="glass-modal w-full max-w-sm rounded-xl p-xl text-center flex flex-col items-center gap-md">
<div class="w-14 h-14 bg-secondary-container/20 rounded-full flex items-center justify-center text-[#3B82F6]">
<span class="material-symbols-outlined text-4xl">link</span>
</div>
<div>
<h2 class="font-headline-md text-headline-md text-on-surface">블록체인에 기록 중...</h2>
<p class="text-secondary font-label-lg mt-1">예상 대기 시간: ~12초</p>
</div>
<div class="w-full bg-white/5 h-1.5 rounded-full overflow-hidden mt-2">
<div class="shimmer-bar h-full w-2/3 rounded-full"></div>
</div>
<div class="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg p-sm mt-4 flex justify-between items-center">
<code class="text-on-surface-variant font-mono text-sm">0xABCD...5678</code>
<span class="material-symbols-outlined text-on-surface-variant text-base cursor-pointer hover:text-primary transition-colors">content_copy</span>
</div>
<a class="text-primary font-label-lg flex items-center gap-xs hover:underline mt-2" href="#">
                        Etherscan에서 확인 <span class="material-symbols-outlined text-sm">open_in_new</span>
</a>
</div>
</section>
<!-- State 3: Success -->
<section class="flex flex-col items-center justify-center min-h-[400px]">
<div class="glass-modal w-full max-w-sm rounded-xl p-xl text-center flex flex-col items-center gap-md">
<div class="relative">
<div class="absolute inset-0 bg-green-500/20 blur-xl pulsing-glow rounded-full"></div>
<div class="relative w-20 h-20 bg-green-500 rounded-full flex items-center justify-center text-background">
<span class="material-symbols-outlined text-5xl font-black">check</span>
</div>
</div>
<div>
<h2 class="font-headline-md text-headline-md text-green-400">평가 완료!</h2>
<p class="text-on-surface-variant mt-2 font-body-md">
<span class="text-on-surface font-bold">오징어게임 시즌2</span>에 <span class="text-tertiary">4점★</span>평가가 기록되었습니다.
                        </p>
</div>
<div class="w-full flex justify-around bg-surface-container/50 border border-outline-variant/20 rounded-xl py-sm mt-2">
<div class="text-center">
<p class="text-label-sm text-on-surface-variant">현재 평균</p>
<p class="text-tertiary font-bold text-headline-md">★4.2</p>
</div>
<div class="w-[1px] bg-outline-variant/30"></div>
<div class="text-center">
<p class="text-label-sm text-on-surface-variant">순위</p>
<p class="text-on-surface font-bold text-headline-md">#3위</p>
</div>
</div>
<button class="w-full mt-4 py-4 px-6 rounded-full bg-green-500 hover:bg-green-600 text-background font-bold text-label-lg transition-all active:scale-95">
                        확인
                    </button>
</div>
</section>
<!-- State 4: Error -->
<section class="flex flex-col items-center justify-center min-h-[400px]">
<div class="glass-modal w-full max-w-sm rounded-xl p-xl text-center flex flex-col items-center gap-md">
<div class="w-16 h-16 bg-error-container/20 rounded-full flex items-center justify-center text-error">
<span class="material-symbols-outlined text-5xl">close</span>
</div>
<h2 class="font-headline-md text-headline-md text-error">평가 실패</h2>
<div class="w-full bg-error-container/10 border border-error/20 rounded-lg p-md mt-2">
<p class="text-on-error-container font-medium">이미 평가한 드라마입니다.</p>
<p class="text-on-error-container/60 text-xs mt-1">블록체인 기록에 중복 평가는 허용되지 않습니다.</p>
</div>
<button class="w-full mt-4 py-3 px-6 rounded-full border border-error text-error font-label-lg hover:bg-error/5 transition-colors">
                        닫기
                    </button>
</div>
</section>
</div>
</main>
<!-- Standard Footer -->
<footer class="w-full py-xl px-margin-desktop flex flex-col items-center gap-md border-t border-outline-variant/20 bg-surface-container-lowest">
<div class="font-headline-md text-headline-md font-bold text-on-surface">DRAMA STAR</div>
<div class="flex gap-md flex-wrap justify-center">
<a class="text-on-surface-variant hover:text-tertiary transition-colors font-label-sm text-label-sm" href="#">이용약관</a>
<a class="text-on-surface-variant hover:text-tertiary transition-colors font-label-sm text-label-sm" href="#">개인정보처리방침</a>
<a class="text-on-surface-variant hover:text-tertiary transition-colors font-label-sm text-label-sm" href="#">문의하기</a>
<a class="text-on-surface-variant hover:text-tertiary transition-colors font-label-sm text-label-sm" href="#">더 보기</a>
</div>
<p class="font-body-md text-body-md text-on-surface-variant/60">© 2024 DRAMA STAR. Premium Drama Ranking Service.</p>
</footer>
<script>
        document.querySelectorAll('.material-symbols-outlined').forEach(icon => {
            if (icon.innerText === 'content_copy') {
                icon.addEventListener('click', function() {
                    this.innerText = 'check';
                    this.classList.add('text-green-400');
                    setTimeout(() => {
                        this.innerText = 'content_copy';
                        this.classList.remove('text-green-400');
                    }, 2000);
                });
            }
        });

        const progress = document.querySelector('.shimmer-bar');
        if (progress) {
            let width = 66;
            setInterval(() => {
                width = (width + 0.1) % 100;
                progress.style.width = width + '%';
            }, 50);
        }
    </script>
</body></html>
```

#### SCR-05 디자인 특이사항

| 상태 | 설명 |
|------|------|
| State 1: MetaMask 승인 대기 | 🦊 이모지 + 파란 스피너 (spinning 애니메이션) + 취소 버튼 |
| State 2: 블록체인 기록 중 | link 아이콘 + shimmer 프로그레스바 + 트랜잭션 해시 + Etherscan 링크 |
| State 3: 평가 완료 | 초록 체크 원 (pulsing-glow) + 평균 별점·순위 표시 + 확인 버튼 |
| State 4: 평가 실패 | error 색상 close 아이콘 + "이미 평가한 드라마" 오류 메시지 |
| 레이아웃 | 2×2 그리드 (`grid-cols-2`) — Stitch 디자인 검토용 |
| 구현 시 | 단일 컴포넌트로 state에 따라 조건부 렌더링 처리 |
| glass-modal | `rgba(29,32,39,0.7)` + blur(24px) |
| 폰트 | Inter (400/600/700/800/900) |
| 아이콘 | Material Symbols Outlined |

---

### SCR-06 · 관리자 인증 화면

```html
<!DOCTYPE html>

<html class="dark" lang="ko"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
      tailwind.config = {
        darkMode: "class",
        theme: {
          extend: {
            "colors": {
                    "secondary-container": "#0566d9",
                    "on-tertiary": "#3a3000",
                    "surface-tint": "#adc6ff",
                    "surface-container-high": "#272a31",
                    "surface-bright": "#363941",
                    "on-primary": "#122f5f",
                    "surface-variant": "#32353c",
                    "surface": "#10131a",
                    "outline": "#8e909a",
                    "on-secondary-fixed-variant": "#004395",
                    "surface-container-highest": "#32353c",
                    "on-surface": "#e0e2ec",
                    "primary-container": "#adc6ff",
                    "secondary-fixed": "#d8e2ff",
                    "inverse-primary": "#455e90",
                    "surface-container-low": "#191b23",
                    "on-tertiary-container": "#625100",
                    "primary": "#d8e2ff",
                    "outline-variant": "#44474f",
                    "tertiary-fixed-dim": "#e9c400",
                    "secondary-fixed-dim": "#adc6ff",
                    "on-background": "#e0e2ec",
                    "on-surface-variant": "#c4c6d0",
                    "on-error-container": "#ffdad6",
                    "on-primary-container": "#385283",
                    "on-secondary": "#002e6a",
                    "inverse-on-surface": "#2d3038",
                    "background": "#10131a",
                    "error-container": "#93000a",
                    "on-primary-fixed-variant": "#2c4677",
                    "on-primary-fixed": "#001a42",
                    "on-tertiary-fixed": "#221b00",
                    "secondary": "#adc6ff",
                    "on-tertiary-fixed-variant": "#544600",
                    "tertiary": "#ffe16c",
                    "error": "#ffb4ab",
                    "on-secondary-fixed": "#001a42",
                    "tertiary-fixed": "#ffe16d",
                    "on-error": "#690005",
                    "inverse-surface": "#e0e2ec",
                    "on-secondary-container": "#e6ecff",
                    "tertiary-container": "#e8c400",
                    "surface-container-lowest": "#0b0e15",
                    "surface-dim": "#10131a",
                    "primary-fixed-dim": "#adc6ff",
                    "surface-container": "#1d2027",
                    "primary-fixed": "#d8e2ff"
            },
            "borderRadius": {
                    "DEFAULT": "0.25rem",
                    "lg": "0.5rem",
                    "xl": "0.75rem",
                    "full": "9999px"
            },
            "spacing": {
                    "sm": "16px",
                    "xl": "64px",
                    "md": "24px",
                    "lg": "40px",
                    "base": "4px",
                    "margin-mobile": "16px",
                    "xs": "8px",
                    "margin-desktop": "80px",
                    "gutter": "20px"
            },
            "fontFamily": {
                    "label-sm": ["Inter"],
                    "display-lg": ["Inter"],
                    "body-lg": ["Inter"],
                    "display-lg-mobile": ["Inter"],
                    "headline-lg": ["Inter"],
                    "body-md": ["Inter"],
                    "label-lg": ["Inter"],
                    "headline-md": ["Inter"]
            },
            "fontSize": {
                    "label-sm": ["12px", {"lineHeight": "16px", "letterSpacing": "0.02em", "fontWeight": "600"}],
                    "display-lg": ["48px", {"lineHeight": "56px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                    "body-lg": ["18px", {"lineHeight": "28px", "fontWeight": "400"}],
                    "display-lg-mobile": ["32px", {"lineHeight": "40px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                    "headline-lg": ["32px", {"lineHeight": "40px", "fontWeight": "700"}],
                    "body-md": ["16px", {"lineHeight": "24px", "fontWeight": "400"}],
                    "label-lg": ["14px", {"lineHeight": "20px", "letterSpacing": "0.01em", "fontWeight": "600"}],
                    "headline-md": ["24px", {"lineHeight": "32px", "fontWeight": "700"}]
            }
          },
        },
      }
    </script>
<style>
        body {
            font-family: 'Inter', sans-serif;
            background-color: #10131a;
            color: #e0e2ec;
        }
        .glass-panel {
            background-color: #1d2027;
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.05);
        }
        @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
            animation: spin 3s linear infinite;
        }
        .material-symbols-outlined {
            font-variation-settings: 'FILL' 0, 'wght' 200, 'GRAD' 0, 'opsz' 24;
        }
    </style>
</head>
<body class="min-h-screen flex flex-col">
<!-- TopAppBar -->
<header class="sticky top-0 w-full z-50 flex justify-between items-center px-margin-desktop h-20 bg-surface/80 backdrop-blur-xl border-b border-white/5">
<div class="flex items-center gap-xl">
<span class="font-headline-lg text-headline-lg font-black tracking-tighter text-primary dark:text-primary-fixed-dim cursor-pointer">DRAMA STAR</span>
<nav class="hidden md:flex gap-md">
<a class="font-label-lg text-label-lg text-on-surface-variant font-medium hover:text-primary transition-all duration-300" href="#">드라마 순위</a>
<a class="font-label-lg text-label-lg text-on-surface-variant font-medium hover:text-primary transition-all duration-300" href="#">OTT 순위</a>
</nav>
</div>
<div class="flex items-center gap-sm">
<button class="px-md py-xs bg-surface-container-high rounded-full font-label-lg text-label-lg text-on-surface hover:text-primary transition-all border border-white/5 cursor-pointer active:scale-95">Sepolia</button>
<button class="px-md py-xs bg-primary text-on-primary rounded-full font-label-lg text-label-lg font-bold hover:opacity-90 transition-all cursor-pointer active:scale-95">지갑 연결</button>
</div>
</header>
<!-- Main Content -->
<main class="flex-grow flex items-center justify-center px-margin-mobile relative overflow-hidden">
<!-- Atmospheric Background Element -->
<div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px] pointer-events-none"></div>
<!-- Admin Auth Card -->
<div class="glass-panel w-full max-w-[480px] p-xl rounded-xl flex flex-col items-center text-center shadow-2xl z-10">
<!-- Lock Icon -->
<div class="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-md">
<span class="material-symbols-outlined text-[48px] text-secondary" style="font-variation-settings: 'wght' 300;">lock</span>
</div>
<!-- Header -->
<h1 class="font-headline-lg text-headline-lg text-on-surface mb-xs">관리자 페이지</h1>
<p class="font-body-md text-body-md text-on-surface-variant mb-lg max-w-[320px]">
                스마트 컨트랙트의 Owner 지갑 주소에만 접근이 허용됩니다.
            </p>
<hr class="w-full border-t border-white/10 mb-lg"/>
<!-- MetaMask Button -->
<button class="group w-full flex items-center justify-center gap-sm py-md px-lg rounded-full border-2 border-[#E2761B]/30 hover:border-[#E2761B] hover:bg-[#E2761B]/5 transition-all duration-300 cursor-pointer active:scale-[0.98]">
<img alt="MetaMask" class="w-6 h-6 grayscale group-hover:grayscale-0 transition-all" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBH4oY5pmzIwvTYjMGnQ3cA_ePxlR2TuhHGFM-A3XbC1HHqLP9CEQ42KtTn0S4HPaLU9Va_YhWrBs04f083ztq6fC_D-8-6AofDCG7763Ccr2r4IQ7EffR4QW_bJxI1Ch0n6z2ZtJjmaPNHgYTmjE9R2FRS7YeIpKTCaivqhwYXThlrfzX-7vUx3aEf0xDwNXfrLnaAqkvE01743HiMAnzObckUQNUXFqYWkm7sF4dj9EOZ3zAXEZmgOQuA83i6P7wkEOC43cHPfQ"/>
<span class="font-label-lg text-label-lg font-bold text-on-surface">MetaMask로 관리자 인증</span>
</button>
<!-- Divider -->
<div class="w-full flex items-center gap-sm my-lg">
<div class="flex-grow h-[1px] bg-white/5"></div>
<span class="font-label-sm text-label-sm text-outline-variant">또는</span>
<div class="flex-grow h-[1px] bg-white/5"></div>
</div>
<!-- Status Info -->
<p class="font-label-sm text-label-sm text-on-surface-variant mb-md opacity-80">
                이미 지갑이 연결된 경우 Owner 여부를 자동으로 확인합니다.
            </p>
<!-- Loading Indicator -->
<div class="flex items-center gap-xs bg-surface-container-low px-md py-sm rounded-full border border-white/5">
<span class="material-symbols-outlined text-primary text-[20px] animate-spin">progress_activity</span>
<span class="font-label-lg text-label-lg text-primary">Owner 확인 중...</span>
</div>
<!-- Footer Disclaimer -->
<p class="mt-xl font-label-sm text-label-sm text-outline-variant">
                Owner 주소가 아닌 경우 접근이 차단됩니다.
            </p>
</div>
</main>
<!-- Footer -->
<footer class="w-full py-xl px-margin-desktop flex flex-col items-center gap-md border-t border-outline-variant/20 bg-surface-container-lowest">
<span class="font-headline-md text-headline-md font-bold text-on-surface">DRAMA STAR</span>
<div class="flex flex-wrap justify-center gap-md">
<a class="font-label-sm text-label-sm text-on-surface-variant hover:text-tertiary transition-colors" href="#">이용약관</a>
<a class="font-label-sm text-label-sm text-on-surface-variant hover:text-tertiary transition-colors" href="#">개인정보처리방침</a>
<a class="font-label-sm text-label-sm text-on-surface-variant hover:text-tertiary transition-colors" href="#">문의하기</a>
<a class="font-label-sm text-label-sm text-on-surface-variant hover:text-tertiary transition-colors" href="#">더 보기</a>
</div>
<p class="font-body-md text-body-md text-on-surface-variant opacity-60">© 2024 DRAMA STAR. Premium Drama Ranking Service.</p>
</footer>
<script>
        document.addEventListener('DOMContentLoaded', () => {
            const loginBtn = document.querySelector('button.group');
            loginBtn.addEventListener('click', () => {
                const text = loginBtn.querySelector('span');
                const originalText = text.innerText;
                text.innerText = 'MetaMask 요청 중...';
                loginBtn.style.opacity = '0.7';
                loginBtn.style.pointerEvents = 'none';
                setTimeout(() => {
                    text.innerText = originalText;
                    loginBtn.style.opacity = '1';
                    loginBtn.style.pointerEvents = 'auto';
                }, 2000);
            });
        });
    </script>
</body></html>
```

#### SCR-06 디자인 특이사항

| 항목 | 값 |
|------|------|
| 형태 | 중앙 정렬 단일 카드 (max-w-[480px], glass-panel) |
| 접근 제어 | Owner 전용 — "스마트 컨트랙트의 Owner 지갑 주소에만 접근 허용" 안내 |
| 인증 버튼 | MetaMask 로고 + "MetaMask로 관리자 인증", hover 시 주황(#E2761B) 테두리 |
| 상태 표시 | progress_activity 스피너 + "Owner 확인 중..." (animate-spin) |
| 대기 배경 | primary/5 원형 blur[120px] 오버레이 |
| 잠금 아이콘 | Material Symbols lock, secondary 색상 |
| 폰트 | Inter (400/600/700/800/900) |
| 아이콘 | Material Symbols Outlined |

---

### SCR-07 · 관리자 대시보드 — 드라마 관리

```html
<!DOCTYPE html>

<html class="dark" lang="ko"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>DRAMA STAR - Admin Dashboard</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<style>
        .material-symbols-outlined {
            font-variation-settings: 'FILL' 0, 'wght' 200, 'GRAD' 0, 'opsz' 24;
        }
        .glass-card {
            background: rgba(29, 32, 39, 0.6);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.05);
        }
        .glass-input {
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(255, 255, 255, 0.1);
            transition: all 0.2s ease;
        }
        .glass-input:focus {
            background: rgba(255, 255, 255, 0.07);
            border-color: #adc6ff;
            outline: none;
        }
    </style>
<script id="tailwind-config">
        tailwind.config = {
            darkMode: "class",
            theme: {
                extend: {
                    "colors": {
                        "on-tertiary-container": "#625100",
                        "on-primary-container": "#385283",
                        "surface": "#10131a",
                        "secondary-fixed-dim": "#adc6ff",
                        "on-tertiary-fixed-variant": "#544600",
                        "on-primary-fixed-variant": "#2c4677",
                        "outline-variant": "#44474f",
                        "on-secondary-container": "#e6ecff",
                        "error-container": "#93000a",
                        "surface-container": "#1d2027",
                        "surface-container-highest": "#32353c",
                        "on-error": "#690005",
                        "background": "#10131a",
                        "on-error-container": "#ffdad6",
                        "tertiary-fixed-dim": "#e9c400",
                        "on-tertiary": "#3a3000",
                        "surface-variant": "#32353c",
                        "inverse-surface": "#e0e2ec",
                        "on-secondary": "#002e6a",
                        "secondary-fixed": "#d8e2ff",
                        "secondary-container": "#0566d9",
                        "on-secondary-fixed-variant": "#004395",
                        "primary-fixed-dim": "#adc6ff",
                        "surface-container-lowest": "#0b0e15",
                        "inverse-primary": "#455e90",
                        "surface-container-high": "#272a31",
                        "tertiary-container": "#e8c400",
                        "primary-container": "#adc6ff",
                        "on-primary": "#122f5f",
                        "primary": "#d8e2ff",
                        "outline": "#8e909a",
                        "on-secondary-fixed": "#001a42",
                        "on-surface-variant": "#c4c6d0",
                        "on-surface": "#e0e2ec",
                        "inverse-on-surface": "#2d3038",
                        "on-primary-fixed": "#001a42",
                        "on-background": "#e0e2ec",
                        "surface-dim": "#10131a",
                        "tertiary": "#ffe16c",
                        "error": "#ffb4ab",
                        "surface-container-low": "#191b23",
                        "tertiary-fixed": "#ffe16d",
                        "surface-tint": "#adc6ff",
                        "primary-fixed": "#d8e2ff",
                        "surface-bright": "#363941",
                        "secondary": "#adc6ff",
                        "on-tertiary-fixed": "#221b00"
                    },
                    "borderRadius": {
                        "DEFAULT": "0.25rem",
                        "lg": "0.5rem",
                        "xl": "0.75rem",
                        "full": "9999px"
                    },
                    "spacing": {
                        "gutter": "20px",
                        "xs": "8px",
                        "xl": "64px",
                        "lg": "40px",
                        "md": "24px",
                        "margin-mobile": "16px",
                        "margin-desktop": "80px",
                        "base": "4px",
                        "sm": "16px"
                    },
                    "fontFamily": {
                        "display-lg": ["Inter"],
                        "display-lg-mobile": ["Inter"],
                        "label-lg": ["Inter"],
                        "headline-md": ["Inter"],
                        "headline-lg": ["Inter"],
                        "body-md": ["Inter"],
                        "body-lg": ["Inter"],
                        "label-sm": ["Inter"]
                    },
                    "fontSize": {
                        "display-lg": ["48px", {"lineHeight": "56px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                        "display-lg-mobile": ["32px", {"lineHeight": "40px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                        "label-lg": ["14px", {"lineHeight": "20px", "letterSpacing": "0.01em", "fontWeight": "600"}],
                        "headline-md": ["24px", {"lineHeight": "32px", "fontWeight": "700"}],
                        "headline-lg": ["32px", {"lineHeight": "40px", "fontWeight": "700"}],
                        "body-md": ["16px", {"lineHeight": "24px", "fontWeight": "400"}],
                        "body-lg": ["18px", {"lineHeight": "28px", "fontWeight": "400"}],
                        "label-sm": ["12px", {"lineHeight": "16px", "letterSpacing": "0.02em", "fontWeight": "600"}]
                    }
                },
            },
        }
    </script>
</head>
<body class="bg-background text-on-background font-body-md overflow-x-hidden">
<!-- TopNavBar -->
<header class="fixed top-0 w-full h-16 bg-surface/80 backdrop-blur-xl border-b border-white/5 z-50 flex justify-between items-center px-gutter">
<div class="flex items-center gap-8">
<h1 class="font-display-lg-mobile text-display-lg-mobile font-black tracking-tighter text-primary">DRAMA STAR</h1>
<nav class="hidden md:flex gap-6">
<a class="font-body-md text-body-md text-on-surface-variant font-medium hover:text-primary transition-colors" href="#">Dashboard</a>
<a class="font-body-md text-body-md text-primary font-bold border-b-2 border-primary pb-1" href="#">Rankings</a>
<a class="font-body-md text-body-md text-on-surface-variant font-medium hover:text-primary transition-colors" href="#">Analytics</a>
</nav>
</div>
<div class="flex items-center gap-4">
<div class="hidden sm:flex items-center gap-3 bg-white/5 px-4 py-1.5 rounded-full border border-white/10">
<div class="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
<span class="text-label-sm font-label-sm text-on-surface-variant">Sepolia</span>
<span class="text-label-sm font-label-sm text-on-surface font-bold">0x71C...4e2</span>
</div>
<div class="flex items-center gap-2">
<button class="p-2 text-on-surface-variant hover:text-primary transition-colors">
<span class="material-symbols-outlined">notifications</span>
</button>
<button class="p-2 text-on-surface-variant hover:text-primary transition-colors">
<span class="material-symbols-outlined">settings</span>
</button>
<div class="w-8 h-8 rounded-full overflow-hidden border border-white/10">
<img alt="Admin Avatar" class="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuA5p24gut4gDiC0a27BPFPYGO6CL8VDwjic3n9bHzC6kcazbWzwcoSJW32c-qEZ2q5D3MaF8vCyfRafo1K4dz7USzpprlR_MZSryPgdEtD1ZEzBbiL2gISChzA7LlcHCJKsbkqr40CYbjrH2xS-97R_yzwl-AlgDgHF8C1tCmRXdqtI1G5_yN2ghX_kcYqYfyrXmls4x2ZvJUlsDK3L0yktGZgmUrsCQSZNGkko8tMR1h7-MhJFNPARGZM4DxPdS5mE4vlzBcKcIA"/>
</div>
</div>
</div>
</header>
<!-- SideNavBar -->
<aside class="hidden lg:flex fixed left-0 top-16 h-[calc(100vh-64px)] w-64 bg-surface-container/60 backdrop-blur-md border-r border-white/5 flex-col py-md z-40">
<div class="px-6 mb-8">
<div class="flex items-center gap-3">
<div class="w-10 h-10 rounded-lg bg-primary-container flex items-center justify-center">
<span class="material-symbols-outlined text-on-primary-container">admin_panel_settings</span>
</div>
<div>
<p class="font-label-lg text-label-lg text-primary font-bold">Admin Panel</p>
<p class="text-[10px] uppercase tracking-widest text-outline">Global Controller</p>
</div>
</div>
</div>
<nav class="flex-1 space-y-1">
<a class="text-on-surface-variant hover:bg-white/5 rounded-xl mx-2 px-4 py-3 flex items-center gap-3 transition-all" href="#">
<span class="material-symbols-outlined">dashboard</span>
<span class="font-label-lg text-label-lg">Overview</span>
</a>
<a class="bg-secondary-container text-on-secondary-container rounded-xl mx-2 px-4 py-3 flex items-center gap-3 transition-all" href="#">
<span class="material-symbols-outlined">movie</span>
<span class="font-label-lg text-label-lg">Trending</span>
</a>
<a class="text-on-surface-variant hover:bg-white/5 rounded-xl mx-2 px-4 py-3 flex items-center gap-3 transition-all" href="#">
<span class="material-symbols-outlined">verified</span>
<span class="font-label-lg text-label-lg">Critics</span>
</a>
<a class="text-on-surface-variant hover:bg-white/5 rounded-xl mx-2 px-4 py-3 flex items-center gap-3 transition-all" href="#">
<span class="material-symbols-outlined">groups</span>
<span class="font-label-lg text-label-lg">Community</span>
</a>
<a class="text-on-surface-variant hover:bg-white/5 rounded-xl mx-2 px-4 py-3 flex items-center gap-3 transition-all" href="#">
<span class="material-symbols-outlined">history</span>
<span class="font-label-lg text-label-lg">Logs</span>
</a>
</nav>
<div class="px-4 mt-auto space-y-4">
<button class="w-full bg-primary text-on-primary font-bold py-3 rounded-xl shadow-lg shadow-primary/10 hover:opacity-90 active:scale-95 transition-all">
                Mint Report
            </button>
<div class="border-t border-white/5 pt-4">
<a class="text-on-surface-variant hover:text-on-surface py-2 flex items-center gap-3" href="#">
<span class="material-symbols-outlined">help</span>
<span class="font-label-lg text-label-lg">Support</span>
</a>
<a class="text-on-surface-variant hover:text-error py-2 flex items-center gap-3" href="#">
<span class="material-symbols-outlined">logout</span>
<span class="font-label-lg text-label-lg">Logout</span>
</a>
</div>
</div>
</aside>
<!-- Main Content Area -->
<main class="pt-24 pb-12 px-margin-mobile lg:pl-72 lg:pr-margin-desktop min-h-screen">
<!-- Breadcrumb -->
<nav class="mb-4">
<ol class="flex items-center gap-2 text-label-sm font-label-sm text-outline">
<li>관리자</li>
<li><span class="material-symbols-outlined text-[14px]">chevron_right</span></li>
<li class="text-on-surface-variant">드라마 관리</li>
</ol>
</nav>
<!-- Header Action Bar -->
<div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
<h2 class="font-headline-lg text-headline-lg text-on-surface">드라마 관리</h2>
<button class="flex items-center justify-center gap-2 bg-[#3B82F6] text-white font-bold px-6 py-3 rounded-full hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/20 active:scale-95">
<span class="material-symbols-outlined">add</span>
                드라마 등록
            </button>
</div>
<!-- Filter Row -->
<div class="flex flex-wrap items-center gap-4 mb-6">
<div class="relative flex-1 min-w-[280px]">
<span class="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline">search</span>
<input class="glass-input w-full pl-12 pr-4 py-3 rounded-xl text-on-surface placeholder:text-outline/50" placeholder="드라마 제목 검색..." type="text"/>
</div>
<div class="relative min-w-[160px]">
<select class="glass-input w-full appearance-none px-4 py-3 rounded-xl text-on-surface cursor-pointer">
<option>전체 OTT</option>
<option>Netflix</option>
<option>Disney+</option>
<option>Wavve</option>
<option>Tving</option>
</select>
<span class="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-outline pointer-events-none">expand_more</span>
</div>
<div class="relative min-w-[160px]">
<select class="glass-input w-full appearance-none px-4 py-3 rounded-xl text-on-surface cursor-pointer">
<option>전체 상태</option>
<option>활성</option>
<option>비활성</option>
</select>
<span class="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-outline pointer-events-none">expand_more</span>
</div>
</div>
<!-- Data Table -->
<div class="glass-card rounded-2xl overflow-hidden mb-8 border border-white/5">
<div class="overflow-x-auto">
<table class="w-full text-left border-collapse">
<thead>
<tr class="bg-white/5 text-outline font-label-lg text-label-lg border-b border-white/5">
<th class="px-6 py-4 font-bold">ID</th>
<th class="px-6 py-4 font-bold">드라마 제목</th>
<th class="px-6 py-4 font-bold">OTT</th>
<th class="px-6 py-4 font-bold">평균 별점</th>
<th class="px-6 py-4 font-bold">참여자 수</th>
<th class="px-6 py-4 font-bold">상태</th>
<th class="px-6 py-4 font-bold text-center">관리</th>
</tr>
</thead>
<tbody class="divide-y divide-white/5">
<tr class="hover:bg-white/[0.03] transition-colors group">
<td class="px-6 py-4 text-on-surface-variant font-medium">1</td>
<td class="px-6 py-4 font-bold text-on-surface">오징어게임 시즌 2</td>
<td class="px-6 py-4"><span class="px-3 py-1 rounded-full bg-red-500/10 text-red-400 text-xs font-bold border border-red-500/20">Netflix</span></td>
<td class="px-6 py-4">
<div class="flex items-center gap-1.5 text-[#FFD700]">
<span class="material-symbols-outlined text-[18px]" style="font-variation-settings: 'FILL' 1;">star</span>
<span class="font-bold">4.2</span>
</div>
</td>
<td class="px-6 py-4 text-on-surface-variant">3,456</td>
<td class="px-6 py-4"><span class="px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-xs font-bold border border-green-500/20">활성</span></td>
<td class="px-6 py-4">
<div class="flex justify-center gap-3">
<button class="p-2 rounded-lg hover:bg-white/10 text-outline hover:text-primary transition-all"><span class="material-symbols-outlined text-[20px]">edit</span></button>
<button class="p-2 rounded-lg hover:bg-white/10 text-outline hover:text-error transition-all"><span class="material-symbols-outlined text-[20px]">visibility_off</span></button>
</div>
</td>
</tr>
<tr class="hover:bg-white/[0.03] transition-colors group">
<td class="px-6 py-4 text-on-surface-variant font-medium">2</td>
<td class="px-6 py-4 font-bold text-on-surface">드라마B</td>
<td class="px-6 py-4"><span class="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-bold border border-blue-500/20">Wavve</span></td>
<td class="px-6 py-4">
<div class="flex items-center gap-1.5 text-[#FFD700]">
<span class="material-symbols-outlined text-[18px]" style="font-variation-settings: 'FILL' 1;">star</span>
<span class="font-bold">3.9</span>
</div>
</td>
<td class="px-6 py-4 text-on-surface-variant">1,234</td>
<td class="px-6 py-4"><span class="px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-xs font-bold border border-green-500/20">활성</span></td>
<td class="px-6 py-4">
<div class="flex justify-center gap-3">
<button class="p-2 rounded-lg hover:bg-white/10 text-outline hover:text-primary transition-all"><span class="material-symbols-outlined text-[20px]">edit</span></button>
<button class="p-2 rounded-lg hover:bg-white/10 text-outline hover:text-error transition-all"><span class="material-symbols-outlined text-[20px]">visibility_off</span></button>
</div>
</td>
</tr>
<tr class="hover:bg-white/[0.03] transition-colors group">
<td class="px-6 py-4 text-on-surface-variant font-medium">3</td>
<td class="px-6 py-4 font-bold text-on-surface">드라마C</td>
<td class="px-6 py-4"><span class="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-bold border border-slate-700">Disney+</span></td>
<td class="px-6 py-4">
<div class="flex items-center gap-1.5 text-outline">
<span class="material-symbols-outlined text-[18px]">star</span>
<span class="font-bold">3.5</span>
</div>
</td>
<td class="px-6 py-4 text-on-surface-variant">567</td>
<td class="px-6 py-4"><span class="px-3 py-1 rounded-full bg-white/5 text-outline text-xs font-bold border border-white/10">비활성</span></td>
<td class="px-6 py-4">
<div class="flex justify-center gap-3">
<button class="p-2 rounded-lg hover:bg-white/10 text-outline hover:text-primary transition-all"><span class="material-symbols-outlined text-[20px]">edit</span></button>
<button class="p-2 rounded-lg hover:bg-white/10 text-outline hover:text-green-400 transition-all"><span class="material-symbols-outlined text-[20px]">visibility</span></button>
</div>
</td>
</tr>
<tr class="hover:bg-white/[0.03] transition-colors group">
<td class="px-6 py-4 text-on-surface-variant font-medium">4</td>
<td class="px-6 py-4 font-bold text-on-surface">드라마D</td>
<td class="px-6 py-4"><span class="px-3 py-1 rounded-full bg-pink-500/10 text-pink-400 text-xs font-bold border border-pink-500/20">Tving</span></td>
<td class="px-6 py-4">
<div class="flex items-center gap-1.5 text-[#FFD700]">
<span class="material-symbols-outlined text-[18px]" style="font-variation-settings: 'FILL' 1;">star</span>
<span class="font-bold">4.0</span>
</div>
</td>
<td class="px-6 py-4 text-on-surface-variant">892</td>
<td class="px-6 py-4"><span class="px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-xs font-bold border border-green-500/20">활성</span></td>
<td class="px-6 py-4">
<div class="flex justify-center gap-3">
<button class="p-2 rounded-lg hover:bg-white/10 text-outline hover:text-primary transition-all"><span class="material-symbols-outlined text-[20px]">edit</span></button>
<button class="p-2 rounded-lg hover:bg-white/10 text-outline hover:text-error transition-all"><span class="material-symbols-outlined text-[20px]">visibility_off</span></button>
</div>
</td>
</tr>
</tbody>
</table>
</div>
</div>
<!-- Pagination -->
<div class="flex justify-center items-center gap-2">
<button class="w-10 h-10 flex items-center justify-center rounded-lg glass-card text-outline hover:text-primary transition-all"><span class="material-symbols-outlined">chevron_left</span></button>
<button class="w-10 h-10 flex items-center justify-center rounded-lg bg-primary text-on-primary font-bold shadow-lg shadow-primary/20">1</button>
<button class="w-10 h-10 flex items-center justify-center rounded-lg glass-card text-on-surface-variant hover:text-primary transition-all">2</button>
<button class="w-10 h-10 flex items-center justify-center rounded-lg glass-card text-on-surface-variant hover:text-primary transition-all">3</button>
<button class="w-10 h-10 flex items-center justify-center rounded-lg glass-card text-outline hover:text-primary transition-all"><span class="material-symbols-outlined">chevron_right</span></button>
</div>
</main>
<!-- Footer -->
<footer class="w-full py-lg mt-auto bg-surface-container-lowest border-t border-white/5 lg:pl-64">
<div class="flex flex-col md:flex-row justify-between items-center px-margin-desktop w-full gap-4">
<div class="flex flex-col md:flex-row items-center gap-4">
<span class="font-label-lg text-label-lg text-on-surface">DRAMA STAR</span>
<p class="font-label-sm text-label-sm text-outline">© 2024 DRAMA STAR OTT Ranking. All Rights Reserved.</p>
</div>
<div class="flex gap-6">
<a class="font-label-sm text-label-sm text-outline hover:text-on-surface transition-colors" href="#">Privacy Policy</a>
<a class="font-label-sm text-label-sm text-outline hover:text-on-surface transition-colors" href="#">Terms of Service</a>
<a class="font-label-sm text-label-sm text-outline hover:text-on-surface transition-colors" href="#">Smart Contract</a>
<a class="font-label-sm text-label-sm text-outline hover:text-on-surface transition-colors" href="#">Audit</a>
</div>
</div>
</footer>
<script>
        document.querySelectorAll('tbody tr').forEach(row => {
            row.addEventListener('mouseenter', () => {
                row.style.transform = 'translateX(4px)';
                row.style.transition = 'transform 0.2s ease';
            });
            row.addEventListener('mouseleave', () => {
                row.style.transform = 'translateX(0)';
            });
        });
    </script>
</body></html>
```

#### SCR-07 디자인 특이사항

| 항목 | 값 |
|------|------|
| 레이아웃 | 고정 TopNav(h-16) + 고정 SideNav(w-64) + 메인 콘텐츠(pl-72) |
| 사이드바 | admin_panel_settings 아이콘, 5개 메뉴, 하단 Mint Report 버튼 + 로그아웃 |
| 테이블 | ID / 드라마 제목 / OTT / 평균 별점★ / 참여자 수 / 상태 / 관리 |
| 상태 뱃지 | 활성 `green-500/10`, 비활성 `white/5` |
| 관리 버튼 | 편집(edit) + 활성→visibility_off / 비활성→visibility 토글 |
| 검색/필터 | glass-input 검색창 + OTT 드롭다운 + 상태 드롭다운 |
| 등록 버튼 | "드라마 등록" `#3B82F6`, rounded-full, glow shadow |
| 페이지네이션 | glass-card 버튼, 현재 페이지 primary bg |
| 폰트 | Inter (400/600/700/800/900) |
| 아이콘 | Material Symbols Outlined |

---

### SCR-08 · 드라마 등록 폼 (관리자)

```html
<!DOCTYPE html>

<html class="dark" lang="ko"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>DRAMA STAR - Drama Registration</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
      tailwind.config = {
        darkMode: "class",
        theme: {
          extend: {
            "colors": {
                "primary-fixed-dim": "#adc6ff",
                "surface-bright": "#363941",
                "on-error": "#690005",
                "surface-variant": "#32353c",
                "secondary": "#adc6ff",
                "on-primary-container": "#385283",
                "error": "#ffb4ab",
                "background": "#10131a",
                "on-background": "#e0e2ec",
                "surface-container-low": "#191b23",
                "primary": "#d8e2ff",
                "surface-container-lowest": "#0b0e15",
                "on-secondary-container": "#e6ecff",
                "tertiary": "#ffe16c",
                "inverse-on-surface": "#2d3038",
                "surface-container": "#1d2027",
                "secondary-fixed-dim": "#adc6ff",
                "on-secondary-fixed": "#001a42",
                "tertiary-fixed": "#ffe16d",
                "tertiary-container": "#e8c400",
                "surface-dim": "#10131a",
                "surface-container-highest": "#32353c",
                "on-primary": "#122f5f",
                "on-error-container": "#ffdad6",
                "on-secondary-fixed-variant": "#004395",
                "error-container": "#93000a",
                "surface-container-high": "#272a31",
                "on-surface-variant": "#c4c6d0",
                "on-tertiary-container": "#625100",
                "on-secondary": "#002e6a",
                "outline": "#8e909a",
                "on-primary-fixed": "#001a42",
                "surface-tint": "#adc6ff",
                "primary-container": "#adc6ff",
                "on-tertiary": "#3a3000",
                "on-surface": "#e0e2ec",
                "inverse-surface": "#e0e2ec",
                "on-tertiary-fixed-variant": "#544600",
                "inverse-primary": "#455e90",
                "primary-fixed": "#d8e2ff",
                "tertiary-fixed-dim": "#e9c400",
                "outline-variant": "#44474f",
                "secondary-container": "#0566d9",
                "surface": "#10131a",
                "on-primary-fixed-variant": "#2c4677",
                "secondary-fixed": "#d8e2ff",
                "on-tertiary-fixed": "#221b00"
            },
            "borderRadius": {
                "DEFAULT": "0.25rem",
                "lg": "0.5rem",
                "xl": "0.75rem",
                "full": "9999px"
            },
            "spacing": {
                "margin-mobile": "16px",
                "margin-desktop": "80px",
                "sm": "16px",
                "md": "24px",
                "base": "4px",
                "xs": "8px",
                "lg": "40px",
                "gutter": "20px",
                "xl": "64px"
            },
            "fontFamily": {
                "display-lg": ["Inter"],
                "headline-lg": ["Inter"],
                "headline-md": ["Inter"],
                "body-md": ["Inter"],
                "body-lg": ["Inter"],
                "label-sm": ["Inter"],
                "label-lg": ["Inter"]
            },
            "fontSize": {
                "display-lg": ["48px", {"lineHeight": "56px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                "headline-lg": ["32px", {"lineHeight": "40px", "fontWeight": "700"}],
                "headline-md": ["24px", {"lineHeight": "32px", "fontWeight": "700"}],
                "body-md": ["16px", {"lineHeight": "24px", "fontWeight": "400"}],
                "body-lg": ["18px", {"lineHeight": "28px", "fontWeight": "400"}],
                "label-sm": ["12px", {"lineHeight": "16px", "letterSpacing": "0.02em", "fontWeight": "600"}],
                "label-lg": ["14px", {"lineHeight": "20px", "letterSpacing": "0.01em", "fontWeight": "600"}]
            }
          }
        }
      }
    </script>
<style>
        .glass-effect {
            background-color: #1d2027;
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.05);
        }
        .material-symbols-outlined {
            font-variation-settings: 'FILL' 0, 'wght' 200, 'GRAD' 0, 'opsz' 24;
        }
        input::placeholder {
            color: #8e909a;
        }
        .btn-active-pill {
            background-color: #3B82F6;
            color: #FFFFFF;
        }
    </style>
</head>
<body class="bg-background text-on-background font-body-md min-h-screen">
<!-- Top Navigation Bar -->
<header class="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-xl border-b border-white/5 shadow-sm">
<div class="flex justify-between items-center px-margin-desktop h-20 max-w-[1920px] mx-auto">
<div class="font-display-lg text-display-lg tracking-tighter text-primary">DRAMA STAR</div>
<nav class="hidden md:flex gap-xl items-center">
<a class="font-label-lg text-on-surface-variant hover:text-primary transition-colors" href="#">Dashboard</a>
<a class="font-label-lg text-on-surface-variant hover:text-primary transition-colors" href="#">Rankings</a>
<a class="font-label-lg text-on-surface-variant hover:text-primary transition-colors" href="#">Analytics</a>
<a class="font-label-lg text-primary border-b-2 border-primary pb-1" href="#">Users</a>
</nav>
<div class="flex items-center gap-md">
<span class="material-symbols-outlined text-on-surface-variant cursor-pointer">notifications</span>
<span class="material-symbols-outlined text-on-surface-variant cursor-pointer">settings</span>
<button class="bg-[#3B82F6] text-white px-md py-xs rounded-full font-label-lg hover:brightness-110 active:scale-95 transition-all">
                    Connect Wallet
                </button>
</div>
</div>
</header>
<main class="pt-32 pb-xl px-margin-mobile md:px-margin-desktop max-w-[1920px] mx-auto">
<!-- Breadcrumb -->
<div class="mb-xs flex items-center gap-base">
<span class="font-label-sm text-on-surface-variant">관리자</span>
<span class="material-symbols-outlined text-[14px] text-outline">chevron_right</span>
<span class="font-label-sm text-on-surface-variant">드라마 관리</span>
<span class="material-symbols-outlined text-[14px] text-outline">chevron_right</span>
<span class="font-label-sm text-secondary">새 드라마 등록</span>
</div>
<!-- Main Form Container -->
<div class="max-w-[720px] mx-auto">
<div class="glass-effect rounded-xl p-lg shadow-2xl">
<!-- Step Progress Bar -->
<div class="flex items-center justify-between mb-xl px-md">
<div class="flex flex-col items-center gap-xs">
<div class="flex items-center gap-xs text-secondary-container">
<span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">counter_1</span>
<span class="font-label-lg">정보 입력</span>
</div>
</div>
<div class="h-[1px] flex-1 bg-outline-variant mx-sm"></div>
<div class="flex items-center gap-xs text-on-surface-variant">
<span class="material-symbols-outlined">counter_2</span>
<span class="font-label-lg">IPFS 업로드</span>
</div>
<div class="h-[1px] flex-1 bg-outline-variant mx-sm"></div>
<div class="flex items-center gap-xs text-on-surface-variant">
<span class="material-symbols-outlined">counter_3</span>
<span class="font-label-lg">블록체인 등록</span>
</div>
<div class="h-[1px] flex-1 bg-outline-variant mx-sm"></div>
<div class="flex items-center gap-xs text-on-surface-variant">
<span class="material-symbols-outlined">counter_4</span>
<span class="font-label-lg">완료</span>
</div>
</div>
<form class="space-y-lg">
<!-- Title Input -->
<div class="space-y-xs">
<label class="font-label-lg text-on-surface">드라마 제목 *</label>
<input class="w-full bg-surface-container-high border border-white/5 rounded-lg px-md py-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container/30 transition-all" placeholder="드라마 제목을 입력하세요" type="text"/>
</div>
<!-- Platform Selector -->
<div class="space-y-xs">
<label class="font-label-lg text-on-surface">OTT 플랫폼 *</label>
<div class="flex flex-wrap gap-xs">
<button class="btn-active-pill px-md py-xs rounded-full font-label-lg border border-transparent" type="button">Netflix</button>
<button class="bg-surface-container-high text-on-surface-variant px-md py-xs rounded-full font-label-lg border border-white/5 hover:bg-surface-variant transition-colors" type="button">Wavve</button>
<button class="bg-surface-container-high text-on-surface-variant px-md py-xs rounded-full font-label-lg border border-white/5 hover:bg-surface-variant transition-colors" type="button">Disney+</button>
<button class="bg-surface-container-high text-on-surface-variant px-md py-xs rounded-full font-label-lg border border-white/5 hover:bg-surface-variant transition-colors" type="button">Tving</button>
<button class="bg-surface-container-high text-on-surface-variant px-md py-xs rounded-full font-label-lg border border-white/5 hover:bg-surface-variant transition-colors" type="button">기타</button>
</div>
</div>
<!-- Poster Upload & Preview Grid -->
<div class="grid md:grid-cols-2 gap-md">
<div class="space-y-xs">
<label class="font-label-lg text-on-surface">포스터 이미지 *</label>
<div class="border-2 border-dashed border-outline-variant rounded-xl p-xl flex flex-col items-center justify-center gap-sm cursor-pointer hover:border-primary-fixed-dim transition-colors group">
<span class="material-symbols-outlined text-primary text-[48px] group-hover:scale-110 transition-transform">cloud_upload</span>
<div class="text-center">
<p class="font-body-md text-on-surface">이미지를 드래그하거나 클릭하여 업로드</p>
<p class="font-label-sm text-outline mt-base">JPG, PNG, WebP / 최대 5MB</p>
</div>
</div>
</div>
<div class="space-y-xs">
<label class="font-label-lg text-on-surface">미리보기</label>
<div class="aspect-[2/3] bg-surface-container-high rounded-xl border border-white/5 flex flex-col items-center justify-center text-outline gap-xs">
<span class="material-symbols-outlined text-[32px]">image</span>
<span class="font-label-sm px-md text-center">업로드 시 미리보기가 표시됩니다</span>
</div>
</div>
</div>
<!-- Actions -->
<div class="flex justify-end items-center gap-md pt-md border-t border-white/5">
<button class="px-xl py-sm rounded-full font-label-lg text-secondary border border-secondary hover:bg-secondary/10 transition-colors active:scale-95" type="button">
                            취소
                        </button>
<button class="px-xl py-sm rounded-full font-label-lg bg-surface-container-highest text-outline cursor-not-allowed flex items-center gap-xs" disabled="" type="button">
                            등록하기 <span class="material-symbols-outlined text-[18px]">arrow_forward</span>
</button>
</div>
</form>
</div>
<!-- Bottom Info Notice -->
<div class="mt-md bg-secondary-container/10 border border-secondary-container/20 rounded-lg p-md flex items-start gap-sm">
<span class="material-symbols-outlined text-secondary-container" style="font-variation-settings: 'FILL' 1;">info</span>
<p class="font-label-lg text-on-secondary-container">
                    등록 후 MetaMask 트랜잭션 서명이 필요합니다. <br/>
<span class="font-label-sm text-outline opacity-70">네트워크 수수료(Gas Fee)가 발생할 수 있습니다.</span>
</p>
</div>
</div>
</main>
<!-- Footer -->
<footer class="w-full py-xl bg-surface-container-lowest border-t border-white/5 mt-xl">
<div class="flex flex-col md:flex-row justify-between items-center px-margin-desktop gap-md max-w-[1920px] mx-auto">
<div class="font-headline-md text-on-surface">DRAMA STAR</div>
<div class="flex gap-md">
<a class="font-label-sm text-on-surface-variant hover:text-secondary-fixed transition-colors" href="#">Privacy Policy</a>
<a class="font-label-sm text-on-surface-variant hover:text-secondary-fixed transition-colors" href="#">Terms of Service</a>
<a class="font-label-sm text-on-surface-variant hover:text-secondary-fixed transition-colors" href="#">API Documentation</a>
<a class="font-label-sm text-on-surface-variant hover:text-secondary-fixed transition-colors" href="#">Support</a>
</div>
<div class="font-label-sm text-secondary opacity-80">© 2024 DRAMA STAR OTT Analytics. All rights reserved.</div>
</div>
</footer>
<script>
        const platformButtons = document.querySelectorAll('button[type="button"].px-md.py-xs');
        platformButtons.forEach(btn => {
            btn.addEventListener('click', function() {
                platformButtons.forEach(b => {
                    b.classList.remove('btn-active-pill');
                    b.classList.add('bg-surface-container-high', 'text-on-surface-variant');
                });
                this.classList.remove('bg-surface-container-high', 'text-on-surface-variant');
                this.classList.add('btn-active-pill');
            });
        });

        const titleInput = document.querySelector('input[type="text"]');
        const regButton = document.querySelector('button[disabled]');
        titleInput.addEventListener('input', (e) => {
            if (e.target.value.length > 2) {
                regButton.disabled = false;
                regButton.classList.remove('bg-surface-container-highest', 'text-outline', 'cursor-not-allowed');
                regButton.classList.add('bg-[#3B82F6]', 'text-white', 'hover:brightness-110', 'active:scale-95');
            } else {
                regButton.disabled = true;
                regButton.classList.add('bg-surface-container-highest', 'text-outline', 'cursor-not-allowed');
                regButton.classList.remove('bg-[#3B82F6]', 'text-white', 'hover:brightness-110', 'active:scale-95');
            }
        });
    </script>
</body></html>
```

#### SCR-08 디자인 특이사항

| 항목 | 값 |
|------|------|
| 스텝 표시 | 4단계 진행바 — 정보 입력 / IPFS 업로드 / 블록체인 등록 / 완료 |
| 제목 입력 | glass-effect 카드, `surface-container-high` input, 3자 이상 시 등록 버튼 활성화 |
| OTT 선택 | pill 버튼 — 선택 시 `#3B82F6` (btn-active-pill), 미선택 시 ghost |
| 포스터 업로드 | 드래그&드롭 영역(dashed border) + 2/3 비율 미리보기 영역 |
| 등록 버튼 | 초기 disabled(`surface-container-highest`/`text-outline`) → 입력 시 `#3B82F6` 활성 |
| 안내 박스 | "MetaMask 트랜잭션 서명 필요" + Gas Fee 안내 |
| max-width | 폼 컨테이너 max-w-[720px] 중앙 정렬 |
| 폰트 | Inter (400/600/700/800) |
| 아이콘 | Material Symbols Outlined |

---

### SCR-09 · 드라마 수정 폼 (관리자)

```html
<!DOCTYPE html>

<html class="dark" lang="ko"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
        tailwind.config = {
            darkMode: "class",
            theme: {
                extend: {
                    "colors": {
                        "surface-tint": "#adc6ff",
                        "on-error-container": "#ffdad6",
                        "on-surface-variant": "#c4c6d0",
                        "tertiary-fixed-dim": "#e9c400",
                        "on-surface": "#e0e2ec",
                        "on-tertiary-fixed": "#221b00",
                        "inverse-surface": "#e0e2ec",
                        "tertiary-fixed": "#ffe16d",
                        "surface-bright": "#363941",
                        "primary-fixed-dim": "#adc6ff",
                        "outline": "#8e909a",
                        "on-primary": "#122f5f",
                        "on-tertiary-fixed-variant": "#544600",
                        "on-secondary": "#002e6a",
                        "background": "#10131a",
                        "tertiary-container": "#e8c400",
                        "on-secondary-fixed": "#001a42",
                        "primary": "#d8e2ff",
                        "on-background": "#e0e2ec",
                        "error-container": "#93000a",
                        "on-secondary-fixed-variant": "#004395",
                        "on-primary-fixed": "#001a42",
                        "surface-container": "#1d2027",
                        "primary-container": "#adc6ff",
                        "on-tertiary": "#3a3000",
                        "primary-fixed": "#d8e2ff",
                        "outline-variant": "#44474f",
                        "surface-container-high": "#272a31",
                        "surface-container-lowest": "#0b0e15",
                        "tertiary": "#ffe16c",
                        "secondary-fixed": "#d8e2ff",
                        "on-tertiary-container": "#625100",
                        "on-primary-fixed-variant": "#2c4677",
                        "surface-container-low": "#191b23",
                        "secondary": "#adc6ff",
                        "on-secondary-container": "#e6ecff",
                        "surface-dim": "#10131a",
                        "secondary-fixed-dim": "#adc6ff",
                        "on-primary-container": "#385283",
                        "error": "#ffb4ab",
                        "inverse-on-surface": "#2d3038",
                        "surface-variant": "#32353c",
                        "surface-container-highest": "#32353c",
                        "on-error": "#690005",
                        "surface": "#10131a",
                        "inverse-primary": "#455e90",
                        "secondary-container": "#0566d9"
                    },
                    "borderRadius": {
                        "DEFAULT": "0.25rem",
                        "lg": "0.5rem",
                        "xl": "0.75rem",
                        "full": "9999px"
                    },
                    "spacing": {
                        "md": "24px",
                        "margin-mobile": "16px",
                        "xl": "64px",
                        "sm": "16px",
                        "base": "4px",
                        "xs": "8px",
                        "margin-desktop": "80px",
                        "lg": "40px",
                        "gutter": "20px"
                    },
                    "fontFamily": {
                        "headline-lg": ["Inter"],
                        "display-lg": ["Inter"],
                        "headline-md": ["Inter"],
                        "body-lg": ["Inter"],
                        "label-sm": ["Inter"],
                        "display-lg-mobile": ["Inter"],
                        "label-lg": ["Inter"],
                        "body-md": ["Inter"]
                    },
                    "fontSize": {
                        "headline-lg": ["32px", {"lineHeight": "40px", "fontWeight": "700"}],
                        "display-lg": ["48px", {"lineHeight": "56px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                        "headline-md": ["24px", {"lineHeight": "32px", "fontWeight": "700"}],
                        "body-lg": ["18px", {"lineHeight": "28px", "fontWeight": "400"}],
                        "label-sm": ["12px", {"lineHeight": "16px", "letterSpacing": "0.02em", "fontWeight": "600"}],
                        "display-lg-mobile": ["32px", {"lineHeight": "40px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
                        "label-lg": ["14px", {"lineHeight": "20px", "letterSpacing": "0.01em", "fontWeight": "600"}],
                        "body-md": ["16px", {"lineHeight": "24px", "fontWeight": "400"}]
                    }
                },
            },
        }
    </script>
<style>
        body {
            background-color: #10131a;
            color: #e0e2ec;
            -webkit-font-smoothing: antialiased;
        }
        .glass-card {
            background: rgba(29, 32, 39, 0.6);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.05);
        }
        .material-symbols-outlined {
            font-variation-settings: 'FILL' 0, 'wght' 200, 'GRAD' 0, 'opsz' 24;
        }
    </style>
</head>
<body class="font-body-md text-body-md min-h-screen flex flex-col">
<!-- TopNavBar -->
<header class="fixed top-0 w-full h-16 z-50 bg-surface/80 backdrop-blur-xl border-b border-white/5 flex justify-between items-center px-gutter">
<div class="flex items-center gap-8">
<h1 class="font-display-lg text-display-lg-mobile font-black tracking-tighter text-primary">DRAMA STAR</h1>
<nav class="hidden md:flex gap-6 items-center">
<a class="text-on-surface-variant font-medium hover:text-primary transition-colors" href="#">Dashboard</a>
<a class="text-on-surface-variant font-medium hover:text-primary transition-colors" href="#">Rankings</a>
<a class="text-on-surface-variant font-medium hover:text-primary transition-colors" href="#">Analytics</a>
</nav>
</div>
<div class="flex items-center gap-4">
<div class="hidden sm:flex items-center bg-surface-container-high px-3 py-1.5 rounded-full border border-white/10 gap-2">
<span class="w-2 h-2 rounded-full bg-green-400"></span>
<span class="text-label-sm font-label-sm text-on-surface">Sepolia</span>
</div>
<div class="bg-primary/10 text-primary font-label-lg text-label-lg px-4 py-2 rounded-full border border-primary/20">
                0x71C...4e2
            </div>
<div class="flex gap-2">
<button class="p-2 text-on-surface-variant hover:text-primary transition-colors">
<span class="material-symbols-outlined">notifications</span>
</button>
<button class="p-2 text-on-surface-variant hover:text-primary transition-colors">
<span class="material-symbols-outlined">settings</span>
</button>
</div>
</div>
</header>
<!-- Sidebar -->
<aside class="hidden lg:flex flex-col py-md fixed left-0 top-16 h-[calc(100vh-64px)] w-64 bg-surface-container/60 backdrop-blur-md border-r border-white/5 shadow-xl z-40">
<div class="px-6 mb-8">
<p class="text-label-sm font-label-sm text-outline uppercase tracking-widest mb-1">Admin Panel</p>
<p class="text-headline-md font-headline-md text-primary">Global Controller</p>
</div>
<nav class="flex-1 space-y-1">
<a class="text-on-surface-variant hover:bg-white/5 rounded-xl mx-2 px-4 py-3 flex items-center gap-3 transition-all" href="#">
<span class="material-symbols-outlined">dashboard</span>
<span>Overview</span>
</a>
<a class="bg-secondary-container text-on-secondary-container rounded-xl mx-2 px-4 py-3 flex items-center gap-3 transition-all" href="#">
<span class="material-symbols-outlined">trending_up</span>
<span>Trending</span>
</a>
<a class="text-on-surface-variant hover:bg-white/5 rounded-xl mx-2 px-4 py-3 flex items-center gap-3 transition-all" href="#">
<span class="material-symbols-outlined">verified</span>
<span>Critics</span>
</a>
<a class="text-on-surface-variant hover:bg-white/5 rounded-xl mx-2 px-4 py-3 flex items-center gap-3 transition-all" href="#">
<span class="material-symbols-outlined">groups</span>
<span>Community</span>
</a>
<a class="text-on-surface-variant hover:bg-white/5 rounded-xl mx-2 px-4 py-3 flex items-center gap-3 transition-all" href="#">
<span class="material-symbols-outlined">history</span>
<span>Logs</span>
</a>
</nav>
<div class="mt-auto px-4 space-y-2">
<a class="text-on-surface-variant hover:text-on-surface flex items-center gap-3 px-4 py-2 text-label-lg font-label-lg" href="#">
<span class="material-symbols-outlined">help</span>
<span>Support</span>
</a>
<a class="text-on-surface-variant hover:text-error flex items-center gap-3 px-4 py-2 text-label-lg font-label-lg" href="#">
<span class="material-symbols-outlined">logout</span>
<span>Logout</span>
</a>
</div>
</aside>
<!-- Main Content -->
<main class="flex-1 lg:ml-64 pt-24 pb-xl px-margin-mobile md:px-margin-desktop flex flex-col items-center">
<!-- Breadcrumb -->
<div class="w-full max-w-[720px] mb-6 flex items-center text-label-lg font-label-lg text-outline gap-2">
<span>관리자</span>
<span class="material-symbols-outlined text-[16px]">chevron_right</span>
<span>드라마 관리</span>
<span class="material-symbols-outlined text-[16px]">chevron_right</span>
<span class="text-on-surface-variant">드라마 수정</span>
</div>
<!-- Edit Form Card -->
<div class="w-full max-w-[720px] glass-card rounded-3xl overflow-hidden">
<!-- Info Bar -->
<div class="px-md py-xs border-b border-white/5 flex justify-between items-center bg-white/5">
<div class="flex gap-4">
<span class="text-label-sm font-label-sm text-outline">드라마 ID: 1</span>
<span class="text-label-sm font-label-sm text-outline">|</span>
<span class="text-label-sm font-label-sm text-outline">등록일: 2026-05-10</span>
</div>
</div>
<div class="p-md md:p-lg space-y-8">
<!-- Field 1: Title -->
<div class="space-y-2">
<label class="text-label-lg font-label-lg text-primary">드라마 제목 *</label>
<input class="w-full bg-surface-container-highest border border-white/10 rounded-xl px-4 py-3 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all font-body-md text-body-md" type="text" value="오징어게임 시즌 2"/>
</div>
<!-- Field 2: OTT Platform -->
<div class="space-y-3">
<label class="text-label-lg font-label-lg text-primary">OTT 플랫폼 *</label>
<div class="flex flex-wrap gap-2">
<button class="px-5 py-2 rounded-full bg-secondary-container text-on-secondary-container text-label-lg font-label-lg border border-primary/20 transition-all">Netflix</button>
<button class="px-5 py-2 rounded-full bg-surface-container-highest text-on-surface-variant text-label-lg font-label-lg border border-white/5 hover:bg-white/10 transition-all">Wavve</button>
<button class="px-5 py-2 rounded-full bg-surface-container-highest text-on-surface-variant text-label-lg font-label-lg border border-white/5 hover:bg-white/10 transition-all">Disney+</button>
<button class="px-5 py-2 rounded-full bg-surface-container-highest text-on-surface-variant text-label-lg font-label-lg border border-white/5 hover:bg-white/10 transition-all">Tving</button>
<button class="px-5 py-2 rounded-full bg-surface-container-highest text-on-surface-variant text-label-lg font-label-lg border border-white/5 hover:bg-white/10 transition-all">기타</button>
</div>
</div>
<!-- Field 3: Poster -->
<div class="space-y-3">
<label class="text-label-lg font-label-lg text-primary">포스터 이미지</label>
<div class="flex items-center gap-6">
<div class="w-[80px] h-[120px] rounded-lg overflow-hidden border border-white/10 shadow-lg">
<img alt="Squid Game Season 2 Poster" class="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida/ADBb0uhXzZDmNy8P0tDMALec0pY2_OiThlu6WUwCs1xF0Y0WJqM5j5-5DqXZHSSAOYo9dPEJ0pQ9jKC_wUxEH3fCpnIsNE8AmaWSeYP2_jAHBfvMJh6zShSAhjSR4_qe-2OCdPzI2l6yYDDtLvuWVkut2tVq9aLiRTXW33ARPcOrZuWydiojyn2CxdTVub5eto6HqjTltOrxRmn1D1P2rtfB6h-GkYpcRgLAjpDadSqib1l3Wg8cFjOCZyno"/>
</div>
<button class="px-6 py-2 border border-secondary text-secondary rounded-full text-label-lg font-label-lg hover:bg-secondary/10 transition-all">
                            변경하기
                        </button>
</div>
<div class="mt-4 border-2 border-dashed border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center bg-white/5 cursor-pointer hover:bg-white/10 transition-all">
<span class="material-symbols-outlined text-outline text-3xl mb-2">upload_file</span>
<p class="text-label-lg font-label-lg text-outline">새 포스터 이미지를 드래그하거나 클릭하여 업로드하세요</p>
</div>
</div>
<!-- Read-only Section -->
<div class="pt-6 border-t border-white/5 space-y-6">
<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
<div class="space-y-2 opacity-60">
<label class="text-label-lg font-label-lg text-outline flex items-center gap-2">
<span class="material-symbols-outlined text-[18px]">lock</span>
                                평균 별점 (수정 불가)
                            </label>
<div class="bg-surface-container-low border border-white/5 rounded-xl px-4 py-3 flex items-center gap-2">
<span class="material-symbols-outlined text-[#FFD700]" style="font-variation-settings: 'FILL' 1;">star</span>
<span class="font-headline-md text-headline-md text-on-surface">4.2</span>
</div>
</div>
<div class="space-y-2 opacity-60">
<label class="text-label-lg font-label-lg text-outline flex items-center gap-2">
<span class="material-symbols-outlined text-[18px]">lock</span>
                                참여자 수 (수정 불가)
                            </label>
<div class="bg-surface-container-low border border-white/5 rounded-xl px-4 py-3 flex items-center gap-2">
<span class="material-symbols-outlined text-primary">person</span>
<span class="font-headline-md text-headline-md text-on-surface">3,456명</span>
</div>
</div>
</div>
<p class="text-label-sm font-label-sm text-outline-variant italic">
                        별점 데이터는 블록체인에 기록되어 수정할 수 없습니다.
                    </p>
</div>
<!-- Form Actions -->
<div class="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
<button class="w-full sm:w-auto px-10 py-3 border border-outline text-outline rounded-full text-label-lg font-label-lg hover:text-on-surface hover:border-on-surface transition-all">
                        취소
                    </button>
<div class="flex flex-col items-end gap-2 w-full sm:w-auto">
<button class="w-full sm:w-auto px-12 py-3 bg-secondary-container text-on-secondary-container rounded-full text-label-lg font-label-lg font-bold shadow-xl shadow-secondary-container/20 hover:scale-105 active:scale-95 transition-all">
                            저장하기
                        </button>
</div>
</div>
<div class="flex items-center justify-center gap-2 text-label-sm font-label-sm text-green-400/80">
<span class="material-symbols-outlined text-[16px]">check_circle</span>
<span>포스터·제목·OTT 오프체인 수정이므로 가스비가 발생하지 않습니다.</span>
</div>
</div>
</div>
</main>
<!-- Footer -->
<footer class="w-full py-lg mt-auto bg-surface-container-lowest border-t border-white/5">
<div class="flex flex-col md:flex-row justify-between items-center px-margin-desktop w-full gap-4">
<div class="flex flex-col md:flex-row items-center gap-6">
<span class="font-label-lg text-label-lg text-on-surface">DRAMA STAR</span>
<p class="font-label-sm text-label-sm text-outline">© 2024 DRAMA STAR OTT Ranking. All Rights Reserved.</p>
</div>
<div class="flex gap-6">
<a class="font-label-sm text-label-sm text-outline hover:text-on-surface transition-colors hover:underline" href="#">Privacy Policy</a>
<a class="font-label-sm text-label-sm text-outline hover:text-on-surface transition-colors hover:underline" href="#">Terms of Service</a>
<a class="font-label-sm text-label-sm text-outline hover:text-on-surface transition-colors hover:underline" href="#">Smart Contract</a>
<a class="font-label-sm text-label-sm text-outline hover:text-on-surface transition-colors hover:underline" href="#">Audit</a>
</div>
</div>
</footer>
<script>
        document.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('mousedown', () => btn.classList.add('scale-95'));
            btn.addEventListener('mouseup', () => btn.classList.remove('scale-95'));
            btn.addEventListener('mouseleave', () => btn.classList.remove('scale-95'));
        });

        const ottButtons = document.querySelectorAll('.flex.flex-wrap.gap-2 button');
        ottButtons.forEach(button => {
            button.addEventListener('click', () => {
                ottButtons.forEach(b => {
                    b.classList.remove('bg-secondary-container', 'text-on-secondary-container');
                    b.classList.add('bg-surface-container-highest', 'text-on-surface-variant');
                });
                button.classList.add('bg-secondary-container', 'text-on-secondary-container');
                button.classList.remove('bg-surface-container-highest', 'text-on-surface-variant');
            });
        });
    </script>
</body></html>
```

#### SCR-09 디자인 특이사항

| 항목 | 값 |
|------|------|
| 레이아웃 | SideNav(w-64) + 중앙 폼 카드 (max-w-[720px], glass-card, rounded-3xl) |
| Info Bar | 드라마 ID + 등록일 표시 (수정 불가 메타정보) |
| 수정 가능 | 드라마 제목(input) + OTT 플랫폼(pill toggle) + 포스터(drag&drop) |
| 수정 불가 | 평균 별점 + 참여자 수 — lock 아이콘 + opacity-60, read-only UI |
| 별점 잠금 | "별점 데이터는 블록체인에 기록되어 수정할 수 없습니다" 안내 |
| 저장 버튼 | `secondary-container` bg, rounded-full |
| 가스비 안내 | "포스터·제목·OTT 오프체인 수정이므로 가스비 없음" (green-400) |
| 폰트 | Inter (400/600/700/800) |
| 아이콘 | Material Symbols Outlined |

---

*섹션 6 끝 — SCR-01 ~ SCR-09 전체 Google Stitch HTML 반영 완료 (v1.5 별점 시스템 기준)*
