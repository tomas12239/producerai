-- =====================================================
-- 音乐生成表迁移脚本
-- 描述: 新增 music_generations 表（参考 image_generations）
-- 日期: 2025-11-03
-- 执行: psql -U postgres -d your_database -f data/migrate_add_music_generations.sql
-- =====================================================

BEGIN;

-- 1. 创建序列
CREATE SEQUENCE IF NOT EXISTS music_generations_id_seq;

-- 2. 创建表
CREATE TABLE IF NOT EXISTS public.music_generations (
  id integer NOT NULL DEFAULT nextval('music_generations_id_seq'::regclass),
  uuid character varying(255) NOT NULL UNIQUE,
  user_uuid character varying(255) NOT NULL,
  
  -- 输入参数
  prompt text,
  tags character varying(1000),
  title character varying(255),
  mv character varying(50),
  make_instrumental boolean DEFAULT false,
  
  -- 生成结果
  generated_music_url text,
  original_music_url text,
  duration integer,
  
  -- 任务状态
  status character varying(50) NOT NULL DEFAULT 'processing',
  suno_task_id character varying(255),
  error_message text,
  cost_time integer,
  
  -- 积分
  credits_used integer NOT NULL DEFAULT 10,
  
  -- 时间戳
  created_at timestamp with time zone DEFAULT NOW(),
  updated_at timestamp with time zone DEFAULT NOW(),
  
  -- 元数据
  provider character varying(50) DEFAULT 'suno',
  model character varying(50),
  
  CONSTRAINT music_generations_pkey PRIMARY KEY (id)
);

-- 3. 创建索引
CREATE INDEX IF NOT EXISTS idx_music_generations_user_uuid 
  ON public.music_generations(user_uuid);
CREATE INDEX IF NOT EXISTS idx_music_generations_suno_task_id 
  ON public.music_generations(suno_task_id);
CREATE INDEX IF NOT EXISTS idx_music_generations_status 
  ON public.music_generations(status);
CREATE INDEX IF NOT EXISTS idx_music_generations_created_at 
  ON public.music_generations(created_at DESC);

-- 4. 添加注释
COMMENT ON TABLE public.music_generations IS '音乐生成记录表（参考 image_generations 设计）';
COMMENT ON COLUMN public.music_generations.uuid IS '任务唯一标识（用于前端查询）';
COMMENT ON COLUMN public.music_generations.suno_task_id IS 'Suno API 返回的任务ID';
COMMENT ON COLUMN public.music_generations.generated_music_url IS 'R2存储的最终音频URL';
COMMENT ON COLUMN public.music_generations.original_music_url IS 'Suno原始URL（降级备用）';
COMMENT ON COLUMN public.music_generations.status IS '任务状态: pending|processing|completed|failed';
COMMENT ON COLUMN public.music_generations.credits_used IS '消耗的积分数（默认10）';

COMMIT;

-- 验证创建成功
SELECT 
  table_name, 
  column_name, 
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'music_generations'
ORDER BY ordinal_position;

