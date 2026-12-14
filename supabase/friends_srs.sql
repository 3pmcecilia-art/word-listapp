-- 프렌즈 표현 · 간격 반복 복습용 칸 추가
-- Supabase 대시보드 → SQL Editor → New query 에 붙여 넣고 Run 을 누르세요.
-- 기존 단어는 그대로 유지되고, 여러 번 실행해도 안전합니다.

alter table word_results add column if not exists category    text;    -- 'friends' 등 분류
alter table word_results add column if not exists source      text;    -- 장면 메모 (예: S01E03 챈들러)
alter table word_results add column if not exists srs_stage   integer; -- 복습 단계 (0~6)
alter table word_results add column if not exists next_review bigint;  -- 다음 복습일 (밀리초 타임스탬프)
