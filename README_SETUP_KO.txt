경희에스아이한의원 제휴 상담 신청 시스템 - 배포 안내

[포함된 기능]
- 홈페이지의 기존 구성과 현재 첨부된 피부/수면/척추 사진 유지
- 상담 신청하기 버튼을 누르면 실제 /api/consultations로 전송
- 이름, 휴대폰 번호, 제휴사, 신청 시각을 Cloudflare D1에 저장
- /admin 관리자 비밀번호 로그인
- 신청 명단 조회 / 새로고침 / CSV 다운로드
- 관리자 인증은 서버에서 서명한 8시간 유효 토큰으로 처리
- 개인정보 동의 체크 필수

[중요]
이 ZIP은 새 상담 신청 및 관리자 시스템을 포함한 전체 프로젝트 코드입니다. 공개 사이트(kyunghee-si.pages.dev)에 아직 배포되지는 않았습니다.
Cloudflare 계정에 로그인할 권한이 없어 제가 기존 공개 주소에 직접 배포할 수는 없습니다.
Cloudflare Pages Functions와 D1을 함께 배포하려면 Wrangler CLI 또는 Git 연동이 필요합니다. 이 안내는 Wrangler CLI 방식입니다.

[한 번만 설정하면 되는 배포 순서]
1. 이 ZIP을 PC에 압축 해제합니다.
2. Cloudflare 계정에 로그인하고 PC에 Node.js를 설치합니다.
3. 명령 프롬프트(또는 터미널)에서 압축 해제한 폴더로 이동합니다.
4. 아래 명령으로 Cloudflare에 로그인합니다.
   npx wrangler login
5. D1 데이터베이스를 생성합니다.
   npx wrangler d1 create kyunghee-si-consultations
   출력된 database_id를 복사합니다.
6. wrangler.toml 파일의
   REPLACE_WITH_YOUR_D1_DATABASE_ID
   를 방금 받은 database_id로 바꿉니다.
7. 테이블을 만듭니다.
   npx wrangler d1 migrations apply kyunghee-si-consultations --remote
8. 관리자 비밀번호를 Cloudflare Secret으로 등록합니다.
   npx wrangler pages secret put ADMIN_PASSWORD --project-name kyunghee-si
   명령 안내에 따라 새 관리자 비밀번호를 입력합니다.
9. 로그인 토큰 서명용 비밀값도 등록합니다.
   npx wrangler pages secret put SESSION_SECRET --project-name kyunghee-si
   최소 32자 이상의 무작위 문자열을 입력합니다. 예: 암호 생성기로 생성한 긴 난수 문자열.
10. 기존 Pages 프로젝트에 D1 바인딩이 적용되도록 배포합니다.
   npx wrangler pages deploy . --project-name kyunghee-si

[배포 후 테스트]
- https://kyunghee-si.pages.dev 에서 테스트 상담 신청 1건 제출
- https://kyunghee-si.pages.dev/admin 에 접속
- 8번에서 등록한 관리자 비밀번호로 로그인
- 신청 명단이 보이는지 확인하고 CSV 다운로드 테스트

[주의]
- 기존 Cloudflare 프로젝트의 실제 프로젝트 이름이 kyunghee-si와 다르면 --project-name 값을 실제 이름으로 바꿔야 합니다.
- Cloudflare 프로젝트에 이미 기존 D1 DB 또는 Functions가 있다면 중복 연결/기존 데이터 영향 여부를 확인한 뒤 배포해야 합니다.
- 이 구현은 새 D1 데이터베이스를 사용하는 새 상담 접수 저장소입니다. 기존 관리자 페이지의 예전 데이터베이스에 저장된 과거 신청 내역은 자동으로 옮겨지지 않습니다.
- 관리자 비밀번호와 SESSION_SECRET을 index.html 등 공개 파일에 적지 마세요.
- 이름과 휴대폰 번호는 개인정보이므로 병원 내부 접근권한과 보유기간을 운영 정책에 맞게 관리해야 합니다.
