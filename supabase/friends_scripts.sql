-- 프렌즈 대본 저장용 표 (대본 공부 화면에서 불러온 PDF 내용을 에피소드별로 저장)
-- Supabase 대시보드 → SQL Editor → Create a new snippet 에 붙여 넣고 Run.
-- 여러 번 실행해도 안전합니다.

create table if not exists friends_scripts (
  id         text primary key,   -- 예: S01E01
  season     integer,
  ep         text,               -- 예: E01
  title      text,
  ord        integer,            -- 정렬 순서
  body       text,               -- 대본 본문 (줄바꿈으로 구분)
  updated_at bigint
);

-- 단어장 표와 같은 방식으로 앱에서 읽고 쓸 수 있게 허용
alter table friends_scripts enable row level security;
drop policy if exists "app access" on friends_scripts;
create policy "app access" on friends_scripts for all to anon using (true) with check (true);
